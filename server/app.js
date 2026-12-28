// Inti toko. Dipakai bareng oleh server biasa (server/index.js), Vercel (api/index.js), dan server dev (vite.config.js).
import { randomBytes, randomInt, scryptSync, createHmac } from 'node:crypto'
import { GAMES, game } from '../src/data.js'
import { feeOf, inCut, phoneOk, priceFrom, promoOf, rp, wib } from '../src/logic.js'
import { demoSupplier, dfResult, digiflazz, modes, nickname, same, tripay } from './providers.js'

class E extends Error { constructor(status, msg, extra) { super(msg); this.status = status; this.extra = extra } }
const AZ = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const rnd = (n) => Array.from({ length: n }, () => AZ[randomInt(AZ.length)]).join('')
const phone = (s) => s.replace(/[\s-]/g, '').replace(/^\+?62/, '0')
const mask = (s) => (s = String(s), s.length < 5 ? s[0] + '***' : s.slice(0, 2) + '***' + s.slice(-2))
const int = (v, name, min = 0, max = 1e9) => { const n = Number(v); if (!Number.isInteger(n) || n < min || n > max) throw new E(400, `${name} harus angka bulat ${min} sampai ${max.toLocaleString('id-ID')}.`); return n }
const str = (v, max = 200) => String(v ?? '').trim().slice(0, max)
const DAY = 864e5, WAIT = 15 * 6e4, OPEN = `('queued','sending','pending')`

