// Offline camera and edit list. All gameplay footage comes from the shipped
// renderer. Each tape starts at the lip, then records the result of real
// aw_step calls at 120 Hz. The edit never writes back into the simulation.
import { boot } from '../play/simulation.js'
import { World, backdropReady } from '../play/world.js'
import { Film, theatre } from '../play/film.js'
import { smooth, clamp, mix, linear, text, shine, paper, gold, ivory, ink } from '../play/paint.js'
import { trip, curtain, blunder, express } from '../tests/trip.mjs'

const cv = document.querySelector('canvas')
const W = cv.width,
  H = cv.height
const c = cv.getContext('2d', { alpha: false })
const model = await boot()
const world = new World(model.course)
world.place(W, H, 1)
const film = new Film()
film.prepare()
function art(file) {
  const image = new Image()
  image.src = '../art/' + file + '.webp'
  return image
}
const night = art('matinee')
const portrait = art('house-call')
const overlay = paper(W, H)
const o = overlay.getContext('2d')
await Promise.all([
  backdropReady,
  document.fonts.load('900 50px Nunito'),
  document.fonts.load('900 122px Fraunces'),
  document.fonts.load('650 38px Fraunces'),
  ...[night, portrait, ...Object.values(film.images)].map(a => a.decode()),
])

function* idle() {
  for (let n = 0; n < 420; n++) yield [0]
}
function take(generator) {
  const s = model.reset()
  const frames = []
  function record() {
    frames.push({ cx: world.cx, state: { ...s, a: { ...s.a }, b: { ...s.b } } })
  }
  world.follow(s, 0, false, true)
  record()
  for (const input of generator(s)) {
    model.tick(...input)
    world.follow(s, 1 / 120, false)
    record()
    if (s.end) break
  }
  return { frames, duration: (frames.length - 1) / 120, last: frames.at(-1).state }
}
const opening = take(idle)
const call = take(trip)
const mistake = take(blunder)
const shortcut = take(express)
const thumb = take(curtain)
if (
  call.last.end !== 2 ||
  mistake.last.end !== 1 ||
  shortcut.last.end !== 2 ||
  shortcut.last.rescues !== 2 ||
  thumb.last.end !== 1 ||
  !thumb.last.thumb
)
  throw Error('Unexpected replay')

function view(tape, time, zoom = 1, anchor = 0.5, opts = {}) {
  const { state: s, cx } = tape.frames[clamp(Math.round(time * 120), 0, tape.frames.length - 1)]
  world.cx = cx
  c.save()
  c.translate(W * 0.5, H * 0.5)
  c.scale(zoom, zoom)
  const x = clamp(anchor, 0.5 / zoom, 1 - 0.5 / zoom)
  c.translate(-W * x, -H * 0.5)
  world.paint(c, s, opts)
  c.restore()
}
function slot(t, zoom) {
  const after = t - 0.3
  view(opening, t, zoom, 0.315, {
    quiet: true,
    entrance: smooth((after / 0.83 - 0.28) / 0.72),
    coin: (after / 0.83) * 2.2,
  })
}
function wash(p, color = ink) {
  c.save()
  c.globalAlpha = clamp(p)
  c.fillStyle = color
  c.fillRect(0, 0, W, H)
  c.restore()
}
function stars(x, y, w, h, t) {
  for (let i = 0; i < 6; i++) {
    const a = i * 5.3
    const r = 0.5 - 0.5 * Math.cos(i * 137 + t * 3)
    shine(c, x + Math.sin(a) * w, y + Math.cos(a) * h, 9 * r, ivory, 0.13)
  }
}
function lobby(t, boxed = false) {
  c.drawImage(night, 0, 0, W, H)
  theatre(o, W, H, t, false)
  c.drawImage(overlay, 0, 0)
  c.save()
  c.fillStyle = linear(c, 0, 0, W * 0.54, 0, '#170d20d9', '#2a0d2061', '#2a0d2000')
  c.fillRect(0, 0, W * 0.54, H)
  const x = W * 0.22
  c.globalAlpha = boxed ? 1 : smooth(t * 3.2) * smooth((4.45 - t) * 4)
  c.shadowColor = '#1b0912'
  c.shadowBlur = 20
  c.letterSpacing = '8px'
  text(c, 'THE PATIENT', x, H * 0.345, 26, gold, 950)
  c.letterSpacing = '-7px'
  text(c, 'Nell', x, H * 0.48, 194, ivory, 880, 'center', 'Fraunces')
  c.letterSpacing = '1px'
  text(c, 'Saturday regular', x, H * 0.608, 39, ivory, 640, 'center', 'Fraunces')
  stars(x, H * 0.458, 276, 161, t)
  c.restore()
}
function marquee(t, still = false) {
  c.drawImage(portrait, 0, 0, W, H)
  c.fillStyle = linear(c, 0, 0, W * 0.51, 0, '#2109174a', '#2109176e', '#21091700')
  c.fillRect(0, 0, W * 0.51, H)
  c.save()
  const x = W * 0.237,
    y = H * (still ? 0.493 : 0.478)
  c.translate(x, y)
  const v = still ? 1 : 0.9 + 0.1 * smooth(t * 3.94)
  c.scale(v, v)
  const width = still ? 791 : 768
  c.shadowColor = '#21091b'
  c.shadowBlur = 38
  c.shadowOffsetY = 12
  c.drawImage(film.images.title, -width / 2, (-width * 335) / 1400, width, (width * 335) / 700)
  c.shadowBlur = 0
  c.shadowOffsetY = 0
  if (!still) {
    c.globalAlpha = smooth((t - 1.45) * 4)
    c.letterSpacing = '5px'
    text(c, 'PLAY FREE IN YOUR BROWSER', 0, 248, 25, ivory, 970)
  }
  c.restore()
  shine(c, W * 0.782, H * 0.052, still ? 0 : Math.pow(Math.sin(t * 2.1), 6) * 52, '#fff9c1', 0.19)
}

