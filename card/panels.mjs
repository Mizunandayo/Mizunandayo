/* Draws the README's portfolio panels from card/portfolio.json and the
   pictures in card/img/:

     hero.svg     who, what, the figures, the Evangelion loop behind
     work.svg     the nine shipped projects
     record.svg   hackathons, certifications, experience
     stack.svg    everything the projects were built with
     life.svg     anime, games, music, the desk
     contact.svg  the sign-off

   Local only (needs subset-font, see package.json):

     npm i && node card/panels.mjs

   The year card, card/wrapped.svg, is drawn by card/generate.mjs, daily,
   by the workflow. These panels only change when the portfolio does. */

import fs from 'node:fs'
import path from 'node:path'
import {
  W, P, INK, DIM, FAINT, TAIL, LINE, GROUND, EASE,
  esc, rise, kicker, cell, header, claim, frame, brush, img, roll, marquee, lane,
  textW, wrap, clip, id, svgDoc, fontsFor, here,
} from './lib.mjs'

const D = JSON.parse(fs.readFileSync(path.join(here, 'portfolio.json'), 'utf8'))
const SITE = 'mizuuu.vercel.app'
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const ym = (s) => `${MON[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}`
const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve']
const word = (n) => WORDS[n] ?? String(n)
/* Podium places in the portfolio's own terms, with the medal's kanji. */
const MEDAL = { 1: ['金', 'CHAMPION'], 2: ['銀', '1ST RUNNER-UP'], 3: ['銅', '2ND RUNNER-UP'] }
const awardRank = (a) => (/1st/i.test(a || '') ? 2 : /2nd/i.test(a || '') ? 3 : /champ|winner/i.test(a || '') ? 1 : null)

async function save(name, doc) {
  const svg = await svgDoc(doc)
  fs.writeFileSync(path.join(here, name), svg)
  console.log(`card/${name} ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB`)
}

/* A white chip, black text: the medal and its place. */
function medal(x, y, rank, anchor = 'start') {
  const [kj, label] = MEDAL[rank]
  const w = 14 + 15 + 7 + textW(label, 10.5, 'm') + 1.2 * label.length + 12
  const x0 = anchor === 'end' ? x - w : x
  return `<rect x="${x0.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="24" rx="12" fill="${INK}"/>
<text x="${(x0 + 13).toFixed(1)}" y="${y + 17}" class="j" font-size="14" fill="${GROUND}">${kj}</text>
<text x="${(x0 + 35).toFixed(1)}" y="${y + 16}" class="m" font-size="10.5" letter-spacing="1.2" fill="${GROUND}">${label}</text>`
}

/* Mono pills in a row, clipped to the width they are given. */
function chips(x, y, items, maxW, size = 11) {
  let at = x
  let out = ''
  for (const c of items) {
    const w = textW(c, size, 'm') + 20
    if (at + w > x + maxW) break
    out += `<rect x="${at.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="24" rx="12" fill="none" stroke="rgba(250,250,250,0.2)"/>` +
      `<text x="${(at + 10).toFixed(1)}" y="${y + 16}" class="m" font-size="${size}" fill="${DIM}">${esc(c)}</text>`
    at += w + 6
  }
  return out
}

/* A rect with only its top corners rounded, for a picture on a card. */
const topRound = (x, y, w, h, r) =>
  `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`

/* ─────────────────────────────────────────── hero ── */

