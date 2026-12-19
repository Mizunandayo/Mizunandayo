/* Draws the README's portfolio panels from card/portfolio.json and the
   pictures in card/img/, the way the portfolio's personal mode lays each
   section out, over that section's own photo plate:

     work.svg        作品, the nine project cards
     experience.svg  履歴, experience and education
     stack.svg       道具箱, the core tools and the way to the rest
     hackathons.svg  挑戦, two years either side of the katana
     certs.svg       認定証, the framed sheet of badges
     contact.svg     名刺, Ambition, Passion, Discipline.

   Local only (needs subset-font, see package.json):

     npm i && node card/panels.mjs

   The year card, card/wrapped.svg, is drawn by card/generate.mjs, daily,
   by the workflow. These panels only change when the portfolio does. */

import fs from 'node:fs'
import path from 'node:path'
import {
  W, P, INK, SOFT, DIM, FAINT, TAIL, LINE, GROUND, EASE,
  esc, rise, plate, crest, mark, img, marquee, textW, wrap, clip, id, svgDoc, here,
} from './lib.mjs'

const D = JSON.parse(fs.readFileSync(path.join(here, 'portfolio.json'), 'utf8'))
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const ym = (s) => `${MON[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}`
const pad2 = (n) => String(n).padStart(2, '0')
/* Podium places as the portfolio words them, with the medal's kanji. */
const MEDAL = { 1: ['金', 'CHAMPION'], 2: ['銀', '1ST RUNNER-UP'], 3: ['銅', '2ND RUNNER-UP'] }
const rankOf = (a) => (/1st/i.test(a || '') ? 2 : /2nd/i.test(a || '') ? 3 : /champ|winner/i.test(a || '') ? 1 : null)
/* The shelf's label plates, as Stack.jsx names them. */
const SHELF = {
  'Languages': '言語', 'AI & Agents': '知能', 'GPU & Inference': '演算', 'Speech & Language': '音声',
  'Vision & Physics': '視覚', 'Web Data': '採取', 'Frontend': '表', 'Backend': '裏',
  'Data & Infrastructure': '基盤', 'Security & Quality': '守護', 'Tooling': '道具',
}

async function save(name, doc) {
  const svg = await svgDoc({ name, ...doc })
  fs.writeFileSync(path.join(here, name), svg)
  console.log(`card/${name} ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB · ${doc.h}px tall`)
}

/* Mono text is 0.6em a glyph; letter-spacing adds to every one. */
const monoW = (s, size, ls = 0) => String(s).length * (size * 0.6 + ls)

/* A white chip, black type: the medal and its place. */
function medal(x, y, rank, anchor = 'start') {
  const [kj, label] = MEDAL[rank]
  const w = 16 + 20 + 10 + monoW(label, 20, 0.8) + 16
  const x0 = anchor === 'end' ? x - w : x
  return `<rect x="${x0.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="40" rx="20" fill="${INK}"/>
<text x="${(x0 + 16).toFixed(1)}" y="${y + 28}" class="j" font-size="20" fill="${GROUND}">${kj}</text>
<text x="${(x0 + 46).toFixed(1)}" y="${y + 27}" class="m" font-size="20" letter-spacing="0.8" fill="${GROUND}">${label}</text>`
}

/* Lines of text, one per row, at a fixed leading. */
const lines = (x, y, ls, lh, attrs) => ls.map((l, k) => `<text x="${x}" y="${y + k * lh}" ${attrs}>${esc(l)}</text>`).join('')


/* ─────────────────────────────────────────── work ── */

