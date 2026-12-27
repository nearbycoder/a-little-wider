import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { simulation } from '../play/simulation.js'
import { Game, EXIT, KERNEL, PLANTED, HELD } from '../play/layout.js'
import { trip, express, curtain, drag } from './trip.mjs'
import { Book } from '../play/storage.js'
import { Guide } from '../play/sound.js'
import { lines } from '../play/lines.js'

Object.defineProperty(globalThis, 'localStorage', {
  get() {
    throw Error('storage disabled')
  },
})
const wasm = new WebAssembly.Module(readFileSync(new URL('../play/wider.wasm', import.meta.url)))
const make = () => simulation(new WebAssembly.Instance(wasm))
const advance = (game, steps) => {
  for (const f of steps) game.tick(...f)
  return game.s
}

test('shipping Wasm owns all dynamics and all tooth profiles', () => {
  assert.deepEqual(WebAssembly.Module.imports(wasm), [])
  const e = new WebAssembly.Instance(wasm).exports
  assert.equal(e.aw_size(), Game.length * 8)
  for (const k of ['aw_step', 'aw_init', 'aw_tooth', 'aw_face', 'aw_count'])
    assert.equal(typeof e[k], 'function')
  const { course } = make()
  assert.equal(course.length, 46)
  for (const row of [-1, 1]) {
    let prev = -Infinity
    for (const t of course.filter(t => t.row === row)) {
      assert(t.left > prev && t.right > t.left)
      assert.equal(t.profile.length, t.right - t.left + 1)
      assert(t.profile.every(Number.isFinite))
      prev = t.right
    }
  }
})

test('the entire round trip can be completed without a double release', () => {
  const { s, tick } = make()
  const sections = new Set()
  let best = 0
  let crossed = false
  for (const f of trip(s)) {
    tick(...f)
    assert(s.supports > 0)
    assert.equal(s.supports, Number(s.a.mode === PLANTED) + Number(s.b.mode === PLANTED))
    assert(s.best >= best && s.best <= 1)
    best = s.best
    sections.add(s.section + 5 * s.loaded)
    if (s.loaded && !crossed) {
      assert(s.x + 129 >= KERNEL)
      assert(s.swing < -0.85)
      crossed = true
    }
  }
  assert.deepEqual([...sections], [0, 1, 2, 3, 4, 9, 8, 7, 6, 5])
  assert(s.loaded && s.thumb && s.x <= EXIT)
  assert.equal(s.end, 2)
  assert.equal(s.best, 1)
  assert.equal(s.tucks, 0)
  assert.equal(s.places, 55)
  assert(s.clock < 65)
})

test('both silver-peg shortcuts, two late catches and a sub-50 finish', () => {
  const g = make()
  const legs = new Set()
  let maxBite = 0
  for (const input of express(g.s)) {
    const s = g.tick(...input)
    if (!s.supports && s.x > 1850 && s.x < 2150) legs.add(s.loaded)
    maxBite = Math.max(maxBite, s.bite)
  }
  assert.deepEqual([...legs], [0, 1])
  assert(maxBite > 0.72)
  assert.equal(g.s.end, 2)
  assert.equal(g.s.tucks, 2)
  assert.equal(g.s.rescues, 2)
  assert(g.s.places <= 50 && g.s.clock < 45)
})

test('the thumb stays up in a fatal bite and a fresh penny resets everything', () => {
  const m = make()
  const start = m.serialize()
  const s = advance(m, curtain(m.s))
  assert(s.thumb && s.loaded && s.slips)
  assert.equal(s.end, 1)
  assert.equal(s.jaw, 0)
  const flat = m.serialize()
  m.tick(3, 500, -180)
  assert.deepEqual(m.serialize(), flat)
  m.reset()
  assert.deepEqual(m.serialize(), start)
})

test('steer a tilted pad into the lip notch after the jaw has nearly shut', () => {
  const g = make()
  for (let i = 0; i < 51; i++) g.tick(3, 0, 196, 0, 0)
  assert.equal(g.s.a.mode, HELD)
  assert.equal(g.s.a.grade, 2)
  assert(g.s.bite > 0.7)
  const s = g.tick(2)
  assert(s.vy < -200 && s.bite < 0.35)
  assert.equal(s.wedges, 1)
  assert.equal(s.rescues, 1)
  assert.equal(s.supports, 1)
  g.tick()
  for (let i = 0; i < 730; i++) g.tick()
  assert.equal(s.end, 0)
  assert.equal(s.bite, 0)
})