async function hero() {
  const H = 640
  const pr = D.profile
  const [first, ...rest] = pr.name.split(' ')
  const words = pr.tagline.split(' · ')
  const podiums = D.projects.filter((p) => p.award).length
  const intro = wrap(pr.intro, 560, 16)
  const role = pr.role.toUpperCase()
  const roleW = textW(role, 14, 'm') + role.length * 2.6

  const stats = [
    ['作品', 'PROJECTS', D.projects.length],
    ['大会', 'HACKATHONS', D.hackathonCount],
    ['表彰', 'PODIUMS', podiums],
    ['資格', 'CERTIFICATIONS', D.certCount],
  ]
  const sw = 176
  const sg = 12

  const body = `
<defs>
  <clipPath id="frame"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="21"/></clipPath>
  <linearGradient id="veil" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0" stop-color="${GROUND}"/>
    <stop offset=".34" stop-color="${GROUND}" stop-opacity=".9"/>
    <stop offset=".72" stop-color="${GROUND}" stop-opacity=".25"/>
    <stop offset="1" stop-color="${GROUND}" stop-opacity=".55"/>
  </linearGradient>
  <linearGradient id="floor" x1="0" x2="0" y1="0" y2="1">
    <stop offset=".55" stop-color="${GROUND}" stop-opacity="0"/>
    <stop offset="1" stop-color="${GROUND}"/>
  </linearGradient>
  <radialGradient id="spot" cx=".5" cy=".42" r=".5">
    <stop offset="0" stop-color="#fff" stop-opacity=".13"/>
    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </radialGradient>
  <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.3" fill="#000" opacity=".45"/></pattern>
  <clipPath id="type"><rect class="typer" x="${P}" y="${404 - 18}" width="${roleW + 4}" height="26"/></clipPath>
  <clipPath id="spin"><rect x="${P}" y="${430}" width="720" height="42"/></clipPath>
</defs>
${frame(H)}
<g clip-path="url(#frame)">
  <image href="${img('hero-loop')}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" opacity=".42"/>
  <rect width="${W}" height="${H}" fill="url(#scan)"/>
  <rect width="${W}" height="${H}" fill="url(#veil)"/>
  <rect width="${W}" height="${H}" fill="url(#floor)"/>
  <ellipse cx="990" cy="330" rx="260" ry="300" fill="url(#spot)"/>
  ${brush(-30, 70, 560, 0.06, 'brush-hero', 'breath')}
  <image class="portrait" href="${img('portrait')}" x="822" y="${H - 534}" width="336" height="534" preserveAspectRatio="xMidYMax meet"/>
  <text x="1168" y="120" class="j" font-size="15" fill="${INK}" opacity=".55" style="writing-mode:vertical-rl" letter-spacing="4">フランシス・ダニエル</text>
</g>

${header('名刺', 'PROFILE', `MIZU · ${pr.kanji}`)}

<g ${rise(80)}>
  <rect x="${P}" y="88" width="${textW('OPEN TO AGENTIC AI ROLES · ON-SITE · HYBRID · REMOTE', 11, 'm') + 52 * 1.4 + 44}" height="30" rx="15" fill="rgba(10,10,11,.6)" stroke="${LINE}"/>
  <circle class="pulse" cx="${P + 17}" cy="103" r="4.5" fill="#23a55a"/>
  <circle cx="${P + 17}" cy="103" r="4.5" fill="#23a55a"/>
  <text x="${P + 32}" y="107" class="m" font-size="11" letter-spacing="1.4" fill="${INK}">OPEN TO AGENTIC AI ROLES<tspan fill="${DIM}"> · ${pr.availability.modes.join(' · ').toUpperCase()}</tspan></text>
</g>

<g ${rise(160)}>
  <text x="${P - 5}" y="238" class="o" font-size="124" letter-spacing="-5" fill="${INK}">${esc(first)}</text>
  <text x="${P - 5}" y="350" class="o" font-size="124" letter-spacing="-5" fill="${TAIL}">${esc(rest.join(' '))}.</text>
</g>

<g clip-path="url(#type)">
  <text x="${P}" y="404" class="m" font-size="14" letter-spacing="2.6" fill="${INK}">${esc(role)}</text>
</g>
<rect class="caret" x="${P}" y="${404 - 14}" width="9" height="17" fill="${INK}"/>

<g clip-path="url(#spin)">
  ${words.map((w, k) => `<text class="cyc p6" style="animation-delay:${k * 3}s" x="${P}" y="460" font-size="27" fill="${DIM}"><tspan class="p6">Building </tspan><tspan class="p6" fill="${INK}">${esc(w)}</tspan><tspan class="p6" fill="${INK}">.</tspan></text>`).join('\n  ')}
</g>

<g ${rise(320)}>
  ${intro.map((l, k) => `<text x="${P}" y="${500 + k * 24}" class="p5" font-size="16" fill="${DIM}">${esc(l)}</text>`).join('')}
</g>

${stats.map(([jp, en, n], k) => {
  const x = P + k * (sw + sg)
  return `<g ${rise(400 + k * 70)}>${cell(x, 548, sw, 72, 12)}
  <text x="${x + 16}" y="571" class="j" font-size="12" fill="${INK}">${jp}</text>
  <text x="${x + 46}" y="570" class="m" font-size="9.5" letter-spacing="1.8" fill="${DIM}">${en}</text></g>
  ${roll(x + 15, 606, n, 30, { delay: 600 + k * 120 })}`
}).join('\n')}
`

  const steps = role.length
  const css = `
@keyframes typer{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes caret{from{transform:translateX(0)}to{transform:translateX(${roleW.toFixed(1)}px)}}
@keyframes cyc{0%{opacity:0;transform:translateY(22px)}4%,29%{opacity:1;transform:none}33%,100%{opacity:0;transform:translateY(-22px)}}
@keyframes drift{from{transform:translateY(10px)}to{transform:none}}
.typer{transform-box:fill-box;transform-origin:0 0;animation:typer 1.5s steps(${steps}) .5s both}
.caret{animation:caret 1.5s steps(${steps}) .5s both,blink 1.1s steps(1) 2s infinite}
.cyc{opacity:0;animation:cyc 9s ${EASE} infinite}
.breath{animation:breathe 7s ease-in-out infinite}
.portrait{animation:fade 1.2s ease .2s both,drift 1.4s ${EASE} .2s both}
`
  await save('hero.svg', {
    h: H,
    title: `${pr.name} (${pr.alias}), ${pr.role}`,
    desc: `${pr.intro} ${D.projects.length} projects, ${D.hackathonCount} hackathons, ${podiums} podiums, ${D.certCount} certifications. ${pr.availability.headline}`,
    body,
    css,
  })
}

