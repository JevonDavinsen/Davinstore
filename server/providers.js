// Sambungan ke luar: Tripay (pembayaran), Digiflazz (supplier), Apigames (cek nickname). Kunci akun cuma dibaca dari environment.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

const md5 = (s) => createHash('md5').update(s).digest('hex')
export const hmac = (alg, key, s) => createHmac(alg, key).update(s).digest('hex')
export function same(a, b) { const x = Buffer.from(String(a ?? '')), y = Buffer.from(String(b ?? '')); return x.length === y.length && timingSafeEqual(x, y) }
const text = (s) => String(s ?? '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim()

export function modes(env) {
  const pay = env.TRIPAY_API_KEY && env.TRIPAY_PRIVATE_KEY && env.TRIPAY_MERCHANT ? (env.TRIPAY_SANDBOX === '1' ? 'sandbox' : 'live') : 'demo'
  const sup = env.DIGIFLAZZ_USERNAME && env.DIGIFLAZZ_KEY ? (env.DIGIFLAZZ_TEST === '1' ? 'test' : 'live') : 'demo'
  const todo = []
  if ((pay === 'live') !== (sup === 'live')) todo.push(pay === 'live' ? 'Tripay udah asli tapi Digiflazz belum. Uang bakal masuk tapi barang nggak terkirim.' : 'Digiflazz udah asli tapi Tripay belum. Barang bakal terkirim tanpa ada yang bayar.')
  if (pay !== 'demo' && !/^https?:\/\//.test(env.SITE_URL || '')) todo.push('SITE_URL belum diisi. Tripay butuh alamat ini buat ngabarin pembayaran.')
  if (pay !== 'demo' && !/@/.test(env.STORE_EMAIL || '')) todo.push('STORE_EMAIL belum diisi. Tripay mewajibkan email di tiap transaksi.')
  // Campuran asli dan demo selalu ditutup, supaya nggak ada uang atau barang yang hilang.
  return { pay, sup, live: pay === 'live' && sup === 'live', ready: !todo.length, todo }
}

async function call(fetch, url, opt = {}, ms = 25000) {
  const r = await fetch(url, { ...opt, signal: AbortSignal.timeout(ms) })
  const b = await r.text(); try { return JSON.parse(b) } catch { throw new Error(`Balasan bukan JSON (HTTP ${r.status})`) }
}

export function tripay(env, fetch) {
  const base = 'https://tripay.co.id/' + (env.TRIPAY_SANDBOX === '1' ? 'api-sandbox' : 'api')
  const head = { Authorization: 'Bearer ' + env.TRIPAY_API_KEY }
  const ok = (j) => { if (!j.success) throw new Error('Tripay: ' + text(j.message || 'gagal')); return j.data }
  return {
    async create({ inv, total, name, phone, item, method, expires, back }) {
      const d = ok(await call(fetch, base + '/transaction/create', { method: 'POST', headers: { ...head, 'Content-Type': 'application/json' }, body: JSON.stringify({
        method, merchant_ref: inv, amount: total, customer_name: name, customer_email: env.STORE_EMAIL, customer_phone: phone, order_items: [{ name: item, price: total, quantity: 1 }],
        callback_url: env.SITE_URL.replace(/\/$/, '') + '/api/hook/tripay', return_url: back, expired_time: Math.floor(expires / 1000), signature: hmac('sha256', env.TRIPAY_PRIVATE_KEY, env.TRIPAY_MERCHANT + inv + total) }) }))
      return { ref: d.reference, data: { code: d.pay_code || '', url: d.pay_url || d.checkout_url || '', qr: d.qr_string || '', qrUrl: d.qr_url || '', steps: (d.instructions || []).map((i) => ({ title: text(i.title), steps: (i.steps || []).map(text) })) } }
    },
    detail: async (ref) => ok(await call(fetch, `${base}/transaction/detail?reference=${encodeURIComponent(ref)}`, { headers: head }, 10000)),
    channels: async () => ok(await call(fetch, base + '/merchant/payment-channel', { headers: head }, 15000)),
    verify: (raw, sig) => same(hmac('sha256', env.TRIPAY_PRIVATE_KEY, raw), sig),
  }
}

const DF = { Sukses: 'success', Gagal: 'failed', Pending: 'pending' }
export const dfResult = (d) => ({ status: DF[d.status] || 'pending', rc: String(d.rc ?? ''), message: text(d.message), sn: text(d.sn), cost: Number.isFinite(+d.price) && +d.price > 0 ? Math.round(+d.price) : null })
export function digiflazz(env, fetch) {
  const u = env.DIGIFLAZZ_USERNAME, k = env.DIGIFLAZZ_KEY
  const post = async (path, body, ms) => (await call(fetch, 'https://api.digiflazz.com/v1/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, ms)).data
  return {
    // Panggil ulang dengan ref yang sama = cek status, jadi aman diulang kalau koneksi putus.
    async topup({ ref, sku, dest, max_price }) {
      const d = await post('transaction', { username: u, buyer_sku_code: sku, customer_no: dest, ref_id: ref, sign: md5(u + k + ref), max_price, ...(env.DIGIFLAZZ_TEST === '1' && { testing: true }) })
      if (!d?.status) throw new Error('Balasan Digiflazz nggak lengkap')
      return dfResult(d)
    },
    async prices() { const d = await post('price-list', { cmd: 'prepaid', username: u, sign: md5(u + k + 'pricelist') }); if (!Array.isArray(d)) throw new Error('Digiflazz: ' + text(d?.message || 'daftar harga gagal diambil')); return d },
    async balance() { const d = await post('cek-saldo', { cmd: 'deposit', username: u, sign: md5(u + k + 'depo') }, 8000); if (!Number.isFinite(+d?.deposit)) throw new Error('Digiflazz: ' + text(d?.message || 'saldo gagal dibaca')); return +d.deposit },
    verify: (raw, sig) => !!env.DIGIFLAZZ_WEBHOOK_SECRET && same('sha1=' + hmac('sha1', env.DIGIFLAZZ_WEBHOOK_SECRET, raw), sig),
  }
}
// Supplier pura-pura: kiriman pertama pending, dicek lagi beberapa detik kemudian jadi sukses.
// User ID yang diawali 0000 sengaja digagalkan, buat nyoba alur kendala di admin. Kirim ulangnya sukses.
export const demoSupplier = () => ({
  async topup({ ref, tries, dest }) {
    if (dest.startsWith('0000') && !ref.includes('-R')) return { status: 'failed', rc: '02', message: 'Contoh: sengaja digagalkan', sn: '', cost: null }
    if (!tries) return { status: 'pending', rc: '03', message: 'Contoh: sedang dikirim', sn: '', cost: null }
    const h = md5(ref).toUpperCase(); return { status: 'success', rc: '00', message: 'Contoh: sukses', sn: 'DEMO-' + h.slice(0, 4) + '-' + h.slice(4, 8), cost: null }
  },
})

const AG = { 'mobile-legends': 'mobilelegend', 'free-fire': 'freefire' }
export function nickname(env, fetch) {
  const on = env.APIGAMES_MERCHANT && env.APIGAMES_SECRET, cache = new Map()
  return {
    on: !!on,
    // valid: true / false, atau null kalau nggak bisa dicek (pembelian tetap boleh jalan)
    async check(slug, a, demo) {
      if (!AG[slug]) return { valid: null }
      if (!on) return demo ? { valid: true, name: 'Pemain Contoh', demo: true } : { valid: null }
      const id = a.uid + (a.zone || ''), k = slug + id, c = cache.get(k); if (c && c.t > Date.now()) return c.v
      try {
        const j = await call(fetch, `https://v1.apigames.id/merchant/${encodeURIComponent(env.APIGAMES_MERCHANT)}/cek-username/${AG[slug]}?user_id=${encodeURIComponent(id)}&signature=${md5(env.APIGAMES_MERCHANT + env.APIGAMES_SECRET)}`, {}, 6000)
        if (j.status !== 1 || typeof j.data?.is_valid !== 'boolean') return { valid: null }
        const v = { valid: j.data.is_valid, name: String(j.data.username || '').slice(0, 60) }
        if (cache.size > 2000) cache.clear(); cache.set(k, { v, t: Date.now() + 6e5 }); return v
      } catch { return { valid: null } }
    },
  }
}
