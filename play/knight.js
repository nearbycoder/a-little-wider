import {
  ink,
  ivory,
  mint,
  TAU,
  clamp,
  smooth,
  mix,
  oval,
  box,
  linear,
  radial,
  shape,
  line,
  bolt,
  brass,
  glow,
  shine,
  paperDust,
  loop,
} from './paint.js'
import { popcorn } from './rig.js'

const dark = '#321825'
const stitch = '#f29963'
const shoe = '#5b3040'

function leather(c, y, h) {
  return linear(c, 0, y, 0, y + h, '#ff9060', '#d13b3b', '#a02030', '#690f25', '#43152a')
}
function steel(c, x, w) {
  return linear(
    c,
    x,
    0,
    x + w,
    0,
    '#3f3343',
    '#72707e',
    '#dcc7a1',
    '#ffdfab',
    '#8a8190',
    '#5a4a60',
    '#d29160'
  )
}
function chair(c, s, time) {
  // The little brass carriage under the seat.
  line(c, 'M-46 21Q-47 49-27 49H25Q47 52 49 26', ink, 9)
  line(c, 'M-46 21Q-47 49-27 49H25Q47 52 49 26', '#bf6832', 5.4)
  line(c, 'M-45 20Q-46 48-27 48H25Q46 50 48 25', '#ffdd79', 1.7)
  shape(c, 'M-42 17L-51-20Q-53-35-39-36L-22-34L-10 7 30 19 24 42-32 39Z', '#7e2e2b', ink, 2.2)
  line(c, 'M-42 17L-51-20Q-53-35-39-36', '#ffcc67', 2)
  shape(c, 'M-34 29L-46-19Q-48-25-39-29L-15-30Q-8-30-6-22L5 18-6 31Z', leather(c, -27, 54), ink, 2.1)
  line(c, 'M-37 9L-42-20Q-42-25-36-25H-16', stitch, 1.35)
  box(c, -49, -42, 38, 17, 6, leather(c, -43, 17), ink, 2.3)
  shape(c, 'M-47-37Q-48-41-38-41H-19Q-28-38-34-35Z', '#ff9666aa')
  bolt(c, -42, -34, 2.2)
  box(c, -38, 21, 80, 23, 8, leather(c, 20, 24), ink, 2.5)
  line(c, 'M-36 32Q-32 42-26 41H28Q38 41 38 35', '#ffac65', 1.35)
  line(c, 'M-24 25H34', '#f8754a', 1.4)
  for (const x of [-31, -20, 14, 28]) bolt(c, x, 37, 1.55)
  box(c, 21, 8, 5, 20, 2, brass(c, 21, 5), ink, 1.5)
  box(c, 13, 5, 26, 7, 3.4, leather(c, 5, 8), ink, 1.45)
  // A kettle-shaped wicker popcorn basket on a short hinged yoke.
  c.save()
  c.translate(-42, -6)
  c.rotate(-s.swing * 0.48 * s.loaded + 0.075 * Math.sin(time * 3) - s.roll * 0.22)
  line(c, 'M2-2L-20 4L-19 22', ink, 5)
  line(c, 'M2-2L-20 4L-19 22', '#d68542', 2.2)
  c.translate(-20, 21)
  if (s.loaded && s.pickup >= 0.68) popcorn(c, -1, -12 + Math.sin(time * 4) * 0.9, 1.06, -0.28)
  shape(
    c,
    'M-21-4Q-18 20-10 21H12Q20 20 21-4Z',
    linear(c, -20, 0, 20, 0, '#823a27', '#ffbd5f', '#c87837', '#8c4124'),
    ink,
    2.1
  )
  for (let j = 0; j < 4; j++) {
    const y = 3 + j * 4
    line(c, `M${-18 + j * 1.45} ${y}Q0 ${y + 5} ${18 - j * 1.45} ${y}`, '#6e2a2ac4', 1.3)
  }
  for (let i = -2; i <= 2; i++) line(c, `M${i * 7.4} -4L${i * 5} 18`, '#863522', 1.5)
  box(c, -23, -6, 46, 7, 2.8, brass(c, -23, 46), ink, 1.75)
  bolt(c, 0, 0, 3.1)
  c.restore()
}

