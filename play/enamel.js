import {
  ink,
  ivory,
  mint,
  shape,
  line,
  oval,
  radial,
  linear,
  glow,
  shine,
  paper,
  paperDust,
  grainOver,
  rnd,
  clamp,
  loop,
} from './paint.js'

// Crown faces follow the actual Blood profile all the way to the radius.
// Teeth are painted once, in local outward coordinates. Lip and specular
// lighting are separate moving layers so the reflections travel with Sir Clove.
function crownPath(t) {
  const p = new Path2D()
  const w = t.right - t.left
  const a = t.profile[0]
  const b = t.profile[w]
  p.moveTo(-3, a + 19)
  p.quadraticCurveTo(-2, a + 4, 0, a)
  for (let i = 1; i <= w; ++i) p.lineTo(i, t.profile[i])
  p.bezierCurveTo(w + 9, b + 24, w + 6, b + 99, w - 11, b + 141)
  p.bezierCurveTo(w * 0.74, b + 167, w * 0.34, a + 164, 8, a + 133)
  p.quadraticCurveTo(-8, a + 83, -3, a + 19)
  p.closePath()
  return p
}

function nacre(c, t, w, med, hash) {
  const pale = t.finish === 1
  const shade = radial(
    c,
    w * 0.6,
    med + 25,
    Math.max(w * 0.74, 172),
    pale ? '#fffbd3' : '#fff5be',
    pale ? '#f8d99f' : '#ffd68d',
    '#e6ad70',
    '#be7758',
    '#9b4f43'
  )
  c.fillStyle = shade
  c.fillRect(-20, -140, w + 40, 446)
  c.fillStyle = linear(
    c,
    0,
    med - 25,
    0,
    med + 160,
    '#ffefaa85',
    '#ffdd9200',
    '#e5935a32',
    '#9e434d96',
    '#661d3b'
  )
  c.fillRect(-20, -140, w + 40, 446)
  // Enamel translucency, shallow plane changes and a reflected gum line.
  const l = w * (0.08 + 0.065 * rnd(hash))
  const r = w - l
  c.save()
  c.translate(0, med)
  shape(
    c,
    `M${l} -22 Q${l * 0.45} 11 ${l * 0.63} 48 Q${l * 0.98} 93 ${l * 2.7} 135 L -24 156 L -21 -22Z`,
    '#ad534532'
  )
  shape(
    c,
    `M${w * 0.29} -27 C${w * 0.19} 9 ${w * 0.24} 28 ${w * 0.32} 29 C${w * 0.56} 28 ${r} 42 ${w + 6} -10 L${w + 6} -26Z`,
    '#ffffcb43'
  )
  shape(
    c,
    `M${r} -25 Q${w + 2} 15 ${r} 73 Q${r - 13} 120 ${w * 0.48} 148 L${w + 20} 144 L${w + 13} -27Z`,
    '#a4443240'
  )
  shape(
    c,
    `M-1 50 Q${l * 0.2} 69 ${l * 0.68} 91 Q${w * 0.42} 144 ${w + 1} 77 L${w + 4} 185 H-13Z`,
    '#933b4231'
  )
  // Gouache flecks and subsurface speckle.
  paperDust(c, 1, 0, w, 131, hash, Math.round(w * 1.35))
  c.restore()
}

function metal(c, t, w, med, silver) {
  const colors = silver
    ? ['#553544', '#907d77', '#dbdbbe', '#73a9b2', '#fffbdc', '#b0b6a1', '#926a67', '#725062']
    : ['#8e3935', '#e38426', '#ffed83', '#ffb01f', '#f9901c', '#ffcd42', '#ffa620', '#8e3a28']
  c.fillStyle = linear(c, -4, med + 10, w + 3, med + 56, ...colors)
  c.fillRect(-10, -120, w + 25, 396)
  c.save()
  c.translate(0, med)
  c.scale(w / 200, 1)
  shape(
    c,
    'M-19 65 Q45 9 114 28 Q169 47 217 -16 L217 118 Q154 136 108 99 Q49 81 -16 127Z',
    silver ? '#48395963' : '#a5442969'
  )
  shape(c, 'M7 -29 L76 -27 L15 135 L-9 135Z', '#ffffbb68')
  shape(c, 'M91 -14 L114 -33 L57 130 L20 146Z', '#fff7a24d')
  shape(c, 'M163 -30 H210 L154 90 L126 112Z', '#ffffb249')
  shape(c, 'M93 89 Q132 57 156 69 Q180 81 216 53 L229 131 L83 134Z', silver ? '#3c466e53' : '#b13d126c')
  shape(
    c,
    'M-10 55 Q13 99 38 107 Q92 110 188 66 L234 146 L-11 163Z',
    linear(c, 0, 69, 0, 150, '#7c261d00', '#873133ad')
  )
  line(c, 'M14 27 Q45 13 74 15 M141 44 Q162 36 170 26 M186 93 L171 104', '#fff3b3b3', 2.4)
  c.restore()
  paperDust(c, 1, med, w, 130, w + t.row, Math.floor(w * 0.8))
}

