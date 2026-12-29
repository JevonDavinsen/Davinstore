// Bagian Hero ML. Datanya dibikin oleh ambil-mlbb.mjs dari web MLBB, jangan diedit di sini.
import { useState } from 'react'
import { heroes, patch, cup } from './data.json'
import { game, priceOf, label } from '../data.js'
import { cheapest, rp } from '../logic.js'
import { useShop } from '../shop.js'
import { A, Icon, useTitle } from '../ui.jsx'
import { Hero } from './kartu.jsx'
import { Build } from './item.jsx'

const ROLES = ['Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support'], LANES = ['EXP', 'Jungle', 'Mid', 'Gold', 'Roam']
const ST = { baru: 'Baru', buff: 'Buff', nerf: 'Nerf' }
const by = Object.fromEntries(heroes.map((h) => [h.slug, h]))

// Kotak beli diamond: harga termurahnya langsung kelihatan di sini
function Diamond({ title, sub }) {
  useShop(); const g = game('mobile-legends'), [q, setQ] = useState('')
  const c = +q > 0 && +q <= 20000 ? cheapest(g.items.filter((p) => p.ok), +q, (p) => priceOf(g.slug, p)) : null
  return <div className="dm"><div className="dm-h"><img src={g.icon} alt="" width="44" height="44" /><div><h2>{title}</h2><p>{sub}</p></div></div>
    <label><span className="sr">Jumlah diamond</span><input inputMode="numeric" placeholder="Contoh 250" value={q} onChange={(e) => setQ(e.target.value.replace(/\D/g, '').slice(0, 5))} /></label>
    <p className="dm-r" aria-live="polite">{c ? <><b>{rp(c.cost)}</b> buat {c.qty.toLocaleString('id-ID')} diamond<small>{c.lines.map((l) => (l.n > 1 ? `${l.n} x ` : '') + label(g, l.item)).join(' + ')}</small></> : +q > 20000 ? 'Maksimal 20.000 sekali hitung.' : 'Ketik jumlahnya, kita cariin gabungan paket termurah.'}</p>
    <A className="btn dark" to={'/topup/mobile-legends' + (c ? `?butuh=${q}` : '')}>{c ? 'Beli sekarang' : 'Lihat semua paket'}</A></div>
}
const Tabs = ({ cur }) => <nav className="m-tabs" aria-label="Bagian Hero ML">{[['', 'Semua hero'], ['patch', 'Patch ' + patch.version], ['turnamen', 'Turnamen']].map(([k, t]) => <A key={k} to={'/mlbb' + (k && '/' + k)} aria-current={cur === k ? 'page' : undefined}>{t}</A>)}</nav>
const Fan = () => <p className="hint m-src">Panduan buatan fans, nggak berafiliasi dengan Moonton. Gambar dan nama hero milik Moonton.</p>

function All() {
  useTitle('Hero Mobile Legends')
  const [q, setQ] = useState(''), [role, setR] = useState(''), [lane, setL] = useState(''), s = q.trim().toLowerCase()
  const list = heroes.filter((h) => (!s || h.name.toLowerCase().includes(s)) && (!role || h.roles.includes(role)) && (!lane || h.lanes.includes(lane)))
  return <div className="pg"><h1>Hero Mobile Legends</h1><p className="lead">Build, emblem, spell, dan lane buat {heroes.length} hero.</p><Tabs cur="" />
    <A className="m-patch" to="/mlbb/patch"><div><small>Patch {patch.version}, {patch.date}</small><h2>{patch.headline}</h2><p>{patch.summary}</p><b>Baca perubahannya</b></div><span className="fan">{patch.picks.map((x) => <img key={x.slug} src={`/hero/${x.slug}.webp`} alt="" width="240" height="390" />)}</span></A>
    <div className="m-bar"><input type="search" aria-label="Cari hero" placeholder="Cari hero" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="tabs" role="group" aria-label="Role">{['', ...ROLES].map((r) => <button key={r} aria-pressed={role === r} onClick={() => setR(r)}>{r || 'Semua'}</button>)}</div>
      <select aria-label="Lane" value={lane} onChange={(e) => setL(e.target.value)}><option value="">Semua lane</option>{LANES.map((l) => <option key={l} value={l}>{l}</option>)}</select></div>
    {list.length ? <div className="heroes">{list.map((h) => <Hero key={h.slug} slug={h.slug} name={h.name} sub={h.roles.join(' / ')} tag={ST[h.st]} st={h.st} />)}</div> : <p className="hint">Nggak ada hero yang cocok. Coba role atau lane lain.</p>}
    <section className="sec m-buy"><Diamond title="Mau top up diamond ML?" sub="Cukup User ID dan server, tanpa daftar akun." /></section><Fan /></div>
}

