/* The hero's Discord card, live, as an SVG a README can show.

     GET /api/presence            animated avatar and decoration
     GET /api/presence?static=1   still ones, about a tenth of the weight

   Read through Lanyard on every request, the way the portfolio does,
   and drawn in the same hand: the bowed black plaque, the avatar inside
   its decoration, Discord's status shapes, the verb, the title, the
   artwork. An SVG in an <img> runs no script, so everything that moves
   is CSS, worked out from the time of the request:

   - the clock is an odometer, one strip of digits per place, each
     stepping on its own period and started part-way through it, so it
     ticks from the true elapsed time;
   - the track bar fills over exactly the time left, then stops;
   - a title too long for its column glides across and back;
   - the status dot pulses, the equaliser plays while he is listening,
     and a light runs round the edge of the plaque.

   Nothing from outside may load inside such an image, so every picture
   is fetched here and embedded. GitHub's image proxy is told not to
   cache it; the CDN keeps it a few seconds, which bounds the load. */

import { FONTS } from './_fonts.js'

const DEFAULT_ID = '714616104630222899'
const CDN = 'https://cdn.discordapp.com'
const SITE = 'mizuuu.vercel.app'

const VERB = { 0: 'Playing', 1: 'Streaming', 2: 'Listening to', 3: 'Watching', 5: 'Competing in' }
const LABEL = { online: 'Online', idle: 'Idle', dnd: 'Do not disturb', offline: 'Offline' }
const STATUS = { online: '#23a55a', idle: '#f0b232', dnd: '#f23f43', offline: '#80848e' }
const BADGES = [
  [1 << 0, 'Discord Staff', '5e74e9b61934fc1f67c65515d1f7e60d'],
  [1 << 1, 'Partnered Server Owner', '3f9748e53446a137a052f3454e2de41e'],
  [1 << 2, 'HypeSquad Events', 'bf01d1073931f921909045f3a39fd264'],
  [1 << 3, 'Bug Hunter', '2717692c7dca7289b35297368a940dd0'],
  [1 << 6, 'HypeSquad Bravery', '8a88d63823d8a71cd5e390baa45efa02'],
  [1 << 7, 'HypeSquad Brilliance', '011940fd013da3f7fb926e4a1cd2e618'],
  [1 << 8, 'HypeSquad Balance', '3aa41de486fa12454c3761e8e223442e'],
  [1 << 9, 'Early Supporter', '7060786766c9c840eb3019e725d2b358'],
  [1 << 14, 'Bug Hunter Gold', '848f79194d4be5ff5f81505cbd0ce1e6'],
  [1 << 17, 'Early Verified Bot Developer', '6df5892e0f35b051f8b61eace34f4967'],
  [1 << 18, 'Moderator Programs Alumni', 'fee1624003e2fee35cb398e125dc479b'],
]

const W = 1200
const H = 260
const INK = '#fafafa'
const DIM = '#a1a1aa'
const SUB = 'rgba(228,228,231,0.92)'
const FAINT = 'rgba(161,161,170,0.78)'
const EASE = 'cubic-bezier(.16,1,.3,1)'

const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/* ── Pictures ── */

/* Kept between requests while the function is warm: an avatar or a
   cover does not change from one view to the next. */
const pictures = new Map()
const KEEP = 10 * 60 * 1000

async function picture(url, ms = 2500) {
  if (!url) return null
  const hit = pictures.get(url)
  if (hit && Date.now() - hit.t < KEEP) return hit.uri
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(ms) })
    if (!res.ok) return null
    const type = (res.headers.get('content-type') || 'image/png').split(';')[0]
    if (!type.startsWith('image/')) return null
    const uri = `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`
    if (pictures.size > 40) pictures.delete(pictures.keys().next().value)
    pictures.set(url, { uri, t: Date.now() })
    return uri
  } catch {
    return null
  }
}

function assetUrl(raw, appId) {
  if (!raw) return null
  if (raw.startsWith('mp:')) return `https://media.discordapp.net/${raw.slice(3)}`
  if (raw.startsWith('spotify:')) return `https://i.scdn.co/image/${raw.slice(8)}`
  return `${CDN}/app-assets/${appId}/${raw}.png?size=256`
}

/* A detected game carries no art of its own, only its application, whose
   icon Discord serves from its public RPC endpoint. */
