/* Draws the README's portfolio panels from card/portfolio.json and the
   pictures in card/img/, in the portfolio's professional mode:

     hero.svg        the drawing-sheet hero and its spec table
     work.svg        Selected Work, all nine projects
     experience.svg  Shipping production software.
     stack.svg       What I build with.
     hackathons.svg  Relentless execution!
     certs.svg       CERTIFIED
     contact.svg     Ambition, Passion, Discipline.

   Local only (needs subset-font, see package.json):

     npm i && node card/panels.mjs

   The year card, card/wrapped.svg, is drawn by card/generate.mjs, daily,
   by the workflow. These panels only change when the portfolio does. */

import fs from 'node:fs'
import path from 'node:path'
import {
  W, P, INK, SOFT, DIM, FAINT, TAIL, LINE, GROUND, CARD, EASE,
  esc, rise, frame, head, mark, img, roll, marquee, textW, wrap, clip, id, svgDoc, here,
} from './lib.mjs'

const D = JSON.parse(fs.readFileSync(path.join(here, 'portfolio.json'), 'utf8'))
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const MONTH = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER']
const ym = (s) => `${MON[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}`
const pad2 = (n) => String(n).padStart(2, '0')
/* Podium places as the portfolio words them, with the medal's kanji. */
const MEDAL = { 1: ['金', 'CHAMPION'], 2: ['銀', '1ST RUNNER-UP'], 3: ['銅', '2ND RUNNER-UP'] }
const rankOf = (a) => (/1st/i.test(a || '') ? 2 : /2nd/i.test(a || '') ? 3 : /champ|winner/i.test(a || '') ? 1 : null)

/* The work cards' date, as the portfolio prints it: JULY 2026,
   MAY – JUNE 2026, OCTOBER 2025 – APRIL 2026. */
function period({ start, end }) {
  const [y0, m0] = [start.slice(0, 4), MONTH[Number(start.slice(5, 7)) - 1]]
  const [y1, m1] = [end.slice(0, 4), MONTH[Number(end.slice(5, 7)) - 1]]
  if (start === end) return `${m1} ${y1}`
  if (y0 === y1) return `${m0} – ${m1} ${y1}`
  return `${m0} ${y0} – ${m1} ${y1}`
}

async function save(name, doc) {
  const svg = await svgDoc({ name, ...doc })
  fs.writeFileSync(path.join(here, name), svg)
  console.log(`card/${name} ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB · ${doc.h}px tall`)
}

/* A white chip, black type: the medal and its place. */
function medal(x, y, rank, anchor = 'start') {
  const [kj, label] = MEDAL[rank]
  const w = 16 + 18 + 10 + textW(label, 16, 'm') + 1.2 * label.length + 14
  const x0 = anchor === 'end' ? x - w : x
  return `<rect x="${x0.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="34" rx="17" fill="${INK}"/>
<text x="${(x0 + 16).toFixed(1)}" y="${y + 24}" class="j" font-size="18" fill="${GROUND}">${kj}</text>
<text x="${(x0 + 44).toFixed(1)}" y="${y + 23}" class="m" font-size="16" letter-spacing="1.2" fill="${GROUND}">${label}</text>`
}

/* Lines of text, one per row, at a fixed leading. */
const lines = (x, y, ls, lh, attrs) => ls.map((l, k) => `<text x="${x}" y="${y + k * lh}" ${attrs}>${esc(l)}</text>`).join('')

/* A little deterministic noise, so the stars land in the same places on
   every build and the file only changes when the drawing does. */
function rng(seed) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}

/* ─────────────────────────────────────────── hero ── */