function filmFrame(t) {
  // The overture. Cut on the first pizzicato accents.
  if (t < 2.8) {
    slot(t, mix(1.64, 1.18, smooth((t - 0.28) / 2.47)))
    wash(1 - smooth(t / 0.32), '#130714')
  } else if (t < 4.88) {
    view(call, t - 2.8, 1, 0.5)
  } else if (t < 8.18) {
    view(call, 2.01 + (t - 4.88) * 0.8, 1.87 + 0.21 * smooth((t - 4.88) / 3.3), 0.448, { quiet: true })
  } else if (t < 11.64) {
    view(call, 4.65 + (t - 8.18) * 1.12, 1, 0.5)
  } else if (t < 16.04) {
    lobby(t - 11.64)
  } else if (t < 19.52) {
    view(call, 8.97 + (t - 16.04) * 1.12)
  } else if (t < 22.63) {
    // First save. Stay wide so both takeoff and landing are on screen.
    view(shortcut, 6.9 + (t - 19.52) * 0.756)
  } else if (t < 25.66) {
    const v = (t - 22.63) / (25.66 - 22.63)
    view(mistake, mistake.duration - (25.66 - t) * 0.91, 1 + smooth(v) * 0.34, 0.454)
  } else if (t < 25.8) {
    view(mistake, mistake.duration, 1.34, 0.454, { splat: 1 })
  } else if (t < 27.91) {
    film.xray(c, mistake.last, t - 25.66, W, H, false, 1)
  } else if (t < 28.72) {
    slot(t - 27.64, 1.59)
  } else if (t < 30.14) {
    view(shortcut, 11.6 + (t - 28.72) * 1.64)
  } else if (t < 31.51) {
    view(shortcut, 15.67 + (t - 30.14) * 1.54, 1.18, 0.45)
  } else if (t < 34.74) {
    // Allow the whole arc into the basket to play before reversing.
    view(call, 28.175 + (t - 32.54) * 0.72, 1.39, 0.47, { quiet: true })
  } else if (t < 36.68) {
    view(call, 29.78 + (t - 34.74) * 1.53)
  } else if (t < 38.05) {
    view(shortcut, 28.26 + (t - 36.68) * 1.18)
  } else if (t < 39.05) {
    view(thumb, 53.94 + (t - 38.05) * 1.22, 1.69, 0.568, { quiet: true })
  } else if (t < 40.4) {
    view(thumb, thumb.duration - (40.4 - t) * 1.04, 1.26, 0.578)
  } else if (t < 40.53) {
    view(thumb, thumb.duration, 1.26, 0.578, { splat: 1 })
  } else if (t < 41.43) {
    film.xray(c, thumb.last, t - 40.4, W, H, false, 2)
  } else {
    marquee(t - 41.43)
    wash(smooth((t - 45.45) / 0.55), '#130814')
  }
}

const plates = {
  cover: () => marquee(1, true),
  poster: () => lobby(2.43, true),
  front: () => view(call, 1.024),
  gold: () => view(call, 14.63),
  kernel: () => view(call, 28.29, 1.18, 0.56, { quiet: true }),
  home: () => view(call, 40.82),
  bite: () => film.xray(c, thumb.last, 1.06, W, H, false, 2),
  flight: () => view(shortcut, 7.83),
}
window.printFrame = (input, q = 0.972) => {
  if (typeof input === 'number') filmFrame(input)
  else plates[input]()
  return cv.toDataURL('image/jpeg', q).split(',')[1]
}
window.plates = Object.keys(plates)