function boot(c, x, y, angle, far) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  // Cuisses, articulating knee cap, shin plates, leather sole.
  shape(c, 'M-14-4Q-14-11-1-11L11-10L17 5Q5 13-9 8Z', steel(c, -13, 27), ink, 2.3)
  oval(c, -3, -1, 8.8, 10, radial(c, -5, -6, 14, '#fff3c5', '#9b8790', '#5d4f63', '#302c41'), ink, 1.6)
  line(c, 'M-9-6Q-4-12 2-7', '#ffdd92', 1.6)
  line(c, 'M6-8Q10-4 7 7', dark, 1.4)
  bolt(c, -4, -0.5, 1.7)
  shape(c, 'M11 9Q11 1 12-11Q12-17 21-16Q29-15 28-5L26 11Q14 16 11 9Z', steel(c, 10, 18), ink, 1.9)
  oval(c, 23, -2, 6.4, 14, '#703736', ink, 2, 0.27)
  oval(c, 23, -2, 4.6, 11.6, linear(c, 18, 0, 28, 0, '#bc713d', shoe), null, 0, 0.27)
  line(c, 'M23 -11L26 -10 M21 -7L26 -6 M20 -3L25 -2 M19 1L24 2 M19 6L22 7', '#341726', 1.1)
  line(c, 'M15 -12Q19-16 24-13', '#ffe79b', 1.6)
  if (far) oval(c, 5, -2, 23, 10, '#55122a32')
  c.restore()
}

function glove(c, x, y, theta, up) {
  c.save()
  c.translate(x, y)
  c.rotate(theta)
  if (up) {
    shape(
      c,
      'M-7 8 L-9-1Q-11-8-6-10L-4-19 Q-2-25 2-22Q5-20 3-11L9-12 Q15-11 13-6L12 5 Q10 10 5 11L-4 11Z',
      linear(c, -3, -21, 5, 12, '#fff8c5', '#f3ab55', '#a6462b'),
      ink,
      2.1
    )
    for (let j = 0; j < 3; j++) line(c, `M11 ${-7 + j * 4.6}q-11 2-11 -1`, '#85352a', 1.45)
    line(c, 'M-5-11L-3-18Q-2-21 .2-20 M3-9H9', '#fff1ad', 1.5)
    line(c, 'M-6-7L1-6 Q4-5 0-1H-5', '#7a3726', 1.5)
  } else {
    shape(
      c,
      'M-10 3Q-12-9-4-10Q3-12 9-6Q13 1 7 8Q3 10-6 8Z',
      linear(c, -10, -8, 3, 10, '#fbd895', '#e77a31', '#a23225'),
      ink,
      1.7
    )
    for (let i = 0; i < 3; i++) {
      const x = -7 + i * 5
      box(
        c,
        x,
        -4,
        5.8,
        12 - i * 0.6,
        2.7,
        linear(c, x, -4, x, 9, '#f7ab50', '#d67039', '#9e3a25'),
        '#6d2228',
        1.2
      )
      line(c, `M${x + 1} -1h2`, '#ffe0a1', 1.35)
    }
    shape(c, 'M-10-4Q-7-11 0-8L6-5Q9-1 1 0L-3-1L-7 5Z', '#df7739', '#742829', 1.2)
    line(c, 'M-8-5Q-5-9 2-5', '#ffda82', 1.8)
  }
  c.restore()
}

function fork(c, time, s) {
  c.save()
  c.translate(18, 3)
  const stretch = 1 - smooth(s.pickup / 0.43)
  const lift = s.loaded ? -0.84 * smooth(s.pickup / 0.42) : -0.13 + Math.sin(time * 3.5) * 0.032
  c.rotate(lift - s.roll * 0.81)
  const reach = 19 + 92 * stretch
  const p = new Path2D()
  p.moveTo(-9, 0)
  p.lineTo(reach - 20, 0)
  line(c, p, '#4b2020', 6.7)
  line(c, p, '#ffd78c', 4)
  line(c, p, '#fff3d2', 1.15)
  c.translate(reach, 0)
  shape(
    c,
    'M-27-2 Q-23-2-21-6 Q-20-9-14-9L1-8 Q4-8 2-6 L-12-5Q-15-4-13-2 L2-1.5Q5 .4 2 1.6L-12 2Q-16 3-12 5L1 6Q4 6 2 8L-15 9Q-19 10-22 6Q-24 3-27 2',
    linear(c, 0, -9, 0, 9, '#fff4bb', '#f2d699', '#9e7a73', '#f6cc7d'),
    ink,
    1.45
  )
  line(c, 'M-19-5Q-18-7-14-7H0', '#fffcea', 1.2)
  if (stretch > 0.9) shine(c, -1, -7, Math.max(0, Math.sin(time * 4.4) - 0.78) * 29, '#fff5bf', 0.19)
  c.restore()
}