async function hero() {
  const H = 720
  const pr = D.profile
  const podiums = D.projects.filter((p) => p.award).length
  /* The drawing sheet: a ruled border, columns 1–6 along the top, rows
     A–D down the side, a faint grid, and a field of stars inside. */
  const X0 = 28
  const Y0 = 28
  const X1 = W - 28
  const Y1 = H - 28
  const B = 22
  const cw = (X1 - X0 - B) / 6
  const rh = (Y1 - Y0 - B) / 4
  let sheet = `<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="none" stroke="rgba(250,250,250,0.16)"/>
<line x1="${X0}" y1="${Y0 + B}" x2="${X1}" y2="${Y0 + B}" stroke="rgba(250,250,250,0.12)"/>
<line x1="${X0 + B}" y1="${Y0}" x2="${X0 + B}" y2="${Y1}" stroke="rgba(250,250,250,0.12)"/>`
  for (let c = 0; c < 6; c++) {
    const x = X0 + B + c * cw
    if (c) sheet += `<line x1="${x.toFixed(1)}" y1="${Y0}" x2="${x.toFixed(1)}" y2="${Y1}" stroke="rgba(250,250,250,0.035)"/><line x1="${x.toFixed(1)}" y1="${Y0}" x2="${x.toFixed(1)}" y2="${Y0 + B}" stroke="rgba(250,250,250,0.14)"/>`
    sheet += `<text data-deco="1" x="${(x + cw / 2).toFixed(1)}" y="${Y0 + 16}" class="m" font-size="12" fill="${FAINT}" text-anchor="middle">${c + 1}</text>`
  }
  for (let r = 0; r < 4; r++) {
    const y = Y0 + B + r * rh
    if (r) sheet += `<line x1="${X0}" y1="${y.toFixed(1)}" x2="${X1}" y2="${y.toFixed(1)}" stroke="rgba(250,250,250,0.035)"/><line x1="${X0}" y1="${y.toFixed(1)}" x2="${X0 + B}" y2="${y.toFixed(1)}" stroke="rgba(250,250,250,0.14)"/>`
    sheet += `<text data-deco="1" x="${X0 + B / 2}" y="${(y + rh / 2 + 4).toFixed(1)}" class="m" font-size="12" fill="${FAINT}" text-anchor="middle">${'ABCD'[r]}</text>`
  }
  const rand = rng(7)
  let stars = ''
  for (let k = 0; k < 110; k++) {
    const x = X0 + B + 6 + rand() * (X1 - X0 - B - 12)
    const y = Y0 + B + 6 + rand() * (Y1 - Y0 - B - 12)
    const r = 0.5 + rand() * 0.9
    const o = (0.18 + rand() * 0.5).toFixed(2)
    const tw = k % 4 === 0 ? ` class="tw" style="animation-delay:-${(rand() * 6).toFixed(2)}s;animation-duration:${(3 + rand() * 4).toFixed(1)}s"` : ''
    stars += `<circle${tw} cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" opacity="${o}"/>`
  }

  /* The name, ruled off, with the role set into the rule. */
  const NX = 90
  const NS = 136
  const [first, ...rest] = pr.name.toUpperCase().split(' ')
  const nameW = Math.max(textW(first, NS, 'o'), textW(rest.join(' '), NS, 'o')) - NS * 0.03 * first.length
  const role = pr.role.toUpperCase().split(' ').join(' · ')
  const intro = wrap(pr.intro, 560, 24, 'p', 3)

  /* The spec table, bottom right, as on the portfolio. */
  const TX = 704
  const TW = X1 - TX
  const KW = 96
  const r1 = 70
  const focus = wrap(pr.tagline.split(' · ').join(', '), TW - KW - 40, 19, 'p', 2)
  const r2 = 54 + focus.length * 26
  const r3 = 100
  const TY = Y1 - 2 * r1 - r2 - r3
  const top3 = 2 * r1 + r2
  const cellLabel = (x, y, t) => `<text x="${x}" y="${y}" class="m" font-size="16" letter-spacing="1.6" fill="${FAINT}">${t}</text>`
  const cellValue = (x, y, t) => `<text x="${x}" y="${y}" class="p6" font-size="19" fill="${INK}">${esc(t)}</text>`
  const stats = [
    [D.projects.length, 'PROJECTS'],
    [D.hackathonCount, 'HACKATHONS'],
    [D.certCount, 'CERTS'],
    [podiums, 'PODIUMS'],
  ]
  const sw = TW / stats.length
  const table = `<g ${rise(500)}>
  <rect x="${TX}" y="${TY}" width="${TW}" height="${Y1 - TY}" fill="${GROUND}" stroke="rgba(250,250,250,0.16)"/>
  <line x1="${TX + KW}" y1="${TY}" x2="${TX + KW}" y2="${TY + top3}" stroke="${LINE}"/>
  <line x1="${TX + KW}" y1="${TY + r1}" x2="${X1}" y2="${TY + r1}" stroke="${LINE}"/>
  <line x1="${TX + KW}" y1="${TY + 2 * r1}" x2="${X1}" y2="${TY + 2 * r1}" stroke="${LINE}"/>
  <line x1="${TX}" y1="${TY + top3}" x2="${X1}" y2="${TY + top3}" stroke="${LINE}"/>
  <text x="${TX + KW / 2}" y="${TY + top3 / 2 + 17}" class="j" font-size="46" fill="${INK}" text-anchor="middle">${pr.kanji}</text>
  ${cellLabel(TX + KW + 18, TY + 28, 'BASED IN')}${cellValue(TX + KW + 18, TY + 55, pr.location)}
  ${cellLabel(TX + KW + 18, TY + r1 + 28, 'WORK')}${cellValue(TX + KW + 18, TY + r1 + 55, pr.availability.modes.join(' · '))}
  ${cellLabel(TX + KW + 18, TY + 2 * r1 + 28, 'FOCUS')}${lines(TX + KW + 18, TY + 2 * r1 + 56, focus, 26, 'class="p6" font-size="19" fill="#fafafa"')}
  ${stats.map((_, k) => (k ? `<line x1="${(TX + k * sw).toFixed(1)}" y1="${TY + top3}" x2="${(TX + k * sw).toFixed(1)}" y2="${Y1}" stroke="${LINE}"/>` : '')).join('')}
  ${stats.map(([, label], k) => `<text x="${(TX + k * sw + 13).toFixed(1)}" y="${Y1 - 20}" class="m" font-size="16" fill="${FAINT}">${label}</text>`).join('')}
</g>
${stats.map(([n], k) => roll(TX + k * sw + 11, Y1 - 48, pad2(n), 40, { delay: 800 + k * 120 })).join('')}`

  const body = `
<defs><clipPath id="sheet"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="19"/></clipPath>
<radialGradient id="glow" cx=".3" cy=".7" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
${frame(H)}
<g clip-path="url(#sheet)"><rect width="${W}" height="${H}" fill="url(#glow)"/>${stars}</g>
${sheet}
<g ${rise(100)}>
  <text x="${NX - 6}" y="232" class="o" font-size="${NS}" letter-spacing="${-NS * 0.03}" fill="${INK}">${esc(first)}</text>
  <text x="${NX - 6}" y="356" class="o" font-size="${NS}" letter-spacing="${-NS * 0.03}" fill="${INK}">${esc(rest.join(' '))}</text>
</g>
<g ${rise(260)}>
  <line class="rule" x1="${NX}" y1="384" x2="${(NX + nameW).toFixed(0)}" y2="384" stroke="rgba(250,250,250,0.5)"/>
  <line x1="${NX}" y1="378" x2="${NX}" y2="390" stroke="rgba(250,250,250,0.5)"/>
  <line x1="${(NX + nameW).toFixed(0)}" y1="378" x2="${(NX + nameW).toFixed(0)}" y2="390" stroke="rgba(250,250,250,0.5)"/>
  <text x="${(NX + nameW / 2).toFixed(0)}" y="418" class="m" font-size="17" letter-spacing="4" fill="${SOFT}" text-anchor="middle">${esc(role)}</text>
</g>
<g ${rise(380)}>${lines(NX, 486, intro, 38, `class="p5" font-size="24" fill="${DIM}"`)}</g>
${table}
`
  const css = `
@keyframes tw{0%,100%{opacity:.15}50%{opacity:.85}}
@keyframes draw{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.tw{animation:tw 4s ease-in-out infinite}
.rule{transform-box:fill-box;transform-origin:0 50%;animation:draw 1.2s ${EASE} .4s both}
`
  await save('hero.svg', {
    h: H,
    title: `${pr.name}, ${pr.role}`,
    desc: `${pr.intro} Based in ${pr.location}; ${pr.availability.modes.join(', ')}. ${D.projects.length} projects, ${D.hackathonCount} hackathons, ${D.certCount} certifications, ${podiums} podiums.`,
    body,
    css,
  })
}

