import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { game, products, priceOf, label } from './data.js'
import { api, loadShop, payGroups, useShop } from './shop.js'
import { cheapest, feeOf, phoneOk, promoOf, rp } from './logic.js'
import { act, createOrder, fetchOrder, lastId, STATUS } from './orders.js'
import { A, Copy, GameIcon, go, Icon, useNow, useTitle } from './ui.jsx'
import { GameReviews, ReviewForm } from './reviews.jsx'

const Step = ({ n, title, id, err, children }) => <section className={'step' + (err ? ' bad' : '')} id={id}><h2><i>{n}</i>{title}</h2><div className="step-b">{children}{err && <p className="err" role="alert">{err}</p>}</div></section>

export function Topup({ slug }) {
  const shop = useShop(), g = game(slug), all = products(g), qs = useMemo(() => new URLSearchParams(location.search), [slug])
  useTitle(`Top up ${g.name}`)
  const pr = (p) => priceOf(slug, p)
  const [acc, setAcc] = useState(() => Object.fromEntries(g.fields.map((f) => [f.key, f.options ? f.options[0] : ''])))
  const [need, setNeed] = useState(() => (qs.get('butuh') || '').replace(/\D/g, '').slice(0, 5))
  const [cart, setCart] = useState(() => (all.some((p) => p.id === qs.get('item') && p.ok) ? [{ id: qs.get('item'), n: 1 }] : []))
  const [pay, setPay] = useState(shop.pays[0]?.id), [wa, setWa] = useState(''), [code, setCode] = useState(''), [promo, setPromo] = useState(''), [err, setErr] = useState({}), dlg = useRef(null), [nk, setNk] = useState(null), [busy, setBusy] = useState(false), [fail, setFail] = useState('')
  const last = lastId(slug)
  const combo = useMemo(() => (g.combo && need ? cheapest(g.items.filter((p) => p.ok), +need, pr) : null), [g, need, shop])
  const lines = cart.map((c) => ({ ...c, p: all.find((p) => p.id === c.id && p.ok) })).filter((l) => l.p)
  const sub = lines.reduce((a, l) => a + l.n * pr(l.p), 0), pm = promoOf(shop.promos, promo, sub), net = sub - pm.off
  const groups = payGroups(), low = (m) => !!m.min && net > 0 && net < m.min
  const method = shop.pays.find((m) => m.id === pay) || shop.pays[0] || { name: 'pembayaran', pct: 0, flat: 0, min: 0 }
  const fee = sub ? feeOf(method, net) : 0, total = net + fee
  const single = lines.length === 1 && lines[0].p.multi
  const isCombo = combo && cart.length === combo.lines.length && combo.lines.every((l) => cart.some((c) => c.id === l.item.id && c.n === l.n))
  const pick = (id) => { setCart([{ id, n: 1 }]); setErr((e) => ({ ...e, item: '' })) }

  const submit = () => {
    const e = {}
    for (const f of g.fields) if (f.re && !f.re.test(acc[f.key].trim())) { e.acc = acc[f.key] ? f.err : `Isi ${f.label} dulu.`; break }
    if (!lines.length) e.item = 'Pilih nominal dulu.'
    if (!shop.pays.length) e.pay = 'Belum ada cara bayar yang aktif.'
    else if (low(method)) e.pay = `${method.name} minimal ${rp(method.min)}. Pilih cara bayar lain.`
    if (!phoneOk(wa)) e.wa = wa ? 'Nomor belum benar. Contoh 0812 3456 7890.' : 'Isi nomor WhatsApp dulu.'
    setErr(e)
    const first = ['acc', 'item', 'pay', 'wa'].find((k) => e[k])
    if (first) { const el = document.getElementById('s-' + first); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.querySelector('input')?.focus({ preventScroll: true }); return }
    setFail(''); dlg.current.showModal()
  }
  // Cek nickname begitu ID-nya lengkap
  const accKey = g.fields.map((f) => acc[f.key].trim()).join('|'), accOk = g.fields.every((f) => !f.re || f.re.test(acc[f.key].trim()))
  useEffect(() => {
    setNk(null); if (!g.nick || !accOk) return
    let on = true; const t = setTimeout(() => { setNk({ load: true }); api('nick', { slug, account: acc }).then((r) => on && setNk(r), () => on && setNk(null)) }, 500)
    return () => { on = false; clearTimeout(t) }
  }, [accKey, g])
  const confirm = async () => {
    setBusy(true); setFail('')
    try {
      const o = await createOrder({ slug, account: Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, v.trim()])), lines: lines.map((l) => ({ id: l.id, n: l.n })), promo: pm.code || '', total, pay: method.id, wa: wa.trim() })
      dlg.current.close(); go('/pesanan/' + o.inv)
    } catch (e) { setFail(e.message); setBusy(false); if (e.reload) loadShop().catch(() => {}) }
  }
  let n = 0
  const Card = (p) => { const now = pr(p), on = cart.some((c) => c.id === p.id)
    return <button key={p.id} type="button" className="nom" aria-pressed={on} disabled={!p.ok} onClick={() => pick(p.id)}><b>{p.qty ? p.qty.toLocaleString('id-ID') : p.name}</b>{p.qty > 0 && <small>{g.unit}</small>}<span>{p.ok ? <>{rp(now)}{now < p.price && <s>{rp(p.price)}</s>}</> : 'Lagi kosong'}</span></button> }
  const summary = lines.map((l) => <div className="row" key={l.id}><span>{l.n > 1 ? `${l.n} x ` : ''}{label(g, l.p)}</span><span>{rp(l.n * pr(l.p))}</span></div>)
  return <>
    <div className="gh" style={{ '--tone': g.tone }}>{g.icon && <img className="gh-bg" src={g.icon} alt="" />}<GameIcon g={g} s={112} /><div><h1>{g.name}</h1><p>{g.maker}</p>{slug === 'mobile-legends' && <A className="gh-l" to="/mlbb">Lihat build semua hero</A>}</div></div>
    <div className="ord"><div>
      {g.fields.length > 0 && <Step n={++n} title="Masukkan data akun" id="s-acc" err={err.acc}>
        <div className="flds">{g.fields.map((f) => <label key={f.key}>{f.label}{f.options ? <select value={acc[f.key]} onChange={(e) => setAcc({ ...acc, [f.key]: e.target.value })}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
          : <input value={acc[f.key]} inputMode={slug === 'roblox' ? 'text' : 'numeric'} autoComplete="off" placeholder={f.ph} onChange={(e) => {
            const m = f.key === 'uid' && e.target.value.match(/^\s*(\d+)\s*\((\d+)\)\s*$/)
            setAcc(m && 'zone' in acc ? { ...acc, uid: m[1], zone: m[2] } : { ...acc, [f.key]: e.target.value }); setErr({ ...err, acc: '' }) }} />}</label>)}</div>
        {last && Object.values(last).join() !== Object.values(acc).join() && <button type="button" className="chip" onClick={() => { setAcc({ ...acc, ...last }); setErr({ ...err, acc: '' }) }}>Pakai ID terakhir: {Object.values(last).join(' / ')}</button>}
        <div aria-live="polite">{nk?.load && <p className="hint">Nyari nickname...</p>}{nk?.valid === true && <p className="nick"><Icon n="check" s={18} />{nk.name}{nk.demo && <small>(contoh)</small>}</p>}{nk?.valid === false && <p className="err">Akun dengan ID itu nggak ketemu. Cek lagi angkanya.</p>}</div>
        <p className="hint">{g.help}</p></Step>}
      <Step n={++n} title="Pilih nominal" id="s-item" err={err.item}>
        {g.combo && <div className="need"><label htmlFor="need">Butuh berapa {g.unit}?</label><input id="need" inputMode="numeric" placeholder="Contoh 250" value={need} onChange={(e) => setNeed(e.target.value.replace(/\D/g, '').slice(0, 5))} />
          <div className="need-r" aria-live="polite">{combo ? <><p><b>{rp(combo.cost)}</b> buat {combo.qty.toLocaleString('id-ID')} {g.unit}<small>{combo.lines.map((l) => (l.n > 1 ? `${l.n} x ` : '') + l.item.qty.toLocaleString('id-ID')).join(' + ')}</small></p>
            <button type="button" className="btn" disabled={isCombo} onClick={() => { setCart(combo.lines.map((l) => ({ id: l.item.id, n: l.n }))); setErr({ ...err, item: '' }) }}>{isCombo ? 'Terpilih' : 'Pakai ini'}</button></> : <p>{+need > 20000 ? 'Maksimal 20.000 sekali hitung.' : 'Kita cariin kombinasi paket yang totalnya paling murah.'}</p>}</div></div>}
        {g.passes.length > 0 && <>{g.items.length > 0 && <h3>Pass dan paket</h3>}<div className="noms">{g.passes.map(Card)}</div></>}
        {g.items.length > 0 && <>{g.passes.length > 0 && <h3>{g.unit}</h3>}<div className="noms">{g.items.map(Card)}</div></>}
        {single && <div className="qty"><span>Jumlah</span><button type="button" aria-label="Kurangi" onClick={() => setCart([{ ...cart[0], n: Math.max(1, cart[0].n - 1) }])}>-</button><b aria-live="polite">{cart[0].n}</b><button type="button" aria-label="Tambah" onClick={() => setCart([{ ...cart[0], n: Math.min(10, cart[0].n + 1) }])}>+</button></div>}
      </Step>
      <Step n={++n} title="Pilih pembayaran" id="s-pay" err={err.pay}>{groups.map((x) => <fieldset key={x.group}><legend>{x.group}</legend><div className="pays">{x.list.map((m) => <label key={m.id} className={'pay' + (low(m) ? ' off' : '')}><input type="radio" name="pay" disabled={low(m)} checked={method.id === m.id} onChange={() => { setPay(m.id); setErr({ ...err, pay: '' }) }} /><span><b>{m.name}</b>{(low(m) || m.note) && <small>{low(m) ? `Minimal ${rp(m.min)}` : m.note}</small>}</span><span className="pay-t">{sub ? rp(net + feeOf(m, net)) : '+ ' + [m.pct > 0 && (m.pct * 100).toLocaleString('id-ID') + '%', m.flat > 0 && rp(m.flat)].filter(Boolean).join(' + ')}</span></label>)}</div></fieldset>)}</Step>
      <Step n={++n} title="Kontak dan promo" id="s-wa" err={err.wa}>
        <div className="flds"><label>Nomor WhatsApp<input type="tel" autoComplete="tel" placeholder="0812 3456 7890" value={wa} onChange={(e) => { setWa(e.target.value); setErr({ ...err, wa: '' }) }} /></label>
          <label>Kode promo (opsional)<span className="join"><input value={code} placeholder={shop.promos[0]?.code || ''} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && setPromo(code)} /><button type="button" onClick={() => setPromo(code)}>Pakai</button></span></label></div>
        {promo && sub > 0 && <p className={pm.err ? 'err' : 'okk'} role="status">{pm.err || `Kode ${pm.code} kepakai, hemat ${rp(pm.off)}.`}</p>}
        <div className="chips">{shop.promos.map((p) => <button type="button" className="chip" key={p.code} onClick={() => { setCode(p.code); setPromo(p.code) }}><b>{p.code}</b> {p.text}</button>)}</div></Step>
      <GameReviews slug={slug} />
    </div>
    <aside className="sum"><h2>Pesanan kamu</h2>{lines.length ? <>{summary}{pm.off > 0 && <div className="row okk"><span>Promo {pm.code}</span><span>-{rp(pm.off)}</span></div>}<div className="row"><span>Biaya {method.name}</span><span>{rp(fee)}</span></div></> : <p className="hint">Nominal yang kamu pilih muncul di sini.</p>}
      <div className="row tot"><span>Total</span><b>{rp(total)}</b></div><button className="btn big" disabled={!shop.open} onClick={submit}>{shop.open ? 'Pesan sekarang' : 'Toko lagi tutup'}</button></aside></div>
    <div className="bar"><span>{lines.length ? lines.map((l) => (l.n > 1 ? `${l.n} x ` : '') + label(g, l.p)).join(' + ') : 'Belum pilih nominal'}<b>{rp(total)}</b></span><button className="btn" disabled={!shop.open} onClick={submit}>{shop.open ? 'Pesan' : 'Tutup'}</button></div>
    <dialog ref={dlg} onClick={(e) => e.target === dlg.current && dlg.current.close()}><div className="dlg"><h2>Cek sekali lagi</h2>
      {g.fields.map((f) => <div className="row idrow" key={f.key}><span>{f.label}</span><b>{acc[f.key]}</b></div>)}{nk?.name && <div className="row idrow"><span>Nickname</span><b>{nk.name}</b></div>}{summary}<div className="row"><span>Bayar pakai</span><span>{method.name}</span></div><div className="row tot"><span>Total</span><b>{rp(total)}</b></div>
      {g.fields.length > 0 && <p className="hint">Kalau ID salah, kiriman biasanya nggak bisa ditarik lagi.</p>}
      {fail && <p className="err" role="alert">{fail}</p>}
      <div className="dlg-a"><button className="btn ghost" disabled={busy} onClick={() => dlg.current.close()}>Ubah</button><button className="btn" disabled={busy} onClick={confirm}>{busy ? 'Bikin pesanan...' : 'Udah benar, bayar'}</button></div></div></dialog>
  </>
}