async function work() {
  const n = D.projects.length
  const solo = D.projects.filter((p) => /solo/i.test(p.role)).length
  const cols = 3
  const gap = 24
  const cw = (W - 2 * P - gap * (cols - 1)) / cols
  const ih = Math.round(cw * 0.75)
  const pad = 24
  const tw = cw - 2 * pad

  /* The card: the screenshot fading into the card, then three lines of
     copy and nothing else: the name, where it was built, what it does.
     Every card keeps the same slots, so the rows line up. */
  const EV = 20
  const EL = 28
  const TG = 22
  const TL = 31
  const prep = D.projects.map((p) => ({
    p,
    /* The event's own name, without the track or role after the dash. */
    ev: wrap(p.event.split(' - ')[0], tw, EV, 'p', 2),
    tag: wrap(p.tagline, tw, TG, 'p', 2),
  }))
  const evN = Math.max(...prep.map((c) => c.ev.length))
  const tgN = Math.max(...prep.map((c) => c.tag.length))
  const nameAt = ih + 54
  const evAt = nameAt + 38
  const tagAt = evAt + (evN - 1) * EL + 44
  const ch = tagAt + (tgN - 1) * TL + 38
  const fade = id('wf')

  function card({ p, ev, tag }, x, y, k) {
    const c = id('wc')
    const rank = rankOf(p.award)
    /* A long name steps down until its kanji still fits beside it. */
    let ns = 32
    while (ns > 24 && textW(p.name, ns, 'o') + 12 + [...p.kanji].length * Math.max(20, ns * 0.7) > tw) ns--
    const X = x.toFixed(1)
    const tx = (x + pad).toFixed(1)
    return `<g ${rise(150 + k * 70)}>
  <rect x="${X}" y="${y}" width="${cw.toFixed(1)}" height="${ch}" rx="6" fill="#131313" fill-opacity="0.96"/>
  <clipPath id="${c}"><rect x="${X}" y="${y}" width="${cw.toFixed(1)}" height="${ih}" rx="6"/></clipPath>
  <g clip-path="url(#${c})">
    <image class="kb" style="animation-delay:-${(k * 2.3).toFixed(1)}s" href="${img(`work-${p.slug}`)}" x="${X}" y="${y}" width="${cw.toFixed(1)}" height="${ih}" preserveAspectRatio="xMidYMin slice"/>
    <rect x="${X}" y="${y}" width="${cw.toFixed(1)}" height="${ih}" fill="url(#${fade})"/>
  </g>
  ${rank ? medal(x + cw - 14, y + 14, rank, 'end') : ''}
  <text x="${tx}" y="${y + nameAt}" class="o" font-size="${ns}" letter-spacing="${(-ns * 0.027).toFixed(1)}" fill="${INK}">${esc(p.name)}<tspan dx="12" class="j" font-size="${Math.max(20, Math.round(ns * 0.7))}" fill="${TAIL}" letter-spacing="0">${esc(p.kanji)}</tspan></text>
  ${lines(tx, y + evAt, ev, EL, `class="p5" font-size="${EV}" fill="${FAINT}"`)}
  ${lines(tx, y + tagAt, tag, TL, `class="p5" font-size="${TG}" fill="${SOFT}"`)}
</g>`
  }

  /* The masthead: 作品 between two ruled labels. */
  const MY = 140
  const l1 = '5/5 MI-SERIES'
  const l2 = `${n} SHIPPED · ${solo === 5 ? 'FIVE' : solo} SOLO IN ≤8 DAYS`
  const mast = `<g ${rise(0)}>
  <text x="${P}" y="${MY + 10}" class="m" font-size="20" letter-spacing="0.5" fill="${SOFT}">${l1}</text>
  <line x1="${P}" y1="${MY + 30}" x2="${W / 2 - 124}" y2="${MY + 30}" stroke="rgba(250,250,250,0.5)" stroke-width="1.5"/>
  <text x="${W / 2 + 13}" y="${MY}" class="j" font-size="64" letter-spacing="26" fill="${INK}" text-anchor="middle">作品</text>
  <text x="${W / 2 + 2}" y="${MY + 36}" class="m" font-size="20" letter-spacing="4" fill="${SOFT}" text-anchor="middle">SELECTED WORK</text>
  <text x="${W - P}" y="${MY + 10}" class="m" font-size="20" letter-spacing="0.2" fill="${SOFT}" text-anchor="end">${esc(l2)}</text>
  <line x1="${W / 2 + 124}" y1="${MY + 30}" x2="${W - P}" y2="${MY + 30}" stroke="rgba(250,250,250,0.5)" stroke-width="1.5"/>
</g>
<defs><linearGradient id="${fade}" x1="0" x2="0" y1="0" y2="1">
  <stop offset="0.62" stop-color="#131313" stop-opacity="0"/><stop offset="1" stop-color="#131313"/>
</linearGradient></defs>`

  const GT = MY + 104
  const rows = Math.ceil(n / cols)
  let cards = ''
  prep.forEach((c, k) => {
    const row = Math.floor(k / cols)
    const inRow = Math.min(cols, n - row * cols)
    const x = P + (W - 2 * P - inRow * cw - (inRow - 1) * gap) / 2 + (k % cols) * (cw + gap)
    cards += card(c, x, GT + row * (ch + gap), k)
  })

  /* The plate that has nothing behind it yet, spanning the grid. */
  let y = GT + rows * (ch + gap)
  const u = D.upcoming
  let teaser = ''
  if (u) {
    const th = 132
    teaser = `<g ${rise(150 + n * 70)}>
  <rect x="${P}" y="${y}" width="${W - 2 * P}" height="${th}" rx="6" fill="#131313" fill-opacity="0.9"/>
  <text x="${P + 44}" y="${y + 98}" class="j" font-size="80" fill="#3f3f46">${esc(u.kanji)}</text>
  <text x="${P + 160}" y="${y + 58}" class="o" font-size="32" letter-spacing="-0.8" fill="${INK}">${esc(u.name)}<tspan dx="14" class="m" font-size="20" letter-spacing="2" fill="${FAINT}">COMING SOON</tspan></text>
  <text x="${P + 160}" y="${y + 94}" class="p5" font-size="22" fill="${SOFT}">${esc(u.tagline)}</text>
</g>`
    y += th
  }
  const H = y + 64

  const css = `
@keyframes kb{from{transform:scale(1.001)}to{transform:scale(1.06)}}
.kb{transform-box:fill-box;transform-origin:50% 30%;animation:kb 18s ease-in-out infinite alternate}
`
  await save('work.svg', {
    h: H,
    title: `Selected Work: ${n} shipped projects`,
    desc: D.projects.map((p) => `${p.name}: ${p.tagline}${p.award ? ` (${p.award.replace(/[^\w\s-]/g, '').trim()})` : ''}`).join('. '),
    body: `${plate(H, 'work')}${mast}${cards}${teaser}`,
    css,
  })
}