/* ─────────────────────────────────────────── work ── */

async function work() {
  const n = D.projects.length
  const solo = D.projects.filter((p) => /solo/i.test(p.role)).length
  const gap = 24
  const cw = (W - 2 * P - gap) / 2
  const ih = Math.round(cw / 1.6)
  const pad = 28
  const tw = cw - pad * 2

  /* One card. Every card in the grid has room for two lines of event
     and two of tagline, so the rows line up whatever each one says. */
  const EV = 16
  const TG = 21
  const textH = 40 + 2 * 25 + 46 + 2 * 31 + 18
  const ch = ih + textH
  function card(p, x, y, k, w = cw, side = false) {
    const c = id('wc')
    const iw = side ? cw : w
    const tx = side ? x + iw + 36 : x + pad
    const tW = side ? w - iw - 36 - pad : tw
    const ty = side ? y + Math.max(40, (ih - (textH - 40)) / 2) : y + ih
    const rank = rankOf(p.award)
    /* 0.8 of letter-spacing on a 0.6em advance: the line is that much wider. */
    const ev = wrap(`${p.event.replace(/ - /g, ' – ').toUpperCase()} · ${period(p.period)}`, tW * (0.6 * EV) / (0.6 * EV + 0.8), EV, 'm', 2)
    const tag = wrap(p.tagline, tW, TG, 'p', 2)
    const nameY = ty + 40 + ev.length * 25 + 26
    const shape = side
      ? `<path d="M${x + 6} ${y}H${x + iw}V${y + ih}H${x + 6}Q${x} ${y + ih} ${x} ${y + ih - 6}V${y + 6}Q${x} ${y} ${x + 6} ${y}Z"/>`
      : `<path d="M${x} ${y + ih}V${y + 6}Q${x} ${y} ${x + 6} ${y}H${x + iw - 6}Q${x + iw} ${y} ${x + iw} ${y + 6}V${y + ih}Z"/>`
    return `<g ${rise(150 + k * 70)}>
  <rect x="${x}" y="${y}" width="${w}" height="${side ? ih : ch}" rx="6" fill="${CARD}" stroke="${LINE}"/>
  <clipPath id="${c}">${shape}</clipPath>
  <g clip-path="url(#${c})"><image class="kb" style="animation-delay:-${(k * 2.3).toFixed(1)}s" href="${img(`work-${p.slug}`)}" x="${x}" y="${y}" width="${iw}" height="${ih}" preserveAspectRatio="xMidYMin slice"/></g>
  ${rank ? medal(x + iw - 16, y + 16, rank, 'end') : ''}
  ${lines(tx, ty + 40, ev, 25, `class="m" font-size="${EV}" letter-spacing="0.8" fill="${FAINT}"`)}
  <text x="${tx}" y="${nameY}" class="o" font-size="36" letter-spacing="-1" fill="${INK}">${esc(p.name)}<tspan dx="12" class="j" font-size="24" fill="${TAIL}" letter-spacing="0">${esc(p.kanji)}</tspan></text>
  ${lines(tx, nameY + 44, tag, 31, `class="p5" font-size="${TG}" fill="${DIM}"`)}
</g>`
  }

  /* The masthead: Selected Work centred between two ruled labels. */
  const TS = 50
  const titleW = textW('Selected Work', TS, 'o') - TS * 0.035 * 13
  const left = 'Selected Work'
  const MY = 112
  const l1 = `5/5 MI-SERIES`
  const l2 = `${n} SHIPPED · ${solo === 5 ? 'FIVE' : solo} SOLO IN ≤8 DAYS`
  const mast = `<g ${rise(0)}>
  <text x="${P}" y="${MY - 6}" class="m" font-size="16" letter-spacing="1" fill="${SOFT}">${l1}</text>
  <line x1="${P}" y1="${MY + 8}" x2="${(W / 2 - titleW / 2 - 28).toFixed(0)}" y2="${MY + 8}" stroke="rgba(250,250,250,0.4)" stroke-width="1.5"/>
  <text x="${W / 2}" y="${MY + 8}" class="o" font-size="${TS}" letter-spacing="${(-TS * 0.035).toFixed(1)}" fill="${INK}" text-anchor="middle">${left}</text>
  <text x="${W - P}" y="${MY - 6}" class="m" font-size="16" letter-spacing="0.4" fill="${SOFT}" text-anchor="end">${esc(l2)}</text>
  <line x1="${(W / 2 + titleW / 2 + 28).toFixed(0)}" y1="${MY + 8}" x2="${W - P}" y2="${MY + 8}" stroke="rgba(250,250,250,0.4)" stroke-width="1.5"/>
</g>`

  const top = 176
  const pairs = Math.floor(n / 2)
  let cards = ''
  D.projects.slice(0, pairs * 2).forEach((p, k) => {
    cards += card(p, P + (k % 2) * (cw + gap), top + Math.floor(k / 2) * (ch + gap), k)
  })
  let H = top + pairs * (ch + gap)
  if (n % 2) {
    cards += card(D.projects[n - 1], P, H, n - 1, W - 2 * P, true)
    H += ih + gap
  }
  H += 40

  const css = `
@keyframes kb{from{transform:scale(1.001)}to{transform:scale(1.06)}}
.kb{transform-box:fill-box;transform-origin:50% 30%;animation:kb 18s ease-in-out infinite alternate}
`
  await save('work.svg', {
    h: H,
    title: `Selected Work: ${n} shipped projects`,
    desc: D.projects.map((p) => `${p.name}: ${p.tagline}${p.award ? ` (${p.award.replace(/[^\w\s-]/g, '').trim()})` : ''}`).join('. '),
    body: `${frame(H)}${mast}${cards}`,
    css,
  })
}

