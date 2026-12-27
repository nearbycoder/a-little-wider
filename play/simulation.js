import { Game, Tooth } from './layout.js'

// Own a single Blood state inside WebAssembly. Views are taken only after
// allocation. There are no allocations during play. No JS physics fallback.
export function simulation(instance) {
  const e = instance.exports
  e.__wasm_call_ctors?.()
  const size = e.aw_size()
  if (size !== Game.length * 8) throw Error('Reload to update the game data.')
  const ptr = e.blood_alloc(size, 16) >>> 0
  const tooth = e.blood_alloc(Tooth.length * 8, 16) >>> 0
  if (!ptr || !tooth) throw Error('Not enough space for the dental chair.')
  const state = new Float64Array(e.memory.buffer, ptr, Game.length)
  const fields = new Float64Array(e.memory.buffer, tooth, Tooth.length)
  const s = { a: {}, b: {} }
  const columns = Game.map(field => {
    const keys = field.split('.')
    return [keys.length === 1 ? s : s[keys[0]], keys.at(-1)]
  })
  function read() {
    for (let i = 0; i < columns.length; ++i) {
      const c = columns[i]
      c[0][c[1]] = state[i]
    }
    return s
  }
  const course = [-1, 1].flatMap(row =>
    Array.from({ length: e.aw_count(row) }, (_, index) => {
      e.aw_tooth(row, index, tooth)
      const t = Object.fromEntries(Tooth.map((k, i) => [k, fields[i]]))
      // Cache the simulated face profile at every world pixel for the painter.
      const profile = Array.from({ length: t.right - t.left + 1 }, (_, i) => e.aw_face(tooth, t.left + i))
      return { row, index, ...t, profile }
    })
  )
  function reset() {
    e.aw_init(ptr)
    return read()
  }
  function tick(buttons = 0, dxA = 0, leanA = 0, dxB = 0, leanB = 0) {
    e.aw_step(ptr, buttons, dxA, leanA, dxB, leanB)
    return read()
  }
  function serialize() {
    return Array.from(state)
  }
  function resume(frame) {
    if (
      !Array.isArray(frame) ||
      frame.length !== state.length ||
      !frame.every(v => Number.isFinite(v) && Math.abs(v) < 1e8)
    )
      return false
    state.set(frame)
    read()
    const ok =
      [s.a, s.b].every(
        p =>
          [0, 1, 2].includes(p.mode) &&
          p.x > -800 &&
          p.x < 5000 &&
          Math.abs(p.lean) < 500 &&
          p.extension >= 0 &&
          p.extension < 2
      ) &&
      s.end === 0 &&
      s.started === 1 &&
      [0, 1].includes(s.loaded) &&
      s.time > 0 &&
      s.x >= -80 &&
      s.x < 4180 &&
      s.bite >= 0 &&
      s.bite < 1 &&
      s.phase >= 0 &&
      s.phase < 1 &&
      s.air >= 0 &&
      s.air <= 1 &&
      s.clock >= 0 &&
      s.clock <= s.time &&
      s.supports === Number(s.a.mode === 0) + Number(s.b.mode === 0) &&
      Number.isInteger(s.section) &&
      s.section >= 0 &&
      s.section <= 4 &&
      s.reach > 0 &&
      s.reach <= 210 &&
      s.jaw >= 0 &&
      s.jaw < 155 &&
      s.y >= -52 &&
      s.y <= 63 &&
      Math.abs(s.roll) <= 0.65 &&
      s.progress >= 0 &&
      s.progress <= s.best &&
      s.best <= 1
    if (!ok) reset()
    return ok
  }
  reset()
  return { s, course, reset, tick, serialize, resume }
}

export async function boot() {
  const response = await fetch(new URL('./wider.wasm', import.meta.url))
  if (!response.ok) throw Error('The house call could not be loaded.')
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer())
  return simulation(instance)
}
