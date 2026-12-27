// Measure the game's outgoing Web Audio graph in Chromium. The silent side
// tap only reads output samples. No device input or microphone is involved.
import assert from 'node:assert/strict'
import { launch, host } from './harness.mjs'

const app = await host(process.env.QA_ROOT),
  browser = await launch()
try {
  const p = await browser.newPage({ viewport: { width: 886, height: 550 } })
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  await p.addInitScript(() => {
    const Base = window.AudioContext
    let peak = 0,
      sum = 0,
      n = 0,
      decoded = 0,
      ctx
    const clips = new Set()
    let bad = 0
    function scan(e) {
      const input = e.inputBuffer
      for (let channel = 0; channel < input.numberOfChannels; channel++) {
        const data = input.getChannelData(channel)
        for (let i = 0; i < data.length; i++) {
          const v = data[i]
          peak = Math.max(peak, Math.abs(v))
          sum += v * v
        }
        n += data.length
      }
    }
    window.AudioContext = class extends Base {
      constructor(...args) {
        super(...args)
        ctx = this
      }
      createDynamicsCompressor() {
        const bus = super.createDynamicsCompressor()
        const probe = this.createScriptProcessor(2048, 2, 2)
        probe.onaudioprocess = scan
        bus.connect(probe).connect(this.destination)
        this.probe = probe
        return bus
      }
      async decodeAudioData(...args) {
        try {
          const data = await super.decodeAudioData(...args)
          decoded++
          return data
        } catch (e) {
          bad++
          throw e
        }
      }
      createBufferSource() {
        const node = super.createBufferSource()
        const start = node.start.bind(node)
        node.start = (...args) => {
          if (node.buffer) clips.add(node.buffer.duration.toFixed(2))
          start(...args)
        }
        return node
      }
    }
    window.levels = (reset = false) => {
      const result = {
        peak,
        n,
        rms: Math.sqrt(sum / Math.max(n, 1)),
        decoded,
        playing: [...clips],
        bad,
        state: ctx?.state,
      }
      if (reset) {
        peak = 0
        sum = 0
        n = 0
      }
      return result
    }
  })
  const wait = seconds => p.waitForFunction(s => levels().n > 44100 * 2 * s, seconds, { timeout: 20000 })
  const levels = () => p.evaluate(() => window.levels(true))
  await p.goto(app.base + 'play/')
  await p.locator('#begin:not(:disabled)').waitFor()
  assert.equal((await levels()).state, undefined)
  await p.locator('#begin').click()
  await wait(1.24)
  await p.keyboard.down('q')
  await p.keyboard.down('ArrowRight')
  await wait(2.1)
  await p.keyboard.up('q')
  await p.keyboard.up('ArrowRight')
  await wait(3)
  const intro = await levels()
  assert(intro.rms > 0.003 && intro.peak < 1 && intro.bad === 0, JSON.stringify(intro))
  assert(
    intro.playing.some(v => +v > 49),
    'score decoded and started'
  )
  assert(
    intro.playing.some(v => +v > 4 && +v < 4.3),
    'projectionist decoded and started'
  )
  await p.keyboard.press('m')
  await wait(0.64)
  await levels()
  await wait(0.58)
  const muted = await levels()
  assert(muted.peak < 0.0001, 'muted master should be silent')
  await p.keyboard.press('m')
  await p.keyboard.press('Escape')
  await p.locator('#panel [data-act=settings]').click()
  for (const key of ['fx', 'music', 'voice']) await p.locator('[data-volume=' + key + ']').fill('100')
  await p.keyboard.press('Escape')
  await p.keyboard.press('Escape')
  await levels()
  await p.keyboard.down('z')
  await p.keyboard.down('x')
  await p.locator('#retry').waitFor({ timeout: 11000 })
  await p.keyboard.up('z')
  await p.keyboard.up('x')
  await wait(3.35)
  const full = await levels()
  assert.equal(full.bad, 0)
  assert(full.decoded >= 17)
  assert(full.peak < 1 && full.rms > 0.003, JSON.stringify(full))
  assert.deepEqual(errors, [])
  const show = m => (20 * Math.log10(m.peak)).toFixed(2)
  console.log(
    'Browser samples, default intro',
    show(intro),
    'dBFS, mute',
    muted.peak,
    ', full level bite/retry',
    show(full),
    'dBFS, decoded',
    full.decoded,
    'buffers'
  )
} finally {
  await browser.close()
  app.close()
}
