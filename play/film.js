import {
  smooth,
  gold,
  ivory,
  TAU,
  box,
  oval,
  text,
  glow,
  shine,
  clamp,
  rnd,
  loop,
  linear,
  radial,
  line,
} from './paint.js'
import { penny } from './rig.js'
import { drawKnight } from './knight.js'

function sparks(c, w, h, t, n) {
  for (let i = 0; i < n; i++) {
    const light = Math.max(0, Math.sin(i + t * 0.8))
    const x = loop(w * rnd(i + 17) + t * 1.7, w)
    const y = loop(h * rnd(i + 1100) - t * 3.65, h)
    if (light > 0.15) shine(c, x, y, (1.6 + 3 * rnd(i)) * light, '#ffe5989c', -0.08)
  }
}

export function theatre(c, w, h, t, reduce) {
  c.clearRect(0, 0, w, h)
  if (reduce) return
  sparks(c, w, h, t, 47)
  // The skylight catches a flicker from the late show.
  const tall = w / h < 0.9
  const sc = tall ? (h * 0.62) / 941 : Math.max(w / 1672, h / 941)
  const px = tall ? 0.77 : w / h <= 1.2 ? 0.6 : 0.5
  const left = (w - 1672 * sc) * px,
    top = tall ? 0 : (h - 941 * sc) * 0.5
  c.save()
  c.translate(left, top)
  c.scale(sc, sc)
  const power = 0.52 + 0.21 * Math.sin(t * 2.1) + 0.1 * Math.sin(t * 10)
  c.globalAlpha = power
  glow(c, 1046, 554, 135, '#ffb8358a')
  glow(c, 1425, 656, 82, '#ffb13479')
  glow(c, 782, 682, 73, '#ffb74379')
  c.restore()
  // A little whorl of steam rises from the sleeping nose.
  for (let i = 0; i < 4; i++) {
    const u = loop(0.26 * t + i * 0.19, 1)
    const x = left + (978 - u * 77 + 12 * Math.sin(i + u * 4)) * sc
    const y = top + (330 - u * 183) * sc
    c.save()
    c.globalAlpha = Math.sin(u * Math.PI) * (0.38 + 0.28 * Math.sin(t * 1.48))
    glow(c, x, y, sc * (19 + 42 * u), '#fff1bf97')
    c.restore()
  }
}

const ending = [
  [1.08, 'room'],
  [3.91, 'thank'],
  [6.94, 'miss'],
  [11.34, 'sheet'],
  [15.78, 'whole'],
  [19.46, 'look'],
  [22.61, 'outside'],
]
export const END_TIME = 26.15

// Run a little second picture on the sheet between the player's own poles.
function onScreen(c, s, time, reduce, coins, title) {
  c.save()
  c.translate(447, 416)
  c.globalCompositeOperation = 'multiply'
  c.beginPath()
  c.roundRect(-298, -198, 594, 393, 33)
  c.clip()
  const sp = reduce ? 0 : Math.sin(Math.floor(time * 12) * 108)
  c.fillStyle = 'rgba(163,72,13,' + (0.08 + 0.02 * sp) + ')'
  c.fillRect(-297, -189, 594, 371)
  if (time < 2.4) {
    c.globalAlpha = 0.89
    c.font = '866 148px Fraunces'
    c.strokeStyle = '#984825'
    c.lineWidth = 5
    c.beginPath()
    c.arc(0, 0, 124, 0, TAU)
    c.stroke()
    c.beginPath()
    c.arc(0, 0, 143, 0, TAU)
    c.stroke()
    line(c, 'M0-184V184 M-295 0H295', '#8e4c283b', 2)
    c.beginPath()
    c.moveTo(0, 0)
    c.arc(0, 0, 142, -Math.PI / 2, TAU * loop(time / 0.8, 1) - Math.PI / 2)
    c.fillStyle = '#b06c392e'
    c.fill()
    text(c, '' + Math.max(1, 3 - Math.floor(time / 0.8)), 0, 13, 153, '#562636', 830, 'center', 'Fraunces')
  } else if (time < 8.2) {
    const v = clamp((time - 2.4) / 3.2)
    c.save()
    c.translate(-219 + 220 * smooth(v), -20 + Math.sin(time * 4) * 10)
    c.scale(2.22, 2.22)
    c.rotate(0.1 * Math.sin(time * 3))
    const actor = { ...s, loaded: 0, pickup: 0, swing: 0, vx: 0, vy: 0, thumb: 1, x: 1, roll: 0 }
    drawKnight(c, actor, 0, 0, time, reduce)
    c.restore()
    for (let i = 0; i < 12; i++) {
      const x = 278 - i * 49
      const y = 135 + Math.cos(i * 4 + time * 3) * 7
      const hasCoin = i < Math.min(12, coins)
      if (hasCoin) penny(c, x, y, 13, Math.cos(i + time * 3))
      else shine(c, x, y, 7, '#db862b')
    }
  } else {
    if (title.complete && title.naturalWidth) c.drawImage(title, -253, -136, 506, 242)
    text(c, 'A PENNY PICTURE', 0, 126, 23, '#7f4022', 975)
  }
  for (let i = 0; i < 12; i++) {
    const n = Math.floor(time * 12) * 140 + i
    oval(c, rnd(n) * 590 - 295, rnd(n + 10) * 370 - 185, 1.1, 1.5, '#5c231e4a')
  }
  c.restore()
}