/* ───────────────────────────────────── experience ── */

async function experience() {
  const h = crest({ label: 'Experience & Education', kanji: '履歴', lines: ['Shipping production', 'software.'] })
  const gap = 32
  const bw = (W - 2 * P - gap) / 2
  const pad = 40
  const cw = bw - 2 * pad
  const top = h.bottom + 76

  /* Two plain boxes, the same few lines in each: logo, kind, where,
     what, when. The full story is on the portfolio. */
  /* The Outfit estimate runs about a tenth wide at this weight. */
  const prep = D.experience.map((e) => ({ e, org: wrap(e.org, cw * 1.1, 27, 'o', 2) }))
  const orgN = Math.max(...prep.map((p) => p.org.length))
  const kindAt = pad + 108 + 52
  const orgAt = kindAt + 48
  const titleAt = orgAt + (orgN - 1) * 34 + 38
  const ruleAt = titleAt + 32
  const periodAt = ruleAt + 44
  const placeAt = periodAt + 32
  const bh = placeAt + pad
  const boxes = prep.map(({ e, org }, k) => {
    const x = P + k * (bw + gap)
    const cx = x + pad
    const y = top
    const c = id('lg')
    return `<g ${rise(200 + k * 140)}>
  <rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="8" fill="#111111" fill-opacity="0.92"/>
  <clipPath id="${c}"><circle cx="${cx + 54}" cy="${y + pad + 54}" r="54"/></clipPath>
  <circle cx="${cx + 54}" cy="${y + pad + 54}" r="54" fill="#fff"/>
  <image href="${img(`org-${e.logo.replace(/\.\w+$/, '')}`)}" x="${cx}" y="${y + pad}" width="108" height="108" preserveAspectRatio="xMidYMid meet" clip-path="url(#${c})"/>
  <text x="${cx}" y="${y + kindAt}" class="m" font-size="20" letter-spacing="1" fill="${SOFT}">${esc(e.kind.toUpperCase())}${e.note ? `<tspan fill="${FAINT}"> · ${esc(e.note.toUpperCase())}</tspan>` : ''}</text>
  ${lines(cx, y + orgAt, org, 34, `class="o" font-size="27" letter-spacing="-0.7" fill="${INK}"`)}
  <text x="${cx}" y="${y + titleAt}" class="p5" font-size="23" fill="${DIM}">${esc(e.title)}</text>
  <line x1="${cx}" y1="${y + ruleAt}" x2="${cx + cw}" y2="${y + ruleAt}" stroke="${LINE}"/>
  <text x="${cx}" y="${y + periodAt}" class="m" font-size="20" letter-spacing="0.6" fill="${INK}">${esc(e.period.toUpperCase().replace(' - ', ' – '))}</text>
  <text x="${cx}" y="${y + placeAt}" class="m" font-size="20" letter-spacing="0.4" fill="${FAINT}">${esc(e.place.toUpperCase())}</text>
</g>`
  })
  const H = top + bh + 72
  await save('experience.svg', {
    h: H,
    title: 'Experience and education',
    desc: D.experience.map((e) => `${e.title}, ${e.org}, ${e.period}.`).join(' '),
    body: `${plate(H, 'experience', { tint: '7,7,7' })}${h.svg}${boxes.join('\n')}`,
  })
}

