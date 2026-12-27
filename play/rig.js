import {
  ink,
  ivory,
  mint,
  clamp,
  brass,
  bolt,
  shape,
  oval,
  line,
  box,
  rope,
  linear,
  radial,
  glow,
  paperDust,
  TAU,
  text,
} from './paint.js'
import { HELD, PLANTED } from './layout.js'

export const swatches = ['#ff5941', '#51e4d6']

function foot(c, x, y, angle, row, slip, curl, shade, s) {
  const bend = curl * curl
  c.save()
  c.translate(x, y)
  // Follow the tooth rake under compression. Reproduce the tell on both
  // rubber soles, with the trailing edge peeling away before it lets go.
  c.rotate(angle)
  c.scale(slip > 0 ? 1 : -1, row)
  if (shade) {
    oval(c, 0, 0, 34, 6, radial(c, 0, 0, 35, '#410d24a8', '#580d2400'))
    if (curl > 0.16) glow(c, 0, -3, 33, '#fa523699')
  }
  const k = bend * 13
  const outline = new Path2D(
    `M-25 ${-2 - k} Q-27 ${-11 - k} -19 ${-12 - k} Q-14 -15 15 -13 Q24 -12 25 -3 Q26 0 17 .2 Q-10 2 -21 ${-k} Q-24 ${-k} -25 ${-2 - k}Z`
  )
  shape(c, outline, linear(c, 0, -17, 0, 2, '#865149', '#532f36', '#321f2d', '#201728'), ink, 2.1)
  line(c, `M-21 ${-9 - k} Q-12 -14 16 -10 Q20 -10 21 -7`, curl > 0.8 ? '#ff9960' : '#c78461', 1.5)
  line(c, `M-22 ${-3 - k} Q-15 -1 20 -3`, '#271321', 1.6)
  box(c, -10, -18, 20, 6, 2, brass(c, -12, 22), ink, 1.5)
  for (let i = 0; i < 6; i++) {
    const px = -14 + i * 6
    line(c, `M${px} -3 l-1 -3`, '#925356', 0.68)
  }
  if (curl > 0.28) {
    const force = clamp((curl - 0.28) / 0.72)
    c.globalAlpha = force
    const offset = Math.sin(s.time * 51) * 1.7
    c.translate(-26 - offset, -6 - k)
    line(c, 'M-3 5Q-7 -1 -3 -6M-7 8Q-14 -2 -7 -10', '#ffae5d', 2.3)
    if (curl > 0.76) line(c, 'M-11 12Q-22 -2 -13 -13', '#ff5137', 2.7)
  }
  c.restore()
}

function stripedCylinder(c, size, index) {
  const color = index === 0 ? '#ee3831' : '#178989'
  const length = size * 2
  c.save()
  const shaft = new Path2D()
  shaft.roundRect(-7.4, -size, 14.8, length, 2)
  shape(c, shaft, '#ffdda1', ink, 3.5)
  c.clip(shaft)
  for (let y = -size - 8; y <= size + 12; y += 20) {
    const p = new Path2D()
    p.moveTo(-8, y + 5)
    p.lineTo(8, y - 5)
    p.lineTo(8, y + 5)
    p.lineTo(-8, y + 15)
    shape(c, p, color)
  }
  c.fillStyle = linear(c, -8, 0, 8, 0, '#531029b8', '#86232936', '#ffdd9638', '#fff9de4e', '#5f122757')
  c.fillRect(-9, -size, 18, length)
  line(c, `M4 ${-size}v${length}`, '#fffedb8c', 1.25)
  c.restore()
  for (const side of [-1, 1]) {
    c.save()
    c.scale(1, side)
    box(c, -11.3, size - 5, 22.6, 10, 2, brass(c, -11, 22), ink, 1.7)
    bolt(c, -6, size, 1.9)
    bolt(c, 6, size, 1.9)
    c.restore()
  }
}

