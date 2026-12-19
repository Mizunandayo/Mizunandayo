/* Builds the portfolio side of the README: card/portfolio.json (a
   snapshot of the data files in mizu_portfolio/src/data) and card/img/
   (the pictures, cut down to the size the panels draw them at, twice
   over for sharp screens).

   Local only, and only when the portfolio changes:

     node card/build-assets.mjs [path/to/mizu_portfolio]

   Needs ffmpeg on PATH. The README cannot load anything from outside
   an SVG, so every picture is embedded in the panel that shows it,
   and the size of that file is what a visitor downloads. Hence the
   cut-down copies rather than the originals, which stay untouched. */

import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(process.argv[2] || path.join(here, '..', '..', 'mizu_portfolio'))
const data = (f) => import(pathToFileURL(path.join(root, 'src', 'data', f)).href)
const pub = (f) => path.join(root, 'public', f)
const out = path.join(here, 'img')
fs.mkdirSync(out, { recursive: true })

/* ── Data ── */

const { PROFILE, SITE } = await data('profile.js')
const { ORDERED } = await data('projects.js')
const { HACKATHONS_ORDERED, HACKATHON_COUNT, PODIUM_COUNT } = await data('hackathons.js')
const { CERTS_ORDERED, CERT_COUNT, CERT_ISSUERS } = await data('certifications.js')
const { TRACK } = await data('experience.js')
const { CORE, STACK, PROJECT_TOTAL } = await data('stack.js')
const { ANIME } = await data('anime.js')
const { GAMES } = await data('games.js')
const { GEAR } = await data('gear.js')
const { TRACKS } = await data('music.js')

const snapshot = {
  profile: {
    name: PROFILE.name, alias: PROFILE.alias, kanji: PROFILE.kanji, role: PROFILE.role,
    tagline: PROFILE.tagline, region: PROFILE.region, intro: PROFILE.intro, claim: PROFILE.claim,
    about: PROFILE.about, availability: PROFILE.availability, site: SITE.url,
    linkedin: PROFILE.contact.linkedin,
  },
  projects: ORDERED.map((p) => ({
    slug: p.slug, name: p.name, kanji: p.kanji, tagline: p.tagline, event: p.event,
    role: p.role, award: p.award, period: p.period, chips: p.chips, stats: p.stats,
  })),
  hackathons: HACKATHONS_ORDERED.map((h) => ({
    title: h.title, issuer: h.issuer, date: h.date, sort: h.sort, placement: h.placement || null,
    rank: h.rank || null, note: h.note, project: h.project,
  })),
  hackathonCount: HACKATHON_COUNT,
  podiumCount: PODIUM_COUNT,
  certs: CERTS_ORDERED.map((c) => ({ name: c.name, issuer: c.issuer, issued: c.issued, badge: c.badge })),
  certCount: CERT_COUNT,
  certIssuers: CERT_ISSUERS,
  experience: TRACK.map((t) => ({
    kind: t.kind, note: t.note, org: t.org, title: t.title, period: t.period, place: t.place,
    logo: t.logo, body: t.body, tech: t.tech || [],
  })),
  core: CORE.map((c) => ({ name: c.name, role: c.role, count: c.count })),
  stack: STACK.map((s) => ({ category: s.category, items: s.items.map((i) => i.name) })),
  projectTotal: PROJECT_TOTAL,
  anime: ANIME.map((a) => ({ id: a.id, jp: a.jp, title: a.title, year: a.year, tags: a.tags })),
  games: Object.values(GAMES).map((g) => g.name),
  gear: GEAR.map((g) => ({ kanji: g.kanji, kind: g.kind, maker: g.maker, name: g.name })),
  tracks: TRACKS.map((t) => ({ id: t.id, kanji: t.kanji, title: t.title, artist: t.artist, cover: t.cover })),
}
fs.writeFileSync(path.join(here, 'portfolio.json'), JSON.stringify(snapshot, null, 2) + '\n')
console.log(`card/portfolio.json · ${snapshot.projects.length} projects, ${snapshot.hackathons.length} hackathons, ${snapshot.certs.length} certs`)

