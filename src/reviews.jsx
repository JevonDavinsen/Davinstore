import { useEffect, useState } from 'react'
import { GAMES, game } from './data.js'
import { act } from './orders.js'
import { api } from './shop.js'
import { A, GameIcon, useTitle } from './ui.jsx'

const STAR = 'M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.100 6.500L12 17.400l-5.800 3.100 1.100-6.500L2.600 9.400l6.500-.9L12 2.600Z'
const Star = ({ on, s }) => <svg className={on ? 'on' : ''} width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><path d={STAR} /></svg>
export const Stars = ({ n, s = 17 }) => <span className="stars" role="img" aria-label={`${n} dari 5 bintang`}>{[false, true].map((on) => <span key={on} style={on ? { width: `${n * 20}%` } : undefined}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} s={s} on={on} />)}</span>)}</span>
const tgl = (t) => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' })
const koma = (n) => n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

function useReviews(slug = '') {
  const [d, set] = useState(null), [err, setErr] = useState('')
  useEffect(() => { let on = true; set(null); setErr(''); api('reviews?slug=' + slug).then((x) => on && set(x), (e) => on && setErr(e.message)); return () => { on = false } }, [slug])
  return [d, err]
}
const Rate = ({ d }) => <p className="rate"><b>{koma(d.avg)}</b><Stars n={d.avg} s={20} /><span>dari {d.n.toLocaleString('id-ID')} pesanan yang diulas</span></p>
const Card = ({ r, icon }) => <li className="rev"><Stars n={r.stars} /><p>{r.text}</p><div>{icon && <GameIcon g={game(r.slug)} s={32} />}<span><b>{r.name}</b><small>{icon && game(r.slug).name + ', '}{tgl(r.at)}</small></span></div></li>

// Beranda dan halaman game: nggak tampil sama sekali kalau belum ada ulasan.
export function HomeReviews() {
  const [d] = useReviews()
  return d?.n > 0 && <section className="sec"><div className="sec-h"><h2>Kata pembeli</h2><A className="more" to="/ulasan">Lihat semua</A></div><Rate d={d} />{d.test && <p className="hint">Ini dari pesanan demo, bukan pembeli asli.</p>}{d.list.length > 0 && <ul className="revs">{d.list.slice(0, 3).map((r, i) => <Card key={i} r={r} icon />)}</ul>}</section>
}
export function GameReviews({ slug }) {
  const [d] = useReviews(slug)
  return d?.n > 0 && <section className="g-rev"><h2>Ulasan pembeli</h2><Rate d={d} />{d.test && <p className="hint">Ini dari pesanan demo, bukan pembeli asli.</p>}{d.list.length > 0 && <ul className="revs r2">{d.list.slice(0, 4).map((r, i) => <Card key={i} r={r} />)}</ul>}</section>
}
export function Reviews() {
  useTitle('Ulasan pembeli')
  const [slug, setS] = useState(''), [d, err] = useReviews(slug)
  return <div className="pg"><h1>Ulasan pembeli</h1><p className="lead">Cuma pembeli yang pesanannya selesai yang bisa nulis. Tulisannya dicek dulu sebelum tampil, tapi semua bintang tetap dihitung.{d?.test && ' Sekarang isinya dari pesanan demo, bukan pembeli asli.'}</p>
    <label className="r-pick">Game<select value={slug} onChange={(e) => setS(e.target.value)}><option value="">Semua game</option>{GAMES.map((g) => <option key={g.slug} value={g.slug}>{g.name}</option>)}</select></label>
    {err ? <p className="err" role="alert">{err}</p> : !d ? <p className="hint" role="status">Ngambil ulasan...</p> : <>{d.n > 0 && <Rate d={d} />}{d.list.length ? <ul className="revs">{d.list.map((r, i) => <Card key={i} r={r} icon />)}</ul> : <p className="hint">Belum ada ulasan yang tampil{slug && ` buat ${game(slug).name}`}. Kalau pesanan kamu udah selesai, tulis dari halaman pesanannya.</p>}</>}</div>
}

const KATA = ['', 'Jelek', 'Kurang', 'Lumayan', 'Bagus', 'Mantap']
export function ReviewForm({ o, done }) {
  const [n, setN] = useState(0), [t, setT] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), r = o.review
  if (r) return <div className="payb"><h2>Ulasan kamu</h2><Stars n={r.stars} s={22} />{r.text && <p className="r-mine">{r.text}</p>}<p className="hint">{!r.text ? 'Makasih, bintangnya udah masuk.' : r.status === 'new' ? 'Makasih! Bintangnya udah masuk, tulisannya tampil setelah dicek admin.' : r.status === 'show' ? 'Makasih! Ulasannya udah tampil di toko.' : 'Bintangnya tetap dihitung, tapi tulisannya nggak ditampilkan.'}</p></div>
  const kirim = async (e) => { e.preventDefault(); if (!n) return setErr('Pilih bintangnya dulu.'); setBusy(true); setErr(''); try { await act(o.inv, 'review', { stars: n, text: t }); await done() } catch (x) { setErr(x.message) } setBusy(false) }
  return <form className="payb" onSubmit={kirim}><h2>Gimana top upnya?</h2>
    <fieldset className="pick"><legend className="sr">Bintang</legend>{[1, 2, 3, 4, 5].map((i) => <label key={i}><input type="radio" name="bintang" className="sr" checked={n === i} onChange={() => { setN(i); setErr('') }} aria-label={`${i} bintang, ${KATA[i]}`} /><Star on={i <= n} s={36} /></label>)}<b aria-hidden="true">{KATA[n]}</b></fieldset>
    <label className="r-text">Cerita singkat (opsional)<textarea rows="3" maxLength={300} placeholder="Contoh: masuknya cepat, harganya pas" value={t} onChange={(e) => setT(e.target.value)} /></label>
    <p className="hint">Nama kamu disamarkan. Jangan tulis nomor HP, User ID, atau kode voucher.</p>{err && <p className="err" role="alert">{err}</p>}<button className="btn" disabled={busy}>{busy ? 'Ngirim...' : 'Kirim ulasan'}</button></form>
}