function rim(c, t, w, gold) {
  // A narrow bevel that stays aligned with the simulation.
  const edge = new Path2D()
  edge.moveTo(-3, t.profile[0] + 30)
  edge.quadraticCurveTo(-1, t.profile[0] + 3, 0, t.profile[0])
  for (let i = 1; i <= w; ++i) edge.lineTo(i, t.profile[i])
  edge.quadraticCurveTo(w + 5, t.profile[w] + 13, w + 6, t.profile[w] + 43)
  line(c, edge, gold ? '#cd6c194d' : '#ffba6057', 16)
  line(c, edge, gold ? '#fff5aa' : '#fffaccd1', 6)
  line(c, edge, '#fffde68c', 2.6)
}

function highlights(c, t, w, med, hash) {
  const x = w * (0.6 + 0.23 * rnd(hash + 18))
  const y = t.profile[Math.round(x)] + 14 + rnd(hash + 6) * 15
  c.save()
  c.translate(x, y)
  c.rotate(-0.18 - rnd(hash) * 0.78)
  c.scale(Math.min(w / 154, 1.1), 0.8 + rnd(hash + 38) * 0.43)
  shape(c, 'M-11 9 C-18 2 -9 -11 1 -12 Q8 -12 8 -6 C8 -2 2 -2 0 4 Q-5 14 -11 9Z', '#fffbd4d9')
  oval(c, 11, -8, 3.8, 2.7, '#fffcd9f5')
  oval(c, -15, 15, 2.1, 2.7, '#fffecccf')
  oval(c, 19, -11, 2, 1.1, '#ffffe4')
  c.restore()
  const x2 = w * (0.16 + rnd(hash + 8) * 0.21)
  const y2 = t.profile[Math.floor(x2)] + 9
  oval(c, x2, y2, Math.min(w * 0.083, 21), 2.1, '#fff7cbae', null, 1, t.rise / w)
  oval(c, x2 + w * 0.11, y2 + 0.8, 1.8, 1.2, '#fff6c6c7')
  if (t.finish === 4) {
    // A film of butter. Rounded scallops on both ends rather than a
    // generic warning stripe. Always visible, even before the return.
    const p = new Path2D()
    const l = w * 0.15
    const r = w * 0.85
    for (let i = Math.floor(l); i < r; ++i) p.lineTo(i, t.profile[i] + 1)
    for (let i = Math.floor(r); i >= l; --i) {
      p.lineTo(i, t.profile[i] + 6 + 3 * Math.sin(i * 0.14) + 16 * Math.exp(-(((i - w * 0.39) / 9) ** 2)))
    }
    p.closePath()
    shape(c, p, '#ee9f2674', '#b264294d', 1.3)
    oval(c, w * 0.39, t.profile[Math.round(w * 0.39)] + 15, 2, 4, '#fff4a3d6')
  }
}

