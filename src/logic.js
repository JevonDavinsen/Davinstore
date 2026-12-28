// Hitungan murni tanpa tampilan, dites di test/logic.test.js
export const rp = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID')

// Kombinasi paket termurah yang totalnya >= target
export function cheapest(items, target, priceOf = (p) => p.price) {
  if (!(target > 0) || target > 20000 || !items.length) return null
  const best = new Array(target + 1).fill(null); best[0] = { cost: 0, count: 0, qty: 0, item: null, prev: null }
  // multi === false: paket itu cuma bisa dibeli sekali per pesanan, jadi dihitung mundur supaya nggak kepakai dobel
  for (const p of items) {
    const once = p.multi === false
    for (let i = 1; i <= target; i++) {
      const t = once ? target + 1 - i : i, from = best[Math.max(0, t - p.qty)]; if (!from) continue
      const c = { cost: from.cost + priceOf(p), count: from.count + 1, qty: from.qty + p.qty, item: p, prev: from }, b = best[t]
      if (!b || c.cost < b.cost || (c.cost === b.cost && (c.count < b.count || (c.count === b.count && c.qty > b.qty)))) best[t] = c
    }
  }
  if (!best[target]) return null
  const m = new Map(); let n = best[target]; const { cost, qty } = n
  while (n.item) { m.set(n.item.id, { item: n.item, n: (m.get(n.item.id)?.n || 0) + 1 }); n = n.prev }
  return { cost, qty, lines: [...m.values()].sort((a, b) => b.item.qty - a.item.qty) }
}

export const feeOf = (pay, sub) => Math.ceil(sub * pay.pct + pay.flat)

export function promoOf(promos, code, sub) {
  const c = code.trim().toUpperCase(); if (!c) return { off: 0 }
  const p = promos.find((x) => x.code === c)
  if (!p) return { off: 0, err: 'Kode promo nggak ketemu.' }
  if (sub < p.min) return { off: 0, err: `Minimal belanja ${rp(p.min)} buat pakai kode ini.` }
  return { off: Math.min(p.flat || Math.floor(sub * p.pct), p.max ?? Infinity), code: c }
}

// Berapa menang beruntun yang dibutuhin buat naik ke winrate target
export function winsNeeded(matches, wr, target) {
  if (!(matches > 0) || wr < 0 || wr > 100 || target <= wr || target >= 100) return null
  const wins = matches * wr / 100
  return Math.ceil((target / 100 * matches - wins) / (1 - target / 100) - 1e-9)
}

export const phoneOk = (s) => /^(\+?62|0)8\d{7,11}$/.test(s.replace(/[\s-]/g, ''))

// Semua hari dan jam toko pakai WIB
export const wib = (ms) => { const d = new Date(ms + 7 * 36e5); return { ymd: d.toISOString().slice(0, 10), hm: d.toISOString().slice(11, 16), start: Math.floor((ms + 7 * 36e5) / 864e5) * 864e5 - 7 * 36e5, dow: (d.getUTCDay() + 6) % 7, dom: d.getUTCDate() } }
export const inCut = (cut, ms) => { const [a, b] = (cut || '').split('-'); if (!a || !b || a === b) return false; const t = wib(ms).hm; return a < b ? t >= a && t < b : t >= a || t < b }
export const priceFrom = (cost, m) => Math.ceil((cost * (1 + m.pct / 100) + m.flat) / m.round) * m.round
