import { useCallback, useEffect, useMemo, useState } from 'react'
import './admin.css'
import { BRAND, GAMES, game } from './data.js'
import { priceFrom, rp } from './logic.js'
import { STATUS } from './orders.js'
import { Stars } from './reviews.jsx'
import { api } from './shop.js'
import { A, GameIcon, Gem, go, usePath, useTitle } from './ui.jsx'

const get = (p) => api('admin/' + p), post = (p, b = {}) => api('admin/' + p, b)
const jam = (t) => (t ? new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '-')
const isi = (o) => o.lines.map((l) => (l.n > 1 ? `${l.n} x ` : '') + l.name).join(' + ')
function useGet(path) {
  const [d, set] = useState(null), [err, setErr] = useState('')
  const load = useCallback(() => get(path).then((x) => { set(x); setErr('') }, (e) => { setErr(e.message); if (e.status === 401) window.dispatchEvent(new Event('keluar')) }), [path])
  useEffect(() => { load() }, [load]); return [d, load, err]
}
// Tombol yang nunggu server, lalu nampilin hasilnya
function useRun() {
  const [busy, setBusy] = useState(''), [msg, setMsg] = useState(null)
  const run = async (k, f, ok) => { setBusy(k); setMsg(null); try { const r = await f(); setMsg({ ok: true, t: typeof ok === 'function' ? ok(r) : ok }); return true } catch (e) { setMsg({ t: e.message }); return false } finally { setBusy('') } }
  return { busy, run, note: msg && <p className={msg.ok ? 'okk' : 'err'} role="status">{msg.t}</p> }
}
const Load = ({ err }) => <p className={err ? 'err' : 'hint'} role="status">{err || 'Ngambil data...'}</p>
const Tag = ({ s }) => <span className={'tag ' + s}>{STATUS[s]}</span>

function Login({ done }) {
  const [p, setP] = useState(''), { busy, run, note } = useRun()
  return <main className="wrap login"><form className="box" onSubmit={async (e) => { e.preventDefault(); if (await run('x', () => post('login', { password: p }), 'Masuk.')) done() }}><span className="logo"><Gem />{BRAND.name}</span><h1>Masuk admin</h1>
    <label>Password<input type="password" autoComplete="current-password" autoFocus value={p} onChange={(e) => setP(e.target.value)} /></label>{note}<button className="btn big" disabled={!!busy || !p}>Masuk</button></form></main>
}