/* ───────────────────────────────────── experience ── */

async function experience() {
  const h = head({ label: 'Experience & Education', claim: 'Shipping production software.', size: 58 })
  const colW = (W - 2 * P - 80) / 2
  const top = h.bottom + 60
  const cols = D.experience.map((e, k) => {
    const x = P + k * (colW + 80)
    const c = id('lg')
    let y = top
    let out = `<clipPath id="${c}"><circle cx="${x + 58}" cy="${y + 58}" r="58"/></clipPath>
<circle cx="${x + 58}" cy="${y + 58}" r="58" fill="#fff"/>
<image href="${img(`org-${e.logo.replace(/\.\w+$/, '')}`)}" x="${x}" y="${y}" width="116" height="116" preserveAspectRatio="xMidYMid meet" clip-path="url(#${c})"/>`
    y += 116 + 48
    out += `<text x="${x}" y="${y}" class="m" font-size="16" letter-spacing="1.6" fill="${SOFT}">${esc(e.kind.toUpperCase())}${e.note ? `<tspan fill="${FAINT}"> · ${esc(e.note.toUpperCase())}</tspan>` : ''}</text>`
    const org = wrap(e.org, colW, 34, 'o', 2)
    y += 46
    out += lines(x, y, org, 40, `class="o" font-size="34" letter-spacing="-1" fill="${INK}"`)
    y += (org.length - 1) * 40 + 38
    out += `<text x="${x}" y="${y}" class="p5" font-size="22" fill="${DIM}">${esc(e.title)}</text>`
    y += 30
    out += `<line x1="${x}" y1="${y}" x2="${x + colW}" y2="${y}" stroke="${LINE}"/>`
    y += 40
    out += `<text x="${x}" y="${y}" class="m" font-size="17" letter-spacing="1" fill="${INK}">${esc(e.period.toUpperCase().replace(' - ', ' – '))}</text>`
    y += 30
    out += `<text x="${x}" y="${y}" class="m" font-size="16" letter-spacing="1" fill="${FAINT}">${esc(e.place.toUpperCase())}</text>`
    if (e.body) {
      const b = wrap(e.body, colW, 21, 'p', 4)
      y += 52
      out += lines(x, y, b, 33, `class="p5" font-size="21" fill="${DIM}"`)
      y += (b.length - 1) * 33
    }
    for (const it of e.impact) {
      y += 46
      const t = wrap(it.text, colW - 22, 19, 'p', 4)
      const y0 = y - 20
      out += `<text x="${x + 20}" y="${y}" class="p6" font-size="16" letter-spacing="1.4" fill="${SOFT}">${esc(it.lead.toUpperCase())}</text>`
      out += lines(x + 20, y + 30, t, 29, `class="p5" font-size="19" fill="${DIM}"`)
      y += 30 + (t.length - 1) * 29
      out += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y + 8}" stroke="rgba(250,250,250,0.2)" stroke-width="1.5"/>`
    }
    return { svg: `<g ${rise(200 + k * 140)}>${out}</g>`, bottom: y, dividerTo: top + 116 + 48 + 46 + 40 + 38 + 30 + 40 + 30 }
  })
  const H = Math.max(...cols.map((c) => c.bottom)) + 64
  const mid = P + colW + 40
  const body = `${frame(H)}${h.svg}
<line x1="${mid}" y1="${top}" x2="${mid}" y2="${Math.max(...cols.map((c) => c.dividerTo)) + 10}" stroke="${LINE}"/>
${cols.map((c) => c.svg).join('\n')}`
  await save('experience.svg', {
    h: H,
    title: 'Experience and education',
    desc: D.experience.map((e) => `${e.title}, ${e.org}, ${e.period}. ${e.body || ''}`).join(' '),
    body,
  })
}