/* ────────────────────────────────────────── stack ── */

async function stack() {
  const h = crest({
    label: 'Technology',
    kanji: '道具箱',
    lines: ['What I build with.'],
  })

  /* The core tools: icon, name, what for, how many projects. */
  const per = 5
  const colW = (W - 2 * P) / per
  const rowH = 236
  const C0 = h.bottom + 80
  const core = D.core.map((c, k) => {
    const row = Math.floor(k / per)
    const inRow = Math.min(per, D.core.length - row * per)
    const cx = P + (W - 2 * P - inRow * colW) / 2 + (k % per) * colW + colW / 2
    const y = C0 + row * rowH
    const role = wrap(c.role, colW - 20, 20, 'p', 2)
    return `<g class="pop" style="animation-delay:${200 + k * 70}ms">
  ${c.icon ? mark(cx - 28, y, 56, c.icon) : ''}
  <text x="${cx}" y="${y + 98}" class="o" font-size="27" letter-spacing="-0.6" fill="${INK}" text-anchor="middle">${esc(c.name)}</text>
  ${lines(cx, y + 130, role, 26, `class="p5" font-size="20" fill="${DIM}" text-anchor="middle"`)}
  <text x="${cx}" y="${y + 138 + role.length * 26 + 8}" class="m" font-size="20" letter-spacing="0.6" fill="${FAINT}" text-anchor="middle">${c.count}/${D.projectTotal} PROJECTS</text>
</g>`
  })
  const coreEnd = C0 + Math.ceil(D.core.length / per) * rowH

  /* Everything past the core lives on the portfolio: one line saying how
     much more there is, and the way there. The whole panel links to it
     from the README. */
  const coreNames = new Set(D.core.map((c) => c.name))
  const others = new Set(D.stack.flatMap((s) => s.items.map((i) => i.name)).filter((nm) => !coreNames.has(nm))).size
  let y = coreEnd + 40
  const rule = `<line x1="${W / 2 - 220}" y1="${y}" x2="${W / 2 + 220}" y2="${y}" stroke="rgba(250,250,250,0.16)"/>`
  y += 66
  const label = `<text x="${W / 2 + 3}" y="${y}" class="m" font-size="20" letter-spacing="6" fill="${SOFT}" text-anchor="middle">AND THERE IS MORE</text>`
  const lede = wrap(`${others}+ other tools across ${D.stack.length} categories, from agents and inference to infrastructure and security, all on the portfolio.`, 860, 24, 'p', 3)
  y += 54
  const ledeSvg = lines(W / 2, y, lede, 36, `class="p5" font-size="24" fill="${DIM}" text-anchor="middle"`)
  y += (lede.length - 1) * 36 + 46
  const btn = 'SEE EVERYTHING I HAVE SHIPPED WITH'
  const bw = monoW(btn, 20, 1.6) + 110
  const bh = 68
  const bx = W / 2 - bw / 2
  const button = `<rect x="${bx.toFixed(1)}" y="${y}" width="${bw.toFixed(1)}" height="${bh}" rx="${bh / 2}" fill="#fafafa" fill-opacity="0.06" stroke="rgba(250,250,250,0.55)" stroke-width="1.5"/>
<text x="${(bx + 40).toFixed(1)}" y="${y + 41}" class="m" font-size="20" letter-spacing="1.6" fill="${INK}">${btn}</text>
<g class="nudge"><text x="${(bx + bw - 56).toFixed(1)}" y="${y + 43}" class="p6" font-size="26" fill="${INK}">→</text></g>`
  y += bh + 50
  const url = `<text x="${W / 2}" y="${y}" class="m" font-size="20" letter-spacing="1" fill="${FAINT}" text-anchor="middle">mizuuu.vercel.app/#stack</text>`
  const H = y + 70

  const body = `${plate(H, 'stack')}${h.svg}
${core.join('\n')}
<g ${rise(500)}>${rule}${label}${ledeSvg}${button}${url}</g>`
  await save('stack.svg', {
    h: H,
    title: 'What I build with',
    desc: `Core: ${D.core.map((c) => `${c.name} (${c.count} of ${D.projectTotal} projects)`).join(', ')}. ${others}+ other tools across ${D.stack.length} categories on the portfolio.`,
    body,
    css: `
@keyframes nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(7px)}}
.nudge{animation:nudge 1.8s ease-in-out infinite}
`,
  })
}

