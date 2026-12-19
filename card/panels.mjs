/* Draws the README's portfolio panels from card/portfolio.json and the
   pictures in card/img/, the way the portfolio's personal mode lays each
   section out, over that section's own photo plate:

     work.svg        作品, the nine plates under the torii
     experience.svg  履歴, the two hanging scrolls
     stack.svg       道具箱, the core tools and the labelled shelf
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
const MONTH = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER']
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

/* Mono text is 0.6em a glyph; letter-spacing adds to every one. */
const monoW = (s, size, ls = 0) => String(s).length * (size * 0.6 + ls)

/* ─────────────────────────────────────────── work ── */

async function work() {
  const n = D.projects.length
  const solo = D.projects.filter((p) => /solo/i.test(p.role)).length
  const cols = 3
  const gap = 24
  const cw = (W - 2 * P - gap * (cols - 1)) / cols
  const ih = Math.round(cw * 0.75)
  const pad = 22
  const tw = cw - 2 * pad

  /* Every card in the grid is as tall as the fullest one, and the event
     lines sit on the name, so the names line up across a row. */
  const EV = 16
  const TG = 19
  const prep = D.projects.map((p) => ({
    p,
    ev: wrap(`${p.event.replace(/ - /g, ' – ').toUpperCase()} · ${period(p.period)}`, tw * (0.6 * EV) / (0.6 * EV + 0.8), EV, 'm', 4),
    tag: wrap(p.tagline, tw, TG, 'p', 3),
  }))
  const evN = Math.max(...prep.map((c) => c.ev.length))
  const tgN = Math.max(...prep.map((c) => c.tag.length))
  const nameAt = 34 + (evN - 1) * 24 + 46
  const ch = ih + nameAt + 36 + (tgN - 1) * 27 + 30

  function card({ p, ev, tag }, x, y, k) {
    const c = id('wc')
    const rank = rankOf(p.award)
    const ty = y + ih
    const nameY = ty + nameAt
    /* A long name steps down until its kanji still fits beside it. */
    let ns = 30
    while (ns > 22 && textW(p.name, ns, 'o') + 10 + [...p.kanji].length * ns * 0.7 > tw) ns--
    return `<g ${rise(250 + k * 70)}>
  <rect x="${x.toFixed(1)}" y="${y}" width="${cw.toFixed(1)}" height="${ch}" rx="3" fill="#101010" fill-opacity="0.94" stroke="rgba(250,250,250,0.1)"/>
  <clipPath id="${c}"><rect x="${(x + 1).toFixed(1)}" y="${y + 1}" width="${(cw - 2).toFixed(1)}" height="${ih}" rx="2"/></clipPath>
  <g clip-path="url(#${c})"><image class="kb" style="animation-delay:-${(k * 2.3).toFixed(1)}s" href="${img(`work-${p.slug}`)}" x="${x.toFixed(1)}" y="${y}" width="${cw.toFixed(1)}" height="${ih}" preserveAspectRatio="xMidYMin slice"/></g>
  ${rank ? medal(x + cw - 14, y + 14, rank, 'end') : ''}
  ${lines((x + pad).toFixed(1), ty + 34 + (evN - ev.length) * 24, ev, 24, `class="m" font-size="${EV}" letter-spacing="0.8" fill="${FAINT}"`)}
  <text x="${(x + pad).toFixed(1)}" y="${nameY}" class="o" font-size="${ns}" letter-spacing="${(-ns * 0.027).toFixed(1)}" fill="${INK}">${esc(p.name)}<tspan dx="10" class="j" font-size="${Math.round(ns * 0.7)}" fill="${TAIL}" letter-spacing="0">${esc(p.kanji)}</tspan></text>
  ${lines((x + pad).toFixed(1), nameY + 36, tag, 27, `class="p5" font-size="${TG}" fill="${DIM}"`)}
</g>`
  }

  /* The masthead: 作品 between two ruled labels. */
  const MY = 140
  const l1 = '5/5 MI-SERIES'
  const l2 = `${n} SHIPPED · ${solo === 5 ? 'FIVE' : solo} SOLO IN ≤8 DAYS`
  const mast = `<g ${rise(0)}>
  <text x="${P}" y="${MY + 10}" class="m" font-size="16" letter-spacing="1" fill="${SOFT}">${l1}</text>
  <line x1="${P}" y1="${MY + 28}" x2="${W / 2 - 124}" y2="${MY + 28}" stroke="rgba(250,250,250,0.5)" stroke-width="1.5"/>
  <text x="${W / 2 + 13}" y="${MY}" class="j" font-size="62" letter-spacing="26" fill="${INK}" text-anchor="middle">作品</text>
  <text x="${W / 2 + 2}" y="${MY + 32}" class="m" font-size="16" letter-spacing="4" fill="${SOFT}" text-anchor="middle">SELECTED WORK</text>
  <text x="${W - P}" y="${MY + 10}" class="m" font-size="16" letter-spacing="1" fill="${SOFT}" text-anchor="end">${esc(l2)}</text>
  <line x1="${W / 2 + 124}" y1="${MY + 28}" x2="${W - P}" y2="${MY + 28}" stroke="rgba(250,250,250,0.5)" stroke-width="1.5"/>
</g>`

  /* The torii over the spread, drawn in the portfolio's own 100×34 units
     and mapped onto the grid: kasagi, shimaki, nuki, the strut, and the
     pillar heads, the pillars fading out as they reach the plates. */
  const TY = MY + 92
  const HH = 140
  const GT = TY + HH + 40
  const T = (u, v) => `${(P + (u / 100) * (W - 2 * P)).toFixed(1)} ${(TY + (v / 34) * HH).toFixed(1)}`
  const X = (u) => (P + (u / 100) * (W - 2 * P)).toFixed(1)
  const fadeId = id('tf')
  const torii = `<defs><linearGradient id="${fadeId}" gradientUnits="userSpaceOnUse" x1="0" y1="${TY + HH}" x2="0" y2="${GT}">
  <stop offset="0" stop-color="#fafafa" stop-opacity="0.26"/><stop offset="0.38" stop-color="#fafafa" stop-opacity="0.26"/><stop offset="1" stop-color="#fafafa" stop-opacity="0"/>
</linearGradient></defs>
<g class="torii" fill="none" stroke="rgba(250,250,250,0.26)" stroke-linecap="round">
  <path d="M${T(1, 8.4)} Q${T(50, 1.6)} ${T(99, 8.4)}" stroke-width="5"/>
  <path d="M${T(6, 13.6)} Q${T(50, 8.9)} ${T(94, 13.6)}" stroke-width="3.2"/>
  <path d="M${T(12, 25)} H${X(88)}" stroke-width="3.2"/>
  <path d="M${T(50, 14)} V${(TY + (25 / 34) * HH).toFixed(1)}" stroke-width="2.4"/>
  <path d="M${T(22, 12)} V${TY + HH}" stroke-width="4"/>
  <path d="M${T(78, 12)} V${TY + HH}" stroke-width="4"/>
</g>
<g class="torii" stroke="url(#${fadeId})" stroke-width="4">
  <line x1="${X(22)}" y1="${TY + HH}" x2="${X(22)}" y2="${GT}"/>
  <line x1="${X(78)}" y1="${TY + HH}" x2="${X(78)}" y2="${GT}"/>
</g>`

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
    const th = 150
    teaser = `<g ${rise(250 + n * 70)}>
  <rect x="${P}" y="${y}" width="${W - 2 * P}" height="${th}" rx="3" fill="#101010" fill-opacity="0.82" stroke="rgba(250,250,250,0.2)" stroke-dasharray="6 6"/>
  <text x="${P + 44}" y="${y + 106}" class="j" font-size="84" fill="#3f3f46">${esc(u.kanji)}</text>
  <text x="${P + 160}" y="${y + 50}" class="m" font-size="16" letter-spacing="3" fill="${SOFT}">COMING SOON</text>
  <text x="${P + 160}" y="${y + 92}" class="o" font-size="34" letter-spacing="-0.8" fill="${INK}">${esc(u.name)}<tspan dx="10" class="j" font-size="22" fill="${TAIL}" letter-spacing="0">${esc(u.kanji)}</tspan></text>
  <text x="${P + 160}" y="${y + 124}" class="p5" font-size="19" fill="${DIM}">${esc(u.tagline)}</text>
  <text x="${W - P - 40}" y="${y + 86}" class="j" font-size="26" letter-spacing="10" fill="${FAINT}" text-anchor="end">近日公開</text>
</g>`
    y += th
  }

  /* The display word under the plates, then the lede. */
  const DS = 168
  const dy = y + 70 + DS * 0.72
  const lede = wrap(
    `Agentic AI, computer vision and full-stack platforms. ${solo === 5 ? 'Five' : solo} were built solo in eight days or less for international hackathons.`,
    880, 22, 'p', 3,
  )
  const close = `<g ${rise(300 + n * 70)}>
  <text x="${W / 2}" y="${dy.toFixed(0)}" class="j" font-size="${DS}" letter-spacing="${(-DS * 0.01).toFixed(1)}" fill="${INK}" text-anchor="middle">PROJECTS</text>
  ${lines(W / 2, Math.round(dy + 70), lede, 34, `class="p5" font-size="22" fill="${DIM}" text-anchor="middle"`)}
</g>`
  const H = Math.round(dy + 70 + (lede.length - 1) * 34 + 72)

  const css = `
@keyframes kb{from{transform:scale(1.001)}to{transform:scale(1.06)}}
.kb{transform-box:fill-box;transform-origin:50% 30%;animation:kb 18s ease-in-out infinite alternate}
@keyframes torii{from{opacity:0}to{opacity:1}}
.torii{animation:torii 1.6s ${EASE} .15s both}
`
  await save('work.svg', {
    h: H,
    title: `Selected Work: ${n} shipped projects`,
    desc: D.projects.map((p) => `${p.name}: ${p.tagline}${p.award ? ` (${p.award.replace(/[^\w\s-]/g, '').trim()})` : ''}`).join('. '),
    body: `${plate(H, 'work')}${mast}${torii}${cards}${teaser}${close}`,
    css,
  })
}