/* ─────────────────────────────────────────── work ── */

async function work() {
  const cols = 3
  const gap = 16
  const tw = (W - 2 * P - gap * (cols - 1)) / cols
  const ih = Math.round((tw * 9) / 16)
  const th = ih + 182
  const top = 196
  const rows = Math.ceil(D.projects.length / cols)
  const H = top + rows * th + (rows - 1) * gap + 70

  const n = D.projects.length
  const solo = D.projects.filter((p) => /solo/i.test(p.role)).length
  const podiums = D.projects.filter((p) => p.award).length
  const years = D.projects.flatMap((p) => [p.period.start, p.period.end]).map((s) => s.slice(0, 4)).sort()

  const tiles = D.projects.map((p, k) => {
    const x = P + (k % cols) * (tw + gap)
    const y = top + Math.floor(k / cols) * (th + gap)
    const c = id('tile')
    const rank = awardRank(p.award)
    const tag = wrap(p.tagline, tw - 40, 14, 'p', 2)
    const ev = p.event.split(' - ')[0].toUpperCase()
    return `<g ${rise(120 + k * 70)}>
  <rect x="${x}" y="${y}" width="${tw}" height="${th}" rx="16" fill="rgba(255,255,255,0.025)" stroke="${LINE}"/>
  <clipPath id="${c}"><path d="${topRound(x, y, tw, ih, 16)}"/></clipPath>
  <g clip-path="url(#${c})">
    <image class="kb" style="animation-delay:-${(k * 1.7).toFixed(1)}s" href="${img(`work-${p.slug}`)}" x="${x}" y="${y}" width="${tw}" height="${ih}" preserveAspectRatio="xMidYMid slice"/>
    <rect x="${x}" y="${y}" width="${tw}" height="${ih}" fill="url(#shade)"/>
    <rect class="sh" style="animation-delay:${(1.2 + k * 0.35).toFixed(2)}s" x="${x - tw * 0.7}" y="${y}" width="${tw * 0.45}" height="${ih}" fill="url(#shine)"/>
  </g>
  <line x1="${x}" y1="${y + ih}" x2="${x + tw}" y2="${y + ih}" stroke="${LINE}"/>
  <text x="${x + 16}" y="${y + 28}" class="m" font-size="11" letter-spacing="2" fill="${INK}">${String(k + 1).padStart(2, '0')}</text>
  ${rank ? medal(x + tw - 14, y + 12, rank, 'end') : ''}
  <text x="${x + tw - 16}" y="${y + th - 18}" class="j" font-size="58" fill="${INK}" opacity=".07" text-anchor="end">${esc(p.kanji)}</text>
  <text x="${x + 20}" y="${y + ih + 38}" class="p6" font-size="21" fill="${INK}">${esc(p.name)}</text>
  <text x="${x + tw - 20}" y="${y + ih + 37}" class="m" font-size="10.5" letter-spacing="1.4" fill="${FAINT}" text-anchor="end">${ym(p.period.end)}</text>
  ${tag.map((l, j) => `<text x="${x + 20}" y="${y + ih + 64 + j * 20}" class="p5" font-size="14" fill="${DIM}">${esc(l)}</text>`).join('')}
  <text x="${x + 20}" y="${y + ih + 118}" class="m" font-size="10" letter-spacing="1.3" fill="${FAINT}">${esc(clip(ev, tw - 40, 10, 'm'))}</text>
  ${chips(x + 20, y + ih + 136, p.chips, tw - 40)}
</g>`
  })

  const body = `
<defs>
  <linearGradient id="shade" x1="0" x2="0" y1="0" y2="1">
    <stop offset="0" stop-color="${GROUND}" stop-opacity=".55"/>
    <stop offset=".35" stop-color="${GROUND}" stop-opacity="0"/>
    <stop offset=".7" stop-color="${GROUND}" stop-opacity="0"/>
    <stop offset="1" stop-color="${GROUND}" stop-opacity=".5"/>
  </linearGradient>
  <linearGradient id="shine" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0" stop-color="#fff" stop-opacity="0"/>
    <stop offset=".5" stop-color="#fff" stop-opacity=".16"/>
    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>
</defs>
${frame(H)}
${header('作品', 'SELECTED WORK', `${String(n).padStart(2, '0')} SHIPPED`)}
<g ${rise(60)}>
  ${claim(P - 3, 150, `${word(n)} builds, `, 'all shipped.', 62)}
  <text x="${W - P}" y="124" class="m" font-size="11.5" letter-spacing="2" fill="${DIM}" text-anchor="end">${solo} SOLO · ${podiums} PODIUMS</text>
  <text x="${W - P}" y="148" class="m" font-size="11.5" letter-spacing="2" fill="${FAINT}" text-anchor="end">${years[0]} — ${years[years.length - 1]}</text>
</g>
${tiles.join('\n')}
<line x1="${P}" y1="${H - 44}" x2="${W - P}" y2="${H - 44}" stroke="${LINE}"/>
<text x="${P}" y="${H - 20}" class="m" font-size="12" letter-spacing="1.4" fill="${DIM}">${SITE}/#work</text>
<text x="${W - P}" y="${H - 20}" class="m" font-size="11" letter-spacing="2.2" fill="${FAINT}" text-anchor="end">EVERY BUILD BRINGS MASTERY</text>
`
  const css = `
@keyframes kb{from{transform:scale(1.001)}to{transform:scale(1.09) translate(-1.5%,-1%)}}
@keyframes sh{0%{transform:translateX(0) skewX(-18deg)}22%,100%{transform:translateX(${(tw * 2).toFixed(0)}px) skewX(-18deg)}}
.kb{transform-box:fill-box;transform-origin:50% 50%;animation:kb 16s ease-in-out infinite alternate}
.sh{animation:sh 7s ${EASE} infinite}
`
  await save('work.svg', {
    h: H,
    title: `${word(n)} shipped projects`,
    desc: D.projects.map((p) => `${p.name}: ${p.tagline}${p.award ? ` (${p.award.replace(/[^\w\s-]/g, '').trim()})` : ''}`).join('. '),
    body,
    css,
  })
}