test('the last flick predicts grip, spring recoil follows and a gap drops the pad', () => {
  const m = make()
  const s = m.s
  advance(m, drag(s, 'a', 365, 55, 0))
  assert(s.a.grade >= 1 && s.a.extension < 0.6)
  m.tick()
  assert.equal(s.a.mode, PLANTED)
  assert(s.a.extension > 0.4)
  for (let i = 0; i < 50; i++) m.tick()
  assert(s.a.extension > 0.95)
  advance(m, drag(s, 'a', 389, 55, 0))
  assert.equal(s.a.grade, -1)
  m.tick()
  assert.equal(s.supports, 1)
  advance(m, drag(s, 'a', 312, 20, 2))
  assert.equal(s.supports, 2)
})

test('the same input yields a byte-identical game at 30, 60 and 120 fps', () => {
  const perform = ticks => {
    const m = make(),
      run = trip(m.s)
    while (!m.s.end) {
      for (let i = 0; i < ticks; i++) {
        const next = run.next()
        if (next.done) break
        m.tick(...next.value)
      }
      assert(m.s.time < 60)
    }
    return m.serialize()
  }
  assert.deepEqual(perform(4), perform(2))
  assert.deepEqual(perform(2), perform(1))
})

test('reload mid-drag and after pickup includes the pendulum, grip and clock', () => {
  const a = make(),
    b = make()
  let seen = 0
  for (const f of trip(a.s)) {
    a.tick(...f)
    if (!seen && a.s.x > 1310 && a.s.a.mode === HELD) {
      assert(b.resume(JSON.parse(JSON.stringify(a.serialize()))))
      seen++
    } else if (seen === 1 && a.s.pickup > 0.21) {
      b.reset()
      assert(b.resume(JSON.parse(JSON.stringify(a.serialize()))))
      seen++
    } else if (seen) b.tick(...f)
    if (seen) assert.deepEqual(a.serialize(), b.serialize())
  }
  assert.equal(seen, 2)
  assert(!b.resume([NaN]))
  assert(!b.resume(a.serialize()))
  assert.equal(b.s.started, 0)
})

test('blocked storage still counts wins, rescues and failures in this visit', () => {
  const book = new Book(),
    m = make()
  advance(m, curtain(m.s))
  book.finish(m.s)
  m.reset()
  advance(m, express(m.s))
  book.finish(m.s)
  m.reset()
  advance(m, trip(m.s))
  book.finish(m.s)
  assert.equal(book.local, false)
  assert.equal(book.data.wins, 2)
  assert.equal(book.data.steady, 1)
  assert.equal(book.data.deaths, 1)
  assert.equal(book.data.fewest, 49)
  assert.equal(book.data.rescues, 2)
  assert.equal(book.save, null)
})

test('narration reacts to the basket, return, close calls and retries even when muted', () => {
  const book = new Book(),
    g = make()
  const heard = []
  const sound = {
    fx() {},
    score() {},
    say(id) {
      heard.push(id)
    },
    hush() {},
  }
  const guide = new Guide(sound, book, line => {
    if (line) assert(line.text.length && line.seconds > 0)
  })
  guide.begin(g.s, true)
  for (const input of curtain(g.s)) {
    guide.advance(1 / 120)
    guide.observe(g.tick(...input))
  }
  book.finish(g.s)
  guide.crushed(g.s)
  assert.equal(guide.obit, 'thumb')
  for (const id of ['quiet', 'heavy', 'home', 'ends', 'applause']) assert(heard.includes(id), id)
  assert.equal(new Set(heard).size, heard.length)
  for (const [name, line] of Object.entries(lines)) {
    assert(line.text && ['Projectionist', 'Nell'].includes(line.speaker))
    assert(readFileSync(new URL('../audio/voice/' + name + '.mp3', import.meta.url)).length > 1500)
  }
})

test('the field guide replays actual load transfer over the same two teeth', async () => {
  const { performanceOnIncisor } = await import('../play/walk.js')
  const sim = make()
  const empty = performanceOnIncisor(sim, false)
  const loaded = performanceOnIncisor(sim, true)
  for (const tape of [empty, loaded]) {
    assert.equal(tape[0].a.x, 68)
    assert.equal(tape[0].b.x, 230)
    assert(tape[0].phase >= 0.58 && tape[0].phase <= 0.59)
    assert(tape.every(s => !s.end))
  }
  assert(empty.every(s => s.b.grade === 1 && !s.slips && !s.b.curl))
  assert(loaded[0].loaded && loaded[0].places >= 55)
  const warning = loaded.findIndex(s => s.b.curl > 0.7)
  const slide = loaded.findIndex(s => s.b.x !== 230)
  assert(warning > 0 && warning < slide)
  assert.equal(loaded.at(-1).slips, 1)
})
