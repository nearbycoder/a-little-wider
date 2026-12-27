import { drag, trip, route, home } from '../play/walk.js'
export { drag, trip, route, home }

// Skip the peg on both legs. Give the chair a steady horizontal pull on
// the rising breath. Release red first when its pad finds the far groove.
// The second flight is much less forgiving with popcorn in the basket.
function* strides(s, direction, targets) {
  for (const target of targets) {
    const which = s.a.x < s.b.x === direction > 0 ? 'a' : 'b'
    yield* drag(s, which, target, 66, 32)
  }
}
function* leap(s, direction, landing, next) {
  for (let i = 0; i < 720 && (s.phase < 0.25 || s.phase > 0.33); i++) yield [0]
  for (let i = 0; i < 140; i++) {
    yield [3, direction * 3, 0, direction * 3, 0]
    if (s.a.grade === 2 && (s.a.x - landing) * direction > 0) break
  }
  yield [2]
  yield* drag(s, 'b', next, 53, 20)
}
export function* express(s) {
  yield* strides(s, 1, [423, 603, 787, 948, 1135, 1332, 1509, 1694, 1834])
  yield* leap(s, 1, 2120, 2328)
  yield* strides(s, 1, route.slice(15))
  yield* strides(s, -1, [...home.slice(0, 8), 2508, 2328, 2170])
  yield* leap(s, -1, 1860, 1704)
  yield* strides(s, -1, home.slice(15))
}

// The risky last step. Let a foot curl, then pick up the other prop.
export function* curtain(s) {
  for (const input of trip(s)) {
    yield input
    if (s.places === 53) break
  }
  for (let i = 0; i < 1200 && !s.slips; i++) yield [0]
  for (let i = 0; i < 240 && !s.end; i++) yield [s.a.mode === 2 ? 2 : 1]
}

// A mistimed launch at the bridge. Continue pulling both until the bite.
export function* blunder(s) {
  for (const f of trip(s)) {
    yield f
    if (s.places === 12) break
  }
  for (let i = 0; i < 36; i++) yield [0]
  for (let i = 0; i < 300 && !s.end; i++) yield [3, 1.08, 0, 1.08, 0]
}