export class Film {
  constructor() {
    this.images = {}
    this.next = 0
    this.reel = false
  }
  load(name) {
    if (this.images[name]) return
    const image = (this.images[name] = new Image())
    image.src = new URL('../art/' + name + (name === 'title' ? '.svg' : '.webp'), import.meta.url).href
  }
  prepare() {
    for (const k of ['film', 'thumb', 'wide', 'premiere', 'title']) this.load(k)
  }
  start(sound, guide) {
    this.next = 0
    this.reel = false
    guide.clear()
    sound.score('credits')
    sound.fx('ting', 0.52, 0.88)
  }
  update(time, sound, guide) {
    if (this.next < ending.length && time >= ending[this.next][0]) {
      guide.say(ending[this.next++][1], true)
    }
    if (time > 13.18 && !this.reel) {
      this.reel = true
      sound.fx('projector', 0.19, 0.79)
    }
  }
  scene(c, s, t, w, h, reduced, coins) {
    const two = t > 13.28
    const art = two ? this.images.premiere : this.images.wide
    const when = two ? t - 13.28 : t - 1
    const scale = Math.min(w / 1672, h / 941)
    const x = (w - 1672 * scale) * 0.5,
      y = (h - 941 * scale) * 0.5
    c.fillStyle = radial(c, w / 2, h / 2, w * 0.83, '#632535', '#230b1e', '#150817')
    c.fillRect(0, 0, w, h)
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    if (art?.naturalWidth) c.drawImage(art, 0, 0, 1672, 941)
    if (two) {
      onScreen(c, s, reduced ? 5.5 : when, reduced, coins + 1, this.images.title)
      if (!reduced) {
        for (const [x, y] of [
          [604, 735],
          [677, 747],
        ]) {
          c.save()
          c.translate(x, y)
          c.rotate(when * 3)
          for (let j = 0; j < 5; j++) {
            c.rotate(TAU / 5)
            oval(c, 14, 0, 4.4, 3.8, '#ffb147ae')
          }
          c.restore()
        }
        glow(c, 615, 778, 87 + 8 * Math.sin(when * 14), '#fffde683')
      }
    } else if (!reduced) {
      const r = Math.sin(when * 2) + 1
      shine(c, 1066, 259, r * 27, ivory, 0.2)
      shine(c, 1104, 104, r * 8, ivory, 0.25)
    }
    c.restore()
    if (!reduced) sparks(c, w, h, t, 47)
    if (y > 80) {
      text(
        c,
        two ? 'THE FIRST OUTDOOR SHOW' : 'A LITTLE WIDER',
        w / 2,
        y * 0.63,
        Math.min(w / 24, 17),
        '#ffdda0',
        900
      )
      shine(c, w / 2, h - y * 0.6, 9, gold)
    }
    if (!reduced) {
      c.globalAlpha = clamp(1 - when * 2.7)
      c.fillStyle = '#250819'
      c.fillRect(0, 0, w, h)
      c.globalAlpha = 1
    }
  }
  xray(c, s, t, w, h, reduced, deaths) {
    const art = s.thumb ? this.images.thumb : this.images.film
    const k = Math.min(w / 1672, h / 941)
    c.save()
    c.fillStyle = '#031821'
    c.fillRect(0, 0, w, h)
    const age = Math.max(0, t - 0.12)
    const y = h * 0.47 - k * 470.5
    c.translate(w / 2, h * 0.47)
    if (!reduced) c.rotate(-0.013 * Math.exp(-age * 4) * Math.sin(age * 28))
    c.scale(k, k)
    if (art?.naturalWidth) c.drawImage(art, -836, -470.5, 1672, 941)
    else text(c, 'FLAT!', 0, 0, 192, '#cafbfa', 900, 'center', 'Fraunces')
    c.fillStyle = linear(
      c,
      0,
      -470,
      0,
      470,
      '#0b2c44a6',
      [0.24, '#03324e00'],
      [0.61, '#00293d00'],
      '#02151fef'
    )
    c.fillRect(-836, -471, 1672, 944)
    c.fillStyle = '#001c2e14'
    for (let i = -470; i < 470; i += 5) c.fillRect(-836, i, 1672, 1.5)
    if (!reduced) {
      const scan = loop(age * 1000, 1240) - 520
      c.fillStyle = linear(c, 0, scan - 28, 0, scan, '#9ce9ff00', '#93efff3e')
      c.fillRect(-836, scan - 28, 1672, 30)
    }
    line(c, 'M-798 -357V-425H-730 M730-425H798V-357 M798 348V416H730 M-730 416H-798V348', '#d4ffffa6', 3)
    const scanId = String(deaths).padStart(3, '0')
    box(c, -757, -391, 224, 52, 4, '#092530cd')
    text(c, 'BITEWING  ' + scanId, -645, -363, 23, '#bffcfb', 940)
    c.restore()
    if (y > 60) {
      text(
        c,
        'House call over',
        w / 2,
        y * 0.65,
        Math.min(w / 10, 42),
        '#d5fff8',
        900,
        'center',
        'Fraunces'
      )
    }
    if (!reduced && t < 0.34) {
      c.save()
      c.globalAlpha = 0.35 * clamp((0.34 - t) / 0.18)
      c.fillStyle = '#adfff8'
      c.fillRect(0, 0, w, h)
      c.restore()
    }
  }
}
