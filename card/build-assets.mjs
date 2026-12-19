/* Builds the portfolio side of the README: card/portfolio.json (a
   snapshot of the data files in mizu_portfolio/src/data) and card/img/
   (the pictures, cut down to the size the panels draw them at, about
   one and a half times over for sharp screens).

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

/* card/img is generated: cleared first, so a picture the panels no
   longer use does not linger in the repository. */
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })

/* ── Data ── */

const { PROFILE, SITE } = await data('profile.js')
const { ORDERED, UPCOMING } = await data('projects.js')
const { HACKATHONS_ORDERED, HACKATHON_COUNT, PODIUM_COUNT, HACKATHON_RECORD } = await data('hackathons.js')
const { CERTS_ORDERED, CERT_COUNT, CERT_ISSUERS } = await data('certifications.js')
const { TRACK } = await data('experience.js')
const { CORE, STACK, PROJECT_TOTAL } = await data('stack.js')
const { ICONS } = await data('icons.js')

/* The brand mark the portfolio draws beside a tool, when it has one. */
const icon = (name) => (ICONS[name] ? { c: ICONS[name].c, p: ICONS[name].p } : null)

/* How many pictures a hackathon's gallery holds, cover included: the
   number the portfolio prints on the cover's badge. */
const hackDir = (id) => path.join(root, 'src', 'assets', 'hackathons', id)
const photos = (id) =>
  fs.existsSync(hackDir(id)) ? fs.readdirSync(hackDir(id)).filter((f) => /\.(png|jpe?g|webp|avif|gif|mp4|webm)$/i.test(f)).length : 0

const snapshot = {
  profile: {
    name: PROFILE.name, alias: PROFILE.alias, kanji: PROFILE.kanji, role: PROFILE.role,
    tagline: PROFILE.tagline, location: PROFILE.location, region: PROFILE.region, intro: PROFILE.intro,
    availability: PROFILE.availability, site: SITE.url,
    email: PROFILE.contact.email, linkedin: PROFILE.contact.linkedin,
    linkedinShort: PROFILE.contactDisplay.linkedin,
  },
  projects: ORDERED.map((p) => ({
    slug: p.slug, name: p.name, kanji: p.kanji, tagline: p.tagline, event: p.event,
    role: p.role, award: p.award, period: p.period,
  })),
  upcoming: UPCOMING ? { name: UPCOMING.name, kanji: UPCOMING.kanji, tagline: UPCOMING.tagline.trim() } : null,
  hackathons: HACKATHONS_ORDERED.map((h) => ({
    id: h.id, title: h.title, issuer: h.issuer, date: h.date, sort: h.sort,
    placement: h.placement || null, rank: h.rank || null, note: h.note, project: h.project, photos: photos(h.id),
  })),
  hackathonCount: HACKATHON_COUNT,
  podiumCount: PODIUM_COUNT,
  peakMonth: HACKATHON_RECORD.peakMonth,
  certs: CERTS_ORDERED.map((c) => ({ name: c.name, issuer: c.issuer, issued: c.issued, expires: c.expires || null, badge: c.badge, id: c.id || null })),
  certCount: CERT_COUNT,
  certIssuers: CERT_ISSUERS,
  experience: TRACK.map((t) => ({
    kind: t.kind, note: t.note, org: t.org, title: t.title, period: t.period, place: t.place,
    logo: t.logo, body: t.body, impact: t.impact || [],
  })),
  core: CORE.map((c) => ({ name: c.name, role: c.role, count: c.count, icon: icon(c.name) })),
  stack: STACK.map((s) => ({ category: s.category, note: s.note || '', items: s.items.map((i) => ({ name: i.name, icon: icon(i.name) })) })),
  projectTotal: PROJECT_TOTAL,
}
fs.writeFileSync(path.join(here, 'portfolio.json'), JSON.stringify(snapshot, null, 2) + '\n')
console.log(`card/portfolio.json · ${snapshot.projects.length} projects, ${snapshot.hackathons.length} hackathons, ${snapshot.certs.length} certs`)

/* ── Pictures ── */

const ff = (args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: 'inherit' })

/* A PNG with a broken eXIf chunk stops ffmpeg's decoder although the
   picture itself is fine. A copy with that one chunk dropped decodes
   cleanly; the pixels are not touched. */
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

/* A still, fitted to w×h (cropped to fill, from the top, when both are
   given: a screenshot's top is where its headline is). */
function still(src, name, w, h, q = 86) {
  /* Width only: never wider than the source, so nothing is blown up. */
  const vf = h
    ? `scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h}:(iw-${w})/2:0`
    : `scale=w='min(${w},iw)':h=-2:flags=lanczos`
  ff(['-i', clean(src), '-frames:v', '1', '-vf', vf, '-pix_fmt', 'yuva420p', '-c:v', 'libwebp',
    '-quality', String(q), '-compression_level', '6', path.join(out, `${name}.webp`)])
}

const firstIn = (dir, re = /\.(png|jpe?g|webp)$/i) => {
  const f = fs.readdirSync(dir).find((x) => re.test(x))
  return f ? path.join(dir, f) : null
}

for (const p of ORDERED) still(firstIn(pub(`work/${p.slug}`)), `work-${p.slug}`, 640, 480)
for (const h of HACKATHONS_ORDERED) {
  const cover = firstIn(hackDir(h.id), /^cover\./i)
  if (cover) still(cover, `hack-${h.id}`, 640, 360)
}

/* Each section's backdrop, as personal mode lays it. They sit under an
   82–90% wash, so a lighter encode costs nothing anyone can see. */
const PLATES = {
  work: 'worksbackground.jpg',
  experience: 'experiencebg.jpg',
  stack: 'technologybg.jpg',
  hackathons: 'hackathonsbg.webp',
  certs: 'certsbg.jpg',
  contact: 'contactsection.webp',
}
for (const [k, f] of Object.entries(PLATES)) still(pub(`profile/${f}`), `bg-${k}`, 1200, 0, 72)
still(pub('profile/katana.webp'), 'katana', 180, 0, 90)
for (const c of CERTS_ORDERED) still(pub(`certs/${c.badge}`), `cert-${c.badge.replace(/\.\w+$/, '')}`, 200)
for (const t of TRACK) if (t.logo) still(pub(`orgs/${t.logo}`), `org-${t.logo.replace(/\.\w+$/, '')}`, 200)

let bytes = 0
for (const f of fs.readdirSync(out)) bytes += fs.statSync(path.join(out, f)).size
console.log(`card/img · ${fs.readdirSync(out).length} files, ${(bytes / 1024).toFixed(0)} KB`)