const HAL = { demo: 'Belum disambungkan', sandbox: 'Uji coba', test: 'Uji coba', live: 'Asli' }
function Ringkasan() {
  const [d, load, err] = useGet('summary'), { busy, run, note } = useRun()
  if (!d) return <Load err={err} />
  const m = d.mode, Uang = ({ t, x }) => <section className="box"><h2>{t}</h2><p className="big">{rp(x.omzet)}</p><div className="row"><span>Pesanan selesai</span><b>{x.n}</b></div><div className="row"><span>Modal</span><b>{rp(x.modal)}</b></div><div className="row"><span>Untung kotor</span><b>{x.tanpa ? 'Belum lengkap' : rp(x.omzet - x.modal)}</b></div>{x.tanpa > 0 && <p className="hint">{x.tanpa} pesanan belum ada data modalnya.</p>}</section>
  return <><h1>Ringkasan</h1>
    {d.masalah > 0 && <A className="alarm" to="/admin/pesanan?status=problem"><b>{d.masalah} pesanan kena kendala</b><span>Pembelinya udah bayar. Kirim ulang atau kembalikan uangnya.</span></A>}
    {d.ulasan > 0 && <A className="note n-link" to="/admin/ulasan">{d.ulasan} ulasan nunggu dicek</A>}
    {m.todo.map((t) => <p className="alarm" key={t}><b>Toko ditutup otomatis</b><span>{t}</span></p>)}
    {!m.live && m.ready && <p className="note">Toko masih mode demo. Angka di bawah dari pesanan percobaan.</p>}
    <div className="ad2"><Uang t="Hari ini" x={d.hari} /><Uang t="Bulan ini" x={d.bulan} /></div>
    <section className="box"><h2>Sambungan</h2>
      <div className="row"><span>Pembayaran (Tripay)</span><b>{HAL[m.pay]}</b></div><div className="row"><span>Supplier (Digiflazz)</span><b>{HAL[m.sup]}</b></div>
      {m.sup !== 'demo' && <div className="row"><span>Saldo Digiflazz</span><b>{d.saldo == null ? d.saldoErr || '-' : rp(d.saldo)}</b></div>}
      {m.sup !== 'demo' && !m.hook && <p className="hint">DIGIFLAZZ_WEBHOOK_SECRET belum diisi. Kiriman tetap dicek ulang tiap menit, cuma statusnya lebih lambat berubah.</p>}
      <div className="row"><span>Cek nickname (Apigames)</span><b>{m.nick ? 'Aktif' : 'Belum disambungkan'}</b></div><div className="row"><span>Database</span><b>{m.db === 'server' ? 'Server Postgres' : 'Lokal di folder data'}</b></div>
      <div className="row"><span>Produk yang nggak bisa dibeli</span><b>{d.produk.blok} dari {d.produk.total}</b></div><div className="row"><span>Lagi diproses</span><b>{d.proses}</b></div>
      <div className="acts"><button className="btn ghost" disabled={!!busy || m.sup === 'demo'} onClick={() => run('p', () => post('sync/prices'), (r) => `${r.n} harga diperbarui.`).then(load)}>Ambil harga supplier</button><button className="btn ghost" disabled={!!busy || m.pay === 'demo'} onClick={() => run('c', () => post('sync/pays'), (r) => `${r.n} cara bayar aktif.`).then(load)}>Ambil biaya Tripay</button></div>{note}
      {m.sup !== 'demo' && <p className="hint">Harga terakhir diambil {jam(d.syncedAt)}.</p>}</section></>
}

function Pesanan() {
  const [st, setSt] = useState(() => new URLSearchParams(location.search).get('status') || ''), [q, setQ] = useState(''), [cari, setCari] = useState('')
  useEffect(() => { const t = setTimeout(() => setCari(q), 350); return () => clearTimeout(t) }, [q])
  const [d, , err] = useGet(`orders?status=${st}&q=${encodeURIComponent(cari)}`)
  return <><h1>Pesanan</h1><div className="bar2"><input aria-label="Cari pesanan" placeholder="Invoice, WhatsApp, atau User ID" value={q} onChange={(e) => setQ(e.target.value)} /><select aria-label="Status" value={st} onChange={(e) => setSt(e.target.value)}><option value="">Semua status</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
    {!d ? <Load err={err} /> : !d.length ? <p className="hint">Nggak ada pesanan yang cocok.</p> : <div className="olist">{d.map((o) => <A key={o.inv} to={'/admin/pesanan/' + o.inv}><GameIcon g={game(o.slug)} s={40} /><span><b>{isi(o)}</b><small>{Object.values(o.account).join(' / ') || o.wa}{o.nick && `, ${o.nick}`}</small><small>{o.inv}, {jam(o.created)}</small></span><span className="olist-r"><b>{rp(o.total)}</b><Tag s={o.status} /></span></A>)}</div>}</>
}

