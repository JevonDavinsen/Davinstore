import { useEffect, useState } from 'react'
import { ARTICLES, GAMES, LEGAL, game, priceOf, label } from './data.js'
import { api, useShop } from './shop.js'
import { cheapest, rp, winsNeeded } from './logic.js'
import { fetchOrder, findOrder, mine, STATUS } from './orders.js'
import { A, GameIcon, go, useTitle } from './ui.jsx'

export function Orders() {
  useTitle('Cek transaksi')
  const [q, setQ] = useState(() => new URLSearchParams(location.search).get('inv') || ''), [l4, setL4] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [list, setList] = useState(null)
  useEffect(() => { Promise.all(mine().slice(0, 15).map((o) => fetchOrder(o.inv).catch(() => null))).then((r) => setList(r.filter(Boolean))) }, [])
  const find = async (e) => { e.preventDefault(); if (!q.trim() || l4.length !== 4) return setErr('Isi nomor invoice dan 4 angka terakhir WhatsApp kamu.'); setBusy(true); try { go('/pesanan/' + (await findOrder(q.trim(), l4)).inv) } catch (x) { setErr(x.message); setBusy(false) } }
  return <div className="pg"><h1>Cek transaksi</h1><p className="lead">Masukkan nomor invoice dan 4 angka terakhir nomor WhatsApp yang dipakai waktu pesan.</p>
    <form className="find" onSubmit={find}><label>Nomor invoice<input placeholder="DV261224-ABC123" value={q} onChange={(e) => { setQ(e.target.value.toUpperCase()); setErr('') }} /></label><label>4 angka WhatsApp<input inputMode="numeric" placeholder="7890" value={l4} onChange={(e) => { setL4(e.target.value.replace(/\D/g, '').slice(0, 4)); setErr('') }} /></label><button className="btn" disabled={busy}>Cari</button></form>
    {err && <p className="err" role="alert">{err}</p>}
    <h2>Pesanan dari browser ini</h2>
    {!list ? <p className="hint" role="status">Ngambil pesanan...</p> : list.length ? <div className="olist">{list.map((o) => { const g = game(o.slug); return <A key={o.inv} to={'/pesanan/' + o.inv}><GameIcon g={g} s={44} /><span><b>{o.lines.map((l) => (l.n > 1 ? `${l.n} x ` : '') + l.name).join(' + ')}</b><small>{g.name}, {o.inv}</small></span><span className="olist-r"><b>{rp(o.total)}</b><small className={'tag ' + o.status}>{STATUS[o.status]}</small></span></A> })}</div>
      : <p className="hint">Belum ada pesanan. Mulai dari <A to="/">pilih game</A>.</p>}</div>
}

const PERIOD = [['hari', 'Hari ini'], ['minggu', 'Minggu ini'], ['bulan', 'Bulan ini']]
export function Leaderboard() {
  useTitle('Leaderboard')
  const [t, set] = useState('hari'), [d, setD] = useState(null), [err, setErr] = useState('')
  useEffect(() => { api('leaderboard').then(setD, (e) => setErr(e.message)) }, [])
  const top = d?.[t] || []
  return <div className="pg"><h1>Leaderboard</h1><p className="lead">Pembeli dengan total belanja terbanyak. Namanya disamarkan.{d?.test && ' Sekarang isinya dari pesanan mode demo.'}</p>
    <div className="tabs" role="group" aria-label="Periode">{PERIOD.map(([k, n]) => <button key={k} aria-pressed={k === t} onClick={() => set(k)}>{n}</button>)}</div>
    {err ? <p className="err" role="alert">{err}</p> : !d ? <p className="hint" role="status">Ngambil data...</p> : top.length ? <ol className="lead-l">{top.map((x, i) => <li key={i}><i>{i + 1}</i><span><b>{x.name}</b><span className="meter"><span style={{ width: (x.total / top[0].total) * 100 + '%' }} /></span></span><b>{rp(x.total)}</b></li>)}</ol>
      : <p className="hint">Belum ada pesanan selesai di periode ini. Posisi pertama masih kosong.</p>}</div>
}

