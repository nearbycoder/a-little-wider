// A reproducible performance. Every movement below is a stream of ordinary
// button levels and relative hand travel. No state injection or teleports.
export const route = [
  354, 502, 617, 768, 948, 1135, 1180, 1332, 1482, 1589, 1710, 1834, 2004, 2170, 2328, 2489, 2580, 2684,
  2852, 2978, 3170, 3342, 3504, 3666, 3842, 3993, 4137,
]
export const home = [
  3842, 3666, 3504, 3342, 3170, 2996, 2852, 2684, 2508, 2440, 2328, 2170, 2004, 1834, 1704, 1589, 1480,
  1332, 1172, 1125, 948, 790, 620, 465, 305, 162, 61, -55,
]
export function* drag(s, pad, target, frames = 86, rest = 40, lean = 0) {
  const start = s[pad].x
  const span = target - start
  for (let i = 1; i <= frames; i++) {
    const t = i / frames
    const delta = start + span * (t * t * (3 - 2 * t)) - s[pad].x
    const angle = t * lean
    yield pad === 'a' ? [1, delta, angle, 0, 0] : [2, 0, 0, delta, angle]
  }
  for (let i = 0; i < rest; i++) yield [0, 0, 0, 0, 0]
}
export function* trip(s, frames = 86, rest = 40) {
  for (const stops of [route, home]) {
    for (const target of stops) {
      const pad = s.a.x < s.b.x === (stops === route) ? 'a' : 'b'
      yield* drag(s, pad, target, frames, rest)
      if (s.end) return
    }
  }
}

// Hold the same prop, in the same place, on the same part of a breath.
// The return follows a full house call right back to the second incisor.
export function performanceOnIncisor(model, loaded) {
  const s = model.reset()
  if (loaded) {
    for (const input of trip(s)) {
      model.tick(...input)
      if (s.places === 53) break
    }
    for (const [which, x] of [
      ['a', 68],
      ['b', 230],
    ]) {
      for (const f of drag(s, which, x, 62, 30)) model.tick(...f)
    }
  }
  for (let i = 0; i < 900 && (s.phase < 0.58 || s.phase > 0.59); i++) model.tick()
  if (s.a.x !== 68 || s.b.x !== 230 || s.loaded !== +loaded || s.end)
    throw Error('Could not set up the demonstration')
  const frames = []
  do {
    frames.push({ ...s, a: { ...s.a }, b: { ...s.b } })
    model.tick(1)
  } while (!s.slips && frames.length < 294)
  frames.push({ ...s, a: { ...s.a }, b: { ...s.b } })
  return frames
}