const KIRIM = { queued: 'Antre', sending: 'Lagi dikirim', pending: 'Diproses supplier', success: 'Sukses', failed: 'Gagal', replaced: 'Diganti kiriman baru' }
function Detail({ inv }) {
  const [o, load, err] = useGet('orders/' + inv), { busy, run, note } = useRun(), [mode, setMode] = useState(''), [txt, setTxt] = useState('')
  const jalan = o && ['wait', 'paid', 'process'].includes(o.status)
  useEffect(() => { if (!jalan) return; const t = setInterval(() => { if (!document.hidden) load() }, 4000); return () => clearInterval(t) }, [jalan, load])
  if (!o) return <><A to="/admin/pesanan">Semua pesanan</A><Load err={err} /></>
  const g = game(o.slug), aksi = (k, b, ok) => run(k, () => post(`orders/${inv}/${k}`, b), ok).then((y) => { if (y) { setMode(''); setTxt('') } setTimeout(load, 600); load() })
  const wa = '62' + o.wa.slice(1), bayar = !!o.deliveries.length
  return <><A to="/admin/pesanan">Semua pesanan</A><div className="inv"><h1>{o.inv}</h1><Tag s={o.status} />{o.test && <small>Percobaan</small>}</div>
    {o.status === 'problem' && <section className="box alarm-b"><h2>Pesanan ini butuh keputusan kamu</h2><p>{o.note || o.deliveries.find((d) => d.status === 'failed')?.message || 'Pengirimannya gagal.'}</p>
      {mode ? <form onSubmit={(e) => { e.preventDefault(); aksi(mode, { note: txt }, mode === 'refund' ? 'Ditandai dikembalikan.' : 'Pesanan diselesaikan.') }}><label>{mode === 'refund' ? 'Catatan pengembalian, misalnya "transfer DANA 24 Des"' : g.voucher ? 'Kode voucher yang kamu kirim (pembeli bakal lihat ini)' : 'Catatan kirim manual'}<input autoFocus value={txt} onChange={(e) => setTxt(e.target.value)} /></label>
        {mode === 'refund' && <p className="hint">Ini cuma mencatat. Uangnya tetap harus kamu transfer sendiri ke pembeli.</p>}
        <div className="acts"><button className="btn" disabled={!!busy || !txt.trim()}>{mode === 'refund' ? 'Uangnya udah aku kembalikan' : 'Tandai selesai'}</button><button type="button" className="btn ghost" onClick={() => setMode('')}>Batal</button></div></form>
        : <div className="acts">{bayar && <button className="btn" disabled={!!busy} onClick={() => aksi('retry', {}, 'Lagi dikirim ulang.')}>Kirim ulang</button>}<button className="btn ghost" onClick={() => setMode('refund')}>Kembalikan uang</button>{bayar && <button className="btn ghost" onClick={() => setMode('manual')}>Udah aku kirim manual</button>}</div>}</section>}
    {note}
    <div className="ad2"><section className="box"><h2>Pesanan</h2>{g.fields.map((f) => <div className="row" key={f.key}><span>{f.label}</span><b>{o.account[f.key]}</b></div>)}{o.nick && <div className="row"><span>Nickname</span><b>{o.nick}</b></div>}{o.lines.map((l) => <div className="row" key={l.id}><span>{l.n > 1 ? `${l.n} x ` : ''}{l.name}</span><span>{rp(l.n * l.price)}</span></div>)}{o.off > 0 && <div className="row"><span>Promo {o.promo}</span><span>-{rp(o.off)}</span></div>}<div className="row"><span>Biaya {o.pay}</span><span>{rp(o.fee)}</span></div><div className="row tot"><span>Total</span><b>{rp(o.total)}</b></div></section>
      <section className="box"><h2>Pembeli dan waktu</h2><div className="row"><span>WhatsApp</span><a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">{o.wa}</a></div><div className="row"><span>Dibuat</span><span>{jam(o.created)}</span></div><div className="row"><span>Dibayar</span><span>{jam(o.paid)}</span></div><div className="row"><span>Selesai</span><span>{jam(o.done)}</span></div>{o.pay_ref && <div className="row"><span>Referensi Tripay</span><span>{o.pay_ref}</span></div>}{o.note && <p className="hint">{o.note}</p>}
        {['wait', 'expired', 'paid', 'process'].includes(o.status) && <div className="acts"><button className="btn ghost" disabled={!!busy} onClick={() => aksi('check', {}, 'Status dicek.')}>Cek status sekarang</button></div>}</section></div>
    {bayar && <section className="box"><h2>Kiriman ke supplier</h2><div className="tbl"><table><thead><tr><th>Barang</th><th>Tujuan</th><th>Status</th><th>SN atau kode</th><th>Modal</th></tr></thead><tbody>{o.deliveries.map((d) => <tr key={d.ref}><td>{d.name}<small>{d.ref}</small></td><td>{d.dest}</td><td>{KIRIM[d.status]}<small>{d.message}{d.rc && ` (${d.rc})`}</small></td><td>{d.sn || '-'}</td><td>{d.cost ? rp(d.cost) : '-'}</td></tr>)}</tbody></table></div></section>}</>
}