// Klik nama skin: gambarnya ganti, judul kotak diamond ikut ganti
function Skins({ h, at, pick }) {
  const [bad, setBad] = useState(''), i = Math.max(0, at), [name, tier, img] = h.skins[i], ok = img && bad !== img, wiki = 'https://mobile-legends.fandom.com/wiki/' + encodeURIComponent(h.name.replace(/ /g, '_'))
  const any = h.skins.some((s) => s[2]), n = h.skins.length, move = (d) => pick((i + d + n) % n)
  return <section className="step"><div className="step-b"><h2>{n} skin</h2>
    {(any || at >= 0) && <figure className="sk" aria-live="polite">{ok ? <img key={img} src={`/skin/${h.slug}/${img}.avif`} alt={`Skin ${name}`} onError={() => setBad(img)} /> : <div className="sk-no"><img src={`/hero/${h.slug}.webp`} alt="" /><p>Gambar skin ini belum ada di sini.<a href={wiki} target="_blank" rel="noreferrer">Lihat di Mobile Legends Wiki</a></p></div>}
      <figcaption><span><b>{name}</b>{tier && <small>{tier}</small>}</span>{n > 1 && <span className="sk-n"><button type="button" aria-label="Skin sebelumnya" onClick={() => move(-1)}><Icon n="left" /></button><button type="button" aria-label="Skin berikutnya" onClick={() => move(1)}><Icon n="right" /></button></span>}</figcaption></figure>}
    <div className="m-skin" role="group" aria-label="Pilih skin">{h.skins.map(([t, r, g], k) => <button type="button" key={t} className={any && !g ? 'no' : undefined} aria-pressed={(any || at >= 0) && k === i} onClick={() => pick(k)}>{t}{r && <small>{r}</small>}</button>)}</div>
    <p className="hint">Daftar dari <a href="https://mobile-legends.fandom.com" target="_blank" rel="noreferrer">Mobile Legends Wiki</a> (CC BY-SA). Harga dan ketersediaannya cek di dalam game.</p></div></section>
}
const sl = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const ikon = (n, set) => 'emblem/' + (set ? (n === 'Common' ? 'basic-common-emblem' : `custom-${sl(n)}-emblem`) : sl(n) + (n === 'Inspire' || n === 'Weapon Master' ? '-talent' : ''))
const Ikon = ({ f, t, n }) => <li><img src={`/${f}.webp`} alt="" width="48" height="48" loading="lazy" /><span><small>{t}</small><b>{n}</b></span></li>
function Detail({ h }) {
  const [at, setAt] = useState(-1), [no, setNo] = useState(false), big = !no && h.skins[0]?.[2]
  useTitle(`Build ${h.name}`)
  const i = heroes.indexOf(h), n = heroes.length, near = [heroes[(i + n - 1) % n], heroes[(i + 1) % n]]
  return <div className="pg"><A to="/mlbb">Semua hero</A>
    <div className={'mh' + (big ? ' hd' : '')}>{big ? <img className="mh-bg" src={`/skin/${h.slug}/${big}.avif`} alt="" onError={() => setNo(true)} /> : <img className="gh-bg" src={`/hero/${h.slug}.webp`} alt="" />}<img className="mh-p" src={`/hero/${h.slug}.webp`} alt={h.name} width="240" height="390" />
      <div><h1>{h.name}</h1><p>{h.roles.join(' / ')}</p><dl><div><dt>Lane</dt><dd>{h.lanes.join(', ')}</dd></div><div><dt>Kesulitan</dt><dd>{h.diff} dari 10</dd></div><div><dt>Battle spell</dt><dd>{h.spell.join(' atau ')}</dd></div></dl><A className="btn mh-b" to="/topup/mobile-legends">Top up diamond</A></div></div>
    <div className="ord"><div>
      {h.note && <section className={'m-note ' + h.st}><b>{{ buff: 'Di-buff', nerf: 'Di-nerf' }[h.st] || 'Diubah'} di patch {patch.version}</b><p>{h.note}</p></section>}
      <section className="step"><div className="step-b"><h2>Build item</h2><Build list={h.build} />
        <p className="hint">Klik item buat lihat cara bikinnya. {h.src ? <>{h.n ? `Dirangkum dari ${h.n} build komunitas` : 'Data build buat hero ini masih sedikit, dari build komunitas'}{h.n > 0 && h.n < 5 && ' (sampelnya masih sedikit)'} di <a href={h.src} target="_blank" rel="noreferrer">mlbb.io</a>.</> : 'Perkiraan dari tipe heronya, belum ada build khusus.'}</p></div></section>
      <section className="step"><div className="step-b"><h2>Emblem dan talent</h2><ul className="m-emb pic"><Ikon f={ikon(h.emblem.set, 1)} t="Emblem" n={h.emblem.set} />{['t1', 't2', 't3'].map((t, k) => <Ikon key={t} f={ikon(h.emblem[t])} t={`Talent ${k + 1}`} n={h.emblem[t]} />)}</ul></div></section>
      <section className="step"><div className="step-b"><h2>Battle spell</h2><ul className="m-emb pic">{h.spell.map((s, k) => <Ikon key={s} f={'spell/' + sl(s)} t={k ? 'Alternatif' : 'Utama'} n={s} />)}</ul></div></section>
      <section className="step"><div className="step-b"><h2>Cara main</h2><p>{h.tips}</p></div></section>
      {h.skins.length > 0 && <Skins h={h} at={at} pick={setAt} />}
    </div><aside className="m-side"><Diamond title={`Mau skin ${at > 0 ? h.skins[at][0] : h.name}?`} sub="Top up diamond dulu di sini." /></aside></div>
    <nav className="m-near" aria-label="Hero lain">{near.map((x, k) => <A key={x.slug} to={'/mlbb/' + x.slug}><img src={`/hero/${x.slug}.webp`} alt="" width="48" height="48" /><span><small>{k ? 'Berikutnya' : 'Sebelumnya'}</small><b>{x.name}</b></span></A>)}</nav><Fan /></div>
}