function gear(c, len, size, side) {
  c.save()
  c.scale(1, side)
  const end = len - 14
  box(
    c,
    -4,
    size,
    8,
    Math.max(2, end - size),
    1,
    linear(c, -5, 0, 6, 0, '#3f2433', '#b69076', '#522736'),
    ink,
    2
  )
  const distance = Math.max(0, end - size - 9) / 4
  for (let j = 0; j < 5; j++) {
    const y = size + 4 + distance * j
    const d = new Path2D()
    d.moveTo(-8, y + 1)
    d.lineTo(8, y - 1)
    line(c, d, '#301526', 5.2)
    line(c, d, '#ae6736', 3)
    line(c, d, '#ffe492', 1.2)
  }
  c.restore()
}

function anchorIcon(c, index, radius, color = swatches[index], active = false) {
  if (active) glow(c, 0, 0, radius * 1.9, color + '9e')
  oval(c, 0, 0, radius, radius, '#33182a', ink, 2.6)
  oval(
    c,
    0,
    0,
    radius * 0.88,
    radius * 0.88,
    linear(c, 0, -radius, 0, radius, color, '#f5d782', '#b55734'),
    ivory,
    1
  )
  oval(c, 0, 0, radius * 0.72, radius * 0.72, index ? '#114f55' : '#96202b', '#401628', 1)
  c.save()
  c.scale(radius / 12, radius / 12)
  // Distinct shapes persist when the two posts exchange sides.
  if (index) {
    line(c, 'M-3 -4.5V4.5M3 -4.5V4.5', ivory, 2.6)
  } else line(c, 'M0 -4.5V4.5', ivory, 3)
  c.restore()
}

function padPoint(p, jaw) {
  const y = (p.bottom - p.top) * 0.5
  const extension = p.mode === PLANTED ? clamp(p.extension, 0.43, 1) : clamp(p.extension, 0.38, 1)
  const h = jaw + (p.bottom + p.top) * 0.5
  const a = p.lean * 0.5
  const halfLength = Math.max(31, Math.hypot(a, h) * extension)
  const angle = Math.atan2(a, h)
  return { y, angle, halfLength, x: p.x, h, a }
}

function drawPost(c, s, p, index, q, shade) {
  const { x, y, angle, halfLength: L } = q
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  const size = clamp(L * 0.53, 10, 74)
  for (const side of [-1, 1]) {
    gear(c, L, size, side)
    foot(c, 0, L * side, -angle * (p.mode === PLANTED ? 0.9 : 0.22), side, p.shear, p.curl, shade, s)
  }
  stripedCylinder(c, size, index)
  box(c, -10, -4, 20, 9, 3, brass(c, -10, 20), ink, 1.8)
  c.restore()
}

