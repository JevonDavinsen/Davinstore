// Bagian kecil yang dipakai beranda juga, jadi data lengkap hero nggak ikut kemuat di sana.
import R from './ringkas.json'
import { A } from '../ui.jsx'

export const HEROES = R.heroes // [nama, slug, role]
export const Hero = ({ slug, name, sub, tag, st }) => <A className="hero" to={'/mlbb/' + slug}><img src={`/hero/${slug}.webp`} alt="" width="240" height="390" loading="lazy" />{tag && <em className={st}>{tag}</em>}<span><b>{name}</b><small>{sub}</small></span></A>
export const HomeMlbb = () => <section className="sec"><div className="sec-h"><h2>Buat pemain Mobile Legends</h2><A className="more" to="/mlbb">Lihat {HEROES.length} hero</A></div>
  <div className="h-ml"><div><small>Patch {R.version}</small><h3>{R.headline}</h3><p>{R.summary}</p><A className="btn" to="/mlbb/patch">Baca perubahannya</A></div>
    <div className="h-row">{R.picks.map((x) => <Hero key={x.slug} slug={x.slug} name={x.hero} sub={HEROES.find((h) => h[1] === x.slug)[2]} />)}</div></div></section>
