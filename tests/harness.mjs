// Playwright helpers. The application never loads this file. Tests own the
// clock, feed browser events and read the Blood record without writing it.
import { once } from 'node:events'
import { chromium, firefox, webkit } from 'playwright'
import { Game } from '../play/layout.js'
import { server } from '../scripts/serve.mjs'

export async function host(root = process.cwd()) {
  if (process.env.LIVE) return { base: process.env.LIVE, close() {} }
  const path = '/a-little-wider/'
  const app = server(root, path).listen(0, '127.0.0.1')
  await once(app, 'listening')
  return {
    base: 'http://127.0.0.1:' + app.address().port + path,
    close() {
      app.close()
    },
  }
}

export function launch(name = 'chromium') {
  const browser = { chromium, firefox, webkit }[name]
  if (!browser) throw Error('Choose chromium, firefox or webkit')
  const executablePath = process.env[name.toUpperCase() + '_PATH']
  return browser.launch({ executablePath })
}

export async function instrument(page, options = {}) {
  await page.addInitScript(
    ({ fields, locked, pad }) => {
      if (locked)
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw new Error('Browser storage is off')
          },
        })
      const frames = []
      let now = 1000
      const fake = {
        index: 0,
        axes: [0, 0],
        mapping: 'standard',
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
      }
      if (pad) Object.defineProperty(navigator, 'getGamepads', { value: () => [fake, null, null, null] })
      const real = WebAssembly.instantiate
      let state,
        steps = 0
      WebAssembly.instantiate = async function (...args) {
        const result = await real.apply(this, args)
        const e = result.instance?.exports
        if (!e?.aw_init) return result
        return {
          ...result,
          instance: {
            exports: {
              ...e,
              aw_init(ptr) {
                e.aw_init(ptr)
                state = new Float64Array(e.memory.buffer, ptr, fields.length)
              },
              aw_step(...args) {
                ++steps
                e.aw_step(...args)
              },
            },
          },
        }
      }
      window.requestAnimationFrame = cb => frames.push(cb)
      window.testChair = {
        tick(ticks = 1, maximum = 12) {
          do {
            const t = Math.min(ticks, maximum)
            now += (t * 1000) / 120
            for (const fn of frames.splice(0)) fn(now)
            ticks -= t
          } while (ticks > 0)
        },
        buttons(held = [], x = 0, y = 0) {
          for (let i = 0; i < fake.buttons.length; i++) {
            fake.buttons[i].pressed = held.includes(i)
            fake.buttons[i].value = +fake.buttons[i].pressed
          }
          fake.axes = [x, y]
        },
        read() {
          if (!state) return null
          return { steps, ...Object.fromEntries(fields.map((name, i) => [name, state[i]])) }
        },
      }
    },
    { fields: Game, ...options }
  )
}
export async function ready(page) {
  await page.locator('#begin:not([disabled])').waitFor({ state: 'attached', timeout: 25000 })
  await page.evaluate(async () => {
    await document.fonts.ready
    window.testChair.tick(0)
  })
}
export async function frame(page, ticks = 1) {
  return page.evaluate(n => {
    window.testChair.tick(n)
    return window.testChair.read()
  }, ticks)
}