/* ───────────────────────────────────────── record ── */

async function record() {
  const H = 940
  const L0 = P
  const LW = 540
  const R0 = W - P - LW
  const T0 = 246
  const step = 70
  const hk = D.hackathons
  const lineEnd = T0 + (hk.length - 1) * step + 12

  const timeline = hk.map((h, k) => {
    const y = T0 + k * step
    const proj = h.project.split(' — ')[0]
    const sub = `${proj} · ${h.issuer}`
    const r = h.rank
    return `<g ${rise(300 + k * 80)}>
  ${r ? `<circle class="pulse" style="animation-delay:${k * 0.3}s" cx="${L0 + 12}" cy="${y + 12}" r="6" fill="${INK}"/>` : ''}
  <circle cx="${L0 + 12}" cy="${y + 12}" r="${r ? 6 : 5}" fill="${r ? INK : GROUND}" stroke="${INK}" stroke-width="1.5"/>
  <text x="${L0 + 36}" y="${y + 17}" class="p6" font-size="16" fill="${INK}">${esc(clip(h.title, LW - 150, 16))}</text>
  <text x="${L0 + LW}" y="${y + 16}" class="m" font-size="10.5" letter-spacing="1.2" fill="${FAINT}" text-anchor="end">${esc(h.date.toUpperCase())}</text>
  <text x="${L0 + 36}" y="${y + 41}" class="p5" font-size="13" fill="${DIM}">${esc(clip(sub, r ? LW - 200 : LW - 40, 13))}</text>
  ${r ? medal(L0 + LW, y + 26, r, 'end') : ''}
</g>`
  })

  const per = 4
  const cw = LW / per
  const certs = D.certs.map((c, k) => {
    const row = Math.floor(k / per)
    const inRow = Math.min(per, D.certs.length - row * per)
    const cx = R0 + (LW - inRow * cw) / 2 + (k % per) * cw + cw / 2
    const y = 238 + row * 148
    const name = wrap(c.name.replace(/™/g, ''), cw - 12, 11, 'p', 3)
    return `<g class="pop" style="animation-delay:${400 + k * 70}ms">
  <image href="${img(`cert-${c.badge.replace(/\.\w+$/, '')}`)}" x="${(cx - 33).toFixed(1)}" y="${y}" width="66" height="66"/>
  ${name.map((l, j) => `<text x="${cx.toFixed(1)}" y="${y + 88 + j * 15}" class="p5" font-size="11" fill="${INK}" text-anchor="middle">${esc(l)}</text>`).join('')}
  <text x="${cx.toFixed(1)}" y="${y + 88 + name.length * 15 + 3}" class="m" font-size="9" letter-spacing="1.4" fill="${FAINT}" text-anchor="middle">${esc(c.issued.toUpperCase())}</text>
</g>`
  })

  const E0 = 238 + Math.ceil(D.certs.length / per) * 148 + 34
  const exp = D.experience.map((e, k) => {
    const y = E0 + 30 + k * 78
    const c = id('logo')
    return `<g ${rise(900 + k * 100)}>
  <clipPath id="${c}"><rect x="${R0}" y="${y}" width="52" height="52" rx="12"/></clipPath>
  <rect x="${R0}" y="${y}" width="52" height="52" rx="12" fill="#fff"/>
  <image href="${img(`org-${e.logo.replace(/\.\w+$/, '')}`)}" x="${R0 + 4}" y="${y + 4}" width="44" height="44" preserveAspectRatio="xMidYMid meet" clip-path="url(#${c})"/>
  <text x="${R0 + 70}" y="${y + 19}" class="p6" font-size="16" fill="${INK}">${esc(e.title)}</text>
  <text x="${R0 + LW}" y="${y + 18}" class="m" font-size="9.5" letter-spacing="1.4" fill="${FAINT}" text-anchor="end">${esc(e.kind.toUpperCase())}${e.note ? ` · ${esc(e.note.toUpperCase())}` : ''}</text>
  <text x="${R0 + 70}" y="${y + 40}" class="p5" font-size="13" fill="${DIM}">${esc(clip(e.org, 300, 13))}</text>
  <text x="${R0 + 70}" y="${y + 58}" class="m" font-size="10" letter-spacing="1" fill="${FAINT}">${esc(e.period.toUpperCase())} · ${esc(e.place.toUpperCase())}</text>
</g>`
  })

  const body = `
${frame(H)}
${header('戦績', 'TRACK RECORD', 'MIZU-RECORD')}
<g ${rise(60)}>${claim(P - 3, 150, `${word(D.hackathonCount)} hackathons. `, `${word(D.podiumCount)} podiums.`, 58)}</g>
<g ${rise(120)}>${kicker(L0, 212, '大会', `HACKATHONS · ${D.hackathonCount}`)}</g>
<line class="draw" x1="${L0 + 12}" y1="${T0 + 12}" x2="${L0 + 12}" y2="${lineEnd}" stroke="rgba(250,250,250,0.28)" stroke-width="1.5" stroke-dasharray="${lineEnd - T0}" stroke-dashoffset="${lineEnd - T0}"/>
${timeline.join('\n')}
<line x1="${R0 - 16}" y1="196" x2="${R0 - 16}" y2="${H - 64}" stroke="${LINE}"/>
<g ${rise(160)}>${kicker(R0, 212, '資格', `CERTIFICATIONS · ${D.certCount}`)}</g>
${certs.join('\n')}
<g ${rise(860)}>${kicker(R0, E0, '経験', 'EXPERIENCE')}</g>
${exp.join('\n')}
<line x1="${P}" y1="${H - 44}" x2="${W - P}" y2="${H - 44}" stroke="${LINE}"/>
<text x="${P}" y="${H - 20}" class="m" font-size="12" letter-spacing="1.4" fill="${DIM}">${SITE}/#hackathons</text>
<text x="${W - P}" y="${H - 20}" class="m" font-size="11" letter-spacing="2.2" fill="${FAINT}" text-anchor="end">${D.certIssuers.join(' · ').toUpperCase()}</text>
`
  const css = `
@keyframes draw{to{stroke-dashoffset:0}}
@keyframes pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
.draw{animation:draw 2.4s ${EASE} .3s both}
.pop{transform-box:fill-box;transform-origin:50% 30%;animation:pop .8s ${EASE} both}
`
  await save('record.svg', {
    h: H,
    title: `${D.hackathonCount} hackathons, ${D.podiumCount} podiums, ${D.certCount} certifications`,
    desc: `${hk.map((h) => `${h.title}${h.placement ? ` (${h.placement.replace(/[^\w\s-]/g, '').trim()})` : ''}`).join('; ')}. Certifications: ${D.certs.map((c) => c.name).join('; ')}.`,
    body,
    css,
  })
}

