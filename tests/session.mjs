import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { host, launch, ready, instrument, frame } from './harness.mjs'

const app = await host(process.env.QA_ROOT)
const outer = createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.end(
    '<style>body{margin:0}iframe{border:0;width:100%;height:100%}</style><iframe title="Game" allow="gamepad; fullscreen" src="' +
      app.base +
      'play/"></iframe>'
  )
}).listen(0, '127.0.0.1')
await once(outer, 'listening')
const wrapper = 'http://127.0.0.1:' + outer.address().port
const browserErrors = []
function watch(page) {
  page.on('pageerror', err => browserErrors.push(err.message))
  page.setDefaultTimeout(10000)
}
const get = (page, id) => page.locator('#' + id).innerText()
const view = frame => frame.locator('#game').getAttribute('data-view')
async function session(browser) {
  const page = await browser.newPage({ viewport: { width: 782, height: 510 }, reducedMotion: 'reduce' })
  watch(page)
  await instrument(page)
  const k = page.keyboard
  const open = async () => {
    await page.goto(app.base + 'play/')
    await ready(page)
    assert(await page.locator('#game.reduced').count())
  }
  await open()
  await k.press('Enter')
  await k.down('z')
  await k.down('ArrowRight')
  const moving = await frame(page, 72)
  assert.equal(moving['a.mode'], 1)
  assert(moving['a.x'] > 260)
  await k.press('Escape')
  await k.up('ArrowRight')
  await k.up('z')
  assert.equal((await frame(page, 300)).time, moving.time)
  await k.press('ArrowDown')
  await k.press('ArrowDown')
  await k.press('Enter')
  assert.equal(await get(page, 'panel-title'), 'Settings')
  await k.press('Enter')
  assert.equal(await page.locator('[data-act=toggle-mute]').getAttribute('aria-checked'), 'true')
  await k.press('ArrowDown')
  const music = page.locator('input[data-volume=music]')
  const old = +(await music.inputValue())
  await k.press('ArrowLeft')
  assert(+(await music.inputValue()) < old)
  await k.press('Escape')
  await k.press('Escape')
  const waiting = await frame(page, 120)
  assert.equal(waiting.clock, moving.clock)
  assert.match(await get(page, 'advice'), /Grab a prop/)
  await k.down('z')
  await k.down('ArrowRight')
  await frame(page, 18)
  await k.up('z')
  await k.up('ArrowRight')
  const before = await frame(page, 97)
  assert.equal(before.places, 1)
  await k.press('p')
  await open()
  assert.equal(await get(page, 'start-label'), 'Continue trip')
  assert.equal(await page.locator('#title .volume').getAttribute('aria-label'), 'Unmute')
  await k.press('Enter')
  const after = await frame(page, 2)
  assert(Math.abs(after.clock - (before.clock + 2 / 120)) < 0.00001)
  assert.equal(after['a.x'], before['a.x'])
  await k.press('h')
  for (const mode of ['keyboard', 'touch', 'pad', 'mouse']) {
    await page.locator('[data-act=page-' + mode + ']').click()
    assert.equal(await page.locator('[data-act=page-' + mode + ']').getAttribute('aria-pressed'), 'true')
  }
  await k.press('Escape')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.equal(await get(page, 'panel-title'), 'House call paused')
  await page.locator('#panel [data-act=new]').click()
  await page.locator('[data-act=restart]').click()
  assert.equal((await frame(page, 3)).places, 0)
  // A corrupt or obsolete save must fail closed, with a working new game.
  await page.evaluate(() => localStorage.setItem('a-little-wider.1.chair', '[0,1,2]'))
  await open()
  assert.equal(await get(page, 'start-label'), 'Start house call')
  await page.close()
}

