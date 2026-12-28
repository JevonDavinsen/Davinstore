import test from 'node:test'
import assert from 'node:assert/strict'
import { cheapest, winsNeeded, promoOf, phoneOk, feeOf, inCut, priceFrom, wib } from '../src/logic.js'
import { GAMES, FLASH, PROMOS, products, priceOf, game } from '../src/data.js'

const brute = (items, t) => { let b = Infinity; const go = (i, q, c) => { if (c >= b) return; if (q >= t) { b = c; return } if (i < 0) return; go(i, q + items[i].qty, c + items[i].price); go(i - 1, q, c) }; go(items.length - 1, 0, 0); return b }
test('kombinasi termurah sama dengan brute force', () => {
  for (const slug of ['mobile-legends', 'free-fire']) { const it = game(slug).items.slice(0, 7)
    for (const t of [1, 5, 13, 47, 86, 100, 172, 250]) { const r = cheapest(it, t); assert.equal(r.cost, brute(it, t), slug + t); assert.ok(r.qty >= t); assert.equal(r.lines.reduce((a, l) => a + l.n * l.item.price, 0), r.cost); assert.equal(r.lines.reduce((a, l) => a + l.n * l.item.qty, 0), r.qty) } }
})
test('target nggak valid', () => { for (const t of [0, -1, NaN, 20001]) assert.equal(cheapest(game('mobile-legends').items, t), null) })
test('winrate', () => { assert.equal(winsNeeded(100, 50, 60), 25); assert.equal(winsNeeded(100, 60, 50), null); assert.equal(winsNeeded(100, 50, 100), null) })
test('promo', () => { assert.equal(promoOf(PROMOS, 'davin5', 100000).off, 5000); assert.equal(promoOf(PROMOS, 'DAVIN5', 900000).off, 10000); assert.ok(promoOf(PROMOS, 'DAVIN5', 1000).err); assert.ok(promoOf(PROMOS, 'xx', 1000).err) })
test('nomor WA dan biaya', () => { assert.ok(phoneOk('0812-3456-7890')); assert.ok(phoneOk('+6281234567890')); assert.ok(!phoneOk('12345')); assert.equal(feeOf({ pct: .007, flat: 0 }, 50000), 350) })
test('data produk rapi', () => {
  assert.equal(new Set(GAMES.map((g) => g.slug)).size, GAMES.length)
  for (const g of GAMES) { const p = products(g); assert.ok(p.length); assert.equal(new Set(p.map((x) => x.id)).size, p.length, g.slug) }
  for (const f of FLASH) { const p = products(game(f.slug)).find((x) => x.id === f.id); assert.ok(p, f.id); assert.ok(f.price < p.price); assert.equal(priceOf(f.slug, { ...p, flash: f.price }), f.price) }
})

test('paket sekali beli nggak dipakai dobel', () => {
  const it = [{ id: 'a', qty: 100, price: 100, multi: false }, { id: 'b', qty: 50, price: 90 }]
  assert.deepEqual(cheapest(it, 200).lines.map((l) => [l.item.id, l.n]), [['a', 1], ['b', 2]]); assert.equal(cheapest([it[0]], 200), null)
})
test('jam tutup dan harga otomatis', () => {
  const t = Date.parse('2026-12-24T17:00:00Z') // 00:00 WIB
  assert.equal(inCut('23:45-00:15', t), true); assert.equal(inCut('00:15-23:45', t), false); assert.equal(inCut('00:00-00:00', t), false); assert.equal(wib(t).ymd, '2026-12-25'); assert.equal(priceFrom(68000, { pct: 4, flat: 300, round: 100 }), 71100)
})