/* ────────────────────────────────────────── stack ── */

async function stack() {
  const H = 790
  const total = D.stack.reduce((s, c) => s + c.items.length, 0)
  const by = Object.fromEntries(D.stack.map((s) => [s.category, s.items]))
  const lanesOf = [
    ['AI & Agents', 'GPU & Inference', 'Speech & Language', 'Vision & Physics', 'Web Data', 'Languages'],
    ['Frontend', 'Desktop & Native', 'APIs & Integrations', 'Tooling'],
    ['Backend', 'Data & Infrastructure', 'Security & Quality'],
  ]
  const placed = new Set(lanesOf.flat())
  for (const s of D.stack) if (!placed.has(s.category)) lanesOf[2].push(s.category)

  const pill = (x, label, head) => {
    const fs = 13
    const w = textW(label, fs, 'm') + (head ? 1.6 * label.length : 0) + 30
    return {
      w,
      svg: head
        ? `<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="36" rx="18" fill="${INK}"/><text x="${(x + 15).toFixed(1)}" y="23" class="m" font-size="${fs}" letter-spacing="1.6" fill="${GROUND}">${esc(label)}</text>`
        : `<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="36" rx="18" fill="rgba(255,255,255,0.03)" stroke="rgba(250,250,250,0.18)"/><text x="${(x + 15).toFixed(1)}" y="23" class="m" font-size="${fs}" fill="${DIM}">${esc(label)}</text>`,
    }
  }
  const rows = lanesOf.map((cats) => {
    let x = 0
    let out = ''
    for (const cat of cats) {
      for (const [label, head] of [[cat.toUpperCase(), true], ...(by[cat] || []).map((i) => [i, false])]) {
        const p = pill(x, label, head)
        out += p.svg
        x += p.w + 10
      }
    }
    return { out, len: Math.round(x) }
  })
  const laneTop = 200
  const lanesSvg = rows.map((r, k) => {
    const y = laneTop + k * 50
    return marquee({
      x: P, y, w: W - 2 * P, h: 36,
      content: `<g transform="translate(0 ${y})">${r.out}</g>`,
      len: lane(r.len), secs: Math.round(r.len / (k === 1 ? 46 : 38)), reverse: k === 1, fade: 90,
    })
  })

  const C0 = laneTop + 3 * 50 + 50
  const cg = 12
  const cw = (W - 2 * P - 2 * cg) / 3
  const core = D.core.map((c, k) => {
    const x = P + (k % 3) * (cw + cg)
    const y = C0 + 26 + Math.floor(k / 3) * (84 + cg)
    const bw = cw - 40
    return `<g ${rise(300 + k * 60)}>${cell(x, y, cw, 84, 12)}
  <text x="${x + 20}" y="${y + 34}" class="p6" font-size="18" fill="${INK}">${esc(c.name)}</text>
  <text x="${x + 20}" y="${y + 54}" class="m" font-size="10.5" letter-spacing="1" fill="${FAINT}">${esc(c.role.toUpperCase())}</text>
  <text x="${x + cw - 20}" y="${y + 38}" class="o" font-size="30" fill="${INK}" text-anchor="end">${c.count}<tspan fill="${FAINT}" font-size="16">/${D.projectTotal}</tspan></text>
  <rect x="${x + 20}" y="${y + 66}" width="${bw}" height="4" rx="2" fill="#27272a"/>
  <rect class="grow" style="animation-delay:${600 + k * 80}ms" x="${x + 20}" y="${y + 66}" width="${((bw * c.count) / D.projectTotal).toFixed(1)}" height="4" rx="2" fill="${INK}"/></g>`
  })

  const body = `
${frame(H)}
${header('技術', 'STACK', `${total} TOOLS`)}
<g ${rise(60)}>
  ${claim(P - 3, 150, 'Built with ', 'what ships.', 62)}
  <text x="${W - P}" y="124" class="m" font-size="11.5" letter-spacing="2" fill="${DIM}" text-anchor="end">EVERY TOOL BELOW</text>
  <text x="${W - P}" y="148" class="m" font-size="11.5" letter-spacing="2" fill="${FAINT}" text-anchor="end">SHIPPED IN A PROJECT</text>
</g>
${lanesSvg.join('\n')}
<g ${rise(240)}>${kicker(P, C0, '核', `CORE · ACROSS ${D.projectTotal} PROJECTS`)}</g>
${core.join('\n')}
<line x1="${P}" y1="${H - 44}" x2="${W - P}" y2="${H - 44}" stroke="${LINE}"/>
<text x="${P}" y="${H - 20}" class="m" font-size="12" letter-spacing="1.4" fill="${DIM}">${SITE}/#stack</text>
<text x="${W - P}" y="${H - 20}" class="m" font-size="11" letter-spacing="2.2" fill="${FAINT}" text-anchor="end">${D.stack.length} DISCIPLINES</text>
`
  const css = `
@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.grow{transform-box:fill-box;transform-origin:0 50%;animation:grow 1.4s ${EASE} both}
`
  await save('stack.svg', {
    h: H,
    title: `The stack: ${total} tools`,
    desc: D.stack.map((s) => `${s.category}: ${s.items.join(', ')}`).join('. '),
    body,
    css,
  })
}