export function Calc() {
  useTitle('Kalkulator')
  const [m, setM] = useState('400'), [w, setW] = useState('52'), [t, setT] = useState('60'), [slug, setS] = useState('mobile-legends'), [b, setB] = useState('100000')
  const num = (f) => (e) => f(e.target.value.replace(',', '.').replace(/[^\d.]/g, '').slice(0, 9))
  useShop(); const r = winsNeeded(+m, +w, +t), g = game(slug), it = g.items.filter((p) => p.ok)
  let best = null; if (+b > 0) { let lo = 0, hi = 20000; while (lo < hi) { const mid = Math.ceil((lo + hi) / 2), c = cheapest(it, mid, (p) => priceOf(slug, p)); c && c.cost <= +b ? (lo = mid) : (hi = mid - 1) } best = lo ? cheapest(it, lo, (p) => priceOf(slug, p)) : null }
  return <div className="pg"><h1>Kalkulator</h1><div className="two calc"><section className="box"><h2>Winrate</h2><p className="hint">Hitung berapa kali harus menang beruntun buat sampai target.</p>
    <div className="flds c1"><label>Total match<input inputMode="numeric" value={m} onChange={num(setM)} /></label><label>Winrate sekarang (%)<input inputMode="decimal" value={w} onChange={num(setW)} /></label><label>Target winrate (%)<input inputMode="decimal" value={t} onChange={num(setT)} /></label></div>
    <div className="res" role="status">{r ? <><b>{r.toLocaleString('id-ID')} menang</b> beruntun tanpa kalah</> : 'Isi target di atas winrate sekarang dan di bawah 100%.'}</div></section>
    <section className="box"><h2>Budget</h2><p className="hint">Punya uang segini, dapat paling banyak berapa? Belum termasuk biaya bayar.</p>
      <div className="flds c1"><label>Game<select value={slug} onChange={(e) => setS(e.target.value)}>{GAMES.filter((x) => x.combo).map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</select></label><label>Budget (Rp)<input inputMode="numeric" value={b} onChange={num(setB)} /></label></div>
      <div className="res" role="status">{best ? <><b>{best.qty.toLocaleString('id-ID')} {g.unit}</b> seharga {rp(best.cost)}<br />{best.lines.map((l) => (l.n > 1 ? `${l.n} x ` : '') + label(g, l.item)).join(' + ')}</> : 'Budgetnya belum cukup buat paket terkecil.'}</div>
      {best && <A className="btn" to={`/topup/${slug}?butuh=${best.qty}`}>Beli {g.name}</A>}</section></div></div>
}

const ArtCard = ({ a }) => <A className="ac" to={'/artikel/' + a.slug}><img src={`/artikel-img/${a.slug}.webp`} alt="" width="1200" height="750" loading="lazy" /><span><b>{a.title}</b><small>{a.mins} menit baca</small></span></A>
export function Articles({ slug }) {
  const a = ARTICLES.find((x) => x.slug === slug); useTitle(a ? a.title : 'Artikel')
  if (slug && !a) return <Missing />
  return a ? <article className="pg read"><A to="/artikel">Semua artikel</A><h1>{a.title}</h1><p className="rd-m">{a.mins} menit baca</p><img className="rd-i" src={`/artikel-img/${a.slug}.webp`} alt="" width="1200" height="750" />{a.body.map((p) => <p key={p}>{p}</p>)}
    <h2>Baca juga</h2><div className="arts sm">{ARTICLES.filter((x) => x.slug !== a.slug).slice(0, 3).map((x) => <ArtCard key={x.slug} a={x} />)}</div></article>
    : <div className="pg"><h1>Artikel</h1><p className="lead">Panduan singkat biar top up aman dan nggak salah kirim.</p><div className="arts">{ARTICLES.map((x) => <ArtCard key={x.slug} a={x} />)}</div></div>
}
export const Missing = () => { useTitle('Halaman nggak ada'); return <div className="empty"><h1>Halaman ini nggak ada</h1><p>Link-nya mungkin salah ketik.</p><A className="btn" to="/">Ke beranda</A></div> }

export function Legal({ slug }) { const a = LEGAL.find((x) => x.slug === slug); useTitle(a ? a.title : 'Halaman nggak ada'); return a ? <article className="pg read"><h1>{a.title}</h1>{a.body.map((p) => <p key={p}>{p}</p>)}</article> : <Missing /> }