const BRAND_DF = { 'cod-mobile': 'CALL OF DUTY', 'fc-mobile': 'FC MOBILE', 'magic-chess': 'MAGIC CHESS', 'google-play': 'GOOGLE PLAY', 'steam-wallet': 'STEAM' }
// Tebakan kode supplier: nama game harus cocok dan jumlahnya persis sama. Admin tetap harus ngecek sebelum disimpan.
function tebak(p, sup) { const b = BRAND_DF[p.slug] || game(p.slug).name.toUpperCase(), n = p.qty || +p.name.replace(/\D/g, ''); if (!n) return null
  const h = sup.filter((x) => `${x[2]} ${x[1]}`.toUpperCase().includes(b) && (x[1].replace(/(\d)\.(?=\d{3})/g, '$1').match(/\d+/g) || []).includes(String(n)) && !/\+|bonus|pass|weekly|member/i.test(x[1])); return h.sort((a, z) => a[3] - z[3])[0] || null }
function Baris({ p, sup, margin, saved }) {
  const awal = { name: p.name, qty: p.qty, price: p.price, flash: p.flash ?? '', sku: p.sku, auto: p.auto, active: p.active }, [f, setF] = useState(awal), { busy, run, note } = useRun()
  const beda = JSON.stringify(f) !== JSON.stringify(awal), S = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : ['price', 'flash', 'qty'].includes(k) ? e.target.value.replace(/\D/g, '') : e.target.value })
  const hit = sup.find((x) => x[0] === f.sku), modal = hit?.[3] ?? (f.sku === p.sku ? p.cost : null), jual = f.auto && modal ? priceFrom(modal, margin) : +f.price, t = !f.sku && sup.length ? tebak(p, sup) : null
  return <tr className={p.block ? 'blok' : ''}><td><b>{p.qty ? `${p.qty.toLocaleString('id-ID')} ${game(p.slug).unit}` : p.name}</b><small className={p.block ? 'bad' : ''}>{p.block || 'Dijual'}</small></td>
    <td><input aria-label="Harga jual" inputMode="numeric" value={f.auto && modal ? jual : f.price} disabled={f.auto && !!modal} onChange={S('price')} /></td><td><input aria-label="Harga flash sale" inputMode="numeric" placeholder="-" value={f.flash} onChange={S('flash')} /></td>
    <td><input aria-label="Kode supplier" list="sku" placeholder="-" value={f.sku} onChange={S('sku')} />{hit && <small>{hit[1]}</small>}{t && <button type="button" className="saran" onClick={() => setF({ ...f, sku: t[0] })}>Mungkin {t[0]}: {t[1]}, {rp(t[3])}</button>}</td>
    <td className="num">{modal ? rp(modal) : '-'}{modal > 0 && <small className={jual < modal ? 'bad' : ''}>untung {rp(jual - modal)}</small>}</td>
    <td><label className="cek"><input type="checkbox" checked={f.auto} onChange={S('auto')} />Ikut modal</label><label className="cek"><input type="checkbox" checked={f.active} onChange={S('active')} />Tampil</label></td>
    <td>{beda && <button className="btn" disabled={!!busy} onClick={() => run('s', () => post('products', { ...f, slug: p.slug, id: p.id, price: +f.price, qty: +f.qty }), 'Tersimpan.').then((y) => y && saved())}>Simpan</button>}{note}</td></tr>
}
function Harga() {
  const [d, load, err] = useGet('products'), [slug, setS] = useState('mobile-legends'), [add, setAdd] = useState(null), { busy, run, note } = useRun()
  const items = useMemo(() => d?.items.filter((p) => p.slug === slug) || [], [d, slug])
  if (!d) return <><h1>Harga</h1><Load err={err} /></>
  return <><h1>Harga</h1><div className="bar2"><select aria-label="Game" value={slug} onChange={(e) => { setS(e.target.value); setAdd(null) }}>{GAMES.map((g) => <option key={g.slug} value={g.slug}>{g.name}</option>)}</select><button className="btn ghost" onClick={() => setAdd({ name: '', qty: '', price: '' })}>Tambah nominal</button></div>
    {add && <form className="box" onSubmit={(e) => { e.preventDefault(); run('a', () => post('products', { slug, name: add.qty || add.name, qty: +add.qty || 0, price: +add.price }), 'Nominal ditambah.').then((y) => { if (y) { setAdd(null); load() } }) }}><h2>Nominal baru</h2><div className="flds"><label>Jumlah {game(slug).unit} (kosongkan kalau pass)<input inputMode="numeric" value={add.qty} onChange={(e) => setAdd({ ...add, qty: e.target.value.replace(/\D/g, '') })} /></label><label>Nama pass atau voucher<input disabled={!!add.qty} value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} /></label><label>Harga jual (Rp)<input inputMode="numeric" value={add.price} onChange={(e) => setAdd({ ...add, price: e.target.value.replace(/\D/g, '') })} /></label></div><div className="acts"><button className="btn" disabled={!!busy}>Tambah</button><button type="button" className="btn ghost" onClick={() => setAdd(null)}>Batal</button></div></form>}
    {note}{!d.supplier.length && <p className="note">Kode supplier dan modal muncul setelah Digiflazz disambungkan dan harganya diambil di Ringkasan.</p>}
    <datalist id="sku">{d.supplier.slice(0, 4000).map((x) => <option key={x[0]} value={x[0]}>{x[1]}, {rp(x[3])}</option>)}</datalist>
    <div className="tbl"><table className="harga"><thead><tr><th>Nominal</th><th>Harga jual</th><th>Flash sale</th><th>Kode supplier</th><th>Modal</th><th>Pilihan</th><th /></tr></thead><tbody>{items.map((p) => <Baris key={p.id + JSON.stringify(p)} p={p} sup={d.supplier} margin={d.margin} saved={load} />)}</tbody></table></div></>
}