async function inside(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  watch(page)
  await instrument(page, { locked: true })
  await page.goto(wrapper)
  const game = page.frames().find(f => f !== page.mainFrame())
  assert(game)
  await ready(game)
  assert.notEqual(new URL(game.url()).origin, new URL(wrapper).origin)
  await game.locator('button[data-act=records]').click()
  assert.match(await get(game, 'panel'), /storage is off/i)
  await page.keyboard.press('Escape')
  await game.locator('#begin').click()
  await page.keyboard.down('z')
  await frame(game, 3)
  assert.equal((await frame(game, 4))['a.mode'], 1)
  await page.setViewportSize({ width: 640, height: 360 })
  await game.waitForFunction(() => document.querySelector('#stage').width === 640, null, { polling: 40 })
  await page.keyboard.up('z')
  await frame(game, 3)
  await page.keyboard.down('z')
  await page.keyboard.down('x')
  await frame(game, 195)
  assert.equal(await view(game), 'flat')
  await page.keyboard.up('z')
  await page.keyboard.up('x')
  const fresh = await frame(game, 360)
  assert.equal(await view(game), 'play')
  assert.equal(fresh.end + fresh.places + fresh.started, 0)
  assert.equal(page.url(), wrapper + '/')
  await page.close()
}

async function padMenus(browser) {
  const p = await browser.newPage()
  watch(p)
  await instrument(p, { pad: true })
  await p.goto(app.base + 'play/')
  await ready(p)
  const press = async key => {
    await p.evaluate(i => window.testChair.buttons([i]), key)
    await frame(p, 2)
    await p.evaluate(() => window.testChair.buttons())
    await frame(p, 2)
  }
  await press(0)
  await press(9)
  await press(13)
  await press(13)
  await press(0)
  assert.equal(await get(p, 'panel-title'), 'Settings')
  await press(13)
  const value = () => p.locator('[data-volume=music]').inputValue()
  const old = +(await value())
  await press(14)
  assert(+(await value()) < old)
  await press(1)
  await press(9)
  assert(!(await p.locator('#overlay').isVisible()))
  await press(3)
  assert.equal(await get(p, 'panel-title'), 'Walk the props')
  await press(1)
  await press(8)
  assert.equal(await p.locator('#hud .volume').getAttribute('aria-label'), 'Unmute')
  await p.close()
}

async function rescue(browser) {
  const p = await browser.newPage()
  watch(p)
  await instrument(p)
  await p.goto(app.base + 'play/')
  await ready(p)
  const k = p.keyboard
  await k.press('Enter')
  await k.down('z')
  await k.down('ArrowDown')
  const tilted = await frame(p, 108)
  assert(tilted['a.lean'] > 190)
  await k.up('ArrowDown')
  await k.down('x')
  const risk = await frame(p, 60)
  assert.equal(risk.supports, 0)
  assert(risk.bite > 0.32)
  await k.up('z')
  const caught = await frame(p, 2)
  assert.equal(caught.wedges, 1)
  assert(caught.vy < -220)
  await k.up('x')
  await frame(p, 64)
  await p.mouse.move(392, 330)
  await k.down('Shift')
  await p.mouse.down()
  const teal = await frame(p)
  assert.equal(teal['b.mode'], 1)
  assert.equal(teal['a.mode'], 0)
  // Last movement and release occur between ticks.
  await p.mouse.move(318, 330)
  await p.mouse.up()
  await k.up('Shift')
  const placed = await frame(p, 5)
  assert(placed['b.x'] < teal['b.x'] - 20)
  await k.down('x')
  assert.equal((await frame(p, 2))['b.mode'], 1)
  await k.down('Control')
  await k.up('x')
  await k.up('Control')
  assert.notEqual((await frame(p, 2))['b.mode'], 1)
  await p.close()
}

async function directDrag(browser) {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  watch(p)
  await instrument(p)
  await p.goto(app.base + 'play/')
  await ready(p)
  await p.locator('#begin').tap()
  const cd = await p.context().newCDPSession(p)
  const send = (type, x) =>
    cd.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 385, id: 1 }] : [] })
  await frame(p, 125)
  await send('touchStart', 164)
  assert.equal((await frame(p, 15))['a.mode'], 1)
  await send('touchMove', 228)
  await frame(p, 29)
  await send('touchMove', 325)
  await send('touchEnd')
  const moved = await frame(p, 88)
  assert(Math.abs(moved['a.x'] - 353) < 4)
  assert.equal(moved.places, 1)
  await send('touchStart', 129)
  assert.equal((await frame(p, 3))['b.mode'], 1)
  await send('touchCancel')
  assert.equal(await get(p, 'panel-title'), 'House call paused')
  await p.locator('#panel [data-act=resume]').tap()
  await frame(p, 45)
  assert.match(await get(p, 'advice'), /Grab a prop/)
  await p.close()
}

