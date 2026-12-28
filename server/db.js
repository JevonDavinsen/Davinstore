// Database Postgres. Ada DATABASE_URL: pakai server Postgres asli. Kosong: pakai PGlite, Postgres yang jalan di folder data/.
import { GAMES, FLASH, PAYMENTS, PROMOS } from '../src/data.js'

const SCHEMA = [
  `create table if not exists settings(key text primary key, value jsonb not null)`,
  `create table if not exists products(slug text, id text, name text not null, qty int not null default 0, sort int not null default 0,
    price int not null, flash int, active boolean not null default true, auto boolean not null default false,
    sku text not null default '', cost int, avail boolean not null default true, multi boolean not null default true, cut text not null default '', primary key(slug, id))`,
  `create table if not exists promos(code text primary key, text text not null default '', min int not null default 0, pct double precision not null default 0,
    flat int not null default 0, max int, quota int, once boolean not null default false, active boolean not null default true)`,
  `create table if not exists orders(inv text primary key, key text not null, test boolean not null, slug text not null, account jsonb not null, nick text, lines jsonb not null,
    sub int not null, off int not null, promo text not null default '', fee int not null, total int not null, pay text not null, wa text not null, status text not null,
    created double precision not null, expires double precision not null, paid double precision, done double precision, pay_ref text, pay_data jsonb, note text not null default '')`,
  `create index if not exists orders_status on orders(status, created)`,
  `create table if not exists deliveries(ref text primary key, inv text not null, item text not null, name text not null, sku text not null, dest text not null, max_price int not null,
    status text not null, rc text not null default '', message text not null default '', sn text not null default '', cost int, tries int not null default 0,
    created double precision not null, updated double precision not null, next_check double precision not null)`,
  `create index if not exists deliveries_inv on deliveries(inv)`,
  `create index if not exists deliveries_check on deliveries(status, next_check)`,
  `create table if not exists reviews(inv text primary key, test boolean not null, slug text not null, name text not null, stars int not null, text text not null default '', status text not null, created double precision not null)`,
  `create index if not exists reviews_list on reviews(test, status, created)`,
  `create table if not exists hits(k text primary key, n int not null, until double precision not null)`,
]

export async function openDb({ url, dir } = {}) {
  let q, close
  if (url) {
    const { default: pg } = await import('pg')
    const pool = new pg.Pool({ connectionString: url, max: 5 })
    pool.on('error', (e) => console.error('[db]', e.message))
    q = async (sql, p = []) => (await pool.query(sql, p)).rows; close = () => pool.end()
  } else {
    const { PGlite } = await import('@electric-sql/pglite')
    const db = await PGlite.create(dir) // dir kosong: di memori, dipakai buat tes
    q = async (sql, p = []) => (await db.query(sql, p)).rows; close = () => db.close()
  }
  try { await setup(q) } catch { await new Promise((r) => setTimeout(r, 1500)); await setup(q) } // dua server nyala barengan bisa rebutan bikin tabel
  return { q, close }
}
export async function setup(q) { for (const s of SCHEMA) await q(s); await seed(q); await sekali(q) }

// Perubahan setelan yang cukup jalan sekali di tiap database. Penandanya dicatat, jadi yang diubah lewat admin sesudahnya nggak ketimpa.
const SEKALI = [['flash-31-jan-2027', `update settings set value=to_jsonb($1::float8) where key='flashUntil' and jsonb_typeof(value)='number' and value::text::float8 < $1::float8`, [Date.parse('2027-01-31T23:59:00+07:00')]]]
async function sekali(q) {
  for (const [k, sql, p] of SEKALI) if (!(await q(`select 1 from settings where key=$1`, ['sekali:' + k])).length) { await q(sql, p); await q(`insert into settings values($1,'true'::jsonb) on conflict do nothing`, ['sekali:' + k]) }
}

async function seed(q) {
  if ((await q(`select 1 from settings where key='seeded'`)).length) return
  for (const g of GAMES) {
    let i = 0
    for (const p of [...g.passes, ...g.items]) await q(`insert into products(slug,id,name,qty,sort,price,flash) values($1,$2,$3,$4,$5,$6,$7) on conflict do nothing`,
      [g.slug, p.id, String(p.name), p.qty, i++, p.price, FLASH.find((f) => f.slug === g.slug && f.id === p.id)?.price ?? null])
  }
  for (const p of PROMOS) await q(`insert into promos(code,text,min,pct,flat,max) values($1,$2,$3,$4,$5,$6) on conflict do nothing`, [p.code, p.text, p.min, p.pct || 0, p.flat || 0, p.max ?? null])
  const set = { open: true, wa: '', margin: { pct: 4, flat: 300, round: 100 }, flashUntil: Date.now() + 7 * 864e5,
    pays: PAYMENTS.flatMap((x) => x.list.map((m) => ({ ...m, note: m.note || '', group: x.group, min: x.min || 0, active: true }))),
    dest: Object.fromEntries(GAMES.filter((g) => g.fields.length).map((g) => [g.slug, g.fields.map((f) => `{${f.key}}`).join(g.fields.some((f) => f.options) ? '|' : '')])) }
  for (const [k, v] of Object.entries(set)) await q(`insert into settings values($1,$2::jsonb) on conflict do nothing`, [k, JSON.stringify(v)])
  await q(`insert into settings values('seeded','true'::jsonb) on conflict do nothing`)
}
