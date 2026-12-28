// Server buat jualan beneran: npm run build, lalu npm start.
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { boot, serve } from './boot.js'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
const { app, env, close } = await boot(), port = +(env.PORT || 3000)
const srv = createServer(async (req, res) => {
  if (req.url === '/api' || req.url.startsWith('/api/')) return serve(app, req, res)
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end()
  let p; try { p = normalize(decodeURIComponent(req.url.split('?')[0])) } catch { return res.writeHead(400).end() }
  let f = join(dist, p); if (!f.startsWith(dist) || !extname(f) || !(await stat(f).catch(() => null))?.isFile()) { if (extname(p)) return res.writeHead(404).end(); f = join(dist, 'index.html') }
  const b = await readFile(f).catch(() => null); if (!b) return res.writeHead(500).end('Jalankan npm run build dulu.')
  res.writeHead(200, { 'content-type': TYPE[extname(f)] || 'application/octet-stream', 'cache-control': f.includes('assets') ? 'public, max-age=31536000, immutable' : 'no-cache', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'same-origin' })
  res.end(req.method === 'HEAD' ? undefined : b)
})
srv.listen(port, () => console.log(`Davinstore jalan di http://localhost:${port}`))
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => srv.close(async () => { await close(); process.exit(0) }))