/* ────────────────────────────────────────── stack ── */

async function stack() {
  const h = head({
    label: 'Technology',
    claim: 'What I build with.',
    lede: `Aggregated across all ${D.projectTotal === 9 ? 'nine' : D.projectTotal} projects, ordered by depth of use rather than recency.`,
    size: 58,
  })

  /* The core tools: icon, name, what for, how many projects. */
  const per = 5
  const colW = (W - 2 * P) / per
  const rowH = 214
  const C0 = h.bottom + 70
  const core = D.core.map((c, k) => {
    const row = Math.floor(k / per)
    const inRow = Math.min(per, D.core.length - row * per)
    const cx = P + (W - 2 * P - inRow * colW) / 2 + (k % per) * colW + colW / 2
    const y = C0 + row * rowH
    const role = wrap(c.role, colW - 24, 18, 'p', 2)
    return `<g class="pop" style="animation-delay:${200 + k * 70}ms">
  ${c.icon ? mark(cx - 28, y, 56, c.icon) : ''}
  <text x="${cx}" y="${y + 96}" class="o" font-size="25" letter-spacing="-0.6" fill="${INK}" text-anchor="middle">${esc(c.name)}</text>
  ${lines(cx, y + 126, role, 24, `class="p5" font-size="18" fill="${DIM}" text-anchor="middle"`)}
  <text x="${cx}" y="${y + 132 + role.length * 24 + 8}" class="m" font-size="16" letter-spacing="1.4" fill="${FAINT}" text-anchor="middle">${c.count} / ${D.projectTotal} PROJECTS</text>
</g>`
  })
  const coreEnd = C0 + Math.ceil(D.core.length / per) * rowH

  /* Everything else, one category a row, each row drifting sideways. */
  const E0 = coreEnd + 40
  const LW = 250
  const RX = P + LW
  const RW = W - P - RX
  const chipH = 50
  const rowGap = 68
  const rows = D.stack.map((s, k) => {
    const y = E0 + 50 + k * rowGap
    let x = 0
    let one = ''
    for (const it of s.items) {
      const w = (it.icon ? 22 + 10 : 0) + textW(it.name, 19) + 32
      one += `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${chipH}" rx="7" fill="${CARD}" stroke="rgba(250,250,250,0.14)"/>` +
        (it.icon ? mark((x + 16).toFixed(1), y + 14, 22, it.icon) : '') +
        `<text x="${(x + 16 + (it.icon ? 32 : 0)).toFixed(1)}" y="${y + 32}" class="p6" font-size="19" fill="${INK}">${esc(it.name)}</text>`
      x += w + 12
    }
    /* Short rows repeat until they outrun the window, so the loop has no
       empty stretch in it. */
    const reps = Math.max(1, Math.ceil(RW / x))
    let content = ''
    for (let r = 0; r < reps; r++) content += `<g transform="translate(${Math.round(r * x)} 0)">${one}</g>`
    const len = Math.round(x * reps)
    const label = wrap(s.category.toUpperCase(), (LW - 24) * 18 * 0.68 / (18 * 0.68 + 1.6), 18, 'p', 2)
    return `${lines(P, y + (label.length > 1 ? 21 : 32), label, 22, `class="p6" font-size="18" letter-spacing="1.6" fill="${SOFT}"`)}
${marquee({ x: RX, y: y - 4, w: RW, h: chipH + 8, content, len, secs: Math.max(30, Math.round(len / 34)), reverse: k % 2 === 1, fade: 60 })}`
  })
  const H = E0 + 50 + D.stack.length * rowGap + 40

  const body = `${frame(H)}${h.svg}
${core.join('\n')}
<g ${rise(300)}>
  <text x="${P}" y="${E0}" class="m" font-size="17" letter-spacing="4" fill="${SOFT}">EVERYTHING I HAVE SHIPPED WITH</text>
  <line x1="${P}" y1="${E0 + 20}" x2="${W - P}" y2="${E0 + 20}" stroke="${LINE}"/>
</g>
${rows.join('\n')}`
  await save('stack.svg', {
    h: H,
    title: 'What I build with',
    desc: `Core: ${D.core.map((c) => `${c.name} (${c.count} of ${D.projectTotal} projects)`).join(', ')}. ${D.stack.map((s) => `${s.category}: ${s.items.map((i) => i.name).join(', ')}`).join('. ')}.`,
    body,
  })
}