export function createApp({ db, env = {}, fetch = globalThis.fetch, now = Date.now, log = console.error }) {
  const { q } = db, mode = modes(env), tp = tripay(env, fetch), nick = nickname(env, fetch)
  const sup = mode.sup === 'demo' ? demoSupplier() : digiflazz(env, fetch), GAP = mode.sup === 'demo' ? 2500 : 65e3
  const admin = (env.ADMIN_PASSWORD || '').length >= 10 ? scryptSync(env.ADMIN_PASSWORD, 'davinstore-admin', 32) : null
  const site = (env.SITE_URL || '').replace(/\/$/, '')

  // ---------- data ----------
  const settings = async () => Object.fromEntries((await q(`select key, value from settings`)).map((r) => [r.key, r.value]))
  const setting = (k, v) => q(`insert into settings values($1,$2::jsonb) on conflict(key) do update set value=excluded.value`, [k, JSON.stringify(v)])
  const flashOn = (p, s, t) => p.flash && p.flash < p.price && (!s.flashUntil || t < s.flashUntil) && (!mode.live || p.cost == null || p.flash >= p.cost)
  const priceOf = (p, s, t) => (flashOn(p, s, t) ? p.flash : p.price)
  // Alasan produk nggak bisa dijual, atau '' kalau bisa
  const block = (p, s, t) => !p.active ? 'Dimatikan' : !p.avail ? 'Kosong di supplier' : inCut(p.cut, t) ? 'Lagi jam tutup supplier' : mode.sup !== 'demo' && !p.sku ? 'Kode supplier belum diisi' : mode.live && p.cost == null ? 'Modal belum diketahui' : mode.live && priceOf(p, s, t) < p.cost ? 'Harga jual di bawah modal' : ''
  async function limit(k, max, ms) {
    const t = now(), [r] = await q(`insert into hits values($1,1,$2) on conflict(k) do update set n=case when hits.until<$3 then 1 else hits.n+1 end, until=case when hits.until<$3 then $2 else hits.until end returning n`, [k, t + ms, t])
    if (r.n > max) throw new E(429, 'Terlalu sering. Tunggu sebentar, lalu coba lagi.')
  }

  // ---------- pengiriman ----------
  async function refresh(inv) {
    const [c] = await q(`select count(*)::int n, count(*) filter (where status in ${OPEN})::int o, count(*) filter (where status='failed')::int f from deliveries where inv=$1 and status<>'replaced'`, [inv])
    if (!c.n) return
    const st = c.o ? 'process' : c.f ? 'problem' : 'done'
    await q(`update orders set status=$2::text, done=case when $2::text='done' then coalesce(done,$3) else null end where inv=$1 and status in ('paid','process','problem','done') and status<>$2::text`, [inv, st, now()])
  }
  async function apply(ref, r) {
    const t = now()
    // Hasil akhir nggak bisa ditimpa, kecuali supplier membatalkan kiriman yang tadinya sukses (rc 74).
    const [d] = await q(`update deliveries set status=$2, rc=$3::text, message=$4, sn=case when $5::text<>'' then $5::text else sn end, cost=coalesce($6::int,cost), tries=tries+1, updated=$7, next_check=$8::float8+$9::float8*least(tries+1,10)
      where ref=$1 and (status in ${OPEN} or (status='success' and $3::text='74')) returning inv`, [ref, r.status, r.rc, r.message.slice(0, 300), r.sn.slice(0, 300), r.cost, t, t, GAP])
    if (d) await refresh(d.inv)
  }
  async function send(d) {
    let r
    try { r = await sup.topup(d) } catch (e) { log('[supplier]', d.ref, e.message); r = { status: 'pending', rc: '', message: 'Koneksi ke supplier putus, dicek ulang otomatis.', sn: '', cost: null } } // jangan pernah dianggap gagal: bisa jadi udah terkirim
    await apply(d.ref, r)
  }
  async function deliver(inv) {
    const [o] = await q(`select * from orders where inv=$1 and status in ('paid','process')`, [inv]); if (!o) return
    const s = await settings(), g = game(o.slug), dest = g.fields.length ? (s.dest[o.slug] || '{uid}').replace(/\{(\w+)\}/g, (_, k) => o.account[k] ?? '') : phone(o.wa), t = now()
    let i = 0
    for (const l of o.lines) for (let k = 0; k < l.n; k++) await q(`insert into deliveries(ref,inv,item,name,sku,dest,max_price,status,created,updated,next_check) values($1,$2,$3,$4,$5,$6,$7,'queued',$8,$8,$8) on conflict do nothing`, [`${inv}-${++i}`, inv, l.id, l.name, l.sku || '', dest, l.price, t])
    // Klaim satu-satu secara atomik, jadi dua proses bersamaan nggak bisa ngirim barang yang sama.
    for (const { ref } of await q(`select ref from deliveries where inv=$1 and status='queued' order by ref`, [inv])) {
      const [d] = await q(`update deliveries set status='sending', updated=$2, next_check=$3 where ref=$1 and status='queued' returning *`, [ref, now(), now() + 18e4])
      if (d) await send(d)
    }
    await refresh(inv)
  }
  async function recheck(inv) {
    const t = now(), rows = await q(`select ref from deliveries where status in ('sending','pending') and next_check<$1 and created>$2 and ($3::text is null or inv=$3) order by next_check limit 20`, [t, t - 80 * DAY, inv ?? null])
    for (const { ref } of rows) {
      const [d] = await q(`update deliveries set next_check=$2 where ref=$1 and status in ('sending','pending') and next_check<$3 returning *`, [ref, t + 18e4, t])
      if (d) await send(d)
    }
  }

  // ---------- pembayaran ----------
  async function markPaid(inv, amount, ref) {
    const [o] = await q(`select * from orders where inv=$1`, [inv]); if (!o) return null
    if (amount < o.total || (o.pay_ref && ref && ref !== o.pay_ref)) {
      await q(`update orders set status='problem', paid=coalesce(paid,$2), note=$3 where inv=$1 and status in ('wait','expired')`, [inv, now(), `Pembayaran nggak cocok: masuk ${rp(amount)}, tagihan ${rp(o.total)}, referensi ${ref}. Belum dikirim, cek manual.`]); return null
    }
    return (await q(`update orders set status='paid', paid=$2 where inv=$1 and status in ('wait','expired') returning inv`, [inv, now()]))[0]?.inv ?? null
  }
  async function checkPay(o) {
    if (o.status !== 'wait' && o.status !== 'expired') return
    if (mode.pay !== 'demo' && o.pay_ref) {
      try {
        const d = await tp.detail(o.pay_ref)
        if (d.status === 'PAID') { const p = await markPaid(o.inv, +d.amount, d.reference); if (p) await deliver(p); return }
      } catch (e) { log('[tripay]', o.inv, e.message); if (now() < o.expires + 36e5) return } // belum pasti, jangan buru-buru dianggap hangus
    }
    if (now() > o.expires) await q(`update orders set status='expired' where inv=$1 and status='wait'`, [o.inv])
  }
  async function syncPrices() {
    if (mode.sup === 'demo') throw new E(400, 'Digiflazz belum disambungkan.')
    const list = await sup.prices(), s = await settings(), by = new Map(list.map((x) => [x.buyer_sku_code, x])); let n = 0
    for (const p of await q(`select * from products where sku<>''`)) {
      const x = by.get(p.sku), cost = x ? Math.round(+x.price) : p.cost
      const avail = !!x && x.buyer_product_status === true && x.seller_product_status === true && (x.unlimited_stock === true || +x.stock > 0)
      await q(`update products set cost=$3, avail=$4, multi=$5, cut=$6, price=$7 where slug=$1 and id=$2`, [p.slug, p.id, cost, avail, x ? x.multi === true : p.multi, x ? `${x.start_cut_off || '00:00'}-${x.end_cut_off || '00:00'}` : p.cut, p.auto && cost ? priceFrom(cost, s.margin) : p.price]); n++
    }
    await setting('supplier', list.map((x) => [x.buyer_sku_code, x.product_name, x.brand, Math.round(+x.price)])); await setting('syncedAt', now()); return n
  }
  async function syncPays() {
    if (mode.pay === 'demo') throw new E(400, 'Tripay belum disambungkan.')
    const ch = await tp.channels(), s = await settings(), by = new Map(ch.map((c) => [c.code, c]))
    const pays = s.pays.map((p) => { const c = by.get(p.code); return c ? { ...p, on: c.active !== false, flat: Math.ceil(+c.total_fee?.flat || 0), pct: (+c.total_fee?.percent || 0) / 100, min: +c.minimum_amount || 0 } : { ...p, on: false } })
    await setting('pays', pays); await setting('paysAt', now()); return pays.filter((p) => p.on).length
  }
  async function sweep() {
    const t = now()
    for (const o of await q(`select * from orders where (status='wait' and expires<$1) or (status='expired' and pay_ref is not null and expires between $2 and $3) order by expires desc limit 20`, [t, t - 2 * 36e5, t - 36e5])) await checkPay(o)
    for (const { inv } of await q(`select inv from orders where status='paid' and paid<$1 or (status='process' and exists(select 1 from deliveries d where d.inv=orders.inv and d.status='queued' and d.updated<$1)) limit 20`, [t - 6e4])) await deliver(inv)
    await recheck(); await q(`delete from hits where until<$1`, [t])
    const s = await settings()
    if (mode.sup !== 'demo' && t - (s.syncedAt || 0) > 10 * 6e4) await syncPrices().catch((e) => log('[harga]', e.message))
    if (mode.pay !== 'demo' && t - (s.paysAt || 0) > 6 * 36e5) await syncPays().catch((e) => log('[channel]', e.message))
  }

  // ---------- pembeli ----------
  const paysOf = (s) => s.pays.filter((p) => p.active && p.on !== false && (mode.pay === 'demo' || s.paysAt))
  async function catalog() {
    const s = await settings(), t = now(), products = {}
    for (const p of await q(`select * from products where active order by slug, sort`)) (products[p.slug] ??= []).push({ id: p.id, name: p.name, qty: p.qty, price: p.price, flash: flashOn(p, s, t) ? p.flash : null, multi: p.multi, ok: !block(p, s, t) })
    return { mode: mode.live ? 'live' : 'test', open: s.open && mode.ready, wa: s.wa, flashUntil: s.flashUntil, products, pays: paysOf(s).map(({ id, name, note, group, kind, pct, flat, min }) => ({ id, name, note, group, kind, pct, flat, min })),
      promos: (await q(`select code, text, min, pct, flat, max from promos where active order by min`)), nick: ['mobile-legends', 'free-fire'].filter(() => nick.on || !mode.live) }
  }
  function account(g, a) {
    const r = {}; for (const f of g.fields) { const v = str(a?.[f.key], 40); if (f.options ? !f.options.includes(v) : !f.re.test(v)) throw new E(400, f.err || `Pilih ${f.label} dulu.`, { field: 'acc' }); r[f.key] = v } return r
  }
  async function create(b, ip) {
    await limit('order:' + ip, 12, 10 * 6e4)
    const s = await settings(), t = now(), g = game(str(b.slug))
    if (!g) throw new E(400, 'Game itu nggak ada.'); if (!s.open || !mode.ready) throw new E(503, 'Toko lagi tutup sebentar. Coba lagi nanti.')
    const acc = account(g, b.account), wa = str(b.wa, 24); if (!phoneOk(wa)) throw new E(400, 'Nomor WhatsApp belum benar.', { field: 'wa' })
    if (!Array.isArray(b.lines) || !b.lines.length || b.lines.length > 12 || new Set(b.lines.map((l) => l?.id)).size !== b.lines.length) throw new E(400, 'Pilih nominal dulu.', { field: 'item' })
    const rows = new Map((await q(`select * from products where slug=$1`, [g.slug])).map((p) => [p.id, p]))
    const lines = b.lines.map((l) => { const p = rows.get(l.id); if (!p || block(p, s, t)) throw new E(409, `${p?.name ? 'Nominal ' + (p.qty ? p.qty + ' ' + g.unit : p.name) : 'Nominal itu'} lagi nggak tersedia. Pilih yang lain.`, { field: 'item', reload: true })
      const n = int(l.n, 'Jumlah', 1, 30); if (n > 1 && !p.multi) throw new E(400, 'Nominal ini cuma bisa dibeli satu per pesanan.', { field: 'item' }); return { id: p.id, n, name: p.qty ? `${p.qty.toLocaleString('id-ID')} ${g.unit}` : p.name, price: priceOf(p, s, t), sku: p.sku, multi: p.multi } })
    if (lines.reduce((a, l) => a + l.n, 0) > 40) throw new E(400, 'Terlalu banyak barang dalam satu pesanan.', { field: 'item' })
    const once = lines.filter((l) => !l.multi).map((l) => l.id)
    if (once.length && (await q(`select 1 from orders o, jsonb_array_elements(o.lines) l where o.slug=$1 and o.account=$2::jsonb and o.paid>=$3 and o.status<>'refunded' and l->>'id'=any($4) limit 1`, [g.slug, JSON.stringify(acc), wib(t).start, once])).length) throw new E(409, 'Nominal ini udah dibeli buat akun yang sama hari ini. Pilih nominal lain atau coba besok.', { field: 'item' })
    const sub = lines.reduce((a, l) => a + l.n * l.price, 0), code = str(b.promo, 30).toUpperCase()
    const pm = promoOf(await q(`select * from promos where active`), code, sub); if (pm.err) throw new E(400, pm.err, { field: 'promo' })
    if (pm.code) {
      const [p] = await q(`select * from promos where code=$1`, [pm.code]), [u] = await q(`select count(*)::int n, count(*) filter (where wa=$2)::int me from orders where promo=$1 and test=$3 and status not in ('expired','cancelled','refunded')`, [pm.code, phone(wa), !mode.live])
      if (p.quota != null && u.n >= p.quota) throw new E(400, 'Kuota kode promo ini udah habis.', { field: 'promo' }); if (p.once && u.me) throw new E(400, 'Kode promo ini cuma bisa dipakai sekali per nomor.', { field: 'promo' })
    }
    const m = paysOf(s).find((p) => p.id === b.pay), net = sub - pm.off; if (!m) throw new E(400, 'Cara bayar itu lagi nggak aktif. Pilih yang lain.', { field: 'pay' })
    if (net < m.min) throw new E(400, `${m.name} minimal ${rp(m.min)}. Pilih cara bayar lain.`, { field: 'pay' })
    const fee = feeOf(m, net), total = net + fee
    if (b.total !== total) throw new E(409, `Harganya baru aja berubah jadi ${rp(total)}. Cek lagi sebelum bayar.`, { reload: true })
    const nk = await nick.check(g.slug, acc, !mode.live); if (nk.valid === false) throw new E(400, 'Akun dengan ID itu nggak ketemu. Cek lagi ID-nya.', { field: 'acc' })
    const inv = `DV${wib(t).ymd.slice(2).replace(/-/g, '')}-${rnd(6)}`, key = randomBytes(18).toString('base64url'), expires = t + WAIT
    await q(`insert into orders(inv,key,test,slug,account,nick,lines,sub,off,promo,fee,total,pay,wa,status,created,expires) values($1,$2,$3,$4,$5::jsonb,$6,$7::jsonb,$8,$9,$10,$11,$12,$13,$14,'wait',$15,$16)`,
      [inv, key, !mode.live, g.slug, JSON.stringify(acc), nk.name || null, JSON.stringify(lines.map(({ multi, ...l }) => l)), sub, pm.off, pm.code || '', fee, total, m.id, phone(wa), t, expires])
    if (mode.pay !== 'demo') {
      try {
        const r = await tp.create({ inv, total, name: nk.name || 'Pelanggan', phone: phone(wa), item: `${g.name}: ${lines.map((l) => (l.n > 1 ? l.n + ' x ' : '') + l.name).join(' + ')}`.slice(0, 200), method: m.code, expires, back: `${site}/pesanan/${inv}` })
        await q(`update orders set pay_ref=$2, pay_data=$3::jsonb where inv=$1`, [inv, r.ref, JSON.stringify(r.data)])
      } catch (e) { log('[tripay]', inv, e.message); await q(`update orders set status='cancelled', note=$2 where inv=$1`, [inv, e.message.slice(0, 300)]); throw new E(502, 'Pembayaran lagi gangguan. Belum ada yang ditagih, coba cara bayar lain.', { field: 'pay' }) }
    }
    return { inv, key }
  }
  async function view(o, full, s) {
    const m = s.pays.find((p) => p.id === o.pay) || { name: o.pay, kind: '' }, g = game(o.slug)
    const r = { inv: o.inv, slug: o.slug, test: o.test, status: o.status, lines: o.lines.map(({ id, n, name, price }) => ({ id, n, name, price })), sub: o.sub, off: o.off, promo: o.promo, fee: o.fee, total: o.total, pay: { id: o.pay, name: m.name, kind: m.kind }, at: o.created, expires: o.expires, full,
      account: full ? o.account : Object.fromEntries(Object.entries(o.account).map(([k, v]) => [k, mask(v)])), nick: full ? o.nick : null }
    if (full) { r.sim = o.status === 'wait' && mode.pay === 'demo' && mode.sup !== 'live'; if (o.status === 'wait') r.payData = o.pay_data
      if (g.voucher) r.codes = (await q(`select name, sn from deliveries where inv=$1 and status='success' and sn<>'' order by ref`, [o.inv]))
      if (o.status === 'done') r.review = (await q(`select stars, text, status from reviews where inv=$1`, [o.inv]))[0] || null }
    return r
  }
  async function getOrder(inv, key) {
    let [o] = await q(`select * from orders where inv=$1`, [str(inv, 30).toUpperCase()]); if (!o) throw new E(404, 'Pesanan nggak ketemu.')
    if (o.status === 'wait' && now() > o.expires) await checkPay(o); else if (o.status === 'process') await recheck(o.inv)
    ;[o] = await q(`select * from orders where inv=$1`, [o.inv]); return { o, full: !!key && same(key, o.key) }
  }
  async function leaders() {
    const t = now(), w = wib(t), from = { hari: w.start, minggu: w.start - w.dow * DAY, bulan: w.start - (w.dom - 1) * DAY }, out = { test: !mode.live }
    for (const [k, f] of Object.entries(from)) out[k] = (await q(`select wa, sum(sub-off)::int total, (array_agg(nick order by paid desc) filter (where nick is not null))[1] nick from orders where status='done' and test=$1 and paid>=$2 group by wa order by total desc limit 10`, [!mode.live, f])).map((r) => ({ name: r.nick && r.nick !== 'Pemain Contoh' ? mask(r.nick) : r.wa.slice(0, 4) + '****' + r.wa.slice(-2), total: r.total }))
    return out
  }

  // ---------- ulasan ----------
  // Cuma pemilik pesanan yang udah selesai, satu ulasan per pesanan. Bintang selalu dihitung, tulisannya nunggu dicek admin.
  async function review(o, b) {
    if (o.status !== 'done') throw new E(409, 'Ulasan bisa ditulis setelah pesanannya selesai.')
    const stars = Number(b.stars), text = str(b.text, 300).replace(/\s+/g, ' '); if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new E(400, 'Pilih bintangnya dulu, 1 sampai 5.')
    const r = await q(`insert into reviews values($1,$2,$3,$4,$5,$6,$7,$8) on conflict do nothing returning inv`, [o.inv, o.test, o.slug, o.nick && o.nick !== 'Pemain Contoh' ? mask(o.nick) : 'Pembeli', stars, text, text ? 'new' : 'show', now()])
    if (!r.length) throw new E(409, 'Pesanan ini udah kamu ulas.')
  }
  async function reviews(slug) {
    const p = [!mode.live, slug], w = `test=$1 and ($2::text='' or slug=$2::text)`
    const [[s], list] = await Promise.all([q(`select count(*)::int n, coalesce(avg(stars),0)::float8 avg from reviews where ${w}`, p), q(`select slug, name, stars, text, created as at from reviews where ${w} and status='show' and text<>'' order by created desc limit 60`, p)])
    return { test: !mode.live, n: s.n, avg: Math.round(s.avg * 10) / 10, list }
  }

  // ---------- admin ----------
  const token = (exp) => exp + '.' + createHmac('sha256', admin).update('sesi' + exp).digest('base64url')
  const isAdmin = (req) => { const c = /(?:^|;\s*)dv_admin=([\w.-]+)/.exec(req.headers.get('cookie') || '')?.[1], exp = c?.split('.')[0]; return !!admin && !!c && +exp > now() && same(c, token(exp)) }
  const cookie = (v, age, req) => `dv_admin=${v}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${age}${new URL(req.url).protocol === 'https:' ? '; Secure' : ''}`
  async function summary() {
    const w = wib(now()), s = await settings(), T = !mode.live
    const sum = async (f) => (await q(`select count(*)::int n, coalesce(sum(sub-off),0)::int omzet, coalesce(sum((select sum(cost) from deliveries d where d.inv=orders.inv and d.status='success')),0)::int modal, count(*) filter (where exists(select 1 from deliveries d where d.inv=orders.inv and d.status='success' and d.cost is null))::int tanpa from orders where status='done' and test=$1 and paid>=$2`, [T, f]))[0]
    let saldo = null, saldoErr = ''; if (mode.sup !== 'demo') try { saldo = await sup.balance() } catch (e) { saldoErr = e.message }
    const products = await q(`select * from products`)
    return { mode: { ...mode, nick: nick.on, hook: !!env.DIGIFLAZZ_WEBHOOK_SECRET, db: env.DATABASE_URL ? 'server' : 'lokal' }, hari: await sum(w.start), bulan: await sum(w.start - (w.dom - 1) * DAY), saldo, saldoErr, syncedAt: s.syncedAt || null, paysAt: s.paysAt || null,
      produk: { total: products.length, blok: products.filter((p) => p.active && block(p, s, now())).length }, masalah: (await q(`select count(*)::int n from orders where status='problem'`))[0].n, proses: (await q(`select count(*)::int n from orders where status in ('paid','process')`))[0].n, ulasan: (await q(`select count(*)::int n from reviews where status='new' and test=$1`, [T]))[0].n }
  }
  async function adminApi(path, method, b, url, bg) {
    const [r, a, c] = path, need = async (inv) => { const [o] = await q(`select * from orders where inv=$1`, [inv]); if (!o) throw new E(404, 'Pesanan nggak ketemu.'); return o }
    if (r === 'summary') return summary()
    if (r === 'orders' && method === 'GET' && !a) {
      const st = str(url.searchParams.get('status')), s = '%' + str(url.searchParams.get('q'), 40).replace(/[%_\\]/g, '\\$&') + '%'
      return q(`select inv, slug, account, nick, lines, total, sub, off, pay, wa, status, created, paid, test, note from orders where ($1::text='' or status=$1::text) and (inv ilike $2 or wa like $2 or account::text ilike $2) order by created desc limit 100`, [st, s])
    }
    if (r === 'orders' && a && !c) { let o = await need(a); if (o.status === 'process') { await recheck(a); o = await need(a) } delete o.key; return { ...o, deliveries: await q(`select * from deliveries where inv=$1 order by created, ref`, [a]) } }
    if (r === 'orders' && c && method === 'POST') {
      const o = await need(a), note = str(b.note, 300)
      if (c === 'retry') {
        if (o.status !== 'problem') throw new E(409, 'Cuma pesanan bermasalah yang bisa dikirim ulang.')
        const all = await q(`select 1 from deliveries where inv=$1 limit 1`, [a])
        if (!all.length) throw new E(409, 'Pembayarannya nggak cocok, jadi pesanan ini nggak bisa dikirim otomatis. Kembalikan uangnya.')
        const s = await settings(), prods = new Map((await q(`select * from products where slug=$1`, [o.slug])).map((p) => [p.id, p]))
        for (const d of await q(`update deliveries set status='replaced' where inv=$1 and status='failed' returning *`, [a])) await q(`insert into deliveries(ref,inv,item,name,sku,dest,max_price,status,created,updated,next_check) values($1,$2,$3,$4,$5,$6,$7,'queued',$8,$8,$8)`, [`${d.ref.replace(/-R[A-Z0-9]+$/, '')}-R${rnd(4)}`, a, d.item, d.name, prods.get(d.item)?.sku || d.sku, game(o.slug).fields.length ? (s.dest[o.slug] || '{uid}').replace(/\{(\w+)\}/g, (_, k) => o.account[k] ?? '') : phone(o.wa), b.any === true ? 1e9 : d.max_price, now()])
        await refresh(a); bg(deliver(a)); return { ok: true }
      }
      if (c === 'refund') { const u = await q(`update orders set status='refunded', note=$2 where inv=$1 and status='problem' returning inv`, [a, note]); if (!u.length) throw new E(409, 'Cuma pesanan bermasalah yang bisa ditandai dikembalikan.'); await q(`update deliveries set status='replaced' where inv=$1 and status='failed'`, [a]); return { ok: true } }
      if (c === 'manual') { if (o.status !== 'problem' || !note) throw new E(409, note ? 'Cuma pesanan bermasalah yang bisa diselesaikan manual.' : 'Tulis kode voucher atau catatan kirimnya dulu.'); await q(`update deliveries set status='success', sn=$2, message='Dikirim manual oleh admin', updated=$3 where inv=$1 and status='failed'`, [a, note, now()]); await refresh(a); return { ok: true } }
      if (c === 'check') { if (['wait', 'expired'].includes(o.status)) await checkPay(o); else { await deliver(a); await recheck(a) } return { ok: true } }
    }
    if (r === 'reviews' && method === 'GET') return q(`select inv, slug, name, stars, text, status, created from reviews where test=$1 and ($2::text='' or status=$2::text) order by created desc limit 100`, [!mode.live, str(url.searchParams.get('status'))])
    if (r === 'reviews' && a && method === 'POST') { const u = await q(`update reviews set status=$2 where inv=$1 returning inv`, [a, b.show === true ? 'show' : 'hide']); if (!u.length) throw new E(404, 'Ulasannya nggak ketemu.'); return { ok: true } }
    if (r === 'products' && method === 'GET') { const s = await settings(), t = now(); return { supplier: s.supplier || [], margin: s.margin, items: (await q(`select * from products order by slug, sort`)).map((p) => ({ ...p, block: block(p, s, t) })) } }
    if (r === 'products' && method === 'POST') {
      const g = game(str(b.slug)); if (!g) throw new E(400, 'Game itu nggak ada.')
      const id = str(b.id, 60), [old] = await q(`select * from products where slug=$1 and id=$2`, [g.slug, id]), s = await settings()
      const name = str(b.name, 80), qty = int(b.qty, 'Isi', 0, 1e7), auto = b.auto === true, sku = str(b.sku, 60), flash = b.flash === '' || b.flash == null ? null : int(b.flash, 'Harga flash sale', 1)
      const hit = (s.supplier || []).find((x) => x[0] === sku), cost = sku !== (old?.sku ?? '') ? hit?.[3] ?? null : old?.cost ?? null, price = auto && cost ? priceFrom(cost, s.margin) : int(b.price, 'Harga', 1)
      if (!name) throw new E(400, 'Nama nominal belum diisi.'); if (flash && flash >= price) throw new E(400, 'Harga flash sale harus di bawah harga normal.')
      const nid = old ? id : (qty ? String(qty) : name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); if (!nid) throw new E(400, 'Nama nominal harus ada huruf atau angkanya.')
      if (!old && (await q(`select 1 from products where slug=$1 and id=$2`, [g.slug, nid])).length) throw new E(409, 'Nominal itu udah ada.')
      await q(`insert into products(slug,id,name,qty,sort,price,flash,active,auto,sku,cost) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict(slug,id) do update set name=excluded.name, qty=excluded.qty, price=excluded.price, flash=excluded.flash, active=excluded.active, auto=excluded.auto, sku=excluded.sku, cost=excluded.cost`,
        [g.slug, nid, name, qty, old?.sort ?? (qty ? 1000 + Math.min(qty, 1e6) : 900), price, flash, b.active !== false, auto, sku, cost]); return { ok: true, id: nid }
    }
    if (r === 'promos' && method === 'GET') return q(`select p.*, (select count(*)::int from orders o where o.promo=p.code and o.test=$1 and o.status not in ('expired','cancelled','refunded')) used from promos p order by code`, [!mode.live])
    if (r === 'promos' && method === 'POST') {
      const code = str(b.code, 20).toUpperCase(); if (!/^[A-Z0-9]{3,20}$/.test(code)) throw new E(400, 'Kode promo 3 sampai 20 huruf atau angka, tanpa spasi.')
      const pct = Number(b.pct || 0) / 100, flat = int(b.flat || 0, 'Potongan'), opt = (v, n) => (v === '' || v == null ? null : int(v, n, 1)); if (!(pct >= 0 && pct <= .9)) throw new E(400, 'Diskon 0 sampai 90 persen.'); if (!pct === !flat) throw new E(400, 'Isi salah satu: persen atau potongan rupiah.')
      const min = int(b.min || 0, 'Minimal belanja'); if (flat && flat >= min) throw new E(400, 'Minimal belanja harus lebih besar dari potongannya.')
      await q(`insert into promos values($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict(code) do update set text=excluded.text, min=excluded.min, pct=excluded.pct, flat=excluded.flat, max=excluded.max, quota=excluded.quota, once=excluded.once, active=excluded.active`, [code, str(b.text, 100), min, pct, flat, opt(b.max, 'Maksimal diskon'), opt(b.quota, 'Kuota'), b.once === true, b.active !== false]); return { ok: true }
    }
    if (r === 'settings' && method === 'GET') { const { supplier, ...s } = await settings(); return { ...s, games: GAMES.filter((g) => g.fields.length).map((g) => ({ slug: g.slug, name: g.name, keys: g.fields.map((f) => f.key) })) } }
    if (r === 'settings' && method === 'POST') {
      const s = await settings(), w = {}
      if ('open' in b) w.open = b.open === true
      if ('wa' in b) { const x = str(b.wa, 24); if (x && !phoneOk(x)) throw new E(400, 'Nomor WhatsApp belum benar.'); w.wa = x && '62' + phone(x).slice(1) }
      if ('flashUntil' in b) w.flashUntil = b.flashUntil ? int(b.flashUntil, 'Batas flash sale', 0, 1e14) : null
      if ('margin' in b) { const m = b.margin; w.margin = { pct: Number(m?.pct), flat: int(m?.flat, 'Untung tetap'), round: int(m?.round, 'Pembulatan', 1, 1e5) }; if (!(w.margin.pct >= 0 && w.margin.pct <= 100)) throw new E(400, 'Untung 0 sampai 100 persen.') }
      if ('dest' in b) { w.dest = { ...s.dest }; for (const [k, v] of Object.entries(b.dest)) { const g = game(k), x = str(v, 60), ks = [...x.matchAll(/\{(\w+)\}/g)].map((z) => z[1]); if (!g || !ks.includes('uid') || ks.some((y) => !g.fields.some((f) => f.key === y))) throw new E(400, `Format tujuan ${g?.name || k} harus berisi {uid} dan cuma pakai isian yang ada.`); w.dest[k] = x } }
      if ('pays' in b) w.pays = s.pays.map((p) => { const n = b.pays.find((x) => x.id === p.id); if (!n) return p; const pct = Number(n.pct); if (!(pct >= 0 && pct <= .2)) throw new E(400, 'Biaya 0 sampai 20 persen.'); return { ...p, active: n.active === true, code: str(n.code, 30).toUpperCase(), pct, flat: int(n.flat, 'Biaya tetap'), min: int(n.min, 'Minimal') } })
      for (const [k, v] of Object.entries(w)) await setting(k, v)
      if (w.margin) for (const p of await q(`select * from products where auto and cost is not null`)) await q(`update products set price=$3 where slug=$1 and id=$2`, [p.slug, p.id, priceFrom(p.cost, w.margin)])
      return { ok: true }
    }
    if (r === 'sync' && method === 'POST') { try { return { n: a === 'pays' ? await syncPays() : await syncPrices() } } catch (e) { throw e instanceof E ? e : new E(502, e.message) } }
    throw new E(404, 'Nggak ada.')
  }

  // ---------- rute ----------
  const json = (d, status = 200, h = {}) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h } })
  async function route(req, { ip, bg }) {
    const url = new URL(req.url), p = (url.searchParams.get('__path') ?? url.pathname.replace(/^\/api\/?/, '')).split('/').filter(Boolean).map(decodeURIComponent), m = req.method, [r, a, c] = p
    if (r === 'cron') { if (!env.CRON_SECRET || !same(req.headers.get('authorization'), 'Bearer ' + env.CRON_SECRET)) throw new E(401, 'Ditolak.'); await sweep(); return json({ ok: true }) }
    let raw = ''; if (m === 'POST') { raw = await req.text(); if (raw.length > 65536) throw new E(413, 'Data kegedean.') } else if (m !== 'GET') throw new E(405, 'Metode salah.')
    let b = {}; if (raw) try { b = JSON.parse(raw) } catch { throw new E(400, 'Data nggak kebaca.') } if (!b || typeof b !== 'object') throw new E(400, 'Data nggak kebaca.')

    if (r === 'hook' && m === 'POST') {
      if (a === 'tripay') {
        if (mode.pay === 'demo' || !tp.verify(raw, req.headers.get('x-callback-signature'))) throw new E(401, 'Tanda tangan salah.')
        if (req.headers.get('x-callback-event') === 'payment_status' && b.merchant_ref) {
          if (b.status === 'PAID') { const inv = await markPaid(b.merchant_ref, +b.total_amount - (+b.fee_customer || 0), b.reference); if (inv) bg(deliver(inv)) }
          else if (b.status === 'EXPIRED' || b.status === 'FAILED') await q(`update orders set status='expired' where inv=$1 and status='wait' and (pay_ref is null or pay_ref=$2)`, [b.merchant_ref, b.reference])
          else if (b.status === 'REFUND') await q(`update orders set note='Tripay mengembalikan pembayaran ini.' where inv=$1`, [b.merchant_ref])
        }
        return json({ success: true })
      }
      if (a === 'digiflazz') {
        if (mode.sup === 'demo' || !sup.verify(raw, req.headers.get('x-hub-signature'))) throw new E(401, 'Tanda tangan salah.')
        if (b.data?.ref_id && ['Sukses', 'Gagal', 'Pending'].includes(b.data.status)) await apply(String(b.data.ref_id), dfResult(b.data)); return json({ ok: true })
      }
    }
    // Selain webhook, POST wajib JSON dari halaman toko sendiri, jadi situs lain nggak bisa numpang sesi admin.
    if (m === 'POST') { const o = req.headers.get('origin'); if (!(req.headers.get('content-type') || '').startsWith('application/json') || (o && new URL(o).host !== (req.headers.get('x-forwarded-host') || req.headers.get('host') || url.host))) throw new E(403, 'Ditolak.') }

    if (r === 'catalog' && m === 'GET') return json(await catalog())
    if (r === 'leaderboard' && m === 'GET') return json(await leaders())
    if (r === 'reviews' && m === 'GET') { await limit('reviews:' + ip, 120, 6e4); return json(await reviews(str(url.searchParams.get('slug'), 40))) }
    if (r === 'nick' && m === 'POST') { await limit('nick:' + ip, 30, 6e4); const g = game(str(b.slug)); if (!g) throw new E(400, 'Game itu nggak ada.'); return json(await nick.check(g.slug, account(g, b.account), !mode.live)) }
    if (r === 'orders' && m === 'POST') {
      if (!a) return json(await create(b, ip), 201)
      if (a === 'find') { await limit('find:' + ip, 10, 10 * 6e4); const [o] = await q(`select inv, key, wa from orders where inv=$1`, [str(b.inv, 30).toUpperCase()]); if (!o || !same(str(b.last4), o.wa.slice(-4))) throw new E(404, 'Nggak ada pesanan yang cocok. Cek nomor invoice dan 4 angka terakhir WhatsApp-nya.'); return json({ inv: o.inv, key: o.key }) }
      const { o, full } = await getOrder(a, str(b.key, 60)); if (!full) throw new E(403, 'Ditolak.')
      if (c === 'simulate') { if (mode.pay !== 'demo' || mode.sup === 'live' || !o.test) throw new E(403, 'Cuma ada di mode demo.'); const inv = await markPaid(o.inv, o.total, ''); if (inv) bg(deliver(inv)); return json({ ok: true }) }
      if (c === 'review') { await limit('review:' + ip, 20, 10 * 6e4); await review(o, b); return json({ ok: true }, 201) }
      if (c === 'check') { await limit('check:' + o.inv, 6, 6e4); await checkPay(o); return json({ ok: true }) }
    }
    if (r === 'orders' && a && m === 'GET') { await limit('view:' + ip, 240, 6e4); const { o, full } = await getOrder(a, req.headers.get('x-key')); return json(await view(o, full, await settings())) }
    if (r === 'admin') {
      if (!admin) throw new E(503, 'ADMIN_PASSWORD belum diisi, minimal 10 karakter.')
      if (a === 'login' && m === 'POST') {
        await limit('login:' + ip, 8, 15 * 6e4); await limit('login:semua', 60, 15 * 6e4)
        const h = scryptSync(str(b.password, 200), 'davinstore-admin', 32); if (!same(h.toString('hex'), admin.toString('hex'))) throw new E(401, 'Password salah.')
        return json({ ok: true }, 200, { 'set-cookie': cookie(token(now() + 7 * DAY), 7 * 86400, req) })
      }
      if (a === 'logout' && m === 'POST') return json({ ok: true }, 200, { 'set-cookie': cookie('x', 0, req) })
      if (!isAdmin(req)) throw new E(401, 'Masuk dulu.')
      return json(await adminApi(p.slice(1), m, b, url, bg))
    }
    throw new E(404, 'Nggak ada.')
  }
  async function handle(req, ctx = {}) {
    const bg = (pr) => { const x = Promise.resolve(pr).catch((e) => log('[latar]', e)); ctx.wait ? ctx.wait(x) : 0; return x }
    try { return await route(req, { ip: ctx.ip || 'lokal', bg }) } catch (e) {
      if (e instanceof E) return json({ error: e.message, ...e.extra }, e.status)
      log('[server]', e); return json({ error: 'Ada gangguan di server. Coba lagi sebentar.' }, 500)
    }
  }
  return { handle, sweep, mode, deliver, recheck, syncPrices, syncPays, q }
}
