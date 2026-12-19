/* Draws card/wrapped.svg: the year so far on GitHub, set in the same
   hand as mizuuu.vercel.app. Black ground, hairlines, mincho kanji over
   mono kickers, Outfit for the figures, the two-tone claim from the
   contact section, and the brushed 水 from the professional card.

     GITHUB_TOKEN=... node card/generate.mjs

   No dependencies: Node 18+ for fetch. The fonts are already embedded
   in card/fonts.css (card/build-fonts.mjs), so nothing here needs a
   package. Run daily by .github/workflows/card.yml.

   The token decides what is counted. The workflow's own token sees
   public repositories only; a read-only personal token in the
   CARD_TOKEN secret lets private repositories count towards stars and
   languages too. Contributions are the same either way, as long as the
   profile shows private contributions. */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const LOGIN = process.env.CARD_LOGIN || 'Mizunandayo'
const ROLE = 'Agentic AI Engineer · Philippines'
const SITE = 'mizuuu.vercel.app'
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
if (!TOKEN) {
  console.error('Set GITHUB_TOKEN (or GH_TOKEN).')
  process.exit(1)
}

/* The card's calendar: its year and the "updated" date. Manila, where
   the work happens, not the runner's UTC. */
const TZ = process.env.CARD_TZ || 'Asia/Manila'
const now = new Date()
const part = (o) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, ...o }).format(now)
const YEAR = Number(part({ year: 'numeric' }))

/* ── Data ── */

const QUERY = `query($login:String!,$from:DateTime!,$to:DateTime!){
  user(login:$login){
    name avatarUrl
    contributionsCollection(from:$from,to:$to){
      contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } }
    }
    repositories(first:100, ownerAffiliations:OWNER, isFork:false){
      nodes{ stargazerCount languages(first:10, orderBy:{field:SIZE, direction:DESC}){ edges{ size node{ name } } } }
    }
  }
}`

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'mizu-card' },
    body: JSON.stringify({ query, variables }),
  })
  const body = await res.json()
  if (!res.ok || body.errors) throw new Error(JSON.stringify(body.errors || body))
  return body.data
}

const { user } = await gql(QUERY, {
  login: LOGIN,
  from: `${YEAR}-01-01T00:00:00Z`,
  to: `${YEAR}-12-31T23:59:59Z`,
})

const cal = user.contributionsCollection.contributionCalendar
const weeks = cal.weeks.map((w) => w.contributionDays)
const days = weeks.flat()
const total = cal.totalContributions
const active = days.filter((d) => d.contributionCount > 0).length