const icons = new Map()
async function appIcon(appId) {
  if (!appId) return null
  if (icons.has(appId)) return icons.get(appId)
  let url = null
  try {
    const res = await fetch(`https://discord.com/api/v10/applications/${appId}/rpc`, { signal: AbortSignal.timeout(2000) })
    const d = res.ok ? await res.json() : null
    if (d?.icon) url = `${CDN}/app-icons/${appId}/${d.icon}.png?size=256`
  } catch {
    /* no icon, then */
  }
  icons.set(appId, url)
  return url
}

const episode = (t) => {
  const m = /season\s*(\d+)\D+episode\s*(\d+)/i.exec(t || '')
  return m ? `S${m[1]}E${m[2]}` : null
}

/* ── Measures ── */

/* Advance widths in ems, near enough to decide whether a line scrolls. */
function textW(s, size, mono = false) {
  let w = 0
  for (const ch of String(s)) {
    const c = ch.codePointAt(0)
    if (c >= 0x1f000) w += 1.15
    else if (c >= 0x2e80) w += 1
    else if (mono) w += 0.6
    else if (ch === ' ') w += 0.27
    else if (/[il.,:;'|!()\-]/.test(ch)) w += 0.3
    else if (/[mwMW]/.test(ch)) w += 0.88
    else if (/[A-Z0-9]/.test(ch)) w += 0.68
    else w += 0.57
  }
  return w * size
}

let uid = 0
const nid = (p) => `${p}${++uid}`
const frames = new Map()
const frame = (name, css) => (frames.set(name, css), name)

/* One line of text in a box: still when it fits, gliding out and back
   when it does not, with the hero's pauses at each end. */
function line(x, y, w, size, text, cls, fill, delay = 0) {
  const tw = textW(text, size)
  const c = nid('ln')
  const clip = `<clipPath id="${c}"><rect x="${x}" y="${y - size * 1.1}" width="${w}" height="${size * 1.5}"/></clipPath>`
  const t = `<text x="${x}" y="${y}" class="${cls}" font-size="${size}" fill="${fill}">${esc(text)}</text>`
  if (tw <= w) return `${clip}<g clip-path="url(#${c})">${t}</g>`
  const shift = Math.ceil(tw - w + 12)
  const dur = Math.min(24, Math.max(6, shift / 12.5)).toFixed(1)
  const name = frame(`gl${shift}`, `@keyframes gl${shift}{0%,12%{transform:translateX(0)}45%,57%{transform:translateX(-${shift}px)}100%{transform:translateX(0)}}`)
  return `${clip}<g clip-path="url(#${c})"><g style="animation:${name} ${dur}s ease-in-out ${delay}s infinite">${t}</g></g>`
}

/* The clock as an odometer. Every place is a strip of its symbols that
   steps once per unit of that place, started part-way through its
   period so it reads the true elapsed time now. With an end, each strip
   runs for exactly the time left and holds there. */
function clock(xRight, y, size, at, end) {
  const adv = size * 0.6
  const lh = Math.round(size * 1.3)
  const hours = (end ?? at) >= 3600
  const places = [
    { n: 10, unit: 1 },
    { n: 6, unit: 10 },
    ':',
    { n: 10, unit: 60 },
    { n: 6, unit: 600, blank: !hours },
    ...(hours ? [':', { n: 10, unit: 3600 }] : []),
  ]
  const left = end == null ? null : Math.max(0, end - at)
  let x = xRight
  let out = ''
  for (const p of places) {
    x -= adv
    const cx = (x + adv / 2).toFixed(1)
    if (p === ':') {
      out += `<text x="${cx}" y="${y}" class="m" font-size="${size}" fill="${DIM}" text-anchor="middle">:</text>`
      continue
    }
    const period = p.n * p.unit
    const phase = at % period
    const syms = Array.from({ length: p.n }, (_, k) => (k === 0 && p.blank ? '' : String(k)))
    syms.push(syms[0])
    const name = frame(`tk${p.n}x${lh}`, `@keyframes tk${p.n}x${lh}{from{transform:translateY(0)}to{transform:translateY(-${p.n * lh}px)}}`)
    const count = left == null ? 'infinite' : ((phase + left) / period).toFixed(5)
    const c = nid('ck')
    out +=
      `<clipPath id="${c}"><rect x="${x.toFixed(1)}" y="${(y - size).toFixed(1)}" width="${adv.toFixed(1)}" height="${(size * 1.3).toFixed(1)}"/></clipPath>` +
      `<g clip-path="url(#${c})"><g style="animation:${name} ${period}s steps(${p.n}) -${phase}s ${count} forwards">` +
      syms.map((s, k) => `<text x="${cx}" y="${y + k * lh}" class="m" font-size="${size}" fill="${DIM}" text-anchor="middle">${s}</text>`).join('') +
      `</g></g>`
  }
  return out
}

const fmt = (s) => {
  const pad = (n) => String(n).padStart(2, '0')
  return s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}`
}

/* ── Drawing ── */

/* The plaque, in the portfolio's own proportions: the top sags 7% of
   the height, the foot lifts 8%, each end draws in 4.8% of the width. */
function plaque(x, y, w, h) {
  return `M${x} ${y}Q${x + w / 2} ${y + 0.14 * h} ${x + w} ${y}Q${x + w - 0.096 * w} ${y + h / 2} ${x + w} ${y + h}Q${x + w / 2} ${y + h - 0.16 * h} ${x} ${y + h}Q${x + 0.096 * w} ${y + h / 2} ${x} ${y}Z`
}

/* Discord's status shapes, cut as real holes: filled, crescent, barred,
   ring. r is the coloured disc's radius. */
function dot(cx, cy, r, status) {
  const color = STATUS[status] || STATUS.offline
  const m = nid('dm')
  let hole = ''
  if (status === 'idle') hole = `<circle cx="${cx + r * 0.46}" cy="${cy - r * 0.46}" r="${r * 0.84}" fill="#000"/>`
  if (status === 'dnd') hole = `<rect x="${cx - r * 0.74}" y="${cy - r * 0.26}" width="${r * 1.48}" height="${r * 0.52}" rx="${r * 0.26}" fill="#000"/>`
  if (status === 'offline' || !STATUS[status]) hole = `<circle cx="${cx}" cy="${cy}" r="${r * 0.5}" fill="#000"/>`
  const pulse = status !== 'offline' ? `<circle class="pulse" cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>` : ''
  return `<mask id="${m}"><rect x="${cx - r * 2}" y="${cy - r * 2}" width="${r * 4}" height="${r * 4}" fill="#fff"/>${hole}</mask>
<circle cx="${cx}" cy="${cy}" r="${r + r * 0.42}" fill="#000"/>${pulse}
<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" mask="url(#${m})"/>`
}

function eq(x, y, h) {
  return [0, 1, 2, 3]
    .map((b) => `<rect class="eq" style="animation-duration:${(0.78 + b * 0.19).toFixed(2)}s;animation-delay:-${(b * 0.31).toFixed(2)}s" x="${x + b * 6}" y="${y - h}" width="3.4" height="${h}" rx="1.2" fill="${INK}"/>`)
    .join('')
}

export async function render({ data, now = Date.now(), still = false }) {
  uid = 0
  frames.clear()

  const status = data?.discord_status || null
  const offline = status === 'offline'
  const user = data?.discord_user ?? {}
  const name = user.username || user.global_name || 'mizu'

  const animated = !still && user.avatar?.startsWith('a_')
  const avatarUrl = user.avatar
    ? `${CDN}/avatars/${user.id}/${user.avatar}.${animated ? 'webp?size=96&animated=true' : 'png?size=160'}`
    : null
  const decoUrl = user.avatar_decoration_data?.asset
    ? `${CDN}/avatar-decoration-presets/${user.avatar_decoration_data.asset}.${!still && user.avatar_decoration_data.asset.startsWith('a_') ? 'webp?size=96&animated=true' : 'png?size=160&passthrough=false'}`
    : null
  const guild = user.primary_guild?.tag ? user.primary_guild : null
  const guildUrl = guild ? `${CDN}/guild-tag-badges/${guild.identity_guild_id}/${guild.badge}.png?size=32` : null
  const badges = BADGES.filter(([bit]) => (user.public_flags ?? 0) & bit)

  const spotify = !offline && data?.listening_to_spotify ? data.spotify : null
  const act = offline ? null : data?.activities?.find((a) => a.type !== 4)
  const custom = offline ? null : data?.activities?.find((a) => a.type === 4)

  const ln = spotify
    ? { verb: 'Listening to', title: spotify.song, sub: spotify.artist, art: spotify.album_art_url,
        start: spotify.timestamps?.start, end: spotify.timestamps?.end, listen: true }
    : act
      ? { verb: VERB[act.type] ?? 'Playing', title: act.name, sub: act.details || act.state || '',
          art: assetUrl(act.assets?.large_image, act.application_id), small: assetUrl(act.assets?.small_image, act.application_id),
          ep: episode(act.assets?.large_text), start: act.timestamps?.start, end: act.timestamps?.end,
          listen: act.type === 2, app: act.application_id }
      : null

  const [face, deco, guildBadge, art, small, emoji, ...badgeImgs] = await Promise.all([
    picture(avatarUrl),
    picture(decoUrl),
    picture(guildUrl),
    ln?.art ? picture(ln.art) : ln?.app ? appIcon(ln.app).then(picture) : null,
    picture(ln?.small),
    custom?.emoji?.id ? picture(`${CDN}/emojis/${custom.emoji.id}.${custom.emoji.animated ? 'gif' : 'webp'}?size=48`) : null,
    ...badges.map(([, , hash]) => picture(`${CDN}/badge-icons/${hash}.png`)),
  ])

  /* Layout. The plaque fills the box less a margin for the slip on the
     left and the shadow below. */
  const PX = 26
  const PY = 14
  const PW = W - PX - 12
  const PH = H - PY - 22
  const cy = PY + PH / 2 + 2
  const AV = 150
  const ax = PX + 0.048 * PW + 42
  const acx = ax + AV / 2
  const tx = ax + AV + 32
  const coverS = 136
  const coverX = PX + PW - 0.048 * PW - 40 - coverS
  const textW_ = (art ? coverX - 36 : PX + PW - 0.048 * PW - 40) - tx

  let body = ''

  /* Name row: name, server tag, badges, custom status. */
  let nx = tx
  const nameY = ln || custom || offline ? cy - 44 : cy + 10
  body += `<text x="${nx}" y="${nameY}" class="p6" font-size="34" fill="${INK}" letter-spacing="-0.3">${esc(name)}</text>`
  nx += textW(name, 34) * 1.06 + 18
  if (guild) {
    const tw = textW(guild.tag, 15) + (guildBadge ? 26 : 0) + 18
    body += `<rect x="${nx}" y="${nameY - 25}" width="${tw}" height="30" rx="7" fill="rgba(255,255,255,0.1)" stroke="rgba(250,250,250,0.18)"/>`
    if (guildBadge) body += `<image href="${guildBadge}" x="${nx + 8}" y="${nameY - 19}" width="18" height="18"/>`
    body += `<text x="${nx + (guildBadge ? 32 : 9)}" y="${nameY - 4}" class="p6" font-size="15" fill="rgba(240,240,243,0.95)" letter-spacing="0.3">${esc(guild.tag)}</text>`
    nx += tw + 10
  }
  badgeImgs.forEach((b) => {
    if (!b) return
    body += `<image href="${b}" x="${nx}" y="${nameY - 24}" width="26" height="26"/>`
    nx += 32
  })
  if (custom && (emoji || custom.emoji?.name || custom.state)) {
    const room = tx + textW_ - nx
    if (emoji) {
      body += `<image href="${emoji}" x="${nx + 4}" y="${nameY - 26}" width="28" height="28"/>`
      nx += 40
    } else if (custom.emoji?.name) {
      body += `<text x="${nx + 4}" y="${nameY - 4}" font-size="24">${esc(custom.emoji.name)}</text>`
      nx += 38
    }
    if (custom.state && room > 120) body += line(nx, nameY - 5, tx + textW_ - nx, 18, custom.state, 'p5', DIM)
  }

  if (ln) {
    const vy = cy + 4
    /* Semibold runs a little wider than the average the measure assumes. */
    const vw = textW(ln.verb, 24) * 1.03
    let vx = tx
    if (ln.listen) {
      body += eq(tx, vy - 3, 18)
      vx += 32
    }
    body += `<text x="${vx}" y="${vy}" class="p6" font-size="24" fill="${INK}">${esc(ln.verb)}</text>`
    body += line(vx + vw + 10, vy, tx + textW_ - vx - vw - 10, 24, ln.title, 'p5', DIM)

    const sy = vy + 36
    let sx = tx
    if (ln.ep) {
      const ew = textW(ln.ep, 15, true) + 40
      body += `<rect x="${sx}" y="${sy - 20}" width="${ew}" height="26" rx="6" fill="rgba(255,255,255,0.08)" stroke="rgba(250,250,250,0.16)"/>` +
        `<path d="M${sx + 12} ${sy - 12}l9 5-9 5z" fill="${INK}"/>` +
        `<text x="${sx + 28}" y="${sy - 2}" class="m" font-size="15" fill="${INK}">${esc(ln.ep)}</text>`
      sx += ew + 10
    }
    if (ln.sub) body += line(sx, sy, tx + textW_ - sx, 21, ln.sub, 'p5', SUB, 1.2)

    if (ln.start) {
      const at = Math.max(0, Math.floor((now - ln.start) / 1000))
      const ty = sy + 38
      if (ln.end) {
        const total = Math.max(1, Math.floor((ln.end - ln.start) / 1000))
        const t = Math.min(at, total)
        const p = t / total
        const cw = (total >= 3600 ? 7 : 5) * 15 * 0.6
        const bx = tx + cw + 14
        const tl = fmt(total)
        const bw = tx + textW_ - bx - 14 - textW(tl, 15, true)
        const name = frame(`pb${Math.round(p * 1000)}`, `@keyframes pb${Math.round(p * 1000)}{from{transform:scaleX(${p.toFixed(4)})}to{transform:scaleX(1)}}`)
        body += clock(tx + cw, ty, 15, t, total)
        body += `<rect x="${bx}" y="${ty - 7}" width="${bw}" height="4" rx="2" fill="rgba(250,250,250,0.16)"/>`
        body += `<rect class="pbar" style="animation:${name} ${Math.max(0, total - t)}s linear forwards" x="${bx}" y="${ty - 7}" width="${bw}" height="4" rx="2" fill="rgba(250,250,250,0.9)"/>`
        body += `<text x="${bx + bw + 14}" y="${ty}" class="m" font-size="15" fill="${DIM}">${tl}</text>`
      } else {
        const cw = (at >= 3600 ? 7 : 5) * 15 * 0.6
        body += clock(tx + cw, ty, 15, at, null)
        body += `<text x="${tx + cw + 10}" y="${ty}" class="p5" font-size="15" fill="${FAINT}">elapsed</text>`
      }
    }
  } else if (offline) {
    body += `<text x="${tx}" y="${cy + 6}" class="p6" font-size="22" fill="${DIM}">Offline</text>`
    body += `<text x="${tx}" y="${cy + 42}" class="p5" font-size="19" fill="${FAINT}">Probably building something. Catch me at ${SITE}</text>`
  } else if (status) {
    body += `<text x="${tx}" y="${cy + 6}" class="p6" font-size="22" fill="${DIM}">${LABEL[status] ?? status}</text>`
    if (custom?.state) body += line(tx, cy + 42, textW_, 19, custom.state, 'p5', FAINT)
  } else {
    body += `<text x="${tx}" y="${cy + 6}" class="p6" font-size="22" fill="${DIM}">Presence unavailable right now</text>`
    body += `<text x="${tx}" y="${cy + 42}" class="p5" font-size="19" fill="${FAINT}">${SITE}</text>`
  }

  /* Avatar: the face at 82% inside its decoration, as Discord sits it. */
  const fr = (AV * 0.82) / 2
  const faceClip = nid('face')
  let avatar = `<clipPath id="${faceClip}"><circle cx="${acx}" cy="${cy}" r="${fr}"/></clipPath>`
  avatar += face
    ? `<image href="${face}" x="${acx - fr}" y="${cy - fr}" width="${fr * 2}" height="${fr * 2}" clip-path="url(#${faceClip})" preserveAspectRatio="xMidYMid slice"${offline ? ' filter="url(#grey)"' : ''}/>`
    : `<circle cx="${acx}" cy="${cy}" r="${fr}" fill="#18181b"/><text x="${acx}" y="${cy + 18}" class="j" font-size="52" fill="${INK}" text-anchor="middle">水</text>`
  if (deco) avatar += `<image href="${deco}" x="${ax}" y="${cy - AV / 2}" width="${AV}" height="${AV}"/>`
  if (status) avatar += dot(acx + AV * 0.29, cy + AV * 0.29, 11, status)

  let cover = ''
  if (art) {
    const cc = nid('cv')
    cover = `<clipPath id="${cc}"><rect x="${coverX}" y="${cy - coverS / 2}" width="${coverS}" height="${coverS}" rx="18"/></clipPath>
<image class="cover" href="${art}" x="${coverX}" y="${cy - coverS / 2}" width="${coverS}" height="${coverS}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${cc})"/>`
    if (small) {
      const sc = nid('sm')
      const sx = coverX + coverS - 14
      const sy = cy + coverS / 2 - 14
      cover += `<circle cx="${sx}" cy="${sy}" r="22" fill="#000"/><clipPath id="${sc}"><circle cx="${sx}" cy="${sy}" r="18"/></clipPath><image href="${small}" x="${sx - 18}" y="${sy - 18}" width="36" height="36" clip-path="url(#${sc})"/>`
    }
  }

  const shape = plaque(PX, PY, PW, PH)
  /* The name slip, out from under the drawn-in left end: 34px showing. */
  const slipX = PX + 0.048 * PW - 34
  const perim = Math.round(2 * PW + 2 * PH)
  const label = `${name} on Discord: ${LABEL[status] ?? 'unknown'}${ln ? `, ${ln.verb} ${ln.title}${ln.sub ? ` (${ln.sub})` : ''}` : ''}`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t">
<title id="t">${esc(label)}</title>
<style>
${FONTS}
.p5{font-family:'Poppins','Yu Gothic UI','Yu Gothic','Hiragino Sans','Noto Sans JP','Segoe UI',sans-serif;font-weight:500}
.p6{font-family:'Poppins','Yu Gothic UI','Yu Gothic','Hiragino Sans','Noto Sans JP','Segoe UI',sans-serif;font-weight:600}
.m{font-family:'JetBrains Mono',monospace;font-weight:600}
.j{font-family:'Shippori Mincho','Yu Mincho','Hiragino Mincho ProN',serif;font-weight:800}
@keyframes in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes slip{from{transform:translateX(30px)}to{transform:none}}
@keyframes pulse{0%{transform:scale(1);opacity:.6}80%,100%{transform:scale(2.4);opacity:0}}
@keyframes eq{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}
@keyframes run{from{stroke-dashoffset:0}to{stroke-dashoffset:-${perim}}}
@keyframes breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.025)}}
${[...frames.values()].join('\n')}
.card{animation:in .7s ${EASE} both}
.slip{animation:slip .9s ${EASE} .5s both}
.pulse{transform-box:fill-box;transform-origin:50% 50%;animation:pulse 2.2s ease-out infinite}
.eq{transform-box:fill-box;transform-origin:50% 100%;animation:eq 1s ease-in-out infinite}
.pbar{transform-box:fill-box;transform-origin:0 50%}
.edge{stroke-dasharray:160 ${perim - 160};animation:run 9s linear infinite}
.cover{transform-box:fill-box;transform-origin:50% 50%;animation:breathe 6s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<defs>
  <filter id="shadow" x="-5%" y="-20%" width="110%" height="150%"><feDropShadow dx="0" dy="5" stdDeviation="7" flood-color="#000" flood-opacity=".5"/></filter>
  <filter id="grey"><feColorMatrix type="saturate" values="0"/></filter>
</defs>
<g class="card">
  <g class="slip">
    <rect x="${slipX}" y="${cy - 44}" width="44" height="88" rx="6" fill="rgba(250,250,250,0.92)"/>
    <text x="${slipX + 17}" y="${cy}" class="j" font-size="17" fill="#0a0a0b" text-anchor="middle" dominant-baseline="central" style="writing-mode:vertical-rl" letter-spacing="5">在席</text>
  </g>
  <path d="${shape}" fill="#000" stroke="rgba(250,250,250,0.24)" stroke-width="1.5" stroke-linejoin="miter" filter="url(#shadow)"/>
  <path class="edge" d="${shape}" fill="none" stroke="rgba(250,250,250,0.7)" stroke-width="1.6" stroke-linecap="round"/>
  ${avatar}
  ${body}
  ${cover}
</g>
</svg>
`
}

export default async function handler(req, res) {
  const q = new URL(req.url, 'http://x').searchParams
  const id = /^\d{15,21}$/.test(q.get('id') || '') ? q.get('id') : DEFAULT_ID
  let data = null
  try {
    const r = await fetch(`https://api.lanyard.rest/v1/users/${id}`, { signal: AbortSignal.timeout(3000) })
    const json = r.ok ? await r.json() : null
    data = json?.success ? json.data : null
  } catch {
    data = null
  }
  const svg = await render({ data, still: q.has('static') })
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0')
  res.setHeader('Vercel-CDN-Cache-Control', 'public, max-age=8')
  res.setHeader('Content-Security-Policy', "default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:")
  res.status(200).send(svg)
}