const Baris = ({ l }) => <ul className="m-list">{l.map((x) => <li key={x.slug}><A to={'/mlbb/' + x.slug}><img src={`/hero/${x.slug}.webp`} alt="" width="52" height="52" loading="lazy" /><span><b>{x.hero}</b><span>{x.note}</span></span></A></li>)}</ul>
function Patch() {
  useTitle('Patch ' + patch.version); const [k, setK] = useState('buffs'), G = [['buffs', 'Buff'], ['nerfs', 'Nerf'], ['fixes', 'Penyesuaian']]
  return <div className="pg"><h1>{patch.headline}</h1><p className="lead">{patch.summary}</p><Tabs cur="patch" />
    <h2>Hero yang layak dicoba</h2><Baris l={patch.picks} /><p className="hint">Pilihan kita dari catatan patch, bukan data resmi.</p>
    <h2>Perubahan hero</h2><div className="tabs" role="group" aria-label="Jenis perubahan">{G.map(([a, t]) => <button key={a} aria-pressed={k === a} onClick={() => setK(a)}>{t} ({patch[a].length})</button>)}</div><Baris l={patch[k]} />
    {patch.system && <><h2>Perubahan sistem</h2><p className="m-text">{patch.system}</p></>}{patch.event && <><h2>{patch.event.title}</h2><p className="m-text">{patch.event.note}</p></>}
    <p className="hint m-src">Diperbarui {patch.updated}. Sumber: {patch.sources.map(([t, u], i) => <span key={u}>{i > 0 && ', '}<a href={u} target="_blank" rel="noreferrer">{t}</a></span>)}.</p><Fan /></div>
}
function Cup() {
  useTitle('Turnamen Mobile Legends')
  return <div className="pg"><h1>Turnamen Mobile Legends</h1><p className="lead">Jadwal terdekat dan juara terakhir.</p><Tabs cur="turnamen" />
    <h2>Berikutnya</h2><div className="m-cup">{cup.next.map((x) => <article key={x.name}><h3>{x.name}</h3><p><b>{x.date.replace(/ · /g, ', ')}</b></p><p>{x.place !== 'TBA' && x.place}{x.prize !== 'TBA' && `, hadiah ${x.prize}`}</p><p className="hint">{x.note}</p><a href={x.link} target="_blank" rel="noreferrer">Info lengkap</a></article>)}</div>
    <h2>Juara terakhir</h2><ul className="m-past">{cup.past.map((x) => <li key={x.name}><span><b>{x.name}</b><small>{x.date.replace(/ · /g, ', ')}</small></span><span><b>{x.champion}</b>{x.runnerUp && <small>{/lolos/.test(x.runnerUp) ? x.runnerUp : 'Runner-up ' + x.runnerUp}</small>}</span></li>)}</ul>
    <p className="hint m-src">Diperbarui {patch.updated}, dari Liquipedia dan situs resmi. TBA artinya belum diumumkan.</p><Fan /></div>
}
export default function Mlbb({ page, missing }) { return !page ? <All /> : page === 'patch' ? <Patch /> : page === 'turnamen' ? <Cup /> : by[page] ? <Detail key={page} h={by[page]} /> : missing }