/* ───────────────────────────────────── hackathons ── */

async function hackathons() {
  const h = crest({
    label: 'Hackathons',
    kanji: '挑戦',
    lines: ['Relentless execution!'],
    lede: `Placed at the first attempt, and ${D.podiumCount} podium finishes since — with ${D.peakMonth} entered inside a single month at the peak.`,
  })
  /* Two years side by side, oldest on the left, the katana between. */
  const SP = 132
  const colW = (W - 2 * P - SP) / 2
  const IH = Math.round((colW * 9) / 16)
  const years = [...new Set(D.hackathons.map((x) => x.sort.slice(0, 4)))].sort().slice(-2)
  const top = h.bottom + 90
  let k = 0
  const cols = years.map((yr, i) => {
    const x0 = P + i * (colW + SP)
    const items = D.hackathons.filter((x) => x.sort.startsWith(yr))
    let out = `<g ${rise(150 + i * 80)}>
  <text x="${x0}" y="${top + 50}" class="o" font-size="56" letter-spacing="-2.4" fill="${INK}">${yr}</text>
  <text x="${x0 + colW}" y="${top + 46}" class="m" font-size="20" letter-spacing="1.4" fill="${FAINT}" text-anchor="end">${items.length} ${items.length === 1 ? 'ENTRY' : 'ENTRIES'}</text>
  <line x1="${x0}" y1="${top + 80}" x2="${x0 + colW}" y2="${top + 80}" stroke="rgba(250,250,250,0.2)"/>
</g>`
    let y = top + 114
    for (const x of items) {
      const c = id('hc')
      const cover = img(`hack-${x.id}`)
      let card = `<clipPath id="${c}"><rect x="${x0}" y="${y}" width="${colW}" height="${IH}" rx="8"/></clipPath>` +
        (cover ? `<image href="${cover}" x="${x0}" y="${y}" width="${colW}" height="${IH}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${c})"/>` : `<rect x="${x0}" y="${y}" width="${colW}" height="${IH}" rx="8" fill="#141414"/>`) +
        `<rect x="${x0}" y="${y}" width="${colW}" height="${IH}" rx="8" fill="none" stroke="rgba(250,250,250,0.1)"/>`
      if (x.rank) card += medal(x0 + 14, y + 14, x.rank)
      let ty = y + IH + 44
      const date = ym(x.sort)
      card += `<text x="${x0}" y="${ty}" class="m" font-size="20" letter-spacing="0.6" fill="${INK}">${date}<tspan fill="${FAINT}"> · ${esc(clip(x.issuer.toUpperCase(), colW - monoW(date, 20, 0.6) - 40, 20 * 1.05, 'm'))}</tspan></text>`
      const title = wrap(x.title, colW, 28, 'o', 2)
      ty += 46
      card += lines(x0, ty, title, 34, `class="o" font-size="28" letter-spacing="-0.8" fill="${INK}"`)
      ty += (title.length - 1) * 34 + 38
      const note = wrap(x.note, colW, 21, 'p', 2)
      card += lines(x0, ty, note, 31, `class="p5" font-size="21" fill="${DIM}"`)
      out += `<g ${rise(250 + k * 70)}>${card}</g>`
      y = ty + (note.length - 1) * 31 + 70
      k++
    }
    return { svg: out, bottom: y }
  })
  const bottom = Math.max(...cols.map((c) => c.bottom))
  const H = bottom + 20

  /* The spine: two hairlines with the katana hung between them. */
  const KW = 62
  const KH = Math.round((KW * 877) / 284)
  const sx = W / 2
  const spine = `<line x1="${sx - SP / 2 + 26}" y1="${top}" x2="${sx - SP / 2 + 26}" y2="${bottom - 40}" stroke="rgba(250,250,250,0.1)"/>
<line x1="${sx + SP / 2 - 26}" y1="${top}" x2="${sx + SP / 2 - 26}" y2="${bottom - 40}" stroke="rgba(250,250,250,0.1)"/>
<g class="float"><image href="${img('katana')}" x="${sx - KW / 2}" y="${top + 6}" width="${KW}" height="${KH}"/></g>`
  const css = `
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(10px)}}
.float{animation:float 6s ease-in-out infinite}
`
  await save('hackathons.svg', {
    h: H,
    title: `${D.hackathonCount} hackathons, ${D.podiumCount} podium finishes`,
    desc: D.hackathons.map((x) => `${x.title} (${x.date})${x.placement ? `, ${x.placement.replace(/[^\w\s-]/g, '').trim()}` : ''}: ${x.project}`).join('. '),
    body: `${plate(H, 'hackathons', { tint: '7,7,7', wash: 0.9, pool: [0.3, 0.05], rx: 0.72, ry: 0.58, stop: 0.78 })}${h.svg}${spine}${cols.map((c) => c.svg).join('')}`,
    css,
  })
}