/* ───────────────────────────────────── experience ── */

async function experience() {
  const h = crest({ label: 'Experience & Education', kanji: '履歴', lines: ['Shipping production', 'software.'] })
  const gap = 44
  const rw = (W - 2 * P - gap) / 2
  const inset = 14
  const pw = rw - 2 * inset
  const pad = 36
  const cw = pw - 2 * pad
  const top = h.bottom + 86
  const rodId = id('rod')

  /* A rod, light along its top edge, with a shadow under it. */
  const rod = (x, y, w) => `<rect x="${x.toFixed(1)}" y="${y + 4}" width="${w.toFixed(1)}" height="12" rx="6" fill="#000" fill-opacity="0.45"/>
<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="12" rx="6" fill="url(#${rodId})"/>`

  const scrolls = D.experience.map((e, k) => {
    const x = P + k * (rw + gap)
    const px = x + inset
    const cx = px + pad
    const rodY = top + 30
    let y = rodY + 52
    const c = id('lg')
    const edu = /educ/i.test(e.kind)
    let out = `<clipPath id="${c}"><circle cx="${cx + 54}" cy="${y + 54}" r="54"/></clipPath>
<circle cx="${cx + 54}" cy="${y + 54}" r="54" fill="#fff"/>
<image href="${img(`org-${e.logo.replace(/\.\w+$/, '')}`)}" x="${cx}" y="${y}" width="108" height="108" preserveAspectRatio="xMidYMid meet" clip-path="url(#${c})"/>
<text x="${px + pw - pad}" y="${y + 26}" class="j" font-size="28" fill="${INK}" text-anchor="end">${edu ? '学' : '職'}</text>
<text x="${px + pw - pad}" y="${y + 60}" class="j" font-size="28" fill="${INK}" text-anchor="end">歴</text>`
    y += 108 + 50
    out += `<text x="${cx}" y="${y}" class="m" font-size="16" letter-spacing="1.6" fill="${SOFT}">${esc(e.kind.toUpperCase())}${e.note ? `<tspan fill="${FAINT}"> · ${esc(e.note.toUpperCase())}</tspan>` : ''}</text>`
    const org = wrap(e.org, cw, 31, 'o', 2)
    y += 44
    out += lines(cx, y, org, 37, `class="o" font-size="31" letter-spacing="-0.9" fill="${INK}"`)
    y += (org.length - 1) * 37 + 36
    out += `<text x="${cx}" y="${y}" class="p5" font-size="21" fill="${DIM}">${esc(e.title)}</text>`
    y += 30
    out += `<line x1="${cx}" y1="${y}" x2="${cx + cw}" y2="${y}" stroke="${LINE}"/>`
    y += 38
    out += `<text x="${cx}" y="${y}" class="m" font-size="17" letter-spacing="1" fill="${INK}">${esc(e.period.toUpperCase().replace(' - ', ' – '))}</text>`
    y += 30
    out += `<text x="${cx}" y="${y}" class="m" font-size="16" letter-spacing="1" fill="${FAINT}">${esc(e.place.toUpperCase())}</text>`
    if (e.body) {
      const b = wrap(e.body, cw, 20, 'p', 5)
      y += 50
      out += lines(cx, y, b, 31, `class="p5" font-size="20" fill="${DIM}"`)
      y += (b.length - 1) * 31
    }
    for (const it of e.impact) {
      y += 46
      const t = wrap(it.text, cw - 22, 19, 'p', 5)
      const y0 = y - 20
      out += `<text x="${cx + 20}" y="${y}" class="p6" font-size="16" letter-spacing="1.4" fill="${SOFT}">${esc(it.lead.toUpperCase())}</text>`
      out += lines(cx + 20, y + 30, t, 29, `class="p5" font-size="19" fill="${DIM}"`)
      y += 30 + (t.length - 1) * 29
      out += `<line x1="${cx}" y1="${y0}" x2="${cx}" y2="${y + 8}" stroke="rgba(250,250,250,0.2)" stroke-width="1.5"/>`
    }
    const pb = y + 52
    const hang = `<circle cx="${x + rw / 2}" cy="${top}" r="5" fill="none" stroke="rgba(250,250,250,0.55)" stroke-width="1.5"/>
<line x1="${x + rw / 2}" y1="${top + 5}" x2="${x + rw / 2}" y2="${rodY}" stroke="rgba(250,250,250,0.4)" stroke-width="1.2"/>
<rect x="${px}" y="${rodY + 6}" width="${pw}" height="${pb - rodY - 6}" fill="#0e0e0e" fill-opacity="0.92" stroke="rgba(250,250,250,0.12)"/>
${rod(x, rodY, rw)}${rod(x, pb - 6, rw)}`
    return { svg: `<g class="hang" style="animation-delay:${200 + k * 160}ms">${hang}${out}</g>`, bottom: pb + 16 }
  })
  const H = Math.max(...scrolls.map((s) => s.bottom)) + 70
  const css = `
@keyframes hang{from{opacity:0;transform:translateY(-22px)}to{opacity:1;transform:none}}
.hang{animation:hang 1s ${EASE} both}
`
  const body = `${plate(H, 'experience', { tint: '7,7,7' })}
<defs><linearGradient id="${rodId}" x1="0" x2="0" y1="0" y2="1">
  <stop offset="0" stop-color="#e4dfd3"/><stop offset="0.45" stop-color="#b3ac9d"/><stop offset="1" stop-color="#6d675b"/>
</linearGradient></defs>
${h.svg}
${scrolls.map((s) => s.svg).join('\n')}`
  await save('experience.svg', {
    h: H,
    title: 'Experience and education',
    desc: D.experience.map((e) => `${e.title}, ${e.org}, ${e.period}. ${e.body || ''}`).join(' '),
    body,
    css,
  })
}

