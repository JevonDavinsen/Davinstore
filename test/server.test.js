import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, createHmac } from 'node:crypto'
import { openDb, setup } from '../server/db.js'
import { createApp } from '../server/app.js'

const LIVE = { ADMIN_PASSWORD: 'password-buat-tes', SITE_URL: 'https://toko.test', STORE_EMAIL: 'toko@toko.test', TRIPAY_API_KEY: 'k', TRIPAY_PRIVATE_KEY: 'pk', TRIPAY_MERCHANT: 'T1', DIGIFLAZZ_USERNAME: 'u', DIGIFLAZZ_KEY: 'dk', DIGIFLAZZ_WEBHOOK_SECRET: 'ws', APIGAMES_MERCHANT: 'm', APIGAMES_SECRET: 's' }
const T0 = Date.parse('2026-12-24T05:00:00Z')
const item = (code, price, x = {}) => ({ buyer_sku_code: code, product_name: code, brand: 'X', price, buyer_product_status: true, seller_product_status: true, unlimited_stock: true, stock: 0, multi: true, start_cut_off: '00:00', end_cut_off: '00:00', ...x })

// TEST_DATABASE_URL: jalanin tes di Postgres asli. Isinya DIHAPUS, jadi jangan pernah pakai database toko.
const one = await openDb({ url: process.env.TEST_DATABASE_URL }); test.after(() => one.close())
async function fresh() { await one.q('drop schema public cascade'); await one.q('create schema public'); await setup(one.q); return one }

// Toko lengkap dengan Tripay, Digiflazz, dan Apigames tiruan
async function shop(env = {}) {
  const db = await fresh(), s = { t: T0, calls: [], topup: () => ({ status: 'Sukses', rc: '00', message: 'ok', sn: 'SN1', price: 60000 }), list: [item('ML5', 1500), item('ML240', 68000), item('STEAM12', 12500)], pay: { status: 'UNPAID' } }
  const fetch = async (url, o = {}) => {
    const b = o.body ? JSON.parse(o.body) : null, J = (x) => new Response(JSON.stringify(x))
    if (url.includes('/transaction/create')) { s.created = b; if (s.payDown) throw new Error('mati'); return J({ success: true, data: { reference: 'REF-' + b.merchant_ref, pay_code: '8899', qr_string: 'QR', checkout_url: 'https://tripay.co.id/checkout/x', instructions: [{ title: 'Cara', steps: ['Tekan <b>OK</b><script>x</script>'] }] } }) }
    if (url.includes('/transaction/detail')) return J({ success: true, data: s.pay })
    if (url.includes('payment-channel')) return J({ success: true, data: [{ code: 'QRIS2', active: true, total_fee: { flat: 750, percent: '0.70' }, minimum_amount: 1000 }, { code: 'BRIVA', active: true, total_fee: { flat: 4250, percent: '0.00' }, minimum_amount: 10000 }] })
    if (url.endsWith('price-list')) return J({ data: s.list })
    if (url.endsWith('cek-saldo')) return J({ data: { deposit: 500000 } })
    if (url.endsWith('v1/transaction')) { s.calls.push(b); const r = await s.topup(b); return J({ data: { ref_id: b.ref_id, ...r } }) }
    if (url.includes('apigames')) return J({ status: 1, data: { is_valid: !url.includes('user_id=9999'), username: 'DavinGG' } })
    throw new Error('alamat asing ' + url)
  }
  const e = { ...LIVE, ...env }, app = createApp({ db, env: e, fetch, now: () => s.t, log: (...a) => { if (/latar|server/.test(a[0])) throw a[1] } }); let jar = ''; const bg = []
  const api = async (method, path, body, h = {}) => { const r = await app.handle(new Request('https://toko.test/api/' + path, { method, headers: { ...(body && { 'content-type': 'application/json' }), cookie: jar, ...h }, body: typeof body === 'string' ? body : body && JSON.stringify(body) }), { ip: '1.1.1.1', wait: (p) => bg.push(p) }); const c = r.headers.get('set-cookie'); if (c) jar = c.split(';')[0]; await Promise.all(bg.splice(0)); return { s: r.status, b: await r.json(), c } }
  const live = async () => { await db.q(`update products set sku='ML5' where slug='mobile-legends' and id='5'`); await db.q(`update products set sku='ML240' where slug='mobile-legends' and id='240'`); await db.q(`update products set sku='STEAM12' where slug='steam-wallet' and id='rp-12-000'`); await app.syncPrices(); await app.syncPays() }
  const hook = (b, key = 'pk') => { const raw = JSON.stringify(b); return api('POST', 'hook/tripay', raw, { 'x-callback-event': 'payment_status', 'x-callback-signature': createHmac('sha256', key).update(raw).digest('hex') }) }
  const paid = (inv, total, x = {}) => hook({ reference: 'REF-' + inv, merchant_ref: inv, total_amount: total, fee_customer: 0, status: 'PAID', ...x })
  const dfHook = (d, key = 'ws') => { const raw = JSON.stringify({ data: d }); return api('POST', 'hook/digiflazz', raw, { 'x-hub-signature': 'sha1=' + createHmac('sha1', key).update(raw).digest('hex') }) }
  return { s, db, app, api, live, hook, paid, dfHook }
}
const ORDER = { slug: 'mobile-legends', account: { uid: '12345678', zone: '1234' }, lines: [{ id: '240', n: 1 }], pay: 'qris', wa: '+62 812-3456-7890', promo: '', total: 73254 } // 72000 + 0,7% + 750
const order = (x, o = {}) => x.api('POST', 'orders', { ...ORDER, ...o })
const status = async (x, inv) => (await x.db.q('select status from orders where inv=$1', [inv]))[0].status