/* ── Pictures ── */

const ff = (args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: 'inherit' })

/* A PNG with a broken eXIf chunk stops ffmpeg's decoder although the
   picture itself is fine (the Nuts cover is one). A copy with that one
   chunk dropped decodes cleanly; the pixels are not touched. */
function clean(src) {
  if (!/\.png$/i.test(src)) return src
  const buf = fs.readFileSync(src)
  const keep = [buf.subarray(0, 8)]
  let dropped = false
  for (let at = 8; at < buf.length; ) {
    const len = buf.readUInt32BE(at)
    const type = buf.toString('latin1', at + 4, at + 8)
    const end = at + 12 + len
    if (type === 'eXIf') dropped = true
    else keep.push(buf.subarray(at, end))
    at = end
  }
  if (!dropped) return src
  const tmp = path.join(os.tmpdir(), `mizu-card-${path.basename(src)}`)
  fs.writeFileSync(tmp, Buffer.concat(keep))
  return tmp
}

/* A still, fitted to w×h (cropped to fill when both are given). */
function still(src, name, w, h, q = 86) {
  src = clean(src)
  const vf = h
    ? `scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h}`
    : `scale=${w}:-2:flags=lanczos`
  ff(['-i', src, '-frames:v', '1', '-vf', vf, '-pix_fmt', 'yuva420p', '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '6', path.join(out, `${name}.webp`)])
}

/* A short silent loop, as animated WebP, which an SVG in an <img> plays.
   Grey, since the panels are: it also compresses to about half. */
function loop(src, name, { at = 0, secs = 4, w = 480, h, fps = 12, q = 62, grey = true } = {}) {
  const fit = h
    ? `scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h}`
    : `scale=${w}:-2:flags=lanczos`
  ff(['-ss', String(at), '-t', String(secs), '-i', src, '-an', '-vf', `fps=${fps},${fit}${grey ? ',hue=s=0' : ''}`,
    '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '6', '-loop', '0', path.join(out, `${name}.webp`)])
}

const first = (dir) => {
  const d = pub(dir)
  const f = fs.readdirSync(d).find((x) => /\.(png|jpe?g|webp)$/i.test(x))
  return path.join(d, f)
}

still(pub('profile/portrait.webp'), 'portrait', 420)
for (const p of ORDERED) still(first(`work/${p.slug}`), `work-${p.slug}`, 560, 315)
for (const c of CERTS_ORDERED) still(pub(`certs/${c.badge}`), `cert-${c.badge.replace(/\.\w+$/, '')}`, 132)
for (const t of TRACK) if (t.logo) still(pub(`orgs/${t.logo}`), `org-${t.logo.replace(/\.\w+$/, '')}`, 112)
for (const a of ANIME) {
  const dir = pub('profile/anime')
  const f = fs.readdirSync(dir).find((x) => x.startsWith(`${a.id}.`) && /\.(jpe?g)$/i.test(x))
  if (f) still(path.join(dir, f), `anime-${a.id}`, 384, 216, 82)
}
Object.keys(GAMES).forEach((k) => still(pub(`profile/games/game${k}.jpg`), `game-${k}`, 216, 324, 84))
for (const t of TRACKS) still(pub(t.cover.replace(/^\//, '')), `track-${t.id}`, 160, 160, 86)

/* The hero's moving picture: the Evangelion opening the portfolio's own
   hero plays, the shot of Shinji against drifting cloud, as a dim
   backdrop loop. */
const eva = path.join(root, 'media-originals', 'public', 'profile', 'evahero.mp4')
if (fs.existsSync(eva)) loop(eva, 'hero-loop', { at: 24, secs: 5, w: 640, h: 280, fps: 10, q: 50 })

let bytes = 0
for (const f of fs.readdirSync(out)) bytes += fs.statSync(path.join(out, f)).size
console.log(`card/img · ${fs.readdirSync(out).length} files, ${(bytes / 1024).toFixed(0)} KB`)
