import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Resolution } from '../play/resolution.js'

test('an occasional dropped frame preserves detail on a high-density phone', () => {
  const r = new Resolution()
  const density = () => r.ratio(390, 844, 3)
  assert.equal(density(), 2.25)
  for (let n = 0; n < 1100; n++) r.sample(n % 50 === 0 ? 0.088 : 1 / 60, 390 * 844 * density() ** 2)
  assert.equal(density(), 2.25)
})

test('a slow 1x monitor can recover responsiveness, then gradually restore detail', () => {
  const r = new Resolution()
  const density = () => r.ratio(1920, 1080, 1)
  function run(fps, frames) {
    for (let n = 0; n < frames; n++) r.sample(1 / fps, 1920 * 1080 * density() ** 2)
  }
  assert.equal(density(), 1)
  run(15, 55)
  assert(density() < 0.8 && density() > 0.55)
  const low = density()
  run(60, 120)
  assert.equal(density(), low)
  run(60, 3000)
  assert.equal(density(), 1)
})