const KOSONG = { code: '', text: '', min: 20000, pct: 5, flat: 0, max: 10000, quota: '', once: true, active: true }
function Promo() {
  const [d, load, err] = useGet('promos'), [f, setF] = useState(null), { busy, run, note } = useRun()
  const N = (k, t) => <label>{t}<input inputMode="numeric" value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/[^\d.]/g, '') })} /></label>
  if (!d) return <><h1>Promo</h1><Load err={err} /></>
  return <><div className="inv"><h1>Promo</h1><button className="btn" onClick={() => setF({ ...KOSONG, baru: true })}>Kode baru</button></div>{note}
    {f && <form className="box" onSubmit={(e) => { e.preventDefault(); run('s', () => post('promos', f), 'Promo tersimpan.').then((y) => { if (y) { setF(null); load() } }) }}><h2>{f.baru ? 'Kode baru' : f.code}</h2><div className="flds">{f.baru && <label>Kode<input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} /></label>}<label>Tulisan di halaman order<input value={f.text} placeholder="Diskon 5%, maksimal Rp 10.000" onChange={(e) => setF({ ...f, text: e.target.value })} /></label>{N('pct', 'Diskon (%)')}{N('flat', 'Atau potongan tetap (Rp)')}{N('max', 'Maksimal diskon (Rp)')}{N('min', 'Minimal belanja (Rp)')}{N('quota', 'Kuota (kosong: tanpa batas)')}</div>
      <label className="cek"><input type="checkbox" checked={f.once} onChange={(e) => setF({ ...f, once: e.target.checked })} />Sekali pakai per nomor WhatsApp</label><label className="cek"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />Aktif</label><div className="acts"><button className="btn" disabled={!!busy}>Simpan</button><button type="button" className="btn ghost" onClick={() => setF(null)}>Batal</button></div></form>}
    <div className="olist">{d.map((p) => <button key={p.code} className="prow" onClick={() => setF({ ...p, pct: +(p.pct * 100).toFixed(2) })}><span><b>{p.code}</b><small>{p.text || 'Tanpa tulisan'}</small></span><span className="olist-r"><b>{p.used} dipakai{p.quota ? ` dari ${p.quota}` : ''}</b><small>{p.active ? 'Aktif' : 'Mati'}</small></span></button>)}</div></>
}