function buildCrown(t, resolution) {
  const w = t.right - t.left
  const hash = t.index * 37 + t.row * 12
  const med = t.depth + t.rise / 2
  const y0 = Math.min(t.depth, t.depth + t.rise) - 10
  const h = 201 + Math.abs(t.rise)
  const art = paper((w + 32) * resolution, h * resolution)
  const c = art.getContext('2d')
  c.scale(resolution, resolution)
  c.translate(16, -y0)
  c.lineCap = c.lineJoin = 'round'
  const p = crownPath(t)
  shape(c, p, '#f8b068', ink, 4)
  c.save()
  c.clip(p)
  if (t.finish === 2 || t.finish === 3) metal(c, t, w, med, t.finish === 3)
  else nacre(c, t, w, med, hash)
  rim(c, t, w, t.finish === 2)
  highlights(c, t, w, med, hash)
  grainOver(c, [-12, y0, w + 24, h], 0.34)
  c.restore()
  line(c, p, '#561e2e', 2.3)
  if (t.finish === 2 || t.finish === 3) {
    c.save()
    c.clip(p)
    c.translate(0, med)
    c.scale(w / 200, 1)
    line(c, 'M-5 97 Q76 134 207 85', '#62202d', 9)
    line(c, 'M-5 97 Q76 134 207 85', '#c37b32', 5.5)
    line(c, 'M-5 95 Q76 132 207 83', '#ffea82', 2.5)
    c.restore()
  }
  if (t.inset > t.left) {
    c.save()
    c.translate(t.inset - t.left, t.profile[t.inset - t.left])
    // Concave silver filling with a bright mint chevron set into the face.
    shape(
      c,
      'M-21 -7 L0 0 21 -7 Q23 4 15 11 Q0 20 -15 11 Q-23 5 -21 -7Z',
      linear(c, 0, 0, 0, 15, '#578b8c', '#22555e', '#302135'),
      '#46213a',
      2
    )
    line(c, 'M-20 -6 L0 1 20 -6', '#ffe9ac', 2)
    line(c, 'M-14 -1 L0 6 14 -1', mint, 3.3)
    line(c, 'M-11 11 Q0 17 11 11', '#fff6bb', 1.3)
    c.restore()
  }
  return { art, y0, h, width: w + 32 }
}

function buildGum(scale, top) {
  const tile = paper(696 * scale, 350 * scale)
  const c = tile.getContext('2d')
  c.scale(scale, scale)
  c.translate(28, 0)
  c.lineCap = c.lineJoin = 'round'
  const outline =
    'M-24 68 C32 38 68 77 120 49 S207 80 267 55 S358 36 411 63 S531 33 578 52 C609 61 618 77 664 56 L664 212 H-24Z'
  const p = shape(
    c,
    outline,
    linear(c, 0, 38, 0, 171, '#f0825d', '#be4444', '#881f35', '#511529', '#2c1022'),
    '#651d34',
    3
  )
  c.save()
  c.clip(p)
  line(c, outline, '#ffaf6e59', 13)
  line(c, outline, '#ffb07099', 5)
  shape(
    c,
    'M-20 147 C19 46 110 92 153 65 S208 112 231 106 Q334 62 385 92 T541 81 Q618 125 670 106 V230 H-20Z',
    '#6a1e305c'
  )
  line(
    c,
    'M10 68 Q48 60 74 66 M120 57 Q150 39 181 58 M296 56 Q336 39 367 60 M427 73 Q450 83 496 66 M552 51 Q573 54 600 69',
    '#ffb37587',
    3
  )
  paperDust(c, -15, 50, 673, 104, top ? 989 : 701, 550)
  grainOver(c, [-15, 28, 674, 158], 0.55)
  c.restore()
  // Interlocking, bevelled teal scales beyond the gums.
  for (let j = 6; j >= 0; --j) {
    const y = 120 + j * 31
    for (let i = -2; i < 12; ++i) {
      const x = i * 66 + (j % 2) * 33
      c.save()
      c.translate(x, y + Math.sin((i + 2 * j) * 1.9) * 7)
      c.rotate(0.13 + 0.18 * rnd(i + j))
      const light = j < 2
      shape(
        c,
        'M-48 41 Q-23 -19 10 -11 Q26 -9 48 32 Q4 56 -48 41Z',
        linear(
          c,
          0,
          -13,
          0,
          44,
          light ? '#765049' : '#413040',
          light ? '#375556' : '#25404b',
          '#182435',
          '#130d20'
        ),
        '#261025',
        2
      )
      shape(c, 'M-39 30 Q-21 -9 2 -8 Q-16 0 -27 28Z', light ? '#bd805144' : '#6db5ac21')
      line(c, 'M-27 8 Q-10 -13 8 -8', light ? '#ffbc6786' : '#a96d503c', 2.5)
      paperDust(c, -25, -1, 48, 30, i * 131 + j, 14)
      c.restore()
    }
  }
  return tile
}

function bead(c, x, y, r) {
  oval(
    c,
    x,
    y,
    r * 0.86,
    r,
    radial(c, x - r * 0.2, y - r * 0.3, r * 1.31, '#f99d6334', '#f0925166', '#ffb96aab', '#fbe394'),
    '#fdce8a95',
    0.72
  )
  oval(c, x - r * 0.21, y - r * 0.36, r * 0.28, r * 0.28, '#fff5c3')
  oval(c, x + r * 0.23, y + r * 0.59, r * 0.24, r * 0.09, '#ffe8a9', null, 0, -0.37)
}