function plume(c, t, wind, alarm) {
  // Three moving feather shafts. A lifted vane telegraphs the inhale ahead
  // of the jaw itself. The streamer trails when the chair changes direction.
  const a = Math.sin(t * 3.8)
  const b = Math.cos(t * 5.1)
  const wave = Math.sin(t * 4 + 0.7)
  const lift = wind * 22 + alarm * 8
  const tip = 19 - lift + a * 5
  const crest = -22 - lift * 0.41 + b * 3
  const l = -88 - wind * 13
  const end = l + 11 + a * 5
  shape(
    c,
    `M1 1 C-9 ${crest} -24 ${crest - 5} -43 ${crest - 1}
    Q-31 ${crest - 0.5} -29 ${crest + 8} C-65 ${crest - 4} -67 ${tip + 4} ${l} ${tip - 13}
    Q${l + 5} ${tip + 2} ${end} ${tip + 1} Q${l + 5} ${tip + 4} ${l - 5} ${tip}
    C${l + 22} ${tip + 24} -52 ${tip + 9} -40 ${tip - 1}
    Q-42 ${tip + 8} -50 ${tip + 10} Q-31 ${tip + 8} -26 ${tip - 1}
    Q-20 ${tip - 10} -8 -4 L-2 4Z`,
    linear(c, -35, crest, -28, tip + 20, '#ff8f33', '#fa361d', '#d11e20', '#870f28', '#5c1028'),
    ink,
    1.95
  )
  shape(
    c,
    `M-3 -4C-20 ${crest + 1} -44 ${crest + 1} -58 ${tip - 14}
    Q-49 ${crest + 9} -34 ${crest + 8}Q-67 ${tip + 3} ${l + 4} ${tip - 6}
    C-65 ${tip + 10} -42 ${crest} -3 -4Z`,
    '#ff7430'
  )
  line(c, `M-2 -2 Q-22 ${crest - 6} -43 ${crest + 4}Q-52 ${crest + 5} -70 ${tip - 7}`, '#ff6635', 1.7)
  line(c, `M-3 0C-35 ${crest - 3} -48 ${tip + 15} ${l - 9} ${tip + 7 + wave * 4}`, '#be1721', 1.8)
  line(c, `M-11 -4C-34 ${crest + 6} -37 ${tip + 18} ${l} ${tip + 9}`, '#751128', 1.3)
  line(c, `M-6 -3 Q-25 ${crest} -53 ${tip - 13}`, '#ffad51', 1.5)
  line(
    c,
    `M-4 -2 Q-18 ${crest - 13} -39 ${crest - 2} Q-57 ${crest + 4} -63 ${crest - 3 + wave * 6}`,
    '#f64226',
    1.2
  )
  line(c, `M-7 -4 C-26 ${crest - 17} -53 ${crest - 5} -62 ${crest + 6}`, '#f54d25', 1.15)
  c.save()
  c.rotate(-0.45)
  box(c, -5, -6, 10, 9, 2.2, brass(c, -5, 10), ink, 1.45)
  bolt(c, 1, -3, 1.5)
  c.restore()
}