/* ─────────────────────────────────────────── life ── */

async function life() {
  const H = 760
  const FW = 256
  const FH = 144
  const pitch = FW + 16
  const film = D.anime.map((a, k) => {
    const x = k * pitch
    const c = id('fr')
    return `<clipPath id="${c}"><rect x="${x}" y="0" width="${FW}" height="${FH}" rx="6"/></clipPath>
<g clip-path="url(#${c})">
  <image href="${img(`anime-${a.id}`)}" x="${x}" y="0" width="${FW}" height="${FH}" preserveAspectRatio="xMidYMid slice"/>
  <rect x="${x}" y="0" width="${FW}" height="${FH}" fill="url(#cap)"/>
</g>
<text x="${x + 12}" y="${FH - 30}" class="j" font-size="15" fill="${INK}">${esc(clip(a.jp, FW - 24, 15))}</text>
<text x="${x + 12}" y="${FH - 12}" class="m" font-size="9.5" letter-spacing="1.2" fill="${DIM}">${esc(clip(a.title.toUpperCase(), FW - 70, 9.5, 'm'))}</text>
<text x="${x + FW - 12}" y="${FH - 12}" class="m" font-size="9.5" letter-spacing="1.2" fill="${FAINT}" text-anchor="end">${a.year}</text>`
  }).join('')
  const len = D.anime.length * pitch
  /* Sprocket holes on a period that divides the frame pitch, so the
     strip's seam lands on a hole like every other. */
  const hole = pitch / 16
  let holes = ''
  for (let x = 0; x < len; x += hole) {
    holes += `<rect x="${(x + 4).toFixed(1)}" y="-13" width="${(hole - 8).toFixed(1)}" height="7" rx="2" fill="${GROUND}"/>` +
      `<rect x="${(x + 4).toFixed(1)}" y="${FH + 6}" width="${(hole - 8).toFixed(1)}" height="7" rx="2" fill="${GROUND}"/>`
  }
  const FY = 248
  const strip = marquee({
    x: 0, y: FY - 22, w: W, h: FH + 44,
    content: `<g transform="translate(0 ${FY})"><rect x="0" y="-20" width="${len}" height="${FH + 40}" fill="#141416"/>${holes}${film}</g>`,
    len: lane(len), secs: 70, fade: 120,
  })

  const B0 = FY + FH + 70
  const gw = 78
  const games = D.games.map((g, k) => {
    const x = P + k * 74
    const rot = (k - 2) * 4
    const c = id('gc')
    return `<g transform="rotate(${rot} ${x + gw / 2} ${B0 + 150})"><g class="float" style="animation-delay:${(k * 0.45).toFixed(2)}s">
  <clipPath id="${c}"><rect x="${x}" y="${B0 + 36}" width="${gw}" height="${gw * 1.5}" rx="7"/></clipPath>
  <image href="${img(`game-${k + 1}`)}" x="${x}" y="${B0 + 36}" width="${gw}" height="${gw * 1.5}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${c})"/>
  <rect x="${x}" y="${B0 + 36}" width="${gw}" height="${gw * 1.5}" rx="7" fill="none" stroke="rgba(250,250,250,0.25)"/>
</g></g>`
  }).join('')
  /* The long Japanese title reads as its English one at this size; the
     portfolio's 'Assasins' is spelled out properly here. */
  const gameNames = D.games.map((g) =>
    g.replace(/\s*-.*$/, '').replace(/^日本事故物件監視協会2$/, 'Japan Stigmatized Property 2').replace(/^Assasins\b/, "Assassin's"))

  const M0 = 500
  const tracks = D.tracks.map((t, k) => {
    const y = B0 + 40 + k * 62
    const c = id('disc')
    const cx = M0 + 26
    const cy = y + 24
    return `<g ${rise(500 + k * 90)}>
  <circle cx="${cx}" cy="${cy}" r="25" fill="#111" stroke="rgba(250,250,250,0.2)"/>
  <g class="spin" style="animation-duration:${4 + k}s">
    <clipPath id="${c}"><circle cx="${cx}" cy="${cy}" r="15"/></clipPath>
    <image href="${img(`track-${t.id}`)}" x="${cx - 15}" y="${cy - 15}" width="30" height="30" clip-path="url(#${c})"/>
    <circle cx="${cx}" cy="${cy}" r="20" fill="none" stroke="rgba(250,250,250,0.12)"/>
    <line x1="${cx}" y1="${cy - 25}" x2="${cx}" y2="${cy - 17}" stroke="rgba(250,250,250,0.4)"/>
  </g>
  <circle cx="${cx}" cy="${cy}" r="2" fill="${GROUND}"/>
  <text x="${M0 + 66}" y="${y + 20}" class="p6" font-size="15" fill="${INK}">${esc(t.title)}</text>
  <text x="${M0 + 66}" y="${y + 39}" class="p5" font-size="12.5" fill="${DIM}">${esc(t.artist)}</text>
  <text x="${M0 + 300}" y="${y + 30}" class="j" font-size="18" fill="${INK}" opacity=".5" text-anchor="end">${t.kanji}</text>
  ${[0, 1, 2, 3].map((b) => `<rect class="eq" style="animation-delay:-${((k * 4 + b) * 0.23).toFixed(2)}s;animation-duration:${(0.8 + b * 0.17).toFixed(2)}s" x="${M0 + 222 + b * 6}" y="${y + 12}" width="3" height="22" rx="1" fill="${DIM}"/>`).join('')}
</g>`
  }).join('')

  const G0 = 852
  const gear = D.gear.map((g, k) => {
    const y = B0 + 56 + k * 31
    return `<g ${rise(600 + k * 60)}>
  <text x="${G0}" y="${y}" class="j" font-size="16" fill="${INK}">${g.kanji}</text>
  <text x="${G0 + 28}" y="${y - 1}" class="p5" font-size="14" fill="${INK}">${esc(g.name)}</text>
  <text x="${W - P}" y="${y - 1}" class="m" font-size="9.5" letter-spacing="1.2" fill="${FAINT}" text-anchor="end">${esc(g.kind.toUpperCase())}</text>
</g>`
  }).join('')

  const body = `
<defs>
  <linearGradient id="cap" x1="0" x2="0" y1="0" y2="1">
    <stop offset=".45" stop-color="#000" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity=".85"/>
  </linearGradient>
</defs>
${frame(H)}
${header('趣味', 'OFF THE CLOCK', 'AFTER HOURS')}
<g ${rise(60)}>${claim(P - 3, 150, "When I'm not building, ", "I'm here.", 54)}</g>
<g ${rise(120)}>${kicker(P, 206, '名作', `TOP ANIME · ${D.anime.length} I KEEP GOING BACK TO`)}</g>
${strip}
<g ${rise(300)}>${kicker(P, B0 + 10, '遊戯', 'NOW PLAYING')}</g>
${games}
<text x="${P}" y="${B0 + 214}" class="p5" font-size="12.5" fill="${DIM}">${esc(clip(gameNames.slice(0, 3).join(' · '), 400, 12.5))}</text>
<text x="${P}" y="${B0 + 232}" class="p5" font-size="12.5" fill="${FAINT}">${esc(clip(gameNames.slice(3).join(' · '), 400, 12.5))}</text>
<line x1="${M0 - 24}" y1="${B0 - 8}" x2="${M0 - 24}" y2="${H - 64}" stroke="${LINE}"/>
<g ${rise(360)}>${kicker(M0, B0 + 10, '音楽', 'ON REPEAT')}</g>
${tracks}
<line x1="${G0 - 24}" y1="${B0 - 8}" x2="${G0 - 24}" y2="${H - 64}" stroke="${LINE}"/>
<g ${rise(420)}>${kicker(G0, B0 + 10, '装備', 'THE DESK')}</g>
${gear}
<line x1="${P}" y1="${H - 44}" x2="${W - P}" y2="${H - 44}" stroke="${LINE}"/>
<text x="${P}" y="${H - 20}" class="m" font-size="12" letter-spacing="1.4" fill="${DIM}">${SITE}/#anime</text>
<text x="${W - P}" y="${H - 20}" class="m" font-size="11" letter-spacing="2.2" fill="${FAINT}" text-anchor="end">NOTHING HERE IS SPONSORED</text>
`
  const css = `
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes eq{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}
.float{animation:float 3.6s ease-in-out infinite}
.spin{transform-box:fill-box;transform-origin:50% 50%;animation:spin 5s linear infinite}
.eq{transform-box:fill-box;transform-origin:50% 100%;animation:eq 1s ease-in-out infinite}
`
  await save('life.svg', {
    h: H,
    title: 'Off the clock',
    desc: `Top anime: ${D.anime.map((a) => a.title).join(', ')}. Playing: ${gameNames.join(', ')}. On repeat: ${D.tracks.map((t) => `${t.title} by ${t.artist}`).join(', ')}. Desk: ${D.gear.map((g) => `${g.maker} ${g.name}`).join(', ')}.`,
    body,
    css,
  })
}

