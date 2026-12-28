// Pesanan disimpan di server. Browser cuma nyimpen nomor invoice dan kuncinya, plus ID terakhir.
import { api } from './shop.js'
const K = 'davinstore.orders', L = 'davinstore.lastid'
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* penyimpanan penuh atau diblokir */ } }

export const mine = () => read(K, [])
export const keep = (inv, key) => write(K, [{ inv, key }, ...mine().filter((o) => o.inv !== inv)].slice(0, 30))
const keyOf = (inv) => mine().find((o) => o.inv === inv)?.key
export async function createOrder(d) { const o = await api('orders', d); keep(o.inv, o.key); if (Object.keys(d.account).length) write(L, { ...read(L, {}), [d.slug]: d.account }); return o }
export const fetchOrder = (inv) => { const k = keyOf(inv); return api('orders/' + encodeURIComponent(inv), undefined, k ? { 'x-key': k } : {}) }
export const act = (inv, what, d = {}) => api(`orders/${encodeURIComponent(inv)}/${what}`, { ...d, key: keyOf(inv) })
export async function findOrder(inv, last4) { const o = await api('orders/find', { inv, last4 }); keep(o.inv, o.key); return o }
export const lastId = (slug) => read(L, {})[slug]
export const STATUS = { wait: 'Menunggu pembayaran', paid: 'Pembayaran diterima', process: 'Sedang dikirim', done: 'Selesai', problem: 'Ada kendala', refunded: 'Uang dikembalikan', expired: 'Kedaluwarsa', cancelled: 'Dibatalkan' }
