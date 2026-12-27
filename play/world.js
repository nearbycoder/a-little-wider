import {
  ink,
  ivory,
  gold,
  mint,
  clamp,
  mix,
  smooth,
  box,
  bolt,
  oval,
  shape,
  line,
  brass,
  linear,
  radial,
  glow,
  shine,
  rnd,
  loop,
  text,
} from './paint.js'
import { KERNEL, PLANTED, HELD } from './layout.js'
import { Enamel } from './enamel.js'
import { drawKnight } from './knight.js'
import { backRig, frontRig, popcorn, penny } from './rig.js'

// Theatre dust in the warm cave. The highlights rise and reverse with the breath.
function dust(c, left, right, time, air, amount) {
  c.save()
  for (let i = 0; i < 82 * amount; i++) {
    const x =
      left +
      loop(
        rnd(i + 1000) * (right - left) + time * (3 + 6 * rnd(i + 63)) + air * 19 - left * 0.4,
        right - left
      )
    const y = -191 + loop(rnd(i + 51) * 382 - time * (0.65 + rnd(i - 84)) * 8 - air * 13, 382)
    const r = 0.5 + rnd(i * 81) ** 3 * 2
    c.globalAlpha = 0.24 + Math.sin(time * 1.1 + i * 37) * 0.15
    oval(c, x, y, r * 0.73, r, '#ffc070', null, 1, 0.36)
    if (i % 16 === 0) shine(c, x, y, 4, ivory, 0.2)
  }
  c.restore()
}

const backdrop = new Image()
backdrop.src = new URL('../art/chamber.webp', import.meta.url).href
export const backdropReady = backdrop.decode().catch(() => {})

function chamber(c, s, left, right, halfH, opening, time, reduce) {
  const mid = (left + right) * 0.5
  const glowColor = s.loaded ? '#782537' : '#5d1b31'
  c.fillStyle = radial(
    c,
    mid + 100,
    73,
    Math.max(630, (right - left) * 0.65),
    glowColor,
    '#381026',
    '#1b0d20',
    '#130b1d'
  )
  c.fillRect(left - 5, -halfH - 5, right - left + 10, halfH * 2 + 10)
  if (backdrop.naturalWidth) {
    const sw = right - left
    const width = Math.max(sw * 1.25, 1000)
    const height = width / 3
    const offset = clamp((mid - 140) / 4200)
    c.drawImage(backdrop, left - (width - sw) * offset, -height * 0.5, width, height)
    if (s.loaded) {
      const tint = linear(c, 0, -110, 0, 130, '#ff372d0f', '#e04c2211', '#ff502c28')
      c.fillStyle = tint
      c.fillRect(left, -height * 0.5, sw, height)
    }
  }
  // Layers travel at different speeds as the chair moves through the jaw.
  const t = mid * 0.67
  const swell = 4 * Math.sin(time * 1.1)
  for (const row of [1, -1]) {
    const border = 66 + opening * 0.18 + row * swell
    c.save()
    c.scale(1, row)
    const y = x => border + 19 * Math.sin((x - t) * 0.012) + 13 * Math.cos((x - t * 0.45) * 0.026 + row)
    const ridge = new Path2D()
    ridge.moveTo(left, y(left))
    for (let x = left + 3; x < right + 5; x += 3) ridge.lineTo(x, y(x))
    ridge.lineTo(right + 6, 310)
    ridge.lineTo(left, 310)
    ridge.closePath()
    shape(
      c,
      ridge,
      linear(c, 0, border - 16, 0, border + 75, '#9c25442d', '#550e2c6c', '#49092699'),
      '#c854501e',
      1.8
    )
    c.restore()
  }
  // The outside world and the light from the projector at the lip.
  if (left < 320) {
    const edge = Math.min(0, s.x) * 0.45
    const night = linear(c, -184, 0, 231, 0, '#20213aef', '#422b44a9', '#48264000')
    c.fillStyle = night
    c.fillRect(left - 16, -halfH, 390 - left, halfH * 2)
    for (let i = 0; i < 69; i++) {
      const x = -320 + rnd(i + 345) * 444 + edge
      const y = -130 + rnd(i + 808) * 242
      shine(c, x, y, (1 + rnd(i + 451) * 1.43) * (0.68 + 0.28 * Math.cos(time * 3 + i)), '#ffe8aaac', 0.07)
    }
    glow(c, -149, -14, 303, '#ff934847')
    shape(c, 'M-204 70L210 -120L298 72L-204 102Z', linear(c, -175, 55, 217, -26, '#ffcc7133', '#ffd87b00'))
  }
  if (right > 3550) glow(c, KERNEL, 0, 335, s.loaded ? '#ec351b8c' : '#ff741e75')
  dust(c, left, right, time, s.air, reduce ? 0.18 : 1)
}