/* ────────────────────────────────────────── certs ── */

async function certs() {
  /* The sheet: a ruled frame with a zigzag tab at its top left. */
  const FX = 34
  const FY = 56
  let y = FY + 100
  const label = `<text x="${W / 2 + 3}" y="${y}" class="m" font-size="20" letter-spacing="6" fill="${SOFT}" text-anchor="middle">CERTIFICATIONS</text>`
  y += 142
  const CS = 140
  const title = `<text x="${W / 2 + 5}" y="${y + 5}" class="o" font-size="${CS}" letter-spacing="${-CS * 0.03}" fill="#3f3f46" text-anchor="middle">CERTIFIED</text>
<text x="${W / 2}" y="${y}" class="o" font-size="${CS}" letter-spacing="${-CS * 0.03}" fill="${INK}" text-anchor="middle">CERTIFIED</text>`
  y += 68
  const word = `<text x="${W / 2 + 9}" y="${y}" class="j" font-size="36" letter-spacing="18" fill="${SOFT}" text-anchor="middle">認定証</text>`
  y += 38
  const rule = `<line x1="${P}" y1="${y}" x2="${W - P}" y2="${y}" stroke="rgba(250,250,250,0.7)" stroke-width="1.5"/>`
  y += 58
  const lede = `<text x="${W / 2}" y="${y}" class="p5" font-size="24" fill="${DIM}" text-anchor="middle">${D.certCount} certifications across ${D.certIssuers.length} issuers, newest first.</text>`
  y += 70

  /* The cards: a gabled top, the number, the badge, a 証 stamp, then
     the name, and the issuer, date and expiry under it. */
  const per = 3
  const gap = 20
  const cw = (W - 2 * P - gap * (per - 1)) / per
  const PK = 40
  const IMG = 176
  const prep = D.certs.map((c) => ({ c, name: wrap(c.name, cw - 44, 24, 'o', 3) }))
  const nameN = Math.max(...prep.map((p) => p.name.length))
  const nameAt = PK + 46 + IMG + 42
  const ch = nameAt + (nameN - 1) * 30 + 40 + 30 + 30
  const top = y
  const cards = prep.map(({ c, name }, k) => {
    const row = Math.floor(k / per)
    const inRow = Math.min(per, D.certs.length - row * per)
    const x = P + (W - 2 * P - inRow * cw - (inRow - 1) * gap) / 2 + (k % per) * (cw + gap)
    const cy = top + row * (ch + gap)
    const ix = x + cw / 2
    const iy = cy + PK + 46
    const ny = cy + nameAt
    const my = ny + (nameN - 1) * 30 + 40
    const tx = (x + 22).toFixed(1)
    const out = `<path d="M${x.toFixed(1)} ${cy + PK}L${ix.toFixed(1)} ${cy}L${(x + cw).toFixed(1)} ${cy + PK}V${cy + ch}H${x.toFixed(1)}Z" fill="#0e0e0e" fill-opacity="0.95" stroke="rgba(250,250,250,0.6)" stroke-width="1.2"/>
<text x="${ix.toFixed(1)}" y="${cy + PK + 26}" class="m" font-size="20" letter-spacing="3" fill="${SOFT}" text-anchor="middle">${pad2(k + 1)}</text>
<line x1="${x.toFixed(1)}" y1="${iy}" x2="${(x + cw).toFixed(1)}" y2="${iy}" stroke="rgba(250,250,250,0.22)"/>
<text x="${(x + 18).toFixed(1)}" y="${iy + 36}" class="j" font-size="20" fill="${FAINT}">認</text>
<text x="${(x + 18).toFixed(1)}" y="${iy + 60}" class="j" font-size="20" fill="${FAINT}">定</text>
<image href="${img(`cert-${c.badge.replace(/\.\w+$/, '')}`)}" x="${(ix - 68).toFixed(1)}" y="${iy + 20}" width="136" height="136"/>
<rect x="${(x + cw - 52).toFixed(1)}" y="${iy + IMG - 50}" width="34" height="34" fill="none" stroke="rgba(250,250,250,0.55)"/>
<text x="${(x + cw - 35).toFixed(1)}" y="${iy + IMG - 26}" class="j" font-size="20" fill="${SOFT}" text-anchor="middle">証</text>
<line x1="${x.toFixed(1)}" y1="${iy + IMG}" x2="${(x + cw).toFixed(1)}" y2="${iy + IMG}" stroke="rgba(250,250,250,0.22)"/>
${lines(tx, ny, name, 30, `class="o" font-size="24" letter-spacing="-0.4" fill="${INK}"`)}
<text x="${tx}" y="${my}" class="m" font-size="20" fill="${SOFT}">${esc(c.issuer)}<tspan fill="${DIM}"> · ${esc(c.issued)}</tspan></text>
<text x="${tx}" y="${my + 30}" class="m" font-size="20" fill="${FAINT}">${c.expires ? `exp ${esc(c.expires)}` : 'no expiry'}</text>`
    return `<g class="pop" style="animation-delay:${200 + k * 60}ms">${out}</g>`
  })
  const FB = top + Math.ceil(D.certs.length / per) * (ch + gap) - gap + 56
  const H = FB + 46
  let teeth = ''
  for (let t = 0; t < 16; t++) teeth += `M${FX + 56 + t * 12} ${FY + 3}l6 9l6 -9`
  const sheet = `<rect x="${FX}" y="${FY}" width="${W - 2 * FX}" height="${FB - FY}" fill="none" stroke="rgba(250,250,250,0.7)" stroke-width="1.5"/>
<rect x="${FX + 56}" y="${FY}" width="192" height="3" fill="${INK}"/>
<path d="${teeth}Z" fill="${INK}"/>`
  await save('certs.svg', {
    h: H,
    title: `${D.certCount} certifications`,
    desc: D.certs.map((c) => `${c.name} (${c.issuer}, ${c.issued})`).join('; '),
    body: `${plate(H, 'certs', { tint: '7,7,7', wash: 0.86 })}${sheet}
<g ${rise(0)}>${label}${title}${word}${rule}</g>
<g ${rise(150)}>${lede}</g>
${cards.join('\n')}`,
  })
}