async function requiresBlood(browser) {
  // A cacheable document lets Firefox restore form state across a reload.
  // Reproduce Pages on the local server too, which normally sends no-store.
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } })
  watch(p)
  await instrument(p)
  if (!process.env.LIVE)
    await p.route('**/play/', async route => {
      const response = await route.fetch()
      const headers = { ...response.headers(), 'cache-control': 'max-age=600' }
      await route.fulfill({ response, headers })
    })
  let requests = 0
  const slow = Promise.withResolvers()
  await p.route('**/play/wider.wasm', async route => {
    if (++requests === 1) return route.fulfill({ status: 503, body: 'Offline' })
    await slow.promise
    await route.continue()
  })
  await p.goto(app.base + 'play/')
  await p.locator('#load-message:not(:empty)').waitFor()
  assert.equal(await get(p, 'start-label'), 'Reload')
  assert.equal(await p.evaluate(() => window.testChair.read()), null)
  assert.equal(await view(p), 'title')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'begin')
  await Promise.all([
    p.waitForRequest('**/play/wider.wasm'),
    p.waitForEvent('load'),
    p.keyboard.press('Enter'),
  ])
  try {
    // The retry was enabled in the previous document. It must not become
    // an enabled, unresponsive Start button while the new Wasm is in flight.
    assert.equal(await get(p, 'start-label'), 'Warming up…')
    assert(await p.locator('#begin').isDisabled())
    assert.equal(await p.locator('#title button:enabled').count(), 0)
    assert.equal(await p.evaluate(() => window.testChair.read()), null)
  } finally {
    slow.resolve()
  }
  await ready(p)
  assert.equal(await get(p, 'start-label'), 'Start house call')
  assert.equal(await p.locator('#title button:disabled').count(), 0)
  await p.keyboard.press('Enter')
  assert.equal((await frame(p, 25)).steps, 25)
  assert.equal(await view(p), 'play')
  await p.close()
}

async function missingControls(browser) {
  const p = await browser.newPage()
  watch(p)
  await instrument(p, { pad: true })
  await p.route('**/play/controls.js', route => route.fulfill({ status: 503, body: 'Offline' }), {
    times: 1,
  })
  await p.goto(app.base + 'play/')
  await p.locator('#load-message:not(:empty)').waitFor()
  assert.equal(await get(p, 'start-label'), 'Reload')
  // Holding A through an outage must not cause a reload loop.
  await p.evaluate(() => window.testChair.buttons([0]))
  await frame(p, 2)
  await frame(p, 2)
  assert.equal(await get(p, 'start-label'), 'Reload')
  await p.evaluate(() => window.testChair.buttons())
  await frame(p, 2)
  await p.evaluate(() => window.testChair.buttons([0]))
  await Promise.all([p.waitForEvent('load'), frame(p, 2)])
  await ready(p)
  assert.equal(await get(p, 'start-label'), 'Start house call')
  await p.evaluate(() => window.testChair.buttons([0]))
  await frame(p, 2)
  assert.equal(await view(p), 'play')
  await p.close()
}

try {
  for (const engine of (process.env.QA_BROWSERS || 'chromium').split(',')) {
    const b = await launch(engine)
    try {
      await session(b)
      await inside(b)
      await padMenus(b)
      await rescue(b)
      await requiresBlood(b)
      await missingControls(b)
      if (engine === 'chromium') await directDrag(b)
      assert.deepEqual(browserErrors, [])
      console.log(
        engine,
        'save, resume, blocked storage, cross-origin iframe, resize, retry, jam, settings, gamepad, JS and Wasm outage recovery passed'
      )
    } finally {
      await b.close()
    }
  }
} finally {
  outer.close()
  app.close()
}