// A coin-operated dispenser doubles as the finish line.
export function machine(c, x, y, t, loaded) {
  c.save()
  c.translate(x, y)
  shape(
    c,
    'M-32 33 L-31-51Q0-90 31-51L32 33Z',
    linear(c, -32, 0, 31, 0, '#59304a', '#ca4038', '#83142b', '#d75335'),
    ink,
    3.2
  )
  line(c, 'M-31-50Q0-90 31-50 V30H-31Z', '#ee9a48', 2.6)
  oval(c, 0, -46, 20, 20, brass(c, -18, 37), ink, 2.2)
  oval(c, 0, -46, 15, 15, '#8a3428', ink, 1.5)
  oval(c, 0, -46, 12.4, 12.4, '#922736', '#ffca64', 1.25)
  text(c, '1¢', 0, -44, 14, ivory, 920, 'center', 'Fraunces')
  box(c, -22, -20, 44, 34, 5, '#47122b', ink, 2.2)
  box(c, -19, -16, 38, 12, 2, brass(c, -20, 40), ink, 1)
  box(c, -14, -13, 28, 6, 2, '#30132d')
  box(c, -38, 18, 76, 12, 4, brass(c, -38, 76), ink, 2.5)
  for (const k of [-1, 1]) {
    bolt(c, k * 25, -25, 3.4)
    bolt(c, k * 31, 24, 2.5)
  }
  c.fillStyle = loaded ? mint : gold
  if (loaded) {
    glow(c, 0, -90, 47, '#ffca53b0')
    c.translate(1, -90 + 3 * Math.sin(t * 4))
    c.scale(-1, 1)
    shape(c, 'M-17 -4H3V-12L19 0L3 12V4H-17Z', gold, ink, 2.3)
  }
  c.restore()
}

function exitFlag(c, x, y, time, s) {
  c.save()
  c.translate(x, y)
  const direction = s.loaded ? -1 : 1
  const border = s.loaded ? mint : '#ffdaad'
  c.scale(direction, 1)
  line(c, 'M0 23V-27', ink, 6)
  line(c, 'M0 22V-27', gold, 2)
  bolt(c, 0, -28, 3.3)
  const d = 3 * Math.sin(time * 3.5)
  shape(
    c,
    `M0 -24 Q20 ${-19 + d} 42 -24 L33 -12 L43 -1 Q13 ${d + 2} 0 -4Z`,
    s.loaded ? '#177674' : '#b52433',
    ink,
    1.6
  )
  line(c, 'M8 -13H27 M21-18L28 -13 21-8', border, 2.5)
  c.restore()
}

function cinch(c, s, x, y, quiet) {
  if (s.a.mode !== HELD && s.b.mode !== HELD) return
  const active = s.a.mode === HELD ? s.a : s.b
  const stay = active === s.a ? s.b : s.a
  if (stay.mode !== PLANTED || quiet) return
  const turn = s.loaded ? -1 : 1
  const edge = stay.x + turn * s.reach
  const d = new Path2D()
  d.moveTo(stay.x, y + 53)
  d.quadraticCurveTo(x, y + 65, edge, y + 53)
  c.save()
  c.setLineDash([2, 6])
  line(c, d, '#ffde997a', 1.45)
  c.setLineDash([])
  c.translate(edge, y + 53)
  c.scale(turn, 1)
  line(c, 'M-5-6L1 0 -5 6', '#ffdd96c2', 2)
  c.restore()
}

function preview(c, s, clock, first) {
  if (!first || s.started) return
  // The very first lesson is visible before touching the apparatus.
  const progress = loop(clock * 0.44 + 0.15, 1)
  const a = s.a.x
  const b = s.b.x + 108
  const y = -67
  const p = new Path2D()
  p.moveTo(a, y)
  p.quadraticCurveTo((a + b) * 0.5, y - 54, b, y)
  c.save()
  c.setLineDash([3, 6])
  line(c, p, '#40172885', 3.1)
  line(c, p, '#ffe7aaab', 1.35)
  c.setLineDash([])
  const tt = smooth(progress * 1.35)
  const x = mix(a, b, tt)
  const yy = y - 108 * tt * (1 - tt)
  c.translate(x, yy)
  c.rotate((tt - 0.5) * 0.9)
  shape(c, 'M-5 -6L5 0-5 6Z', ivory, ink, 1.4)
  c.restore()
}

