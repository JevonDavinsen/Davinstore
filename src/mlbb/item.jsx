// Build item bergambar + dialog resep. Datanya dari ambil-mlbb.mjs.
import { useEffect, useRef, useState } from 'react'
import items from './items.json'

const key = (n) => n.replace(/\s*\(.*\)/, ''), gold = (v) => (v ? v.toLocaleString('id-ID') + ' gold' : '')
const dipakai = (n) => Object.keys(items).filter((k) => items[k][6].includes(n))
const Img = ({ n, s = 48 }) => <img src={`/item/${items[n][0]}.webp`} alt="" width={s} height={s} loading="lazy" />
const Node = ({ n, go, root }) => <li><button type="button" disabled={root} onClick={() => go(n)}><Img n={n} /><span><b>{n}</b><small>{gold(items[n][4])}</small></span></button>
  {items[n][6].length > 0 && <ul>{items[n][6].map((c, k) => <Node key={k} n={c} go={go} />)}</ul>}</li>

function Resep({ trail, setTrail }) {
  const ref = useRef(null), n = trail.at(-1), [, cat, komp, desc, price, up, from, stats] = items[n], used = dipakai(n), go = (x) => setTrail([...trail, x])
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); d.scrollTop = 0 }, [n])
  return <dialog ref={ref} className="rs" aria-labelledby="rs-t" onClose={() => setTrail([])} onClick={(e) => e.target === ref.current && ref.current.close()}><div className="dlg">
    <div className="rs-bar">{trail.length > 1 ? <button type="button" onClick={() => setTrail(trail.slice(0, -1))}>Kembali ke {trail.at(-2)}</button> : <span />}<button type="button" onClick={() => ref.current.close()}>Tutup</button></div>
    <div className="rs-h"><Img n={n} s={72} /><div><h2 id="rs-t">{n}</h2><p>{cat}{komp ? ', komponen' : ''}{price > 0 && <>, <b>{gold(price)}</b></>}</p></div></div>
    <p>{desc}</p>{stats.length > 0 && <ul className="rs-s">{stats.map((s) => <li key={s}>{s}</li>)}</ul>}
    <h3>Cara bikin</h3>{from.length ? <><p>Beli semua pecahannya{up > 0 && `, lalu tambah ${gold(up)} buat menggabungkan`}.</p><ul className="rs-t"><Node n={n} go={go} root /></ul></> : <p>{cat === 'Jungling' || cat === 'Roaming' ? 'Efek ini dipasang ke sepatu, jadi nggak punya resep.' : price ? 'Item dasar, langsung dibeli tanpa pecahan.' : 'Nggak punya resep.'}</p>}
    {used.length > 0 && <><h3>Dipakai buat bikin</h3><div className="rs-u">{used.map((u) => <button type="button" key={u} onClick={() => go(u)}><Img n={u} /><span><b>{u}</b></span></button>)}</div></>}
  </div></dialog>
}
export function Build({ list }) {
  const [trail, setTrail] = useState([])
  return <><ol className="m-build pic">{list.map(([t, d], k) => <li key={k}><button type="button" onClick={() => setTrail([key(t)])}><Img n={key(t)} s={52} /><span><b>{t}</b>{d && <small>{d}</small>}</span></button></li>)}</ol>
    {trail.length > 0 && <Resep trail={trail} setTrail={setTrail} />}</>
}