/* ────────────────────────────────────────── stack ── */

async function stack() {
  const h = crest({
    label: 'Technology',
    kanji: '道具箱',
    lines: ['What I build with.'],
    lede: `Aggregated across all ${D.projectTotal === 9 ? 'nine' : D.projectTotal} projects, ordered by depth of use rather than recency.`,
  })

  /* The core tools: icon, name, what for, how many projects. */
  const per = 5
  const colW = (W - 2 * P) / per
  const rowH = 214
  const C0 = h.bottom + 80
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

  /* The shelf: one row a category, a label plate on the left with its
     kanji set top to bottom, and the tools drifting past on the right. */
  const E0 = coreEnd + 40
  const BX = P
  const BW = W - 2 * P
  const BT = E0 + 26
  const PW = 262
  const RH = 104
  const RX = BX + PW + 18
  const RW = BX + BW - 1 - RX
  const chipH = 48
  const rows = D.stack.map((s, k) => {
    const y = BT + k * RH
    const kj = [...(SHELF[s.category] ?? '道具')]
    const kx = BX + 44
    const kTop = y + RH / 2 - (kj.length * 32) / 2 + 26
    const plateTxt = kj.map((ch, i) => `<text x="${kx}" y="${kTop + i * 32}" class="j" font-size="28" fill="${INK}" text-anchor="middle">${ch}</text>`).join('')
    const label = wrap(s.category.toUpperCase(), PW - 84 - 14, 16 * 1.08, 'p', 2)
    const ly = y + RH / 2 - ((label.length - 1) * 21 + 26) / 2 + 6
    let x = 0
    let one = ''
    const cy = y + (RH - chipH) / 2
    for (const it of s.items) {
      const w = (it.icon ? 22 + 10 : 0) + textW(it.name, 18) * 1.06 + 30
      one += `<rect x="${x.toFixed(1)}" y="${cy}" width="${w.toFixed(1)}" height="${chipH}" rx="3" fill="#141414" stroke="rgba(250,250,250,0.14)"/>` +
        (it.icon ? mark((x + 15).toFixed(1), cy + 13, 22, it.icon) : '') +
        `<text x="${(x + 15 + (it.icon ? 32 : 0)).toFixed(1)}" y="${cy + 31}" class="p6" font-size="18" fill="${INK}">${esc(it.name)}</text>`
      x += w + 10
    }
    /* Short rows repeat until they outrun the window, so the loop has no
       empty stretch in it. */
    const reps = Math.max(1, Math.ceil(RW / x))
    let content = ''
    for (let r = 0; r < reps; r++) content += `<g transform="translate(${Math.round(r * x)} 0)">${one}</g>`
    const len = Math.round(x * reps)
    return `${k ? `<line x1="${BX}" y1="${y}" x2="${BX + BW}" y2="${y}" stroke="rgba(250,250,250,0.1)"/>` : ''}
${plateTxt}
${lines(BX + 84, ly, label, 21, `class="p6" font-size="16" letter-spacing="1" fill="${SOFT}"`)}
<text x="${BX + 84}" y="${ly + (label.length - 1) * 21 + 26}" class="m" font-size="16" fill="${FAINT}">${s.items.length} TOOLS</text>
${marquee({ x: RX, y: cy - 4, w: RW, h: chipH + 8, content, len, secs: Math.max(30, Math.round(len / 34)), reverse: k % 2 === 1, fade: 50 })}`
  })
  const BH = D.stack.length * RH
  const H = BT + BH + 64

  const body = `${plate(H, 'stack')}${h.svg}
${core.join('\n')}
<g ${rise(300)}><text x="${P}" y="${E0}" class="m" font-size="16" letter-spacing="5" fill="${SOFT}">EVERYTHING I HAVE SHIPPED WITH</text></g>
<rect x="${BX}" y="${BT}" width="${BW}" height="${BH}" fill="#0a0a0a" fill-opacity="0.6" stroke="rgba(250,250,250,0.16)"/>
<rect x="${BX}" y="${BT}" width="${PW}" height="${BH}" fill="#0d0d0d" fill-opacity="0.85"/>
<line x1="${BX + PW}" y1="${BT}" x2="${BX + PW}" y2="${BT + BH}" stroke="rgba(250,250,250,0.16)"/>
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
  <text x="${x0 + colW}" y="${top + 46}" class="m" font-size="16" letter-spacing="2" fill="${FAINT}" text-anchor="end">${items.length} ${items.length === 1 ? 'ENTRY' : 'ENTRIES'}</text>
  <line x1="${x0}" y1="${top + 80}" x2="${x0 + colW}" y2="${top + 80}" stroke="rgba(250,250,250,0.2)"/>
</g>`
    let y = top + 114
    for (const x of items) {
      const c = id('hc')
      const cover = img(`hack-${x.id}`)
      let card = `<clipPath id="${c}"><rect x="${x0}" y="${y}" width="${colW}" height="${IH}" rx="8"/></clipPath>` +
        (cover ? `<image href="${cover}" x="${x0}" y="${y}" width="${colW}" height="${IH}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${c})"/>` : `<rect x="${x0}" y="${y}" width="${colW}" height="${IH}" rx="8" fill="#141414"/>`) +
        `<rect x="${x0}" y="${y}" width="${colW}" height="${IH}" rx="8" fill="none" stroke="rgba(250,250,250,0.16)"/>`
      if (x.photos > 1) {
        const t = `${x.photos} PHOTOS`
        const bw = monoW(t, 16, 1) + 24
        card += `<rect x="${(x0 + colW - 14 - bw).toFixed(1)}" y="${y + IH - 48}" width="${bw.toFixed(1)}" height="34" rx="6" fill="#0a0a0a" fill-opacity="0.85" stroke="rgba(250,250,250,0.28)"/>
<text x="${(x0 + colW - 14 - bw / 2).toFixed(1)}" y="${y + IH - 25}" class="m" font-size="16" letter-spacing="1" fill="${INK}" text-anchor="middle">${t}</text>`
      }
      if (x.rank) card += medal(x0 + 14, y + 14, x.rank)
      let ty = y + IH + 40
      const date = ym(x.sort)
      card += `<text x="${x0}" y="${ty}" class="m" font-size="16" letter-spacing="1.2" fill="${INK}">${date}<tspan fill="${FAINT}">  ·  ${esc(clip(x.issuer.toUpperCase(), colW - monoW(date, 16, 1.2) - 50, 16 * 1.12, 'm'))}</tspan></text>`
      const title = wrap(x.title, colW, 27, 'o', 2)
      ty += 42
      card += lines(x0, ty, title, 33, `class="o" font-size="27" letter-spacing="-0.8" fill="${INK}"`)
      ty += (title.length - 1) * 33 + 36
      const note = wrap(x.note, colW, 19, 'p', 3)
      card += lines(x0, ty, note, 28, `class="p5" font-size="19" fill="${DIM}"`)
      ty += (note.length - 1) * 28 + 34
      card += `<text x="${x0}" y="${ty}" class="p6" font-size="18" fill="${SOFT}">${esc(clip(x.project, colW, 18 * 1.08))}</text>`
      out += `<g ${rise(250 + k * 70)}>${card}</g>`
      y = ty + 64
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
  let y = FY + 96
  const label = `<text x="${W / 2 + 3}" y="${y}" class="m" font-size="16" letter-spacing="6" fill="${SOFT}" text-anchor="middle">CERTIFICATIONS</text>`
  y += 140
  const CS = 140
  const title = `<text x="${W / 2 + 5}" y="${y + 5}" class="o" font-size="${CS}" letter-spacing="${-CS * 0.03}" fill="#3f3f46" text-anchor="middle">CERTIFIED</text>
<text x="${W / 2}" y="${y}" class="o" font-size="${CS}" letter-spacing="${-CS * 0.03}" fill="${INK}" text-anchor="middle">CERTIFIED</text>`
  y += 66
  const word = `<text x="${W / 2 + 9}" y="${y}" class="j" font-size="34" letter-spacing="18" fill="${SOFT}" text-anchor="middle">認定証</text>`
  y += 36
  const rule = `<line x1="${P}" y1="${y}" x2="${W - P}" y2="${y}" stroke="rgba(250,250,250,0.7)" stroke-width="1.5"/>`
  const lede = wrap(`${D.certCount} certifications across ${D.certIssuers.length} issuers, newest first. Credential IDs are listed in full — there is no résumé PDF to go looking in.`, 860, 22, 'p', 3)
  y += 54
  const ledeSvg = lines(W / 2, y, lede, 34, `class="p5" font-size="22" fill="${DIM}" text-anchor="middle"`)
  y += (lede.length - 1) * 34 + 72

  /* The cards: a gabled top, the number, the badge, a 証 stamp, then
     name, issuer and date, and the credential ID in full. */
  const per = 4
  const gap = 16
  const cw = (W - 2 * P - gap * (per - 1)) / per
  const PK = 34
  const IMG = 150
  const prep = D.certs.map((c) => {
    const ids = []
    let cur = 'ID '
    for (const part of (c.id || '').split(/(?<=-)/)) {
      if ((cur + part).length > 23 && cur.trim()) { ids.push(cur); cur = '' }
      cur += part
    }
    if (cur.trim() && c.id) ids.push(cur)
    return { c, name: wrap(c.name, cw - 32, 20, 'o', 3), ids }
  })
  const nameN = Math.max(...prep.map((p) => p.name.length))
  const idN = Math.max(...prep.map((p) => p.ids.length))
  const nameAt = PK + 36 + IMG + 34
  const ch = nameAt + (nameN - 1) * 25 + 30 + 24 + 22 + (idN - 1) * 22 + 28 + 10
  const top = y
  const cards = prep.map(({ c, name, ids }, k) => {
    const row = Math.floor(k / per)
    const inRow = Math.min(per, D.certs.length - row * per)
    const x = P + (W - 2 * P - inRow * cw - (inRow - 1) * gap) / 2 + (k % per) * (cw + gap)
    const cy = top + row * (ch + gap)
    const ix = x + cw / 2
    const iy = cy + PK + 36
    const ny = cy + nameAt
    let my = ny + (nameN - 1) * 25 + 30
    let out = `<path d="M${x.toFixed(1)} ${cy + PK}L${ix.toFixed(1)} ${cy}L${(x + cw).toFixed(1)} ${cy + PK}V${cy + ch}H${x.toFixed(1)}Z" fill="#0e0e0e" fill-opacity="0.95" stroke="rgba(250,250,250,0.6)" stroke-width="1.2"/>
<text x="${ix.toFixed(1)}" y="${cy + PK + 20}" class="m" font-size="16" letter-spacing="3" fill="${SOFT}" text-anchor="middle">${pad2(k + 1)}</text>
<line x1="${x.toFixed(1)}" y1="${iy}" x2="${(x + cw).toFixed(1)}" y2="${iy}" stroke="rgba(250,250,250,0.22)"/>
<text data-deco="1" x="${(x + 16).toFixed(1)}" y="${iy + 30}" class="j" font-size="15" fill="${FAINT}">認</text>
<text data-deco="1" x="${(x + 16).toFixed(1)}" y="${iy + 48}" class="j" font-size="15" fill="${FAINT}">定</text>
<image href="${img(`cert-${c.badge.replace(/\.\w+$/, '')}`)}" x="${(ix - 58).toFixed(1)}" y="${iy + 16}" width="116" height="116"/>
<rect x="${(x + cw - 42).toFixed(1)}" y="${iy + IMG - 40}" width="28" height="28" fill="none" stroke="rgba(250,250,250,0.55)"/>
<text x="${(x + cw - 28).toFixed(1)}" y="${iy + IMG - 19}" class="j" font-size="16" fill="${SOFT}" text-anchor="middle">証</text>
<line x1="${x.toFixed(1)}" y1="${iy + IMG}" x2="${(x + cw).toFixed(1)}" y2="${iy + IMG}" stroke="rgba(250,250,250,0.22)"/>
${lines((x + 16).toFixed(1), ny, name, 25, `class="o" font-size="20" letter-spacing="-0.3" fill="${INK}"`)}
<text x="${(x + 16).toFixed(1)}" y="${my}" class="m" font-size="16" fill="${SOFT}">${esc(c.issuer)}<tspan fill="${DIM}"> · ${esc(c.issued)}</tspan></text>`
    my += 24
    out += `<text x="${(x + 16).toFixed(1)}" y="${my}" class="m" font-size="16" fill="${FAINT}">${c.expires ? `exp ${esc(c.expires)}` : 'no expiry'}</text>`
    my += 16
    out += `<line x1="${(x + 16).toFixed(1)}" y1="${my}" x2="${(x + cw - 16).toFixed(1)}" y2="${my}" stroke="rgba(250,250,250,0.14)"/>`
    out += lines((x + 16).toFixed(1), my + 28, ids, 22, `class="m" font-size="16" fill="${FAINT}"`)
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
    desc: D.certs.map((c) => `${c.name} (${c.issuer}, ${c.issued}${c.id ? `, ID ${c.id}` : ''})`).join('; '),
    body: `${plate(H, 'certs', { tint: '7,7,7', wash: 0.86 })}${sheet}
<g ${rise(0)}>${label}${title}${word}${rule}</g>
<g ${rise(150)}>${ledeSvg}</g>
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
  <text x="${P + 86}" y="100" class="m" font-size="17" letter-spacing="4" fill="${SOFT}">CARD</text>
  <line x1="${P + 160}" y1="94" x2="${W - P}" y2="94" stroke="rgba(250,250,250,0.22)"/>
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