function dew(c, t, time, air) {
  const seed = 21 + t.index * 12
  const w = t.right - t.left
  const px = Math.round(w * (0.19 + 0.57 * rnd(seed)))
  const x = t.left + px
  const y = -t.profile[px]
  const p = loop(time * 0.13 + rnd(seed + 7), 1)
  const depth = (9 + 47 * rnd(seed + 5)) * Math.min(1, p * 1.3) + air * 6
  const dx = (2 + air * 4) * Math.sin(time * 1.75 + t.index)
  const length = p > 0.86 ? depth * (1 - (p - 0.86) / 0.14) ** 2 : depth
  const d = new Path2D()
  d.moveTo(x - 14, y - 3)
  d.quadraticCurveTo(x - 1 + dx, y + 4, x + dx, y + length)
  d.quadraticCurveTo(x + dx, y + 5, x + 15, y - 3)
  shape(c, d, '#ffa04f3b', '#edb57880', 0.7)
  if (p < 0.86) bead(c, x + dx, y + length, 1.6 + p * 4.8)
  else {
    const fy = ((p - 0.86) / 0.14) ** 2 * 310
    c.save()
    c.globalAlpha = clamp((230 - fy) / 60)
    bead(c, x + dx, y + depth + fy, 4.9)
    c.restore()
  }
}

export class Enamel {
  constructor(course) {
    this.course = course
    this.cache = new Map()
    this.gums = []
  }
  resolution(scale) {
    const next = scale > 2.25 ? 2.5 : scale > 1.5 ? 1.8 : 1.35
    if (next !== this.scale) {
      this.cache.clear()
      this.scale = next
      this.gums = []
    }
  }
  draw(c, s, left, right, time, opening, reduce) {
    const scale = this.scale
    for (const row of [-1, 1]) {
      c.save()
      c.translate(0, opening * row)
      c.scale(1, row)
      // Deep red sockets are visibly recessed at the missing tooth.
      c.fillStyle = linear(c, 0, 45, 0, 205, '#7a182500', '#7a1825', '#551128', '#281025')
      c.fillRect(Math.max(-209, left), 42, right - Math.max(-209, left) + 16, Math.max(300, 2200 - opening))
      const key = row === -1 ? 0 : 1
      const gum = (this.gums[key] ??= buildGum(Math.min(scale, 1.5), key))
      const visible = this.course.filter(t => t.row === row && t.left < right + 28 && t.right > left - 28)
      for (const t of visible) {
        let record = this.cache.get(t)
        if (!record) {
          record = buildCrown(t, scale)
          this.cache.set(t, record)
        }
        c.drawImage(record.art, t.left - 16, record.y0, record.width, record.h)
        const w = t.right - t.left
        if (t.finish === 2 || t.finish === 3) {
          const spot = Math.round(
            clamp(
              0.46 + 0.33 * Math.sin(time * 0.73 + t.index * 2.8) + (s.x - t.left) * 0.00037,
              0.1,
              0.9
            ) * w
          )
          const x = t.left + spot,
            y = t.profile[spot] + 21
          glow(c, x, y, 52, '#ffdf636f')
          shine(c, x, y, 7 + 7 * Math.cos(time * 3.1 + t.index), ivory, 0.25)
        }
        if (t.inset > t.left) {
          const y = t.profile[t.inset - t.left]
          glow(c, t.inset, y, 22, '#6fffe34f')
          shine(c, t.inset + 13, y + 1, 3 + 3 * Math.sin(time * 2.6 + t.index), '#bffff0')
        }
      }
      for (const t of this.cache.keys()) {
        if (t.right < left - 265 || t.left > right + 265) this.cache.delete(t)
      }
      // Offset each repeat at different depths and crop inside the bleed.
      const base = key ? 104 : -113
      c.fillStyle = '#2b0d20'
      c.fillRect(left - 4, 239, right - left + 8, 3000)
      for (let i = Math.floor((left - base) / 640); i <= Math.ceil((right - base) / 640); ++i) {
        c.save()
        c.translate(base + i * 640 - 5 + (i % 2 ? 640 : 0), 32)
        if (i % 2) c.scale(-1, 1)
        c.drawImage(gum, (24 * gum.width) / 696, 0, (641 * gum.width) / 696, gum.height, 0, 0, 641, 350)
        c.restore()
      }
      if (row < 0 && !reduce && opening > 68) {
        c.scale(1, -1)
        for (const t of visible) if (t.index % 3 !== 1 && t.right - t.left > 111) dew(c, t, time, s.air)
      }
      c.restore()
    }
  }
}