function helmet(c, t, s, hasWind, reduced) {
  const risk = Math.max(s.bite, s.a.curl, s.b.curl)
  const nod = 0.036 * Math.cos(t * 3.8) + clamp(s.vy / 1400, -0.11, 0.11)
  c.save()
  c.translate(4, -21 + Math.sin(t * 3.5) * 0.8)
  c.rotate(-0.17 + nod - s.roll * 0.24)
  c.save()
  c.translate(-11, -24)
  plume(c, t, hasWind, risk)
  c.restore()
  const plate = shape(
    c,
    'M-29 -2 C-29-22-16-29-3-29 C15-30 27-17 28-1 L27 11 Q24 24 4 26 L-14 23Q-30 18-29-2Z',
    radial(c, 9, -17, 45, '#fff7d0', '#e6c4a0', '#998d8c', '#6a6475', '#443545'),
    ink,
    2.55
  )
  c.save()
  c.clip(plate)
  shape(c, 'M-17 13 Q-19-28 10-29Q-10-33-29-23L-37 6L-20 21L22 24L30 11Z', '#34233e53')
  shape(c, 'M-21-19Q-8-34 10-27 Q-7-25-15-11Z', '#f6e5bd86')
  line(c, 'M-10 -25Q-2 -24-2 -8 M-8-27Q1-24 0-10', '#574052', 1.1)
  line(c, 'M-6 -26Q-1 -23-1 -12', '#fcedbd', 1.3)
  line(c, 'M6-26Q21-23 25-9 M-25 -11Q-21-24 -10-26', '#fff0b2', 2.2)
  paperDust(c, -27, -26, 51, 48, 798, 81)
  c.restore()
  shape(c, 'M-19-6 Q0-15 28-10 L32 11 Q16 25-14 18Z', '#efc08e', ink, 1.6)
  shape(c, 'M-13-5Q9-11 27-8L29 7Q9 14-10 12Z', '#200f1a', '#522529', 1.1)
  let blink = loop(t + 1, 4.72)
  blink = reduced ? 1 : clamp(Math.abs(blink - 2.05) * 16, 0.08, 1)
  const look = (s.a.mode === 1 && s.a.x < s.x) || (s.b.mode === 1 && s.b.x < s.x)
  for (const x of [3, 20]) {
    const px = x + (look ? -2.3 : 1)
    const py = 1 + (x === 3 ? 1.5 : 0) + Math.min(1, s.bite * 2.1)
    const ratio = blink * (1 + risk * 0.25)
    oval(c, px, py, (x === 3 ? 3.1 : 2.45) + risk, (x === 3 ? 4.9 : 4.4) * ratio, '#fee49d', null, 0, -0.12)
    oval(c, px - 0.5, py - 1.15, 1.68, 2.69 * ratio, '#fffeda')
    if (risk > 0.67) oval(c, px + 0.7, py, 1.1, 1.4 * ratio, ink)
  }
  shape(
    c,
    'M-13 10 Q8 12 30 6 L31 17Q20 25 4 26L-12 23Z',
    linear(c, -13, 11, 30, 23, '#766572', '#b3a192', '#e7ceaf', '#b18069'),
    ink,
    1.48
  )
  line(c, 'M-10 11Q13 13 29 7 M-7 22 Q9 26 26 19', '#ffdd99', 1.45)
  shape(
    c,
    'M-22-4Q-4-21 22-17L29-9 Q9-12-16 0L-17 8-22 7Z',
    linear(c, -16, -11, 28, -5, '#836055', '#c9af90', '#fbe3aa', '#bc8a60'),
    ink,
    1.65
  )
  line(c, 'M-17 -5 Q-2-18 21-16', '#fff7cf', 1.6)
  for (const [x, y] of [
    [-11, -6],
    [0, -11],
    [11, -13],
    [22, -13],
    [-6, 18],
    [14, 18],
    [24, 14],
  ])
    bolt(c, x, y, 1.39)
  oval(c, -20, 6, 7.6, 8.2, '#715164', ink, 1.8)
  oval(c, -20, 5.4, 5.5, 5.9, steel(c, -26, 13), ink, 1.35)
  bolt(c, -20, 5, 2.6)
  line(c, 'M8 16l-4 5M6 16l-2 2', '#594554', 1.1)
  if (risk > 0.23) {
    c.save()
    c.translate(-30, -7 + loop(t * 19, 12))
    shape(c, 'M0-8 Q7 1 3 4Q0 7-3 3Q-6 1 0-8', mint, '#1b3847', 1.34)
    oval(c, -1, -1, 1, 2, ivory)
    c.restore()
  }
  if (!reduced) shine(c, 15, -20, Math.max(0, Math.cos(t * 1.72) - 0.88) * 55, '#fff9d7', 0.33)
  c.restore()
}