let streak = 0
for (let run = 0, k = 0; k < days.length; k++) {
  run = days[k].contributionCount > 0 ? run + 1 : 0
  streak = Math.max(streak, run)
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const byMonth = Array(12).fill(0)
const byDay = Array(7).fill(0)
for (const d of days) {
  const t = new Date(`${d.date}T00:00:00Z`)
  byMonth[t.getUTCMonth()] += d.contributionCount
  byDay[t.getUTCDay()] += d.contributionCount
}
const top = (a) => a.indexOf(Math.max(...a))
const bestMonth = total ? MONTHS[top(byMonth)] : '—'
const bestDay = total ? WEEKDAYS[top(byDay)] : '—'

const repos = user.repositories.nodes
const stars = repos.reduce((s, r) => s + r.stargazerCount, 0)
const bytes = new Map()
for (const r of repos) for (const e of r.languages.edges) bytes.set(e.node.name, (bytes.get(e.node.name) || 0) + e.size)
const allBytes = [...bytes.values()].reduce((s, v) => s + v, 0) || 1
const ranked = [...bytes.entries()].sort((a, b) => b[1] - a[1])
const langs = ranked.slice(0, 4).map(([name, v]) => ({ name, share: v / allBytes }))
const rest = 1 - langs.reduce((s, l) => s + l.share, 0)
if (rest > 0.005) langs.push({ name: 'Other', share: rest })

async function avatar() {
  try {
    /* Twice the 56px it is drawn at. */
    const res = await fetch(`${user.avatarUrl}${user.avatarUrl.includes('?') ? '&' : '?'}s=112`)
    if (!res.ok) return null
    const type = res.headers.get('content-type') || 'image/png'
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`
  } catch {
    return null
  }
}
const face = await avatar()

/* ── Drawing ── */

const W = 1200
const P = 44
const INK = '#fafafa'
const DIM = '#a1a1aa'
const FAINT = '#71717a'
const TAIL = '#82828a'
const LINE = 'rgba(250,250,250,0.14)'
const HEAT = ['#18181b', '#3f3f46', '#71717a', '#a1a1aa', '#fafafa']
const BARS = ['#fafafa', '#a1a1aa', '#71717a', '#52525b', '#3f3f46']

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const num = (n) => n.toLocaleString('en-US')
const rise = (ms) => `class="rise" style="animation-delay:${ms}ms"`

/* A mincho pair over a mono word: 貢献 CONTRIBUTIONS. Mincho is set
   full-width, one em per character, so the word follows exactly.
   Nothing on the card is set under 20: GitHub draws it at about 0.7. */
const kicker = (x, y, jp, en) =>
  `<text x="${x}" y="${y}" class="j" font-size="20" fill="${INK}">${jp}</text>` +
  `<text x="${x + jp.length * 20 + 10}" y="${y - 1}" class="m" font-size="20" fill="${DIM}">${en}</text>`

/* The stat cells' heading: the mono word alone. */
const label = (x, y, en) => `<text x="${x}" y="${y - 1}" class="m" font-size="20" letter-spacing="1" fill="${DIM}">${en}</text>`

const cell = (x, y, w, h) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="rgba(255,255,255,0.025)" stroke="${LINE}"/>`

const brush = fs
  .readFileSync(path.join(here, 'brush.svg'), 'utf8')
  .replace(/^<svg[^>]*>/, `<svg x="190" y="70" width="480" height="480" viewBox="0 0 1000 1000" opacity="0.07">`)
  .replace("id='m'", "id='brush-mask'")
  .replace("<g mask='url(#m)'>", `<g mask='url(#brush-mask)' fill='${INK}'>`)

/* The graph: one column a week, Sunday at the top, in five greys rising
   to white, so the busiest days are the only bright ones. */
function heatmap(x, y, width) {
  const step = width / weeks.length
  const size = step * 0.78
  const peak = Math.max(1, ...days.map((d) => d.contributionCount))
  let out = ''
  weeks.forEach((week, c) => {
    let col = ''
    for (const d of week) {
      const row = new Date(`${d.date}T00:00:00Z`).getUTCDay()
      const n = d.contributionCount
      const lvl = n === 0 ? 0 : n <= peak * 0.25 ? 1 : n <= peak * 0.5 ? 2 : n <= peak * 0.75 ? 3 : 4
      col += `<rect x="${(x + c * step).toFixed(1)}" y="${(y + row * step).toFixed(1)}" width="${size.toFixed(1)}" height="${size.toFixed(1)}" rx="1.6" fill="${HEAT[lvl]}"/>`
    }
    out += `<g class="wk" style="animation-delay:${300 + c * 12}ms">${col}</g>`
  })
  return out
}

/* Twelve bars, the best month in white. */
function months(x, y, width, height) {
  const peak = Math.max(1, ...byMonth)
  const step = width / 12
  const best = top(byMonth)
  return byMonth
    .map((v, m) => {
      const h = Math.max(3, (v / peak) * height)
      return `<rect class="bar" style="animation-delay:${400 + m * 40}ms" x="${(x + m * step).toFixed(1)}" y="${(y - h).toFixed(1)}" width="${(step * 0.62).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${m === best && total ? INK : '#3f3f46'}"/>`
    })
    .join('')
}

/* The bar in five greys, then a key laid out by the length of each
   label rather than in equal slots, which a long name overran. JetBrains
   Mono is 0.6em a character, so the widths are exact. */
function languages(x, y, width, draw = true) {
  const gap = 3
  const usable = width - gap * (langs.length - 1)
  let at = x
  let bar = ''
  langs.forEach((l, k) => {
    const w = Math.max(4, l.share * usable)
    bar += `<rect x="${at.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="12" rx="3" fill="${BARS[k]}"/>`
    at += w + gap
  })

  /* At a size that still reads at README width the key no longer fits
     on one line, so it wraps onto a second. */
  const FS = 20
  const items = langs.map((l, k) => {
    const label = `${l.name} ${Math.round(l.share * 100)}%`
    return { l, k, label, w: 14 + 10 + label.length * FS * 0.6 }
  })
  const space = 28
  let kx = x
  let ky = y + 32
  let key = ''
  for (const { l, k, w } of items) {
    if (kx > x && kx + w > x + width) {
      kx = x
      ky += 34
    }
    key +=
      `<rect x="${kx.toFixed(1)}" y="${ky}" width="14" height="14" rx="2" fill="${BARS[k]}"/>` +
      `<text x="${(kx + 24).toFixed(1)}" y="${ky + 15}" class="m" font-size="${FS}" fill="${DIM}">${esc(l.name)} <tspan fill="${FAINT}">${Math.round(l.share * 100)}%</tspan></text>`
    kx += w + space
  }
  return draw ? bar + key : ky + 15
}

const updated = `${part({ day: 'numeric' })} ${part({ month: 'short' }).toUpperCase()} ${YEAR}`
const fonts = fs.readFileSync(path.join(here, 'fonts.css'), 'utf8')

/* Right column: three rows of hairline cells, bottom edge level with
   the foot of the graph on the left. */
const R0 = 560
const R1 = W - P
const RW = R1 - R0
const G = 12
const aW = 330
const bX = R0 + aW + G
const third = (RW - 2 * G) / 3

/* The languages cell grows with its key, and the card with it; the
   graph on the left sits level with its foot. */
const LB = languages(R0 + 20, 456, RW - 40, false) + 28
const FOOT = LB + 22
const H = FOOT + 52
const step = 456 / weeks.length
const GY = Math.round(LB - 6 * step - step * 0.78)

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">${esc(user.name || LOGIN)}, ${YEAR} on GitHub</title>
<desc id="d">${num(total)} contributions in ${YEAR}, longest streak ${streak} days, best month ${bestMonth}, best day ${bestDay}, ${stars} stars. Top language ${esc(langs[0]?.name || 'none')}.</desc>
<style>
${fonts}
.o{font-family:'Outfit',sans-serif;font-weight:900}
.p5{font-family:'Poppins',sans-serif;font-weight:500}
.p6{font-family:'Poppins',sans-serif;font-weight:600}
.m{font-family:'JetBrains Mono',monospace;font-weight:600}
.j{font-family:'Shippori Mincho',serif;font-weight:800}
@keyframes up{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes grow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes fade{from{opacity:0}to{opacity:1}}
.rise{animation:up .9s cubic-bezier(.16,1,.3,1) both}
.bar{transform-box:fill-box;transform-origin:50% 100%;animation:grow .9s cubic-bezier(.16,1,.3,1) both}
.wk{animation:fade .6s ease both}
@media (prefers-reduced-motion:reduce){.rise,.bar,.wk{animation:none}}
</style>
<defs><clipPath id="face"><circle cx="${P + 28}" cy="122" r="28"/></clipPath></defs>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="22" fill="#0a0a0b" stroke="rgba(250,250,250,0.12)"/>
${brush}

<g ${rise(0)}>
  <text x="${P}" y="62" class="j" font-size="24" fill="${INK}">年報</text>
  <text x="${P + 62}" y="60" class="m" font-size="20" letter-spacing="2" fill="${DIM}">ANNUAL REPORT</text>
  <line x1="${P + 266}" y1="54" x2="${R1 - 148}" y2="54" stroke="${LINE}"/>
  <text x="${R1}" y="60" class="m" font-size="20" letter-spacing="2" fill="${DIM}" text-anchor="end">MIZU-${YEAR}</text>
</g>

<g ${rise(80)}>
  ${face ? `<image href="${face}" x="${P}" y="94" width="56" height="56" clip-path="url(#face)" preserveAspectRatio="xMidYMid slice"/>` : `<text x="${P + 28}" y="133" class="j" font-size="30" fill="${INK}" text-anchor="middle">水</text>`}
  <circle cx="${P + 28}" cy="122" r="28.5" fill="none" stroke="${LINE}"/>
  <text x="${P + 74}" y="116" class="p6" font-size="24" fill="${INK}">${esc(user.name || LOGIN)}</text>
  <text x="${P + 74}" y="146" class="m" font-size="20" fill="${DIM}">@${esc(LOGIN)}</text>
</g>

<g ${rise(160)}>
  <text x="${P - 4}" y="282" class="o" font-size="118" letter-spacing="-5" fill="${INK}">My</text>
  <text x="${P - 4}" y="388" class="o" font-size="118" letter-spacing="-5" fill="${TAIL}">${YEAR}.</text>
  <text x="${P}" y="432" class="m" font-size="20" letter-spacing="1" fill="${DIM}">${esc(ROLE.toUpperCase())}</text>
</g>

<g ${rise(240)}>${kicker(P, Math.max(476, GY - 16), '草', 'CONTRIBUTION GRAPH')}</g>
${heatmap(P, Math.max(492, GY), 456)}

<g ${rise(120)}>
  ${cell(R0, 92, aW, 160)}
  ${label(R0 + 20, 124, 'CONTRIBUTIONS')}
  <text x="${R0 + 16}" y="214" class="o" font-size="84" letter-spacing="-3" fill="${INK}">${num(total)}</text>
  <text x="${R0 + 20}" y="240" class="p5" font-size="20" fill="${DIM}">${active} active days</text>
</g>
${months(R0 + aW - 140, 232, 124, 78)}

<g ${rise(180)}>
  ${cell(bX, 92, R1 - bX, 160)}
  ${label(bX + 20, 124, 'LONGEST STREAK')}
  <text x="${bX + 16}" y="214" class="o" font-size="84" letter-spacing="-3" fill="${INK}">${streak}</text>
  <text x="${bX + 20}" y="240" class="p5" font-size="20" fill="${DIM}">days in a row</text>
</g>

<g ${rise(240)}>
  ${cell(R0, 264, third, 120)}
  ${label(R0 + 20, 296, 'BEST MONTH')}
  <text x="${R0 + 18}" y="358" class="o" font-size="46" letter-spacing="-1.5" fill="${INK}">${esc(bestMonth.slice(0, 3))}</text>
</g>
<g ${rise(290)}>
  ${cell(R0 + third + G, 264, third, 120)}
  ${label(R0 + third + G + 20, 296, 'BEST DAY')}
  <text x="${R0 + third + G + 18}" y="358" class="o" font-size="46" letter-spacing="-1.5" fill="${INK}">${esc(bestDay)}</text>
</g>
<g ${rise(340)}>
  ${cell(R0 + 2 * (third + G), 264, third, 120)}
  ${label(R0 + 2 * (third + G) + 20, 296, 'STARS')}
  <text x="${R0 + 2 * (third + G) + 18}" y="358" class="o" font-size="46" letter-spacing="-1.5" fill="${INK}">${num(stars)}</text>
</g>

<g ${rise(400)}>
  ${cell(R0, 396, RW, LB - 396)}
  ${label(R0 + 20, 428, 'LANGUAGES')}
  <text x="${R1 - 20}" y="430" class="p6" font-size="20" fill="${INK}" text-anchor="end">${esc(langs[0]?.name || '')}</text>
  ${languages(R0 + 20, 456, RW - 40)}
</g>

<line x1="${P}" y1="${FOOT}" x2="${R1}" y2="${FOOT}" stroke="${LINE}"/>
<text x="${P}" y="${FOOT + 30}" class="m" font-size="20" letter-spacing="0.6" fill="${DIM}">${SITE}</text>
<text x="${R1}" y="${FOOT + 30}" class="m" font-size="20" letter-spacing="1" fill="${FAINT}" text-anchor="end">UPDATED ${updated}</text>
</svg>
`

fs.writeFileSync(path.join(here, 'wrapped.svg'), svg)
console.log(
  `card/wrapped.svg ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB · ${total} contributions, streak ${streak}, ` +
    `${bestMonth}, ${bestDay}, ${stars} stars, ${langs.map((l) => `${l.name} ${Math.round(l.share * 100)}%`).join(', ')}`
)
