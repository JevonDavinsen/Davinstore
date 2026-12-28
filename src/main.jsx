import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/onest'
import './styles.css'
import { BRAND, GAMES, LEGAL, game } from './data.js'
import { loadShop, useShop } from './shop.js'
import { A, GameIcon, Gem, go, Icon, usePath } from './ui.jsx'
import Home from './home.jsx'
import { Order, Topup } from './order.jsx'
import { Reviews } from './reviews.jsx'
import { HEROES } from './mlbb/kartu.jsx'
import { Articles, Calc, Leaderboard, Legal, Missing, Orders } from './pages.jsx'

const Admin = lazy(() => import('./admin.jsx')), Mlbb = lazy(() => import('./mlbb/index.jsx'))

const ALIAS = { 'mobile-legends': 'ml mlbb moba', 'free-fire': 'ff epep', 'pubg-mobile': 'pubgm', 'magic-chess': 'mcgg', 'honor-of-kings': 'hok', 'genshin-impact': 'gi', 'honkai-star-rail': 'hsr', 'zenless-zone-zero': 'zzz', 'wuthering-waves': 'wuwa', 'cod-mobile': 'codm', 'fc-mobile': 'fifa' }
function Search() {
  const [q, setQ] = useState(''), [open, setOpen] = useState(false), [sel, setSel] = useState(0), inp = useRef(null)
  const s = q.trim().toLowerCase(), games = s ? GAMES.filter((g) => `${g.name} ${g.maker} ${ALIAS[g.slug] || ''}`.toLowerCase().includes(s)).slice(0, 6) : GAMES.filter((g) => g.hot)
  const hit = [...games.map((g) => ({ ...g, to: '/topup/' + g.slug })), ...(s.length > 1 ? HEROES.filter(([n]) => n.toLowerCase().includes(s)).slice(0, 4).map(([name, slug, role]) => ({ name, slug: 'hero-' + slug, maker: `Hero ML, ${role}`, icon: `/hero/${slug}.webp`, tone: '#3d3f45', to: '/mlbb/' + slug })) : [])]
  useEffect(() => { const f = (e) => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); inp.current.focus() } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const pick = (g) => { go(g.to); setQ(''); setOpen(false); inp.current.blur() }
  return <div className="srch"><Icon n="search" s={18} /><input ref={inp} role="combobox" aria-expanded={open} aria-controls="hits" aria-activedescendant={open && hit[sel] ? 'hit-' + sel : undefined} aria-label="Cari game, voucher, atau hero ML" placeholder={matchMedia('(max-width:700px)').matches ? 'Cari game' : 'Cari game, voucher, atau hero ML'} value={q} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)}
    onChange={(e) => { setQ(e.target.value); setSel(0); setOpen(true) }} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setSel((v) => Math.min(hit.length - 1, v + 1)) } if (e.key === 'ArrowUp') { e.preventDefault(); setSel((v) => Math.max(0, v - 1)) } if (e.key === 'Enter' && hit[sel]) pick(hit[sel]); if (e.key === 'Escape') inp.current.blur() }} />
    {open && <div className="hits" id="hits" role="listbox">{hit.map((g, i) => <div key={g.slug} id={'hit-' + i} role="option" aria-selected={i === sel} onMouseDown={(e) => { e.preventDefault(); pick(g) }} onMouseEnter={() => setSel(i)}><GameIcon g={g} s={36} /><span><b>{g.name}</b><small>{g.maker}</small></span></div>)}{!hit.length && <p>Nggak ketemu. Coba nama lain, misalnya "ff" atau "genshin".</p>}</div>}</div>
}
const NAV = [['/', 'Topup', 'bag'], ['/transaksi', 'Cek transaksi', 'receipt'], ['/mlbb', 'Hero ML', 'shield'], ['/leaderboard', 'Leaderboard', 'trophy'], ['/kalkulator', 'Kalkulator', 'calc'], ['/artikel', 'Artikel', 'book']]
function Shop() {
  const shop = useShop(), path = usePath(), [, a, b] = path.split('/'), cur = ['topup', ''].includes(a) ? '/' : a === 'pesanan' ? '/transaksi' : '/' + a
  const page = !a ? <Home /> : a === 'topup' && game(b) ? <Topup key={b + location.search} slug={b} /> : a === 'pesanan' && b ? <Order key={b} inv={b} /> : a === 'transaksi' ? <Orders /> : a === 'leaderboard' ? <Leaderboard /> : a === 'kalkulator' ? <Calc /> : a === 'artikel' ? <Articles slug={b} /> : a === 'mlbb' ? <Suspense fallback={<p className="hint" role="status">Ngambil data hero...</p>}><Mlbb page={b} missing={<Missing />} /></Suspense> : a === 'ulasan' ? <Reviews /> : a === 'info' ? <Legal slug={b} /> : <Missing />
  return <>{shop.mode === 'test' && <p className="demo-bar">Versi demo. Pesanan di sini cuma simulasi, jangan kirim uang.</p>}<header><div className="wrap top"><A to="/" className="logo" aria-label={BRAND.name + ', beranda'}><Gem />{BRAND.name}</A><Search /></div>
    <nav className={'nav' + (a === 'topup' ? ' hide-m' : '')} aria-label="Menu utama"><div className="wrap">{NAV.map(([to, t, i]) => <A key={to} to={to} aria-current={cur === to ? 'page' : undefined}><Icon n={i} /><span className="l-pc">{t}</span><span className="l-hp">{t.replace('Cek t', 'T').replace('Leaderboard', 'Ranking')}</span></A>)}</div></nav></header>
    {!shop.open && <p className="shut" role="status">Toko lagi tutup sebentar. Kamu masih bisa lihat harga dan cek pesanan.</p>}
    <main className="wrap">{page}</main>
    <footer><div className="wrap"><div className="f-top"><div className="f-me"><span className="logo"><Gem s={20} />{BRAND.name}</span><p>Top up game dan voucher tanpa daftar akun. Ketik jumlah yang kamu butuhin, kita cariin gabungan paket termurah.</p></div>
      {[['Top up', GAMES.filter((g) => g.hot).map((g) => ['/topup/' + g.slug, g.name])], ['Menu', [...NAV.map(([to, t]) => [to, to === '/' ? 'Beranda' : t]), ['/ulasan', 'Ulasan pembeli']]], ['Bantuan', [...LEGAL.map((l) => ['/info/' + l.slug, l.title]), ['/artikel/pesanan-belum-masuk', 'Pesanan belum masuk'], ['/artikel/ciri-penipuan-topup', 'Waspada penipuan']]]].map(([h, l]) => <nav key={h} aria-label={h}><h3>{h}</h3>{l.map(([to, t]) => <A key={to} to={to}>{t}</A>)}{h === 'Bantuan' && shop.wa && <a href={'https://wa.me/' + shop.wa} target="_blank" rel="noreferrer">Chat CS</a>}</nav>)}</div>
      <p className="f-end">{shop.mode === 'test' && 'Versi demo. Harga cuma contoh dan belum ada transaksi asli. '}Nama dan ikon game milik penerbitnya masing-masing, dan {BRAND.name} nggak berafiliasi dengan mereka.</p></div></footer>
    {shop.wa && <a className="wa" href={'https://wa.me/' + shop.wa} target="_blank" rel="noreferrer">Chat CS</a>}</>
}
function App() {
  const admin = usePath().split('/')[1] === 'admin', [st, set] = useState('load'), load = () => { set('load'); loadShop().then(() => set('ok'), (e) => set(e.message)) }
  useEffect(() => { if (!admin) load() }, [admin])
  if (admin) return <Suspense fallback={null}><Admin /></Suspense>
  if (st === 'ok') return <Shop />
  return <main className="wrap boot">{st === 'load' ? <span className="logo"><Gem />{BRAND.name}</span> : <div className="empty"><h1>Toko belum kebuka</h1><p>{st}</p><button className="btn" onClick={load}>Coba lagi</button></div>}</main>
}
createRoot(document.getElementById('root')).render(<App />)