function arm(c, t, s, thumb) {
  shape(c, 'M-31 5 Q-24-5-10 2 L-16 19 Q-35 15-31 5Z', steel(c, -33, 21), ink, 2.1)
  for (let i = 0; i < 2; i++) {
    c.save()
    c.translate(-25 - i * 3, 3 + i * 5)
    shape(
      c,
      'M-11 7Q-9-6 1-6Q10-6 13 5L9 9Q0 1 -11 7Z',
      linear(c, -7, -5, 1, 7, '#b8b2a3', '#f9dfa1', '#9d8078', '#53465b'),
      ink,
      1.55
    )
    line(c, 'M-8 3Q-3-1 4 1', '#fff0ab', 1)
    c.restore()
  }
  c.save()
  c.translate(-28, 12)
  c.rotate(-0.05 - 1.83 * thumb)
  box(c, -6, -5, 22, 13, 6, steel(c, -6, 21), ink, 1.7)
  box(c, 5, -6, 5, 15, 2, brass(c, 5, 5), ink, 1.45)
  glove(c, 17, 1, thumb * 1.45, thumb > 0.5)
  c.restore()
}

export function drawKnight(c, s, x, y, time, reduced = false) {
  const t = reduced ? 0.27 : time
  const glance = s.loaded > 0 && s.pickup > 0.76
  const thumb = s.thumb ? smooth((435 - s.x) / 56) : 0

  const lift = smooth((s.phase + 0.02) / 0.26) - smooth((s.phase - 0.38) / 0.29)
  const wind = clamp(0.18 + lift * 0.75 + Math.abs(s.vx) * 0.0005)
  c.save()
  c.translate(x, y)
  c.rotate(s.roll)
  chair(c, s, t)
  c.save()
  if (glance) c.scale(-1, 1)
  boot(c, 22, 17 + Math.sin(t * 4) * 2, -0.04 + 0.07 * Math.sin(t * 4.8), true)
  if (!s.loaded || s.pickup < 0.5) {
    shape(c, 'M4-1Q12-7 22-5L40-9L43 2L18 10L5 9Z', steel(c, 13, 26), ink, 2)
    line(c, 'M18 -4L23 7 M25 -4L28 5 M30 -6L33 3', '#422938', 1.5)
    fork(c, t, s)
    glove(c, 35, 1, -0.4, false)
  } else {
    glove(c, 24, 9, 0.08, false)
  }
  // Breastplate, scarf and bib.
  shape(
    c,
    'M-23-4Q-5-17 15-4L27 18Q12 31-15 26L-23 17Z',
    linear(c, -21, -15, 17, 21, '#55324b', '#c5a18a', '#665d76', '#483245'),
    ink,
    2.1
  )
  shape(c, 'M-20-8Q0-2 21-8L21 0Q13 7-10 5L-23 0Z', '#df372a', ink, 2)
  line(c, 'M-10 1 Q3 5 15 0', '#ff8c48', 1.7)
  shape(
    c,
    'M-12 2Q0 8 20 0Q19 12 27 15L15 23L-5 18Z',
    linear(c, -10, 0, 2, 21, '#c57445', '#ffe396', '#fff6cc'),
    dark,
    1.4
  )
  line(c, 'M-5 7 Q4 14 17 9 M1 11L3 15', '#e9b06c', 1.6)
  const feet = clamp((2 - s.supports) * 0.4 + s.bite * 0.7)
  boot(c, 9, 25 + Math.cos(t * 3.5) * 1.7 - feet * 6, -0.18 - 0.36 * feet + Math.sin(t * 4.3) * 0.08, false)
  helmet(c, t, s, wind, reduced)
  c.restore()
  // The foreground armrest supports Sir Clove's sincere and ill-timed thumbs-up.
  line(c, 'M-34 17L-30 33', ink, 8)
  line(c, 'M-34 17L-30 33', '#c16f29', 5)
  box(c, -44, 14, 41, 8, 3.2, leather(c, 13, 11), ink, 1.8)
  line(c, 'M-39 15H-12', '#ffb076', 1.2)
  arm(c, t, s, thumb)
  for (const dx of [-42, 43]) bolt(c, dx, 32, 3.8)
  c.restore()
  if (s.loaded && s.pickup < 0.68) {
    const p = s.pickup / 0.68
    const x0 = mix(4180, x - 65, p),
      y0 = mix(0, y, p) - Math.sin(p * Math.PI) * 86
    glow(c, x0, y0, 51, '#ffbe3749')
    popcorn(c, x0, y0, 1.1 + 0.3 * Math.sin(p * Math.PI), p * 6.2)
    for (let i = 0; i < 9; i++) {
      const a = (i * TAU) / 9
      shine(c, x0 + Math.cos(a) * p * 63, y0 + Math.sin(a) * p * 61, 3 * (1 - p), ivory, a)
    }
  }
}
