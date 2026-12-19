/* What every panel shares: the portfolio's palette and type, personal
   mode's section plates and centred headers, and the few moving parts.

   The panels are drawn locally (card/panels.mjs), so this module may
   use a package: subset-font cuts each face down to the characters the
   panel actually sets, which keeps each file to a few KB of type.

   Sizes are in the panel's own units. GitHub draws a 1200-wide panel
   at about 830px, so everything shrinks by roughly 0.7: MIN below is
   the smallest size that still reads at about 11px there, and the
   build refuses anything under it. */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const here = path.dirname(fileURLToPath(import.meta.url))

export const W = 1200
export const P = 64
export const MIN = 16
export const INK = '#fafafa'
export const SOFT = '#d4d4d8'
export const DIM = '#a1a1aa'
export const FAINT = '#71717a'
export const TAIL = '#82828a'
export const LINE = 'rgba(250,250,250,0.12)'
export const GROUND = '#0a0a0a'
export const CARD = '#121212'
export const EASE = 'cubic-bezier(.16,1,.3,1)'

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const rise = (ms) => `class="rise" style="animation-delay:${ms}ms"`

/* ── Type ── */

const FACES = [
  { family: 'Outfit', weight: 900, file: 'Outfit[wght].ttf', axes: { wght: 900 } },
  { family: 'Poppins', weight: 500, file: 'Poppins-Medium.ttf' },
  { family: 'Poppins', weight: 600, file: 'Poppins-SemiBold.ttf' },
  { family: 'JetBrains Mono', weight: 600, file: 'JetBrainsMono[wght].ttf', axes: { wght: 600 } },
  { family: 'Shippori Mincho', weight: 800, file: 'ShipporiMincho-ExtraBold.ttf', cjk: true },
]

export const CLASSES = `
.o{font-family:'Outfit',sans-serif;font-weight:900}
.p5{font-family:'Poppins',sans-serif;font-weight:500}
.p6{font-family:'Poppins',sans-serif;font-weight:600}
.m{font-family:'JetBrains Mono',monospace;font-weight:600}
.j{font-family:'Shippori Mincho','Yu Mincho','Hiragino Mincho ProN',serif;font-weight:800}
`

const isCJK = (ch) => ch.codePointAt(0) >= 0x2e80

/* Every character the drawing sets, read back out of its text nodes. */
function charsOf(svg) {
  const body = svg.replace(/<style[\s\S]*?<\/style>/g, '')
  let text = ''
  for (const m of body.matchAll(/>([^<]+)</g)) text += m[1]
  text = text
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
  return [...new Set(text + '0123456789')].join('')
}

let subset
export async function fontsFor(svg, { sources = path.join(here, '.fontsrc') } = {}) {
  subset ??= (await import('subset-font')).default
  const chars = charsOf(svg)
  const latin = [...chars].filter((c) => !isCJK(c)).join('')
  const cjk = [...chars].filter(isCJK).join('')
  let css = ''
  for (const f of FACES) {
    /* The mincho sets the serif headlines too, so it takes Latin as well. */
    const text = f.cjk ? chars : latin
    if (!text.trim()) continue
    const out = await subset(fs.readFileSync(path.join(sources, f.file)), text, {
      targetFormat: 'woff2',
      ...(f.axes ? { variationAxes: f.axes } : {}),
    })
    css +=
      `@font-face{font-family:'${f.family}';font-weight:${f.weight};font-style:normal;` +
      `src:url(data:font/woff2;base64,${out.toString('base64')}) format('woff2')}\n`
  }
  return css
}

/* Rough advance widths, good enough to wrap and to fit. Mono is exact;
   Poppins and Outfit are measured on average. */
