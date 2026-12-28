// Nyalain toko di Node: baca .env, buka database, dan terjemahin permintaan http biasa ke server/app.js.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'
import { openDb } from './db.js'
import { createApp } from './app.js'

const root = fileURLToPath(new URL('..', import.meta.url))
let env = process.env
export async function boot() {
  await globalThis.__davinstore?.() // server dev nyala ulang: tutup database lama dulu, jangan sampai kebuka dua kali
  const f = root + '.env'
  if (!existsSync(f)) { // pertama kali jalan: bikin .env dengan password admin acak
    const r = () => randomBytes(15).toString('base64url')
    writeFileSync(f, readFileSync(root + '.env.example', 'utf8').replace(/^ADMIN_PASSWORD=.*$/m, 'ADMIN_PASSWORD=' + r()).replace(/^CRON_SECRET=.*$/m, 'CRON_SECRET=' + r()), { mode: 0o600 })
    console.log('File .env dibuat. Password admin ada di dalamnya.')
  }
  env = { ...parseEnv(readFileSync(f, 'utf8')), ...process.env }
  const url = env.DATABASE_URL, dir = env.DATA_DIR || root + 'data', lock = dir + '/kunci'
  if (!url) { // database lokal cuma boleh dibuka satu server
    mkdirSync(dir, { recursive: true }); const pid = existsSync(lock) && +readFileSync(lock, 'utf8')
    if (pid && pid !== process.pid) { let hidup = true; try { process.kill(pid, 0) } catch (e) { hidup = e.code === 'EPERM' } if (hidup) throw new Error(`Toko udah jalan di proses lain (${pid}). Matikan dulu yang itu.`) }
    writeFileSync(lock, String(process.pid))
  }
  const db = await openDb(url ? { url } : { dir: dir + '/db' }), app = createApp({ db, env })
  let busy = false; const t = setInterval(async () => { if (busy) return; busy = true; try { await app.sweep() } catch (e) { console.error('[rutin]', e.message) } finally { busy = false } }, 15000); t.unref?.()
  let shut; const close = () => (shut ??= (async () => { clearInterval(t); while (busy) await new Promise((r) => setTimeout(r, 50)); await db.close(); if (!url) rmSync(lock, { force: true }) })())
  globalThis.__davinstore = close; return { app, env, close }
}

export async function serve(app, req, res) {
  try {
    const n = +(req.headers['content-length'] || 0); if (n > 65536) { res.writeHead(413).end(); return }
    const parts = []; let size = 0; for await (const c of req) { size += c.length; if (size > 65536) { res.writeHead(413).end(); req.destroy(); return } parts.push(c) }
    // TRUST_PROXY=1 cuma kalau server ada di belakang nginx atau Caddy sendiri; kalau nggak, alamat IP bisa dipalsukan.
    const proxy = env.TRUST_PROXY === '1', ip = (proxy && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress
    const url = `${proxy && req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http'}://${req.headers.host || 'localhost'}${req.url}`
    const headers = Object.entries(req.headers).filter(([, v]) => typeof v === 'string')
    const r = await app.handle(new Request(url, { method: req.method, headers, body: parts.length && req.method !== 'GET' && req.method !== 'HEAD' ? Buffer.concat(parts) : undefined }), { ip })
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()))
  } catch (e) { console.error('[http]', e); if (!res.headersSent) res.writeHead(500); res.end() }
}