const FLOW = ['wait', 'paid', 'process', 'done'], LIVE = ['wait', 'paid', 'process']
const safe = (u) => (/^https:\/\//.test(u || '') ? u : '')
function Qris({ o }) {
  const [src, set] = useState(''), t = o.test && !o.payData ? `MODE DEMO, bukan pembayaran asli. ${o.inv}` : o.payData?.qr
  useEffect(() => { if (t) QRCode.toDataURL(t, { margin: 1, width: 440, color: { dark: '#1c1c1e', light: '#ffffff' } }).then(set, () => set('')) }, [t])
  const img = src || safe(o.payData?.qrUrl); return img ? <img className="qr" src={img} width="220" height="220" alt="Kode QRIS" /> : safe(o.payData?.url) ? <a className="btn" href={o.payData.url}>Buka halaman bayar</a> : null
}
export function Order({ inv }) {
  const shop = useShop(), [o, setO] = useState(null), [err, setErr] = useState(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), now = useNow(1000)
  useTitle(`Pesanan ${inv}`)
  const load = useCallback(() => fetchOrder(inv).then((x) => { setO(x); setErr(null); return x }, (e) => { setErr(e) }), [inv])
  useEffect(() => { load() }, [load])
  const live = o && LIVE.includes(o.status)
  useEffect(() => { if (!live) return; const t = setInterval(() => { if (!document.hidden) load() }, o.status === 'wait' ? 4000 : 2000); return () => clearInterval(t) }, [live, o?.status, load])
  if (!o && err?.status === 404) return <div className="empty"><h1>Pesanan nggak ketemu</h1><p>Cek lagi nomor invoicenya.</p><A className="btn" to="/transaksi">Cari invoice</A></div>
  if (!o) return <div className="empty">{err ? <><h1>Pesanan belum kebuka</h1><p>{err.message}</p><button className="btn" onClick={load}>Coba lagi</button></> : <p role="status">Ngambil pesanan...</p>}</div>
  const st = o.status, g = game(o.slug), left = Math.max(0, Math.floor((o.expires - now) / 1000)), k = o.pay.kind, d = o.payData || {}
  const run = async (what) => { setBusy(true); setMsg(''); try { await act(inv, what); const x = await load(); if (what === 'check' && x?.status === 'wait') setMsg('Pembayarannya belum kebaca. Kalau baru aja bayar, tunggu sebentar.') } catch (e) { setMsg(e.message) } setBusy(false) }
  return <div className="pg"><div className="inv"><div><small>Invoice</small><h1>{o.inv}</h1></div><Copy text={o.inv} /></div>
    <div className="ord"><div>
      <div className={'stat ' + st} role="status"><h2>{STATUS[st]}</h2>{st === 'wait' && <p>Bayar sebelum <b className="mono">{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</b></p>}{st === 'expired' && <p>Waktu bayarnya habis. Kalau kamu udah telanjur bayar, statusnya berubah sendiri begitu pembayarannya kebaca.</p>}{st === 'cancelled' && <p>Pembayarannya gagal dibuat dan nggak ada yang ditagih. Coba bikin pesanan baru.</p>}{st === 'done' && <p>{g.voucher ? 'Kode voucher kamu ada di bawah.' : 'Pesanan udah masuk ke akun kamu.'}</p>}{(st === 'paid' || st === 'process') && <p>Biasanya sebentar. Halaman ini berubah sendiri kalau udah masuk.</p>}{st === 'problem' && <p>Pembayaran kamu udah masuk, tapi pengirimannya kena kendala. Uang kamu tercatat, dan admin bakal kirim ulang atau kembalikan.{shop.wa && ' Chat CS kalau mau nanya.'}</p>}{st === 'refunded' && <p>Pesanan ini dibatalkan dan uangnya udah dikembalikan.</p>}
        {FLOW.includes(st) && <ol className="flow">{FLOW.map((s, i) => <li key={s} className={i <= FLOW.indexOf(st) ? 'on' : ''}>{['Bayar', 'Diterima', 'Dikirim', 'Selesai'][i]}</li>)}</ol>}</div>
      {!o.full && <div className="payb"><h2>Ini pesanan kamu?</h2><p className="hint">Datanya disamarkan karena pesanan ini dibuat di browser lain.</p><A className="btn" to={'/transaksi?inv=' + o.inv}>Buka pakai nomor WhatsApp</A></div>}
      {st === 'wait' && o.full && <div className="payb"><h2>{k === 'qr' ? 'Scan QRIS' : `Bayar lewat ${o.pay.name}`}</h2>
        {k === 'qr' ? <Qris o={o} /> : k === 'ewallet' ? (safe(d.url) ? <a className="btn big" href={d.url}>Buka {o.pay.name}</a> : <p>Di toko yang udah jalan, di sini ada tombol buat buka aplikasi {o.pay.name}.</p>)
          : <div className="va"><span><small>{k === 'va' ? 'Nomor virtual account' : 'Kode bayar'}</small><b className="mono">{d.code || 'DEMO-' + o.inv.slice(-6)}</b></span>{d.code && <Copy text={d.code} />}</div>}
        <div className="row tot"><span>Bayar tepat</span><b>{rp(o.total)}</b></div>
        {d.steps?.length > 0 && <div className="how">{d.steps.map((x) => <details key={x.title}><summary>{x.title}</summary><ol>{x.steps.map((y, i) => <li key={i}>{y}</li>)}</ol></details>)}</div>}
        {o.sim ? <><p className="demo">Mode demo. Jangan kirim uang, kode di atas cuma contoh.</p><button className="btn big" disabled={busy} onClick={() => run('simulate')}>Simulasikan pembayaran</button></> : <button className="btn ghost big" disabled={busy} onClick={() => run('check')}>{busy ? 'Ngecek...' : 'Udah bayar, cek sekarang'}</button>}
        {msg && <p className="hint" role="status">{msg}</p>}</div>}
      {o.codes?.length > 0 && <div className="payb"><h2>Kode voucher</h2>{o.codes.map((c, i) => <div className="va" key={i}><span><small>{c.name}</small><b className="mono">{c.sn}</b></span><Copy text={c.sn} /></div>)}{o.test && <p className="demo">Kode contoh, nggak bisa ditukar.</p>}</div>}
      {st === 'done' && o.full && <ReviewForm o={o} done={load} />}
      {!LIVE.includes(st) && <div className="acts">{st !== 'problem' && <A className="btn" to={`/topup/${o.slug}`}>Beli {g.name} lagi</A>}<A className="btn ghost" to="/">Ke beranda</A></div>}
      {err && <p className="err" role="alert">{err.message}</p>}
    </div>
    <aside className="sum"><div className="mini"><GameIcon g={g} s={48} /><b>{g.name}</b></div>{g.fields.map((f) => <div className="row" key={f.key}><span>{f.label}</span><b>{o.account[f.key]}</b></div>)}{o.nick && <div className="row"><span>Nickname</span><b>{o.nick}</b></div>}<hr />{o.lines.map((l) => <div className="row" key={l.id}><span>{l.n > 1 ? `${l.n} x ` : ''}{l.name}</span><span>{rp(l.n * l.price)}</span></div>)}{o.off > 0 && <div className="row okk"><span>Promo {o.promo}</span><span>-{rp(o.off)}</span></div>}<div className="row"><span>Biaya {o.pay.name}</span><span>{rp(o.fee)}</span></div><div className="row tot"><span>Total</span><b>{rp(o.total)}</b></div></aside></div></div>
}