/* ──────────────────────────────────────── contact ── */

async function contact() {
  const H = 320
  const pr = D.profile
  const items = [SITE, pr.linkedin.replace(/^https:\/\/www\./, '').replace(/\/$/, ''), pr.region]
  const body = `
<defs><clipPath id="cf"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="21"/></clipPath></defs>
${frame(H)}
<g clip-path="url(#cf)">${brush(800, -60, 440, 0.07, 'brush-contact', 'breath')}</g>
${header('連絡', 'CONTACT', 'MIZU · 水')}
<g ${rise(80)}>${claim(P - 4, 170, "Let's build ", 'something.', 84)}</g>
<g ${rise(180)}><text x="${P}" y="216" class="p5" font-size="18" fill="${DIM}">Tell me what needs to exist and when. That is all I need to start.</text></g>
<g ${rise(260)}>
  <circle class="pulse" cx="${P + 6}" cy="${262}" r="4.5" fill="#23a55a"/>
  <circle cx="${P + 6}" cy="${262}" r="4.5" fill="#23a55a"/>
  <text x="${P + 22}" y="266" class="m" font-size="12.5" letter-spacing="1.4" fill="${INK}">${items.map(esc).join(`<tspan fill="${FAINT}">  ·  </tspan>`)}</text>
</g>
<text x="${W - P}" y="${H - 26}" class="m" font-size="11" letter-spacing="2.2" fill="${FAINT}" text-anchor="end">${esc(pr.availability.headline.toUpperCase())}</text>
`
  const css = `.breath{animation:breathe 7s ease-in-out infinite}`
  await save('contact.svg', {
    h: H,
    title: "Let's build something",
    desc: `${pr.availability.headline} ${items.join(', ')}.`,
    body,
    css,
  })
}

/* The live card's type, for api/presence.js. Its text is whatever he is
   doing, so the Latin faces carry all of ASCII and Latin-1; anything
   beyond (a Japanese title, say) falls through to the viewer's own
   fonts, which is what Discord does too. */
async function presenceFonts() {
  const latin = Array.from({ length: 95 }, (_, k) => String.fromCharCode(32 + k)).join('') +
    Array.from({ length: 96 }, (_, k) => String.fromCharCode(0xa0 + k)).join('') + '·’‘“”—–…•'
  const css = await fontsFor(`<svg><text>${esc(latin)}</text><text>在席水</text></svg>`, {
    only: ['Poppins', 'JetBrains Mono', 'Shippori Mincho'],
  })
  const file = path.join(here, '..', 'api', '_fonts.js')
  fs.writeFileSync(file, `/* Generated by card/panels.mjs. SIL OFL 1.1, see card/FONTS-LICENSE.md. */
export const FONTS = ${JSON.stringify(css)}
`)
  console.log(`api/_fonts.js ${(fs.statSync(file).size / 1024).toFixed(1)} KB`)
}

await hero()
await work()
await record()
await stack()
await life()
await contact()
await presenceFonts()