function ghost(c, p, q) {
  const col = p.grade === 2 ? mint : p.grade === 1 ? '#c0fcb2' : p.grade === 0 ? '#ffcc66' : '#ff735d'
  const topX = p.x + q.a,
    bottomX = p.x - q.a
  const hi = q.y - q.h,
    low = q.y + q.h
  c.save()
  c.setLineDash([4, 4])
  const d = new Path2D()
  d.moveTo(topX, hi)
  d.lineTo(bottomX, low)
  line(c, d, col + 'a6', 1.8)
  c.setLineDash([])
  for (const [x, y, row] of [
    [topX, hi, -1],
    [bottomX, low, 1],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(1, row)
    glow(c, 0, 0, 35, col + '64')
    box(c, -24, -8, 48, 9, 4, col + '66', ink, 3.5)
    box(c, -24, -8, 48, 9, 4, null, col, 2)
    if (p.grade === 2) {
      line(c, 'M-10 -19L0 -12L10 -19', ink, 5)
      line(c, 'M-10 -19L0 -12L10 -19', mint, 2.8)
    }
    c.restore()
  }
  c.restore()
}

// Keep placement feedback readable at pocket size. If both hands converge,
// fan out the badges and share an identical landing prediction.
function gradeSign(c, s, p, i, q, frame) {
  const peer = i ? s.a : s.b
  const zoom = Math.max(1, 1.095 / frame.scale)
  const crowded = peer.mode === HELD && Math.abs(peer.x - p.x) < 51 * zoom
  if (crowded && i === 1 && peer.grade === p.grade && Math.abs(peer.lean - p.lean) < 12) return
  const col = p.grade === 2 ? mint : p.grade === 1 ? '#c0fcb2' : p.grade === 0 ? '#ffcc66' : '#ff735d'
  const label =
    p.grade === 2
      ? Math.abs(p.lean) > 113
        ? 'JAM'
        : 'LOCK'
      : p.grade === 1
        ? 'SAFE'
        : p.grade === 0
          ? 'SLIP'
          : 'GAP'
  const tall = frame.w / frame.h < 0.9
  const side = crowded ? Math.sign(p.x - peer.x) || (i ? 1 : -1) : p.x >= s.x ? 1 : -1
  const offset = tall && !crowded ? 0 : 40 * side * zoom
  const signX = clamp(
    p.x + offset,
    frame.cx - frame.w / (2 * frame.scale) + 27 * zoom,
    frame.cx + frame.w / (2 * frame.scale) - 27 * zoom
  )
  const signY = tall ? Math.min(-99, q.y - q.h) - 19 * zoom : Math.min(-48, q.y - q.h + 21 * zoom)
  c.save()
  c.translate(signX, signY)
  c.scale(zoom, zoom)
  box(c, -23, -9.5, 46, 19, 9, ink, col, 1.3)
  text(c, label, 0, 0.65, 10.7, col, 950)
  c.restore()
}

export function backRig(c, s, x, y, jaw, quiet) {
  const qs = [padPoint(s.a, jaw), padPoint(s.b, jaw)]
  for (const [i, p] of [s.a, s.b].entries()) {
    if (p.mode === HELD) ghost(c, p, qs[i])
  }
  const left = s.a.x < s.b.x ? 0 : 1
  // The far post passes *behind* the chair. The working hand travels through
  // the foreground when crossing, with its edges still visible either side.
  const order = s.a.mode === HELD ? [1, 0] : [0, 1]
  for (const i of order) {
    const p = i ? s.b : s.a
    const q = qs[i]
    drawPost(c, s, p, i, q, p.mode === PLANTED)
    const ax = i === left ? -39 : 42
    const bx = x + ax * Math.cos(s.roll) - 35 * Math.sin(s.roll)
    const by = y + ax * Math.sin(s.roll) + 35 * Math.cos(s.roll)
    const d = Math.hypot(q.x - bx, q.y - by)
    rope(c, q.x, q.y, bx, by, clamp(30 - d * 0.29, 2, 26), 2.45, p.mode !== PLANTED)
    c.save()
    c.translate(q.x, q.y)
    c.rotate(q.angle)
    line(c, 'M-10 0Q0 -7 11 1M-9 3 Q0 -2 10 4', ink, 6.5)
    line(c, 'M-10 0Q0 -7 11 1M-9 3 Q0 -2 10 4', '#d88d49', 4.5)
    line(c, 'M-10 -1Q0 -8 11 0M-9 2 Q0 -3 10 3', '#ffdf86', 1.35)
    c.restore()
  }
  return qs
}

export function frontRig(c, s, qs, quiet, frame) {
  for (const [i, p] of [s.a, s.b].entries()) {
    const q = qs[i]
    const col = swatches[i]
    c.save()
    const near = Math.abs(p.x - s.x) < 53
    // Keep the handle number outside the silhouette in a crossover.
    const d = Math.min(q.halfLength * 0.49, 65)
    let x = p.x + Math.sin(q.angle) * d
    let y = q.y - Math.cos(q.angle) * d
    if (near) {
      const end = i ? 1 : -1
      const x2 = clamp(x - s.x, -32, 32) + s.x + (Math.abs(s.a.x - s.b.x) < 35 ? end * 19 : 0)
      const y2 = Math.min(-57, y)
      const p1 = new Path2D()
      p1.moveTo(x, y)
      p1.lineTo(x2, y2)
      line(c, p1, col, 1.7)
      x = x2
      y = y2
    } else if (Math.abs(s.a.x - s.b.x) < 29) {
      const x2 = x + (i ? 15 : -15)
      const y2 = y - 12
      const link = new Path2D()
      link.moveTo(x, y)
      link.lineTo(x2, y2)
      line(c, link, col, 2)
      x = x2
      y = y2
    }
    c.translate(x, y)
    const zoom = Math.max(1, Math.min(1.45, 0.89 / frame.scale))
    c.scale(zoom, zoom)
    if (p.mode === HELD) {
      anchorIcon(c, i, 12.2, col, true)
    } else {
      anchorIcon(c, i, 10.3, col)
    }
    if (p.mode !== HELD && (p.mode !== PLANTED || p.curl > 0.09)) {
      const danger = p.mode !== PLANTED || p.curl > 0.62
      const tone = danger ? '#ff583b' : '#ffb22c'
      const turn = p.x > s.x ? 1 : -1
      c.translate(22 * turn, 0)
      oval(c, 0, 0, 9, 9, ink, tone, 1.7)
      text(c, p.mode === PLANTED ? '!' : '×', 0, 0.45, 14, ivory, 950)
      const a = new Path2D()
      a.arc(0, 0, 11, -Math.PI / 2, TAU * p.curl - Math.PI / 2)
      line(c, a, tone, 2.7)
    }
    c.restore()
  }
  if (!quiet)
    for (const [i, p] of [s.a, s.b].entries()) {
      if (p.mode === HELD) gradeSign(c, s, p, i, qs[i], frame)
    }
}

// Cinema token, shared by the slot and the loss interstitial.
export function penny(c, x, y, r, spin = 1) {
  c.save()
  c.translate(x, y)
  c.scale(r / 16, r / 16)
  c.scale(Math.max(0.15, Math.abs(spin)), 1)
  oval(c, 0, 1, 16, 16, '#9a3e25', ink, 1.8)
  oval(c, 0, -1, 15, 15, brass(c, -15, 30), '#fff2a2', 1)
  oval(c, 0, -1, 11.6, 11.6, '#e59635', '#874128', 1)
  shape(c, 'M-7 -3 L-8 -9 L-3 -5 L0 -10 L3 -5 L8 -9 L6 -2Z', '#ffe88d', '#954322', 1)
  line(c, 'M-3 2L0 0V7 M-3 7H3', '#773324', 2.8)
  line(c, 'M-4 1L-1 -1V6 M-4 6H2', '#ffe882', 1.6)
  c.restore()
}

export function popcorn(c, x, y, scale = 1, turn = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  c.scale(scale, scale)
  glow(c, 0, 0, 51, '#ffae275c')
  shape(
    c,
    'M-14 -14 Q-10 -26 0 -21 Q14 -27 17 -13 Q27 -11 21 4 Q27 15 12 18 Q3 29 -8 20 Q-23 22 -22 8 Q-30 -4 -22 -10 Q-20 -14 -14 -14Z',
    radial(c, -2, -10, 33, '#ffef81', '#f39a36', '#a83d26'),
    '#7e3527',
    2.1
  )
  const lobes = [
    [-13, -9, 10, 9],
    [1, -14, 11, 10],
    [13, -7, 8, 9],
    [14, 6, 8, 10],
    [-12, 9, 10, 11],
    [1, 13, 11, 9],
  ]
  for (const [u, v, w, h] of lobes) {
    oval(c, u, v, w, h, radial(c, u - 2, v - 4, w + 2, '#fffee6', '#ffeb96', '#ffa839'))
    oval(c, u - 3, v - 5, w * 0.47, h * 0.21, '#ffffe2', null, 0, -0.67)
  }
  shape(c, 'M-8 -2 Q-1 -9 5 -3 Q10 2 6 7 Q1 3 -6 7 Q-10 5 -8 -2Z', '#fbab37')
  shape(c, 'M-7 3 Q-2 -5 2 -1 L7 2 Q2 1 1 6 Q0 2 -7 3', '#af4b22')
  line(c, 'M-12 -7Q-10 1 -2 -2 M5 -9Q4 -1 11 0', '#fff2a7', 2.4)
  paperDust(c, -15, -17, 30, 33, 11, 24)
  c.restore()
}