test('demo: bayar simulasi sampai selesai, kunci pesanan dijaga', async () => {
  const x = await shop(Object.fromEntries(Object.keys(LIVE).filter((k) => k !== 'ADMIN_PASSWORD').map((k) => [k, ''])))
  const c = await x.api('GET', 'catalog'); assert.equal(c.b.mode, 'test'); assert.equal(c.b.open, true); assert.equal(c.b.products['mobile-legends'].length, 19)
  const o = await order(x, { total: 72504 }); assert.equal(o.s, 201)
  assert.equal((await x.api('POST', `orders/${o.b.inv}/simulate`, { key: 'salah' })).s, 403)
  assert.equal((await x.api('POST', `orders/${o.b.inv}/simulate`, { key: o.b.key })).s, 200); assert.equal(await status(x, o.b.inv), 'process')
  x.s.t += 3000; const v = await x.api('GET', 'orders/' + o.b.inv, null, { 'x-key': o.b.key }); assert.equal(v.b.status, 'done'); assert.equal(v.b.account.uid, '12345678')
  const pub = await x.api('GET', 'orders/' + o.b.inv); assert.equal(pub.b.account.uid, '12***78'); assert.equal(pub.b.full, false); assert.ok(!JSON.stringify(pub.b).includes('12345678'))
})
test('campuran asli dan demo selalu ditutup', async () => {
  for (const env of [{ TRIPAY_API_KEY: '' }, { DIGIFLAZZ_KEY: '' }, { TRIPAY_SANDBOX: '1' }, { DIGIFLAZZ_TEST: '1' }, { STORE_EMAIL: '' }, { SITE_URL: '' }]) {
    const x = await shop(env); assert.equal((await x.api('GET', 'catalog')).b.open, false, JSON.stringify(env)); assert.equal((await order(x)).s, 503)
  }
})
test('live: harga dihitung server, bayar, kirim, voucher', async () => {
  const x = await shop(); assert.equal((await order(x)).s, 409) // sebelum kode supplier diisi nggak bisa dibeli
  await x.live()
  const bad = await order(x, { total: 1 }); assert.equal(bad.s, 409); assert.equal(bad.b.reload, true)
  const o = await order(x); assert.equal(o.s, 201, JSON.stringify(o.b))
  assert.equal(x.s.created.signature, createHmac('sha256', 'pk').update('T1' + o.b.inv + 73254).digest('hex')); assert.equal(x.s.created.method, 'QRIS2'); assert.equal(x.s.created.customer_phone, '081234567890')
  const v = await x.api('GET', 'orders/' + o.b.inv, null, { 'x-key': o.b.key }); assert.equal(v.b.payData.qr, 'QR'); assert.ok(!v.b.payData.steps[0].steps[0].includes('<')); assert.equal(v.b.nick, 'DavinGG')
  assert.equal((await x.api('POST', `orders/${o.b.inv}/simulate`, { key: o.b.key })).s, 403)
  assert.equal((await x.paid(o.b.inv, 73254)).s, 200); assert.equal(await status(x, o.b.inv), 'done')
  assert.equal(x.s.calls.length, 1); const c = x.s.calls[0]; assert.equal(c.customer_no, '123456781234'); assert.equal(c.buyer_sku_code, 'ML240'); assert.equal(c.max_price, 72000); assert.equal(c.testing, undefined)
  assert.equal(c.sign, createHash('md5').update('udk' + c.ref_id).digest('hex'))
  const st = await order(x, { slug: 'steam-wallet', account: {}, lines: [{ id: 'rp-12-000', n: 2 }], total: 29800 + Math.ceil(29800 * .007 + 750) }); assert.equal(st.s, 201, JSON.stringify(st.b)); x.s.topup = () => ({ status: 'Sukses', rc: '00', message: '', sn: 'KODE-RAHASIA', price: 12500 })
  await x.paid(st.b.inv, x.s.created.amount); assert.equal((await x.api('GET', 'orders/' + st.b.inv, null, { 'x-key': st.b.key })).b.codes.length, 2); assert.ok(!JSON.stringify((await x.api('GET', 'orders/' + st.b.inv)).b).includes('RAHASIA'))
})
test('webhook: tanda tangan palsu, dobel, bersamaan, dan nominal kurang', async () => {
  const x = await shop(); await x.live(); const o = await order(x), inv = o.b.inv
  assert.equal((await x.hook({ merchant_ref: inv, reference: 'REF-' + inv, total_amount: 73254, status: 'PAID' }, 'palsu')).s, 401); assert.equal(await status(x, inv), 'wait')
  await Promise.all([x.paid(inv, 73254), x.paid(inv, 73254), x.app.deliver(inv), x.paid(inv, 73254)]); await x.paid(inv, 73254); await x.app.deliver(inv); assert.equal(x.s.calls.length, 1)
  const p = await order(x, { account: { uid: '22345678', zone: '1234' } }); await x.paid(p.b.inv, 1000); assert.equal(await status(x, p.b.inv), 'problem'); assert.equal(x.s.calls.length, 1)
  const r = await order(x, { account: { uid: '32345678', zone: '1234' } }); await x.paid(r.b.inv, 73254, { reference: 'REF-LAIN' }); assert.equal(await status(x, r.b.inv), 'problem'); assert.equal(x.s.calls.length, 1)
})
test('supplier putus: dicek ulang dengan ref sama, nggak pernah kirim baru', async () => {
  const x = await shop(); await x.live(); x.s.topup = () => { throw new Error('timeout') }; const o = await order(x), inv = o.b.inv; await x.paid(inv, 73254)
  assert.equal(await status(x, inv), 'process'); await x.app.recheck(inv); assert.equal(x.s.calls.length, 1) // belum semenit
  x.s.t += 7e4; x.s.topup = () => ({ status: 'Pending', rc: '03', message: '', price: 1 }); await Promise.all([x.app.recheck(inv), x.app.recheck(inv)]); assert.equal(x.s.calls.length, 2)
  assert.equal(x.s.calls[0].ref_id, x.s.calls[1].ref_id); const ref = x.s.calls[0].ref_id
  assert.equal((await x.dfHook({ ref_id: ref, status: 'Sukses', rc: '00', sn: 'A', price: 68000 }, 'palsu')).s, 401); await x.dfHook({ ref_id: ref, status: 'Sukses', rc: '00', sn: 'A', price: 68000 }); assert.equal(await status(x, inv), 'done')
  await x.dfHook({ ref_id: ref, status: 'Gagal', rc: '02', sn: '' }); assert.equal(await status(x, inv), 'done'); await x.dfHook({ ref_id: ref, status: 'Gagal', rc: '74', sn: '' }); assert.equal(await status(x, inv), 'problem')
})
test('gagal kirim: admin kirim ulang, kembalikan, atau selesaikan', async () => {
  const x = await shop(); await x.live(); x.s.topup = () => ({ status: 'Gagal', rc: '44', message: 'Saldo tidak cukup', price: 0 }); const o = await order(x), inv = o.b.inv; await x.paid(inv, 73254); assert.equal(await status(x, inv), 'problem')
  assert.equal((await x.api('GET', 'admin/orders')).s, 401); assert.equal((await x.api('POST', 'admin/login', { password: 'salah-banget' })).s, 401)
  const l = await x.api('POST', 'admin/login', { password: LIVE.ADMIN_PASSWORD }); assert.equal(l.s, 200); assert.match(l.c, /HttpOnly; SameSite=Strict.*Secure/)
  assert.equal((await x.api('POST', `admin/orders/${inv}/retry`, {}, { origin: 'https://jahat.test' })).s, 403)
  x.s.topup = () => ({ status: 'Sukses', rc: '00', message: '', sn: 'B', price: 68000 }); assert.equal((await x.api('POST', `admin/orders/${inv}/retry`, {})).s, 200); assert.equal(await status(x, inv), 'done'); assert.notEqual(x.s.calls[0].ref_id, x.s.calls[1].ref_id)
  assert.equal((await x.api('POST', `admin/orders/${inv}/retry`, {})).s, 409); assert.equal((await x.api('POST', `admin/orders/${inv}/refund`, {})).s, 409)
  const s = await x.api('GET', 'admin/summary'); assert.equal(s.b.hari.omzet, 72000); assert.equal(s.b.hari.modal, 68000); assert.equal(s.b.saldo, 500000)
  const d = await x.api('GET', 'admin/orders/' + inv); assert.equal(d.b.key, undefined); assert.equal(d.b.deliveries.length, 2); assert.ok(!JSON.stringify(s.b).match(/"(pk|dk|ws)"/))
})
test('kedaluwarsa, bayar telat, dan webhook yang nggak nyampe', async () => {
  const x = await shop(); await x.live(); const o = await order(x); x.s.t += 16 * 6e4; await x.app.sweep(); assert.equal(await status(x, o.b.inv), 'expired'); await x.paid(o.b.inv, 73254); assert.equal(await status(x, o.b.inv), 'done')
  const p = await order(x, { account: { uid: '22345678', zone: '1234' } }); x.s.pay = { status: 'PAID', amount: 73254, reference: 'REF-' + p.b.inv }; await x.api('POST', `orders/${p.b.inv}/check`, { key: p.b.key }); assert.equal(await status(x, p.b.inv), 'done')
})
test('aturan jual: rugi, kosong, jam tutup, sekali sehari, ID salah, promo', async () => {
  const x = await shop(); await x.live(); const again = async (it) => { x.s.list = [it]; await x.app.syncPrices(); return (await order(x)).s }
  assert.equal(await again(item('ML240', 72500)), 409); assert.equal(await again(item('ML240', 68000, { seller_product_status: false })), 409); assert.equal(await again(item('ML240', 68000, { unlimited_stock: false, stock: 0 })), 409); assert.equal(await again(item('ML240', 68000, { start_cut_off: '11:30', end_cut_off: '12:30' })), 409) // 12:00 WIB
  x.s.list = [item('ML240', 68000, { multi: false })]; await x.app.syncPrices(); assert.equal((await order(x, { lines: [{ id: '240', n: 2 }] })).s, 400); const o = await order(x); await x.paid(o.b.inv, 73254); assert.equal((await order(x)).s, 409); x.s.t += 864e5; assert.equal((await order(x)).s, 201)
  assert.equal((await order(x, { account: { uid: '99991111', zone: '1234' } })).b.field, 'acc'); assert.equal((await order(x, { account: { uid: "1' or 1=1", zone: '1' } })).s, 400); assert.equal((await order(x, { lines: [{ id: '240', n: -1 }] })).s, 400); assert.equal((await order(x, { pay: 'gopay' })).b.field, 'pay')
  x.s.t += 864e5; const net = 72000 - 3600, total = net + Math.ceil(net * .007 + 750); await x.db.q(`update promos set quota=1 where code='DAVIN5'`); assert.equal((await order(x, { promo: 'davin5', total })).s, 201); assert.equal((await order(x, { promo: 'DAVIN5', total })).b.field, 'promo')
  x.s.t += 864e5; x.s.payDown = true; const f = await order(x); assert.equal(f.s, 502); assert.equal((await x.db.q(`select status from orders order by created desc limit 1`))[0].status, 'cancelled')
})
test('cari invoice butuh 4 angka WhatsApp dan dibatasi', async () => {
  const x = await shop(); await x.live(); const o = await order(x); assert.equal((await x.api('POST', 'orders/find', { inv: o.b.inv, last4: '7890' })).b.key, o.b.key); let s; for (let i = 0; i < 10; i++) s = (await x.api('POST', 'orders/find', { inv: o.b.inv, last4: '000' + i })).s; assert.equal(s, 429)
})
test('admin: produk, margin, promo, setelan divalidasi', async () => {
  const x = await shop(); await x.live(); await x.api('POST', 'admin/login', { password: LIVE.ADMIN_PASSWORD }); const P = (p, b) => x.api('POST', 'admin/' + p, b)
  const base = { slug: 'mobile-legends', id: '240', name: '240', qty: 240, price: 72000, sku: 'ML240', active: true }
  assert.equal((await P('products', { ...base, flash: 80000 })).s, 400); assert.equal((await P('products', { ...base, auto: true, flash: '' })).s, 200); assert.equal((await x.db.q(`select price from products where slug='mobile-legends' and id='240'`))[0].price, 71100) // 68000 x 1,04 + 300 dibulatkan
  await P('settings', { margin: { pct: 10, flat: 0, round: 500 } }); assert.equal((await x.db.q(`select price from products where slug='mobile-legends' and id='240'`))[0].price, 75000)
  assert.equal((await P('settings', { dest: { 'mobile-legends': '{zone}' } })).s, 400); assert.equal((await P('settings', { dest: { 'mobile-legends': '{uid}|{zone}' } })).s, 200); assert.equal((await P('settings', { wa: 'abc' })).s, 400)
  assert.equal((await P('promos', { code: 'HEMAT', flat: 5000, min: 1000 })).s, 400); assert.equal((await P('promos', { code: 'HEMAT', pct: 10, min: 1000 })).s, 200); assert.equal((await P('products', { slug: 'mobile-legends', name: '100', qty: 100, price: 30000 })).s, 200)
  await P('settings', { open: false }); assert.equal((await order(x)).s, 503)
})
test('ulasan: cuma dari pesanan selesai, dicek admin, bintang tetap dihitung', async () => {
  const x = await shop(); await x.live(); const o = await order(x), R = (b, k = o.b.key) => x.api('POST', `orders/${o.b.inv}/review`, { key: k, stars: 2, text: 'Agak lama <b>masuknya</b>', ...b }), list = async (s = '') => (await x.api('GET', 'reviews?slug=' + s)).b
  assert.equal((await R({})).s, 409); await x.paid(o.b.inv, 73254) // belum selesai
  assert.equal((await R({}, 'salah')).s, 403); for (const stars of [0, 6, 2.5, 'x', null]) assert.equal((await R({ stars })).s, 400)
  assert.deepEqual((await Promise.all([R({}), R({})])).map((r) => r.s).sort(), [201, 409]); assert.equal((await R({ stars: 5 })).s, 409)
  let l = await list(); assert.equal(l.n, 1); assert.equal(l.avg, 2); assert.equal(l.list.length, 0) // tulisannya belum dicek
  assert.equal((await x.api('GET', 'admin/reviews')).s, 401); assert.equal((await x.api('POST', 'admin/reviews/' + o.b.inv, { show: true })).s, 401)
  await x.api('POST', 'admin/login', { password: LIVE.ADMIN_PASSWORD }); assert.equal((await x.api('GET', 'admin/summary')).b.ulasan, 1); assert.equal((await x.api('GET', 'admin/reviews?status=new')).b.length, 1)
  await x.api('POST', 'admin/reviews/' + o.b.inv, { show: true }); l = await list('mobile-legends'); assert.equal(l.list[0].name, 'Da***GG'); assert.ok(!JSON.stringify(l).match(/12345678|0812|DV26/)); assert.equal((await list('free-fire')).n, 0)
  await x.api('POST', 'admin/reviews/' + o.b.inv, { show: false }); l = await list(); assert.equal(l.list.length, 0); assert.equal(l.avg, 2); assert.equal((await x.api('POST', 'admin/reviews/NGACO', { show: true })).s, 404)
  await x.db.q(`insert into reviews values('DV-DEMO',true,'free-fire','Pembeli',5,'dari demo','show',1)`); assert.equal((await list()).n, 1) // ulasan demo nggak ikut ke toko asli
  assert.equal((await x.api('GET', 'orders/' + o.b.inv, null, { 'x-key': o.b.key })).b.review.stars, 2); assert.equal((await x.api('GET', 'orders/' + o.b.inv)).b.review, undefined)
})
