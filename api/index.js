// Pintu masuk di Vercel. Wajib ada DATABASE_URL karena server Vercel nggak nyimpen file.
import { waitUntil } from '@vercel/functions'
import { openDb } from '../server/db.js'
import { createApp } from '../server/app.js'

let ready
async function handle(req) {
  if (!process.env.DATABASE_URL) return Response.json({ error: 'DATABASE_URL belum diisi di Vercel.' }, { status: 503 })
  ready ??= openDb({ url: process.env.DATABASE_URL }).then((db) => createApp({ db, env: process.env })).catch((e) => { ready = null; throw e })
  try { return await (await ready).handle(req, { ip: req.headers.get('x-real-ip') || 'vercel', wait: waitUntil }) } catch (e) { console.error(e); return Response.json({ error: 'Database lagi nggak bisa dihubungi.' }, { status: 503 }) }
}
export default { fetch: handle }