/* ──────────────────────────────────────── contact ── */

/* Lucide-style strokes, as the contact strip draws them. */
const ICON = {
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
  pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
}
const stroke = (x, y, s, k) =>
  `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${DIM}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`

async function contact() {
  const pr = D.profile
  const H = 680
  const items = [
    ['mail', pr.email],
    ['linkedin', pr.linkedinShort],
    ['pin', pr.region],
  ]
  const FS = 20
  const SY = 596
  /* Semibold runs about 8% wider than the average the measure assumes. */
  const widths = items.map(([, t]) => 22 + 12 + textW(t, FS) * 1.08)
  const sep = 52
  const total = widths.reduce((s, w) => s + w, 0) + sep * (items.length - 1)
  let x = (W - total) / 2
  let strip = ''
  items.forEach(([k, t], i) => {
    if (i) strip += `<line x1="${(x - sep / 2).toFixed(1)}" y1="${SY - 17}" x2="${(x - sep / 2).toFixed(1)}" y2="${SY + 3}" stroke="rgba(250,250,250,0.22)"/>`
    strip += stroke(x.toFixed(1), SY - 18, 22, k) + `<text x="${(x + 34).toFixed(1)}" y="${SY}" class="p6" font-size="${FS}" fill="${SOFT}">${esc(t)}</text>`
    x += widths[i] + sep
  })
  const CS = 104
  const word = (t, y, fill, ms) =>
    `<g ${rise(ms)}><text x="${W / 2}" y="${y}" class="o" font-size="${CS}" letter-spacing="${-CS * 0.035}" fill="${fill}" text-anchor="middle">${t}</text></g>`
  const body = `${plate(H, 'contact', { tint: '7,7,7', wash: 0.42, pool: [0.82, 0.55], rx: 0.72, ry: 0.62, cy: 0.5 })}
<g ${rise(0)}>
  <text x="${P}" y="104" class="j" font-size="32" fill="${INK}">名刺</text>
  <text x="${P + 86}" y="100" class="m" font-size="20" letter-spacing="4" fill="${SOFT}">CARD</text>
  <line x1="${P + 178}" y1="94" x2="${W - P}" y2="94" stroke="rgba(250,250,250,0.22)"/>
</g>
${word('Ambition', 228, INK, 100)}
${word('Passion', 318, INK, 200)}
${word('Discipline.', 408, '#6b6b73', 300)}
<g ${rise(420)}>
  <text x="${W / 2}" y="490" class="p5" font-size="25" fill="${DIM}" text-anchor="middle">Tell me what needs to exist and</text>
  <text x="${W / 2}" y="528" class="p5" font-size="25" fill="${DIM}" text-anchor="middle">when. That is all I need to start.</text>
</g>
<g ${rise(520)}>${strip}</g>
`
  await save('contact.svg', {
    h: H,
    title: 'Ambition, Passion, Discipline.',
    desc: `Tell me what needs to exist and when. That is all I need to start. ${items.map(([, t]) => t).join(', ')}.`,
    body,
  })
}

await work()
await experience()
await stack()
await hackathons()
await certs()
await contact()