export class World {
  constructor(course) {
    this.teeth = new Enamel(course)
    this.cx = 0
    this.started = false
  }
  place(w, h, dpr, portrait = false) {
    this.w = w
    this.h = h
    this.scale = Math.min(h / (w / h > 2 ? 413 : 461), w / (portrait ? 548 : 586))
    this.center = h * (portrait ? 0.453 : 0.494)
    this.teeth.resolution(this.scale * dpr)
  }
  follow(s, dt, reduce, snap = false) {
    const lead = s.loaded ? -1 : 1
    const view = this.w / this.scale
    const room = Math.max(0, view * 0.5 - 242)
    // The chair rolls in from the penny machine. Keep the machine, the
    // whole helmet and the first landing in frame, even on a narrow phone.
    const ahead = s.x + lead * Math.min(room, 0.11 * view, 105)
    const target = s.started ? ahead : Math.min(ahead, view * 0.5 - 162)
    const centered = Math.min(
      Math.max(target, Math.max(s.a.x, s.b.x) - view * 0.5 + 60),
      Math.min(s.a.x, s.b.x) + view * 0.5 - 60
    )
    const delta = centered - this.cx
    this.cx = !this.started || snap ? centered : this.cx + delta * (1 - Math.exp(-dt * (reduce ? 10 : 6.7)))
    this.started = true
  }
  screen(x, y) {
    return [(x - this.cx) * this.scale + this.w / 2, y * this.scale + this.center]
  }
  paint(c, s, opts = {}) {
    const { w, h, scale, center, cx } = this
    const {
      reduce = false,
      quiet = false,
      first = false,
      coin = -1,
      entrance = 1,
      outro = 0,
      splat = 0,
    } = opts
    const time = reduce ? 0.32 : s.time
    const halfW = (w * 0.5) / scale
    const halfH = (h * 0.57) / scale
    const left = cx - halfW - 5,
      right = cx + halfW + 5
    const opening = s.jaw + outro * 185
    const x = mix(-14, s.x, entrance)
    const y = s.y - 48 * smooth(outro * 0.84)
    c.save()
    c.lineCap = c.lineJoin = 'round'
    c.translate(w * 0.5, center)
    c.scale(scale, scale)
    c.translate(-cx, 0)
    chamber(c, s, left, right, halfH, opening, time, reduce)
    if (left < 0) machine(c, -110, opening - 30, time, s.loaded)
    if (right > 3620 && !s.loaded) {
      const flutter = 0.8 * Math.sin(time * 4)
      glow(c, KERNEL, 0, 105, '#ffce5bac')
      popcorn(c, KERNEL, flutter, 1.23, Math.sin(time * 2) * 0.075)
      shine(c, KERNEL + 14, -23, 5 + 4 * Math.sin(time * 3), ivory, 0.2)
    }
    this.teeth.draw(c, s, left, right, time, opening, reduce)
    // Little red flags mark the changes in the terrain.
    for (const [px, py] of [
      [9, 4],
      [733, 7],
      [1624, 1],
      [2540, 4],
      [3475, 28],
    ]) {
      if (px > left && px < right) exitFlag(c, px, opening + py - 19, time, s)
    }
    if (!splat) {
      glow(c, x, y, 166, '#fa7e3528')
      cinch(c, s, x, y, quiet)
      preview(c, s, time, first && !quiet)
      const qs = backRig(c, s, x, y, opening, quiet)
      drawKnight(c, s, x, y, time, reduce)
      frontRig(c, s, qs, quiet, this)
      if (coin >= 0 && coin < 1)
        penny(c, -110, opening - 30 + mix(-155, -11, coin * coin), 12, Math.sin(coin * 17))
    }
    c.restore()
    // Matte around the lens, plus a red edge that grows only during a bite.
    const danger = clamp(s.bite * 1.34, 0, 0.9)
    const dim = linear(c, 0, 0, 0, h, '#1c0a1c9c', [0.18, '#160b1900'], [0.77, '#160b1900'], '#210b20bb')
    c.fillStyle = dim
    c.fillRect(0, 0, w, h)
    c.fillStyle = radial(
      c,
      w * 0.5,
      h * 0.48,
      Math.hypot(w, h) * 0.53,
      '#17081c00',
      [0.64, '#1d0b1900'],
      '#16091e91'
    )
    c.fillRect(0, 0, w, h)
    if (danger && !splat) {
      c.save()
      c.globalAlpha = danger
      c.fillStyle = radial(c, w / 2, center, w * 0.7, '#ff271600', [0.35, '#ff310b26'], '#ff401adc')
      c.fillRect(0, 0, w, h)
      c.restore()
    }
  }
}
