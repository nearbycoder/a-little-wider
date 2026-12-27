// Vary human-scale timing and aim around the ordinary route. This measures
// sensitivity to input errors on a known path, not real player win rates.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { simulation } from '../play/simulation.js'
import { route, home, drag } from '../play/walk.js'

const wasm = new WebAssembly.Module(readFileSync(new URL('../play/wider.wasm', import.meta.url)))
function sample(margin, trials) {
  const game = simulation(new WebAssembly.Instance(wasm))
  const counts = { wins: 0, losses: 0, rescues: 0, steady: 0, slips: 0 }
  for (let i = 0; i < trials; i++) {
    // Each pair of runs gets the same breath and travel times even if a
    // mistake cut the previous House Call short.
    let seed = (i + 1) * 173
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
    const hold = ticks => {
      for (let j = 0; j < ticks; j++) game.tick()
    }
    const s = game.reset()
    hold(Math.floor(random() * 6 * 120))
    for (const stops of [route, home]) {
      for (const stop of stops) {
        const pad = s.a.x < s.b.x === (stops === route) ? 'a' : 'b'
        const target = stop + (random() * 2 - 1) * margin
        const duration = 45 + Math.round(random() * 112)
        const rest = 26 + Math.round(random() * 84)
        const tilt = (random() * 2 - 1) * margin
        for (const input of drag(s, pad, target, duration, rest, tilt)) game.tick(...input)
        assert(game.serialize().every(Number.isFinite))
        assert(s.bite >= 0 && s.bite <= 1)
        assert(s.supports === Number(s.a.mode === 0) + Number(s.b.mode === 0))
        if (s.end) break
      }
      if (s.end || !s.loaded) break
    }
    hold(72)
    if (s.end === 1) counts.losses++
    if (s.end === 2) {
      counts.wins++
      if (!s.tucks) counts.steady++
    }
    counts.rescues += s.rescues
    counts.slips += s.slips
  }
  return counts
}

test('different breath phases and real-time grips leave room for both error and recovery', t => {
  const trials = 24
  const small = sample(5, trials)
  const wide = sample(18, trials)
  t.diagnostic(JSON.stringify({ trials, small, wide }))
  assert(small.steady > 0)
  assert(wide.losses > 0 && wide.wins > 0 && wide.rescues > 0)
  assert(small.slips < wide.slips && small.wins > wide.wins)
})
