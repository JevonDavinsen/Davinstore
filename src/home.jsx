import { useEffect, useRef, useState } from 'react'
import { GAMES, ARTICLES, FAQ, label } from './data.js'
import { flashList, payGroups, useShop } from './shop.js'
import { rp } from './logic.js'
import { A, go, GameIcon, Icon, useNow, useTitle } from './ui.jsx'
import { HomeReviews } from './reviews.jsx'
import { HomeMlbb } from './mlbb/kartu.jsx'

const ALL = [
  { img: '/banner-1.webp', ink: '#2a1c04', game: ['Mobile Legends', '/icons/mobile-legends.webp'], h: 'Butuh berapa diamond ML?', p: 'Ketik jumlahnya, kita cariin kombinasi paket termurah.', finder: true },
  { img: '/banner-2.webp', ink: '#fff3e6', h: 'Weekly Pass lagi diskon', flash: 'weekly-diamond-pass', p: 'Potongan harga selama flash sale Mobile Legends.', to: '/topup/mobile-legends?item=weekly-diamond-pass', cta: 'Ambil Weekly Pass' },
  { img: '/banner-3.webp', ink: '#f1fbf5', h: 'Scan, bayar, langsung main', p: 'QRIS bisa dari bank atau e-wallet mana aja, tanpa daftar akun.', to: '/topup/free-fire', cta: 'Top up Free Fire' },
]
function Carousel() {
  const SLIDES = ALL.filter((s) => !s.flash || flashList().some((f) => f.p.id === s.flash))
  const [i, set] = useState(0), [hold, setHold] = useState(false), [q, setQ] = useState(''), x = useRef(0)
  const n = SLIDES.length, move = (d) => set((v) => (v + d + n) % n)
  useEffect(() => { if (hold || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const t = setTimeout(() => move(1), 7000); return () => clearTimeout(t) }, [i, hold])
  return <section className="car" aria-label="Promo" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}
    onTouchStart={(e) => { x.current = e.touches[0].clientX }} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - x.current; if (Math.abs(d) > 45) move(d < 0 ? 1 : -1) }}>
    {SLIDES.map((s, k) => <div key={s.img} className={'slide' + (k === i ? ' on' : '')} inert={k !== i} style={{ color: s.ink }}>
      <img src={s.img} alt="" fetchPriority={k ? 'low' : 'high'} />
      <div className="slide-t">{s.game && <span className="slide-g"><img src={s.game[1]} alt="" />{s.game[0]}</span>}<h2>{s.h}</h2><p>{s.p}</p>
        {s.finder ? <form className="finder" onSubmit={(e) => { e.preventDefault(); go('/topup/mobile-legends' + (q ? `?butuh=${q}` : '')) }}>
          <input inputMode="numeric" aria-label="Jumlah diamond Mobile Legends" placeholder="Contoh 250" value={q} onChange={(e) => setQ(e.target.value.replace(/\D/g, '').slice(0, 5))} /><button>Cari termurah</button></form>
          : <A className="btn dark" to={s.to}>{s.cta}</A>}
      </div></div>)}
    <button className="arr l" aria-label="Banner sebelumnya" onClick={() => move(-1)}><Icon n="left" /></button>
    <button className="arr r" aria-label="Banner berikutnya" onClick={() => move(1)}><Icon n="right" /></button>
    <div className="dots">{SLIDES.map((s, k) => <button key={k} aria-label={`Banner ${k + 1}`} aria-current={k === i} onClick={() => set(k)} />)}</div>
  </section>
}
function Countdown({ end }) {
  const now = useNow(), s = Math.max(0, Math.floor((end - now) / 1000))
  if (s > 86400) return <span className="hint till">Sampai {new Date(end).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', timeZone: 'Asia/Jakarta' })}</span>
  return <span className="count" role="timer" aria-label="Sisa waktu flash sale">{[s / 3600, (s / 60) % 60, s % 60].map((v, i) => <b key={i}>{String(Math.floor(v)).padStart(2, '0')}</b>)}</span>
}
export const GameCard = ({ g }) => <A className="gc" to={`/topup/${g.slug}`} style={{ '--tone': g.tone }}><GameIcon g={g} s={64} /><span><b>{g.name}</b><small>{g.maker}</small></span></A>
const STEPS = [['Pilih game dan isi ID', 'Nggak perlu daftar akun atau kasih password.'], ['Pilih nominal', 'Ketik jumlah yang kamu mau, nanti dicariin gabungan paket termurah.'], ['Bayar dan pantau', 'Pesanan jalan otomatis setelah lunas. Statusnya kelihatan di halaman pesanan.']]
const TOOLS = [['/kalkulator', 'calc', 'Kalkulator winrate', 'Hitung butuh menang berapa kali buat sampai target.'], ['/kalkulator', 'bag', 'Hitung budget', 'Isi uangnya, lihat dapat paling banyak berapa.'], ['/transaksi', 'receipt', 'Cek transaksi', 'Cari pesanan pakai nomor invoice.'], ['/leaderboard', 'trophy', 'Leaderboard', 'Lihat pembeli teratas hari ini, minggu ini, dan bulan ini.']]
const TABS = [['semua', 'Semua'], ['game', 'Game'], ['voucher', 'Voucher'], ['hiburan', 'Hiburan']]
export default function Home() {
  useTitle()
  const [tab, setTab] = useState('semua'), shop = useShop(), flash = flashList()
  const list = GAMES.filter((g) => tab === 'semua' || g.cat === tab)
  return <>
    <h1 className="sr">Top up game</h1>
    <Carousel />
    {flash.length > 0 && <section className="sec"><div className="sec-h"><h2>Flash sale</h2>{shop.flashUntil && <Countdown end={shop.flashUntil} />}</div>
      <div className="flash">{flash.map(({ g, p }) => <A key={g.slug + p.id} className="fc" to={`/topup/${g.slug}?item=${p.id}`}><GameIcon g={g} s={44} /><span className="fc-n"><b>{label(g, p)}</b><small>{g.name}</small></span>
        <span className="fc-p"><b>{rp(p.flash)}</b><s>{rp(p.price)}</s></span><em>-{Math.round((1 - p.flash / p.price) * 100)}%</em></A>)}</div></section>}
    <section className="sec"><h2>Populer sekarang</h2><div className="grid3">{GAMES.filter((g) => g.hot).map((g) => <GameCard key={g.slug} g={g} />)}</div></section>
    <section className="sec"><div className="sec-h"><h2>Semua produk</h2><div className="tabs" role="group" aria-label="Kategori">{TABS.map(([k, t]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{t}</button>)}</div></div>
      <div className="tiles">{list.map((g) => <A key={g.slug} className="tile" to={`/topup/${g.slug}`}><GameIcon g={g} s={132} /><b>{g.name}</b></A>)}</div></section>
    <HomeMlbb />
    <section className="sec"><h2>Top up dalam 3 langkah</h2><ol className="how3">{STEPS.map(([t, d], i) => <li key={t}><i>{i + 1}</i><b>{t}</b><p>{d}</p></li>)}</ol></section>
    <HomeReviews />
    <section className="sec"><h2>Bisa bayar pakai</h2><dl className="payl">{payGroups().map((x) => <div key={x.group}><dt>{x.group}</dt><dd>{x.list.map((p) => <span key={p.id}>{p.name}</span>)}</dd></div>)}</dl></section>
    <section className="sec"><h2>Alat buat pemain</h2><div className="tools">{TOOLS.map(([to, i, t, d]) => <A key={t} to={to}><Icon n={i} s={26} /><b>{t}</b><small>{d}</small></A>)}</div></section>
    <section className="sec warn"><div><h2>Kita nggak pernah minta password atau OTP</h2><p>Kalau ada yang minta atas nama Davinstore, atau nyuruh pasang APK dari link, itu penipuan.</p></div><A className="btn dark" to="/artikel/ciri-penipuan-topup">Kenali cirinya</A></section>
    <section className="sec two" id="tanya"><div><h2>Sering ditanya</h2>{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      <div><h2>Artikel</h2>{ARTICLES.slice(0, 5).map((a) => <A key={a.slug} className="art pic" to={`/artikel/${a.slug}`}><img src={`/artikel-img/${a.slug}.webp`} alt="" width="96" height="60" loading="lazy" /><span><b>{a.title}</b><small>{a.mins} menit baca</small></span></A>)}{ARTICLES.length > 5 && <A className="more" to="/artikel">Lihat semua artikel</A>}</div></section>
  </>
}