const CEK = { new: 'Belum dicek', show: 'Tampil', hide: 'Disembunyikan' }
function Ulasan() {
  const [st, setSt] = useState(''), [d, load, err] = useGet('reviews?status=' + st), { busy, run, note } = useRun()
  const set = (r, show) => run(r.inv, () => post('reviews/' + r.inv, { show }), show ? 'Ulasannya tampil di toko.' : 'Tulisannya disembunyikan.').then(load)
  return <><h1>Ulasan</h1><p className="lead">Sembunyikan yang isinya kasar, spam, atau data pribadi. Bintangnya tetap dihitung walau tulisannya disembunyikan.</p>
    <div className="bar2"><select aria-label="Status ulasan" value={st} onChange={(e) => setSt(e.target.value)}><option value="">Semua ulasan</option>{Object.entries(CEK).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>{note}
    {!d ? <Load err={err} /> : !d.length ? <p className="hint">Belum ada ulasan di sini.</p> : <div className="ulist">{d.map((r) => <div className="urow" key={r.inv}><div><Stars n={r.stars} /><p>{r.text || <span className="hint">Cuma bintang, tanpa tulisan</span>}</p><small>{r.name}, {game(r.slug)?.name}, {jam(r.created)}, <A to={'/admin/pesanan/' + r.inv}>{r.inv}</A></small></div>
      <div className="u-act"><b className={'tag ' + (r.status === 'new' ? 'wait' : r.status === 'show' ? 'done' : 'expired')}>{CEK[r.status]}</b>{r.text && r.status !== 'show' && <button className="btn" disabled={!!busy} onClick={() => set(r, true)}>Tampilkan</button>}{r.text && r.status !== 'hide' && <button className="btn ghost" disabled={!!busy} onClick={() => set(r, false)}>Sembunyikan</button>}</div></div>)}</div>}</>
}

const lokal = (t) => (t ? new Date(t + 7 * 36e5).toISOString().slice(0, 16) : '')
function Setelan() {
  const [d, load, err] = useGet('settings'), [f, setF] = useState(null), { busy, run, note } = useRun()
  useEffect(() => { if (d) setF({ open: d.open, wa: d.wa ? '0' + d.wa.slice(2) : '', flash: lokal(d.flashUntil), margin: d.margin, pays: d.pays.map((p) => ({ ...p, pct: +(p.pct * 100).toFixed(3) })), dest: d.dest }) }, [d])
  if (!f) return <><h1>Setelan</h1><Load err={err} /></>
  const M = (k) => ({ value: f.margin[k], inputMode: 'decimal', onChange: (e) => setF({ ...f, margin: { ...f.margin, [k]: e.target.value.replace(/[^\d.]/g, '') } }) }), P = (i, k, v) => setF({ ...f, pays: f.pays.map((p, j) => (j === i ? { ...p, [k]: v } : p)) })
  const simpan = () => run('s', () => post('settings', { open: f.open, wa: f.wa, flashUntil: f.flash ? Date.parse(f.flash + ':00Z') - 7 * 36e5 : null, margin: { pct: +f.margin.pct, flat: +f.margin.flat, round: +f.margin.round }, dest: f.dest, pays: f.pays.map((p) => ({ ...p, pct: +(+p.pct / 100).toFixed(6), flat: +p.flat, min: +p.min })) }), 'Setelan tersimpan.').then((y) => y && load())
  return <><h1>Setelan</h1>
    <section className="box"><h2>Toko</h2><label className="cek"><input type="checkbox" checked={f.open} onChange={(e) => setF({ ...f, open: e.target.checked })} />Toko buka dan nerima pesanan</label><div className="flds"><label>WhatsApp CS<input type="tel" placeholder="0812 3456 7890" value={f.wa} onChange={(e) => setF({ ...f, wa: e.target.value })} /></label><label>Flash sale sampai (WIB)<input type="datetime-local" value={f.flash} onChange={(e) => setF({ ...f, flash: e.target.value })} /></label></div></section>
    <section className="box"><h2>Untung</h2><p className="hint">Dipakai buat nominal yang dicentang "Ikut modal". Modal Rp 68.000 dijual {rp(priceFrom(68000, { pct: +f.margin.pct || 0, flat: +f.margin.flat || 0, round: +f.margin.round || 1 }))}.</p><div className="flds"><label>Persen<input {...M('pct')} /></label><label>Tambahan tetap (Rp)<input {...M('flat')} /></label><label>Bulatkan ke atas tiap (Rp)<input {...M('round')} /></label></div></section>
    <section className="box"><h2>Cara bayar</h2><p className="hint">Biaya ini ditambahkan ke tagihan pembeli. Kalau Tripay udah tersambung, biayanya diambil otomatis.</p><div className="tbl"><table><thead><tr><th>Nama</th><th>Kode Tripay</th><th>Persen</th><th>Tetap (Rp)</th><th>Minimal (Rp)</th><th>Aktif</th></tr></thead><tbody>{f.pays.map((p, i) => <tr key={p.id}><td><b>{p.name}</b>{p.on === false && <small className="bad">Nggak ada di Tripay</small>}</td><td><input aria-label={'Kode ' + p.name} value={p.code} onChange={(e) => P(i, 'code', e.target.value)} /></td>{['pct', 'flat', 'min'].map((k) => <td key={k}><input aria-label={`${k} ${p.name}`} inputMode="decimal" value={p[k]} onChange={(e) => P(i, k, e.target.value.replace(/[^\d.]/g, ''))} /></td>)}<td><input type="checkbox" aria-label={'Aktifkan ' + p.name} checked={p.active} onChange={(e) => P(i, 'active', e.target.checked)} /></td></tr>)}</tbody></table></div></section>
    <section className="box"><h2>Format tujuan ke supplier</h2><p className="hint">Cara nulis ID beda-beda tiap produk Digiflazz. Cocokkan dengan deskripsi produknya sebelum jualan, karena salah format berarti gagal kirim.</p><div className="flds">{d.games.map((g) => <label key={g.slug}>{g.name}<input value={f.dest[g.slug] || ''} onChange={(e) => setF({ ...f, dest: { ...f.dest, [g.slug]: e.target.value } })} /><small>Isian: {g.keys.map((k) => `{${k}}`).join(' ')}</small></label>)}</div></section>
    <div className="simpan"><button className="btn" disabled={!!busy} onClick={simpan}>{busy ? 'Nyimpen...' : 'Simpan setelan'}</button>{note}</div></>
}

const MENU = [['', 'Ringkasan'], ['pesanan', 'Pesanan'], ['harga', 'Harga'], ['promo', 'Promo'], ['ulasan', 'Ulasan'], ['setelan', 'Setelan']]
export default function Admin() {
  const [, , a = '', b] = usePath().split('/'), [masuk, setMasuk] = useState(null)
  useTitle('Admin'); useEffect(() => { get('settings').then(() => setMasuk(true), () => setMasuk(false)); const f = () => setMasuk(false); addEventListener('keluar', f); return () => removeEventListener('keluar', f) }, [])
  if (masuk === null) return null
  if (!masuk) return <Login done={() => setMasuk(true)} />
  return <><header className="ah"><div className="wrap"><span className="logo"><Gem />{BRAND.name}</span><nav aria-label="Menu admin">{MENU.map(([k, t]) => <A key={k} to={'/admin' + (k && '/' + k)} aria-current={a === k ? 'page' : undefined}>{t}</A>)}</nav><span className="ah-r"><A to="/">Lihat toko</A><button className="copy" onClick={() => post('logout').finally(() => { setMasuk(false); go('/admin') })}>Keluar</button></span></div></header>
    <main className="wrap adm">{a === 'pesanan' ? b ? <Detail key={b} inv={b} /> : <Pesanan key={location.search} /> : a === 'harga' ? <Harga /> : a === 'promo' ? <Promo /> : a === 'ulasan' ? <Ulasan /> : a === 'setelan' ? <Setelan /> : <Ringkasan />}</main></>
}
