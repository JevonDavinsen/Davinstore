// Data toko dari server: harga, stok, cara bayar, promo, setelan.
import { useSyncExternalStore } from 'react'
import { GAMES } from './data.js'

export class ApiError extends Error { constructor(m, d, status) { super(m); Object.assign(this, d, { status }) } }
export async function api(path, body, headers = {}) {
  let r; try { r = await fetch('/api/' + path, body === undefined ? { headers } : { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }) } catch { throw new ApiError('Internetnya putus. Cek koneksi, lalu coba lagi.', {}, 0) }
  const d = await r.json().catch(() => null); if (!r.ok || !d) throw new ApiError(d?.error || 'Server lagi gangguan. Coba lagi sebentar.', d, r.status)
  return d
}
export let SHOP = null
let v = 0; const subs = new Set()
export async function loadShop() {
  const c = await api('catalog'); SHOP = c
  for (const g of GAMES) { const p = c.products[g.slug] || []; g.passes = p.filter((x) => !x.qty); g.items = p.filter((x) => x.qty); g.nick = c.nick.includes(g.slug) }
  v++; subs.forEach((f) => f())
}
export const useShop = () => { useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => v); return SHOP }
export const flashList = () => (SHOP.flashUntil && SHOP.flashUntil < Date.now() ? [] : GAMES.flatMap((g) => [...g.passes, ...g.items].filter((p) => p.flash && p.ok).map((p) => ({ g, p }))).slice(0, 10))
export const payGroups = () => { const m = new Map(); for (const p of SHOP.pays) m.set(p.group, [...(m.get(p.group) || []), p]); return [...m].map(([group, list]) => ({ group, list })) }
