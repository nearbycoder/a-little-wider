// Small drawing vocabulary shared by the enamel, characters and film effects.
export const TAU = Math.PI * 2
export const ink = '#2b1020'
export const ivory = '#fff0bf'
export const gold = '#ffc662'
export const cherry = '#ff593c'
export const mint = '#79e5cf'
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = t => ((t = clamp(t)), t * t * (3 - 2 * t))
export const frac = x => x - Math.floor(x)
export const rnd = i => frac(Math.sin(i * 28.345 + 0.371) * 9361.187)
export const loop = (x, len) => x - Math.floor(x / len) * len
export function paper(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w)
  canvas.height = Math.ceil(h)
  return canvas
}
const paths = new Map()
export function trace(d) {
  if (typeof d !== 'string') return d
  let p = paths.get(d)
  if (!p) {
    p = new Path2D(d)
    if (paths.size < 1200) paths.set(d, p)
  }
  return p
}
export function shape(c, d, fill, stroke = null, w = 1) {
  const p = trace(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (stroke && w) {
    c.strokeStyle = stroke
    c.lineWidth = w
    c.stroke(p)
  }
  return p
}
export function line(c, path, stroke, w = 1) {
  return shape(c, path, null, stroke, w)
}
export function oval(c, x, y, rx, ry, fill, stroke = null, weight = 1, tilt = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, tilt, 0, TAU)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = weight
    c.stroke()
  }
}
export function box(c, x, y, w, h, r, fill, stroke, weight = 1) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = weight
    c.stroke()
  }
}
function stops(gradient, list) {
  list.forEach((item, i) =>
    typeof item === 'string'
      ? gradient.addColorStop(i / (list.length - 1), item)
      : gradient.addColorStop(...item)
  )
  return gradient
}
export function linear(c, x1, y1, x2, y2, ...colors) {
  return stops(c.createLinearGradient(x1, y1, x2, y2), colors)
}
export function radial(c, x, y, r, ...colors) {
  return stops(c.createRadialGradient(x, y, 0, x, y, r), colors)
}
export function shine(c, x, y, r, color = '#fff7c7', tilt = 0, long = 1.38) {
  if (r < 0.06) return
  c.save()
  c.translate(x, y)
  c.rotate(tilt)
  c.scale(r, r * long)
  shape(c, 'M0-1 Q.06-.08 1 0 Q.07.07 0 1 Q-.08.06-1 0 Q-.06-.05 0-1', color)
  c.restore()
}
export function glow(c, x, y, size, color) {
  const g = radial(c, x, y, size, color, color.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - size, y - size, size * 2, size * 2)
}
export function brass(c, x, w) {
  return linear(c, x, 0, x + w, 0, '#813836', '#ffae40', '#fff39b', '#df7931', '#994033', '#ffd573')
}
export function bolt(c, x, y, r) {
  oval(c, x, y, r, r, '#a85530', ink, Math.min(r, 1.1))
  oval(c, x - 0.14 * r, y - 0.24 * r, 0.84 * r, 0.73 * r, '#fac060')
  oval(c, x - 0.27 * r, y - 0.51 * r, 0.47 * r, 0.27 * r, '#fff4b6')
}
export function text(c, s, x, y, px, color, weight = 900, align = 'center', face = 'Nunito') {
  c.fillStyle = color
  c.font = weight + ' ' + px + 'px ' + face + ', sans-serif'
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(s, x, y)
}
export function rope(c, ax, ay, bx, by, sag, radius = 2.5, shade = false) {
  const d = new Path2D()
  d.moveTo(ax, ay)
  d.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag, bx, by)
  line(c, d, ink, radius * 2 + 2.7)
  line(c, d, shade ? '#9f5c39' : '#c4783a', radius * 2)
  c.setLineDash([radius * 1.1, radius * 0.72])
  line(c, d, shade ? '#e59745' : '#ffe095', radius * 1.08)
  c.setLineDash([])
}
// Fine ink grain is an opaque screen-space overlay. Bake it once at native
// scale. No readback or full-frame CPU filters on the animation path.
let grain
export function grainTile() {
  if (grain) return grain
  grain = paper(241, 241)
  const c = grain.getContext('2d')
  const frame = c.createImageData(grain.width, grain.height)
  const rgb = frame.data
  for (let i = 0; i < rgb.length; i += 4) {
    const v = 64 + 128 * rnd(i)
    rgb[i] = v
    rgb[i + 1] = v
    rgb[i + 2] = v
    rgb[i + 3] = 255
  }
  c.putImageData(frame, 0, 0)
  return grain
}
export function grainOver(c, rect, alpha) {
  c.save()
  c.globalCompositeOperation = 'overlay'
  c.globalAlpha = alpha
  c.fillStyle = c.createPattern(grainTile(), 'repeat')
  c.fillRect(...rect)
  c.restore()
}
export function paperDust(c, x, y, w, h, seed, count = 45) {
  for (let i = 0; i < count; i++) {
    const r = seed * 31 + i * 12
    const px = x + rnd(r) * w
    const py = y + rnd(r + 1) * h
    oval(
      c,
      px,
      py,
      0.25 + rnd(r + 2) ** 3 * 2,
      0.32 + rnd(r + 3) * 0.45,
      i % 3 ? '#50132a17' : '#ffefac4a',
      null,
      0,
      rnd(r + 4) - 0.55
    )
  }
}