/* ───────────────────────────────────── hackathons ── */

async function hackathons() {
  const h = head({
    label: 'Hackathons',
    claim: 'Relentless execution!',
    lede: `Placed at the first attempt, and ${D.podiumCount} podium finishes since — with ${D.peakMonth} entered inside a single month at the peak.`,
    size: 58,
  })
  const years = [...new Set(D.hackathons.map((x) => x.sort.slice(0, 4)))].sort().reverse()
  const IW = 320
  const IH = Math.round(IW / 1.786)
  const TX = P + IW + 36
  const TW = W - P - TX
  let y = h.bottom + 70
  let out = ''
  let k = 0
  for (const yr of years) {
    const items = D.hackathons.filter((x) => x.sort.startsWith(yr))
    out += `<g ${rise(150 + k * 60)}>
  <text x="${P}" y="${y + 50}" class="o" font-size="54" letter-spacing="-2" fill="${INK}">${yr}</text>
  <text x="${W - P}" y="${y + 46}" class="m" font-size="16" letter-spacing="1.6" fill="${FAINT}" text-anchor="end">${items.length} ${items.length === 1 ? 'ENTRY' : 'ENTRIES'}</text>
  <line x1="${P}" y1="${y + 76}" x2="${W - P}" y2="${y + 76}" stroke="rgba(250,250,250,0.2)"/>
</g>`
    y += 76 + 34
    for (const x of items) {
      const c = id('hc')
      const cover = img(`hack-${x.id}`)
      const note = wrap(x.note, TW, 20, 'p', 2)
      const title = clip(x.title, TW - (x.rank ? 0 : 0), 30, 'o')
      const issuer = x.issuer.toUpperCase()
      let ty = y + 22
      let row = `<clipPath id="${c}"><rect x="${P}" y="${y}" width="${IW}" height="${IH}" rx="8"/></clipPath>` +
        (cover ? `<image href="${cover}" x="${P}" y="${y}" width="${IW}" height="${IH}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${c})"/>` : `<rect x="${P}" y="${y}" width="${IW}" height="${IH}" rx="8" fill="${CARD}"/>`) +
        `<rect x="${P}" y="${y}" width="${IW}" height="${IH}" rx="8" fill="none" stroke="rgba(250,250,250,0.14)"/>`
      row += `<text x="${TX}" y="${ty}" class="m" font-size="16" letter-spacing="1.2" fill="${INK}">${ym(x.sort)}<tspan fill="${FAINT}">  ·  ${esc(clip(issuer, TW - 160 - (x.rank ? 230 : 0), 16, 'm'))}</tspan></text>`
      if (x.rank) row += medal(W - P, ty - 24, x.rank, 'end')
      ty += 44
      row += `<text x="${TX}" y="${ty}" class="o" font-size="30" letter-spacing="-0.9" fill="${INK}">${esc(title)}</text>`
      ty += 38
      row += lines(TX, ty, note, 30, `class="p5" font-size="20" fill="${DIM}"`)
      ty += (note.length - 1) * 30 + 38
      row += `<text x="${TX}" y="${ty}" class="p6" font-size="19" fill="${SOFT}">${esc(clip(x.project, TW, 19))}</text>`
      out += `<g ${rise(200 + k * 70)}>${row}</g>`
      const bottom = Math.max(y + IH, ty + 10)
      y = bottom + 30
      out += `<line x1="${P}" y1="${y}" x2="${W - P}" y2="${y}" stroke="${LINE}"/>`
      y += 30
      k++
    }
    y += 20
  }
  const H = y + 20
  await save('hackathons.svg', {
    h: H,
    title: `${D.hackathonCount} hackathons, ${D.podiumCount} podium finishes`,
    desc: D.hackathons.map((x) => `${x.title} (${x.date})${x.placement ? `, ${x.placement.replace(/[^\w\s-]/g, '').trim()}` : ''}: ${x.project}`).join('. '),
    body: `${frame(H)}${h.svg}${out}`,
  })
}

