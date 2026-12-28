// Ambil data dan foto hero dari web MLBB (folder ../WebMLBB). Jalanin lagi tiap data di sana berubah: node ambil-mlbb.mjs
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url)), src = path.join(here, '../WebMLBB')
const w = {}; w.window = w
for (const f of ['heroes', 'builds', 'hero-builds', 'items', 'skins', 'news', 'photos']) vm.runInNewContext(fs.readFileSync(path.join(src, 'data', f + '.js'), 'utf8'), w)

const slug = (n) => n.toLowerCase().replace(/['.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const rapi = (t) => t.replace(/\s+—\s+/g, ', ').replace(/\s*→\s*/g, ', lalu ').replace(/ & /g, ' dan ')
const judul = (t) => t.replace(/\s+—\s+/g, ': ')
const desc = Object.fromEntries(w.ITEMS.flatMap((g) => g.items.map((i) => [i[0], rapi(i[2])])))
const note = {}; for (const [st, k] of [['buff', 'buffs'], ['nerf', 'nerfs'], ['ubah', 'fixes']]) for (const x of w.PATCH[k]) note[x.hero] = { st, note: rapi(x.note) }

const heroes = w.HEROES_RAW.map(([name, roles, lanes, arch, diff]) => {
  const A = w.ARCHETYPES[arch], B = w.HERO_BUILDS[name], O = w.HERO_OVERRIDES[name] || {}
  const tip = (O.tips || '').split(/(?<=\.)\s+/).filter((s) => !/patch/i.test(s)).join(' ') || A.tips // kalimat soal patch lama dibuang
  return { name, slug: slug(name), roles: roles.split('/'), lanes: lanes.split('/'), diff, ...note[name], ...(name === 'Dori' && { st: 'baru' }),
    build: B ? B.items.map((n) => [n, desc[n] || '']) : A.build.map(([n, d]) => [n, rapi(d)]), emblem: B?.emblem || A.emblem, spell: (B?.spell || A.spell).filter(Boolean), tips: rapi(tip),
    src: B?.src || '', low: B ? B.conf === 'low' : null, skins: (w.SKINS[name] || []).map((n, i) => [n, i ? w.SKIN_TIER[name + '|' + n] || '' : 'Bawaan', fs.existsSync(path.join(here, 'public/skin', slug(name), slug(n) + '.avif')) ? slug(n) : '']) }
}).sort((a, b) => a.name.localeCompare(b.name))

const P = w.PATCH, T = w.TOURNAMENTS, beres = (l) => l.map((x) => ({ hero: x.hero, slug: slug(x.hero), note: rapi(x.note || x.why) }))
const patch = { version: P.version, date: P.date, updated: P.updated, headline: P.headline, summary: rapi(P.summary), buffs: beres(P.buffs), nerfs: beres(P.nerfs), fixes: beres(P.fixes), picks: beres(P.picks), system: P.testServer.verified ? rapi(P.testServer.note) : '', event: P.upcoming.verified ? { title: judul(P.upcoming.title), note: rapi(P.upcoming.note) } : null, sources: P.sources.map(([t, u]) => [judul(t), u]) }
const cup = { next: T.upcoming.map((x) => ({ ...x, name: judul(x.name), note: rapi(x.note) })), past: T.past.filter((x) => x.verified).map(({ name, date, champion, runnerUp, link }) => ({ name: judul(name), date, champion, runnerUp: runnerUp === '—' ? '' : runnerUp, link })) }

const kenal = new Set(heroes.map((h) => h.slug)); for (const x of [...patch.buffs, ...patch.nerfs, ...patch.fixes, ...patch.picks]) if (!kenal.has(x.slug)) throw new Error('Hero nggak dikenal di patch: ' + x.hero)
const out = path.join(here, 'src/mlbb'); fs.mkdirSync(out, { recursive: true })
fs.writeFileSync(path.join(out, 'data.json'), JSON.stringify({ heroes, patch, cup }))
fs.writeFileSync(path.join(out, 'ringkas.json'), JSON.stringify({ version: patch.version, headline: patch.headline, summary: patch.summary, picks: patch.picks, heroes: heroes.map((h) => [h.name, h.slug, h.roles[0]]) }))

// Foto dikecilkan ke webp
const foto = path.join(here, 'public/hero'); fs.mkdirSync(foto, { recursive: true })
const py = `import sys,os
from PIL import Image
a,b=sys.argv[1:3];n=0
for f in os.listdir(a):
    if not f.lower().endswith(('.png','.jpg','.webp')): continue
    p,o=os.path.join(a,f),os.path.join(b,os.path.splitext(f)[0]+'.webp');n+=1
    if not os.path.exists(o) or os.path.getmtime(o)<os.path.getmtime(p): Image.open(p).convert('RGB').save(o,quality=82)
print(n)`
const r = spawnSync('python', ['-c', py, path.join(src, 'img/heroes'), foto], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr)
const kurang = heroes.filter((h) => !fs.existsSync(path.join(foto, h.slug + '.webp'))).map((h) => h.name)
console.log(`${heroes.length} hero, ${r.stdout.trim()} foto${kurang.length ? ', tanpa foto: ' + kurang.join(', ') : ''}, build sendiri: ${heroes.filter((h) => h.src).length}, skin: ${heroes.reduce((a, h) => a + h.skins.length, 0)}, bergambar: ${heroes.reduce((a, h) => a + h.skins.filter((s) => s[2]).length, 0)}`)
