// Open the field guide on a cold phone. Hold both lazy requests so the
// user's taps reliably land while the default empty-chair view is pending.
import assert from 'node:assert/strict'
import { launch, host } from './harness.mjs'
import { setTimeout as sleep } from 'node:timers/promises'
const app = await host(process.env.QA_ROOT)
async function gate(page, path) {
  const entered = Promise.withResolvers(),
    go = Promise.withResolvers()
  await page.route(path, async route => {
    entered.resolve()
    await go.promise
    await route.continue()
  })
  return {
    release: go.resolve,
    wait: () =>
      Promise.race([
        entered.promise,
        sleep(12000, null, { ref: false }).then(() => {
          throw Error('Did not request ' + path)
        }),
      ]),
  }
}

async function lesson(browser, name, width, height, reduced) {
  const p = await browser.newPage({
    viewport: { width, height },
    hasTouch: true,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  })
  p.setDefaultTimeout(14000)
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  await p.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('Storage blocked')
      },
    })
  )
  const js = await gate(p, '**/lesson.js*')
  const wasm = await gate(p, '**/play/wider.wasm*')
  const action = p.locator('#demo-play')
  const label = () => action.getAttribute('aria-label')
  const result = p.locator('#test-result')
  const tap = async n => {
    const el = p.locator('[data-load="' + n + '"]')
    await el.tap()
    assert.equal(
      await el.getAttribute('aria-pressed'),
      'true',
      'newest load must immediately take priority'
    )
    assert.equal(await p.locator('[data-load="' + (1 - n) + '"]').getAttribute('aria-pressed'), 'false')
  }
  const finish = async text => {
    await p.waitForFunction(s => document.querySelector('#test-result').textContent.includes(s), text)
    assert.equal(await label(), 'Replay demonstration')
  }
  try {
    await p.goto(app.base, { waitUntil: 'domcontentloaded' })
    await p.locator('[data-mode=pad]').tap()
    await p.locator('#demo').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await js.wait()
    await tap(1)
    await tap(0)
    await tap(1)
    js.release()
    await wasm.wait()
    await tap(0)
    await tap(1)
    assert.equal(await label(), 'Pause demonstration')
    if (!reduced) {
      await action.tap()
      assert.equal(await label(), 'Play demonstration')
    }
    wasm.release()
    await p.waitForFunction(() => document.getElementById('demo').getAttribute('aria-busy') === 'false')
    if (!reduced) {
      assert.equal(await label(), 'Play demonstration')
      assert.equal(await result.innerText(), '')
      await action.tap()
      await p.waitForTimeout(160)
      assert.equal(await label(), 'Pause demonstration')
      await action.tap()
      assert.equal(await label(), 'Play demonstration')
      const image = () => p.locator('#tooth').evaluate(c => c.toDataURL('image/jpeg', 0.51))
      const still = await image()
      await p.waitForTimeout(220)
      assert.equal((await image()) === still, true, 'picture must freeze on pause')
      await action.tap()
    }
    await finish('slips')
    await tap(0)
    await tap(1)
    await tap(0)
    await finish('holds')
    await action.tap()
    await finish('holds')
    assert.deepEqual(errors, [])
    console.log(
      name,
      width + 'x' + height,
      reduced ? 'reduced' : 'normal',
      'slow lesson and Wasm, early taps, replay and latest choice passed'
    )
  } finally {
    js.release()
    wasm.release()
    await p.close()
  }
}
try {
  for (const name of (process.env.QA_BROWSERS || 'chromium').split(',')) {
    const b = await launch(name)
    try {
      await lesson(b, name, 390, 844, true)
      await lesson(b, name, 320, 568, true)
      await lesson(b, name, 390, 844, false)
    } finally {
      await b.close()
    }
  }
} finally {
  app.close()
}