export function textW(s, size, face = 'p') {
  let w = 0
  for (const ch of String(s)) {
    if (isCJK(ch)) w += 1
    else if (face === 'm') w += 0.6
    else if (face === 'o') w += ch === ' ' ? 0.22 : /[il.,:;'!|]/.test(ch) ? 0.26 : /[mwMW]/.test(ch) ? 0.82 : /[A-Z]/.test(ch) ? 0.66 : 0.55
    else if (ch === ' ') w += 0.27
    else if (/[il.,:;'|!()\-]/.test(ch)) w += 0.3
    else if (/[mwMW]/.test(ch)) w += 0.88
    else if (/[A-Z0-9]/.test(ch)) w += 0.68
    else w += 0.57
  }
  return w * size
}

export function wrap(text, maxW, size, face = 'p', maxLines = 3) {
  const words = String(text).split(/\s+/)
  const lines = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (textW(next, size, face) <= maxW || !line) line = next
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    let last = kept[maxLines - 1]
    while (textW(`${last}…`, size, face) > maxW && last.includes(' ')) last = last.replace(/\s+\S+$/, '')
    kept[maxLines - 1] = `${last}…`
    return kept
  }
  return lines
}

export function clip(text, maxW, size, face = 'p') {
  let s = String(text)
  if (textW(s, size, face) <= maxW) return s
  while (s.length > 1 && textW(`${s}…`, size, face) > maxW) s = s.slice(0, -1)
  return `${s.trimEnd()}…`
}

/* ── Pieces ── */

export const frame = (h) =>
  `<rect x="0.5" y="0.5" width="${W - 1}" height="${h - 1}" rx="20" fill="${GROUND}" stroke="rgba(250,250,250,0.1)"/>`

/* The portfolio's section header: a small-caps label, the claim in
   Outfit, and a paragraph under it. Returns its height with it. */
export function head({ label, claim, tail = '', lede = '', y = 96, x = P, size = 62, ledeW = 760, align = 'start' }) {
  const anchor = align === 'middle' ? ' text-anchor="middle"' : ''
  const lines = lede ? wrap(lede, ledeW, 23, 'p', 3) : []
  let out = `<g ${rise(0)}>
  <text x="${x}" y="${y}" class="p6" font-size="18" letter-spacing="2.6" fill="${SOFT}"${anchor}>${esc(label.toUpperCase())}</text>
  <text x="${x}" y="${y + size + 14}" class="o" font-size="${size}" letter-spacing="${(-size * 0.035).toFixed(1)}" fill="${INK}"${anchor}>${esc(claim)}${tail ? `<tspan fill="${TAIL}">${esc(tail)}</tspan>` : ''}</text>
</g>`
  let bottom = y + size + 14
  if (lines.length) {
    out += `<g ${rise(120)}>${lines.map((l, k) => `<text x="${x}" y="${bottom + 54 + k * 36}" class="p5" font-size="23" fill="${DIM}"${anchor}>${esc(l)}</text>`).join('')}</g>`
    bottom += 54 + (lines.length - 1) * 36
  }
  return { svg: out, bottom }
}

/* A section's photo plate, as personal mode lays it: the picture to
   cover, a flat wash over it, and a radial pool centred where the copy
   lands, so the plate shows at the margins and keeps out of the text.
   Draws the panel's ground and outline too, in place of frame(). */
export function plate(h, name, { tint = '5,5,5', wash = 0.82, pool = [0.9, 0], rx = 0.7, ry = 0.56, cy = 0.46, stop = 0.74 } = {}) {
  const c = id('pc')
  const g = id('pg')
  const src = img(`bg-${name}`)
  return `<defs>
  <clipPath id="${c}"><rect x="0.5" y="0.5" width="${W - 1}" height="${h - 1}" rx="20"/></clipPath>
  <radialGradient id="${g}" cx="0.5" cy="${cy}" r="0.5" gradientTransform="translate(0.5 ${cy}) scale(${rx * 2} ${ry * 2}) translate(-0.5 -${cy})">
    <stop offset="0" stop-color="rgb(${tint})" stop-opacity="${pool[0]}"/>
    <stop offset="${stop}" stop-color="rgb(${tint})" stop-opacity="${pool[1]}"/>
  </radialGradient>
</defs>
<g clip-path="url(#${c})">
  <rect width="${W}" height="${h}" fill="rgb(${tint})"/>
  ${src ? `<image href="${src}" x="0" y="0" width="${W}" height="${h}" preserveAspectRatio="xMidYMid slice"/>` : ''}
  <rect width="${W}" height="${h}" fill="rgb(${tint})" fill-opacity="${wash}"/>
  <rect width="${W}" height="${h}" fill="url(#${g})"/>
</g>
<rect x="0.5" y="0.5" width="${W - 1}" height="${h - 1}" rx="20" fill="none" stroke="rgba(250,250,250,0.1)"/>`
}

/* Personal mode's centred section header: a widely spaced mono label,
   the section's word in grey mincho, the headline in the mincho's
   heaviest cut, and a lede under it. */
export function crest({ label, kanji, lines: hl, lede = '', y = 112, size = 80, ledeW = 860 }) {
  let out = `<g ${rise(0)}>
  <text x="${W / 2 + 3}" y="${y}" class="m" font-size="16" letter-spacing="6" fill="${SOFT}" text-anchor="middle">${esc(label.toUpperCase())}</text>
  <text x="${W / 2 + 11}" y="${y + 68}" class="j" font-size="46" letter-spacing="22" fill="#8b8b92" text-anchor="middle">${esc(kanji)}</text>
</g>`
  let by = y + 68 + 34
  out += `<g ${rise(120)}>`
  hl.forEach((l, k) => {
    by += k ? size * 1.02 : size * 0.92
    out += `<text x="${W / 2}" y="${by.toFixed(0)}" class="j" font-size="${size}" letter-spacing="${(-size * 0.01).toFixed(1)}" fill="${INK}" text-anchor="middle">${esc(l)}</text>`
  })
  out += '</g>'
  if (lede) {
    const ls = wrap(lede, ledeW, 23, 'p', 3)
    out += `<g ${rise(220)}>${ls.map((l, k) => `<text x="${W / 2}" y="${(by + 60 + k * 36).toFixed(0)}" class="p5" font-size="23" fill="${DIM}" text-anchor="middle">${esc(l)}</text>`).join('')}</g>`
    by += 60 + (ls.length - 1) * 36
  }
  return { svg: out, bottom: Math.round(by) }
}

/* A brand mark from the portfolio's icon set: a 24-unit path. */
export const mark = (x, y, size, ic) =>
  ic ? `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${ic.p}" fill="${ic.c}"/></svg>` : ''

export const img = (name) => {
  const f = path.join(here, 'img', `${name}.webp`)
  return fs.existsSync(f) ? `data:image/webp;base64,${fs.readFileSync(f).toString('base64')}` : null
}

/* ── Moving parts ── */

let uid = 0
export const id = (p) => `${p}${++uid}`

/* A figure that rolls up from 0 to its value, digit by digit. Each digit
   is a clipped strip of 0–9 with keyframes of its own length. */
const rolls = new Map()
export function roll(x, y, value, size, { fill = INK, delay = 0, cls = 'o', adv = 0.6 } = {}) {
  const s = String(value)
  const step = size * adv
  const lh = Math.round(size * 1.1)
  let out = ''
  ;[...s].forEach((ch, k) => {
    const cx = x + k * step + step / 2
    const d = Number(ch)
    const name = `r${lh}x${d}`
    rolls.set(name, `@keyframes ${name}{from{transform:translateY(0)}to{transform:translateY(-${d * lh}px)}}`)
    const c = id('rc')
    let strip = ''
    for (let n = 0; n <= 9; n++) strip += `<text x="${cx.toFixed(1)}" y="${y + n * lh}" class="${cls}" font-size="${size}" fill="${fill}" text-anchor="middle">${n}</text>`
    out +=
      `<clipPath id="${c}"><rect x="${(cx - step).toFixed(1)}" y="${y - size}" width="${(step * 2).toFixed(1)}" height="${(size * 1.25).toFixed(1)}"/></clipPath>` +
      `<g clip-path="url(#${c})"><g style="animation:${name} 1.6s ${EASE} ${delay + k * 90}ms both">${strip}</g></g>`
  })
  return out
}

/* A row that scrolls forever: the content, then a <use> of it one copy's
   width along, the pair moved left (or right) by that width. */
const lanes = new Map()
export function marquee({ x, y, w, h, content, len, secs, reverse = false, fade = 70 }) {
  const m = id('mq')
  const c = id('mc')
  const g = id('mg')
  const body = id('mb')
  lanes.set(len, `@keyframes mq${len}{from{transform:translateX(0)}to{transform:translateX(-${len}px)}}@keyframes mqr${len}{from{transform:translateX(-${len}px)}to{transform:translateX(0)}}`)
  return `<defs>
  <g id="${body}">${content}</g>
  <linearGradient id="${g}" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0" stop-color="#fff" stop-opacity="0"/>
    <stop offset="${(fade / w).toFixed(3)}" stop-color="#fff"/>
    <stop offset="${(1 - fade / w).toFixed(3)}" stop-color="#fff"/>
    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>
  <mask id="${m}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${g})"/></mask>
  <clipPath id="${c}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>
</defs>
<g mask="url(#${m})" clip-path="url(#${c})"><g style="animation:${reverse ? 'mqr' : 'mq'}${len} ${secs}s linear infinite">
  <use href="#${body}" x="${x}"/>
  <use href="#${body}" x="${x + len}"/>
</g></g>`
}

export const BASE_CSS = `
@keyframes up{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes fade{from{opacity:0}to{opacity:1}}
@keyframes pop{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:none}}
.rise{animation:up .9s ${EASE} both}
.pop{transform-box:fill-box;transform-origin:50% 50%;animation:pop .8s ${EASE} both}
`
export const REDUCED = `@media (prefers-reduced-motion:reduce){*{animation:none!important}}`

/* Wraps a drawing in its <svg>, fonts and styles, and refuses any text
   set smaller than MIN unless it is marked decorative. */
export async function svgDoc({ name, h, title, desc, body, css = '' }) {
  const small = [...body.matchAll(/<text(?![^>]*data-deco)[^>]*font-size="([\d.]+)"/g)].map((m) => Number(m[1])).filter((s) => s < MIN)
  if (small.length) throw new Error(`${name}: text under ${MIN} (${[...new Set(small)].join(', ')})`)
  const styles = `${CLASSES}${BASE_CSS}${[...rolls.values()].join('\n')}\n${[...lanes.values()].join('\n')}\n${css}\n${REDUCED}`
  const fonts = await fontsFor(`<svg>${body}</svg>`)
  rolls.clear()
  lanes.clear()
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc)}</desc>
<style>
${fonts}${styles}
</style>
${body}
</svg>
`
}
