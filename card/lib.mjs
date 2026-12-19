/* What every panel shares: the palette, the type, the hairline cells,
   the brushed 水, and the few moving parts (rolling figures, marquees).

   The panels are drawn locally (card/panels.mjs), so this module may
   use a package: subset-font cuts each face down to the characters the
   panel actually sets, which keeps each file to a few KB of type. */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const here = path.dirname(fileURLToPath(import.meta.url))

export const W = 1200
export const P = 44
export const INK = '#fafafa'
export const DIM = '#a1a1aa'
export const FAINT = '#71717a'
export const TAIL = '#82828a'
export const LINE = 'rgba(250,250,250,0.14)'
export const GROUND = '#0a0a0b'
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
.p5{font-family:'Poppins','Yu Gothic','Hiragino Sans','Noto Sans JP',sans-serif;font-weight:500}
.p6{font-family:'Poppins','Yu Gothic','Hiragino Sans','Noto Sans JP',sans-serif;font-weight:600}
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
export async function fontsFor(svg, { sources = path.join(here, '.fontsrc'), only = null } = {}) {
  subset ??= (await import('subset-font')).default
  const chars = charsOf(svg)
  const latin = [...chars].filter((c) => !isCJK(c)).join('')
  const cjk = [...chars].filter(isCJK).join('')
  let css = ''
  for (const f of FACES) {
    if (only && !only.includes(f.family)) continue
    const text = f.cjk ? cjk : latin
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

/* Rough advance widths, good enough to wrap and to decide whether a
   line needs to scroll. Mono is exact; Poppins is measured on average. */
export function textW(s, size, face = 'p') {
  let w = 0
  for (const ch of String(s)) {
    if (isCJK(ch)) w += 1
    else if (face === 'm') w += 0.6
    else if (face === 'o') w += /[0-9]/.test(ch) ? 0.6 : /[A-Z]/.test(ch) ? 0.68 : 0.56
    else if (ch === ' ') w += 0.27
    else if (/[il.,:;'|!()\-]/.test(ch)) w += 0.3
    else if (/[mwMW]/.test(ch)) w += 0.88
    else if (/[A-Z0-9]/.test(ch)) w += 0.68
    else w += 0.57
  }
  return w * size
}

export function wrap(text, maxW, size, face = 'p', maxLines = 2) {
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

/* A mincho pair over a mono word: 作品 SELECTED WORK. */
export const kicker = (x, y, jp, en, size = 16) =>
  `<text x="${x}" y="${y}" class="j" font-size="${size}" fill="${INK}">${jp}</text>` +
  `<text x="${x + jp.length * size + 10}" y="${y - 1}" class="m" font-size="${(size * 0.72).toFixed(1)}" letter-spacing="2.2" fill="${DIM}">${esc(en)}</text>`

export const cell = (x, y, w, h, rx = 14) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="rgba(255,255,255,0.025)" stroke="${LINE}"/>`

/* The header every panel opens with: big mincho, mono word, a hairline
   to the right edge and a serial at the end of it. */
export function header(jp, en, serial, y = 62) {
  const x2 = W - P
  const after = P + jp.length * 22 + 14 + en.length * 12 * 0.6 + en.length * 3 + 18
  return `<g ${rise(0)}>
  <text x="${P}" y="${y}" class="j" font-size="22" fill="${INK}">${jp}</text>
  <text x="${P + jp.length * 22 + 12}" y="${y - 2}" class="m" font-size="12" letter-spacing="3" fill="${DIM}">${esc(en)}</text>
  <line x1="${after.toFixed(0)}" y1="${y - 6}" x2="${(x2 - serial.length * 10.2 - 18).toFixed(0)}" y2="${y - 6}" stroke="${LINE}"/>
  <text x="${x2}" y="${y - 2}" class="m" font-size="12" letter-spacing="3" fill="${DIM}" text-anchor="end">${esc(serial)}</text>
</g>`
}

/* The two-tone claim, as on the portfolio: first words white, last grey. */
export const claim = (x, y, a, b, size = 64) =>
  `<text x="${x}" y="${y}" class="o" font-size="${size}" letter-spacing="${(-size * 0.022).toFixed(1)}" fill="${INK}">${esc(a)}<tspan fill="${TAIL}">${esc(b)}</tspan></text>`

export const frame = (h) =>
  `<rect x="0.5" y="0.5" width="${W - 1}" height="${h - 1}" rx="22" fill="${GROUND}" stroke="rgba(250,250,250,0.12)"/>`

export function brush(x, y, size, opacity = 0.07, id = 'brush-mask', cls = '') {
  return fs
    .readFileSync(path.join(here, 'brush.svg'), 'utf8')
    .replace(/^<svg[^>]*>/, `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 1000 1000" opacity="${opacity}"${cls ? ` class="${cls}"` : ''}>`)
    .replace("id='m'", `id='${id}'`)
    .replace("<g mask='url(#m)'>", `<g mask='url(#${id})' fill='${INK}'>`)
}

export const img = (name) =>
  `data:image/webp;base64,${fs.readFileSync(path.join(here, 'img', `${name}.webp`)).toString('base64')}`

/* ── Moving parts ── */

let uid = 0
export const id = (p) => `${p}${++uid}`

/* A figure that rolls up from 0 to its value, digit by digit, like an
   odometer settling. Each digit is a clipped strip of 0–9; the strip's
   own keyframes are emitted once per (size, digit) pair. */
const rolls = new Map()
export function roll(x, y, value, size, { fill = INK, delay = 0, anchor = 'start', cls = 'o', adv = 0.62 } = {}) {
  const s = String(value)
  const step = size * adv
  const lh = Math.round(size * 1.1)
  const width = s.length * step
  const x0 = anchor === 'end' ? x - width : anchor === 'middle' ? x - width / 2 : x
  let out = ''
  ;[...s].forEach((ch, k) => {
    const cx = x0 + k * step + step / 2
    if (!/[0-9]/.test(ch)) {
      out += `<text x="${cx.toFixed(1)}" y="${y}" class="${cls}" font-size="${size}" fill="${fill}" text-anchor="middle">${esc(ch)}</text>`
      return
    }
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
export const rollFrames = () => [...rolls.values()].join('\n')

/* A row that scrolls forever: the content twice, moved left (or right)
   by exactly one copy's width, so the seam never shows. The second copy
   is a <use> of the first, so its pictures are embedded once. */
export function marquee({ x, y, w, h, content, len, secs, reverse = false, fade = 60 }) {
  const m = id('mq')
  const c = id('mc')
  const g = id('mg')
  const body = id('mb')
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
<g mask="url(#${m})" clip-path="url(#${c})"><g style="animation:${reverse ? 'mqr' : 'mq'}${lane(len)} ${secs}s linear infinite">
  <use href="#${body}" x="${x}"/>
  <use href="#${body}" x="${x + len}"/>
</g></g>`
}
/* Custom properties inside keyframes are not honoured everywhere an SVG
   image is drawn, so each marquee length gets keyframes of its own. */
const lanes = new Map()
export function lane(len) {
  lanes.set(len, `@keyframes mq${len}{from{transform:translateX(0)}to{transform:translateX(-${len}px)}}@keyframes mqr${len}{from{transform:translateX(-${len}px)}to{transform:translateX(0)}}`)
  return len
}
export const laneFrames = () => [...lanes.values()].join('\n')

export const BASE_CSS = `
@keyframes up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes fade{from{opacity:0}to{opacity:1}}
@keyframes blink{0%,49%{opacity:1}50%,100%{opacity:0}}
@keyframes pulse{0%{transform:scale(1);opacity:.55}80%,100%{transform:scale(2.6);opacity:0}}
@keyframes breathe{0%,100%{opacity:.05}50%{opacity:.09}}
.rise{animation:up .9s ${EASE} both}
.pulse{transform-box:fill-box;transform-origin:50% 50%;animation:pulse 2.4s ease-out infinite}
.blink{animation:blink 1.1s steps(1) infinite}
`
export const REDUCED = `@media (prefers-reduced-motion:reduce){*{animation:none!important}}`

/* Wraps a drawing in its <svg>, fonts and styles. */
export async function svgDoc({ h, title, desc, body, css = '' }) {
  const styles = `${CLASSES}${BASE_CSS}${rollFrames()}\n${laneFrames()}\n${css}\n${REDUCED}`
  const draft = `<svg>${body}</svg>`
  const fonts = await fontsFor(draft)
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