/* ────────────────────────────────────────── certs ── */

async function certs() {
  const h = head({
    label: 'Certifications',
    claim: 'CERTIFIED',
    lede: `${D.certCount} certifications across ${D.certIssuers.length} issuers, newest first.`,
    size: 66,
  })
  const per = 3
  const gap = 20
  const cw = (W - 2 * P - gap * (per - 1)) / per
  const ch = 356
  const top = h.bottom + 60
  const cards = D.certs.map((c, k) => {
    const row = Math.floor(k / per)
    const inRow = Math.min(per, D.certs.length - row * per)
    const x = P + (W - 2 * P - inRow * cw - (inRow - 1) * gap) / 2 + (k % per) * (cw + gap)
    const y = top + row * (ch + gap)
    const name = wrap(c.name, cw - 44, 22, 'o', 3)
    const ny = y + 186
    const meta = `${c.issuer} · ${c.issued}`
    return `<g class="pop" style="animation-delay:${150 + k * 60}ms">
  <rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="8" fill="${CARD}" stroke="rgba(250,250,250,0.12)"/>
  <image href="${img(`cert-${c.badge.replace(/\.\w+$/, '')}`)}" x="${(x + cw / 2 - 64).toFixed(1)}" y="${y + 26}" width="128" height="128"/>
  ${lines(x + 22, ny, name, 28, `class="o" font-size="22" letter-spacing="-0.4" fill="${INK}"`)}
  <text x="${x + 22}" y="${ny + name.length * 28 + 8}" class="m" font-size="16" fill="${DIM}">${esc(meta)}</text>
  ${c.expires ? `<line x1="${x + 22}" y1="${y + ch - 52}" x2="${x + cw - 22}" y2="${y + ch - 52}" stroke="${LINE}"/>
  <text x="${x + 22}" y="${y + ch - 22}" class="m" font-size="16" fill="${FAINT}">exp ${esc(c.expires)}</text>` : ''}
</g>`
  })
  const H = top + Math.ceil(D.certs.length / per) * (ch + gap) + 44
  await save('certs.svg', {
    h: H,
    title: `${D.certCount} certifications`,
    desc: D.certs.map((c) => `${c.name} (${c.issuer}, ${c.issued})`).join('; '),
    body: `${frame(H)}${h.svg}${cards.join('\n')}`,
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
  const H = 660
  const items = [
    ['mail', pr.email],
    ['linkedin', pr.linkedinShort],
    ['pin', pr.region],
  ]
  const FS = 20
  /* Semibold runs about 8% wider than the average the measure assumes. */
  const widths = items.map(([, t]) => 22 + 12 + textW(t, FS) * 1.08)
  const sep = 52
  const total = widths.reduce((s, w) => s + w, 0) + sep * (items.length - 1)
  let x = (W - total) / 2
  let strip = ''
  items.forEach(([k, t], i) => {
    if (i) strip += `<line x1="${(x - sep / 2).toFixed(1)}" y1="586" x2="${(x - sep / 2).toFixed(1)}" y2="606" stroke="rgba(250,250,250,0.22)"/>`
    strip += stroke(x.toFixed(1), 585, 22, k) + `<text x="${(x + 34).toFixed(1)}" y="603" class="p6" font-size="${FS}" fill="${SOFT}">${esc(t)}</text>`
    x += widths[i] + sep
  })
  const CS = 104
  const body = `${frame(H)}
<g ${rise(0)}>
  <text x="${P}" y="100" class="j" font-size="32" fill="${INK}">名刺</text>
  <text x="${P + 86}" y="96" class="m" font-size="17" letter-spacing="4" fill="${SOFT}">CARD</text>
  <line x1="${P + 160}" y1="90" x2="${W - P}" y2="90" stroke="rgba(250,250,250,0.22)"/>
</g>
<g ${rise(100)}><text x="${P - 6}" y="220" class="o" font-size="${CS}" letter-spacing="${-CS * 0.035}" fill="${INK}">Ambition</text></g>
<g ${rise(200)}><text x="${P - 6}" y="312" class="o" font-size="${CS}" letter-spacing="${-CS * 0.035}" fill="${INK}">Passion</text></g>
<g ${rise(300)}><text x="${P - 6}" y="404" class="o" font-size="${CS}" letter-spacing="${-CS * 0.035}" fill="${TAIL}">Discipline.</text></g>
<g ${rise(420)}>
  <text x="${W / 2}" y="486" class="p5" font-size="25" fill="${DIM}" text-anchor="middle">Tell me what needs to exist and</text>
  <text x="${W / 2}" y="524" class="p5" font-size="25" fill="${DIM}" text-anchor="middle">when. That is all I need to start.</text>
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

await hero()
await work()
await experience()
await stack()
await hackathons()
await certs()
await contact()
