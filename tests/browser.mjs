// End-to-end tests against the published interface, at a repository subpath.
// No test harness, debugger or warp controls are imported by the game.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { launch, host, instrument, ready, frame } from './harness.mjs'
import { route, home } from './trip.mjs'

const app = await host(process.env.QA_ROOT)
const engines = (process.env.QA_BROWSERS || 'chromium').split(',')
const methods = process.env.QA_METHODS?.split(',')
const shots = process.env.QA_CAPTURE
if (shots) await mkdir(shots, { recursive: true })
const path = 'play/'
const view = page => page.locator('#game').getAttribute('data-view')
async function point(page, selector) {
  const b = await page.locator(selector).boundingBox()
  assert(b && b.width && b.height, 'control visible: ' + selector)
  return [b.x + b.width / 2, b.y + b.height / 2]
}

async function tripTest(browser, engine, method) {
  const touch = method === 'touch',
    pad = method === 'pad',
    keys = method === 'keyboard'
  const viewport = touch
    ? { width: 390, height: 844 }
    : pad
      ? { width: 844, height: 390 }
      : { width: 1024, height: 576 }
  const { width: w, height: h } = viewport
  const page = await browser.newPage({ viewport, hasTouch: touch, deviceScaleFactor: 1 })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', res => {
    if (res.status() >= 400) errors.push([res.url(), res.status()])
  })
  await instrument(page, { pad })
  const shot = async label => {
    if (shots) await page.screenshot({ path: shots + '/' + [engine, method, label].join('-') + '.png' })
  }
  const buttons = (held = [], x = 0, y = 0) =>
    page.evaluate(([b, x, y]) => window.testChair.buttons(b, x, y), [held, x, y])
  const hit = async (number, ticks = 1) => {
    await buttons([number])
    await frame(page, ticks)
    await buttons()
    return frame(page, 1)
  }
  const press = async (selector, key = 'Enter', btn = 0) => {
    if (keys) return page.keyboard.press(key)
    if (pad) return hit(btn)
    const [x, y] = await point(page, selector)
    return touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)
  }

  try {
    await page.goto(app.base + path)
    await ready(page)
    assert.equal(await view(page), 'title')
    await shot('start')
    await press('#begin')
    assert.equal(await view(page), 'play')
    await frame(page, 20)
    await shot('coin')
    const first = await frame(page, 135)
    assert.equal(first.started, 0)
    assert(first.steps >= 155)
    await shot('teeth')
    // Start a bad house call. Let go of the load-bearing prop as well.
    let cd, grips
    const fingers = async (type, points) =>
      cd.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })
    if (touch) {
      assert.equal(engine, 'chromium', 'The multi-touch test uses the Chromium input protocol')
      cd = await page.context().newCDPSession(page)
      grips = await Promise.all(['#grip-a', '#grip-b'].map(k => point(page, k)))
      await fingers('touchStart', grips)
    } else if (keys) {
      await page.keyboard.down('z')
      await page.keyboard.down('x')
    } else if (pad) await buttons([4, 5])
    else {
      await page.mouse.move(w * 0.46, h * 0.46)
      await page.mouse.down({ button: 'left' })
      await page.mouse.down({ button: 'right' })
    }
    const falling = await frame(page, 48)
    assert.equal(falling.supports, 0, method + ' both held')
    await shot('bite')
    const flat = await frame(page, 184)
    assert.equal(flat.end, 1)
    assert.equal(await view(page), 'flat')
    await shot('xray')
    if (touch) await fingers('touchEnd', [])
    else if (keys) {
      await page.keyboard.up('z')
      await page.keyboard.up('x')
    } else if (pad) {
      await buttons()
      await frame(page)
    } else {
      await page.mouse.up({ button: 'left' })
      await page.mouse.up({ button: 'right' })
    }
    if ((await view(page)) === 'flat') await press('[data-act=retry]', 'r')
    assert.equal(await view(page), 'play', method + ' retry')
    // Rehearse the full trip through the actual input handlers. Ticks spent
    // at the dispenser count towards the current breath but not the record.
    let s = await frame(page, 324)
    assert.equal(s.clock, 0)
    assert.equal(s.places, 0)
    let highest = 0
    for (const leg of [route, home]) {
      for (const target of leg) {
        const i = Number(s['a.x'] < s['b.x'] !== (leg === route))
        const prop = i ? 'b' : 'a'
        const d = target - s[prop + '.x']
        const sign = Math.sign(d)
        const direction = sign > 0 ? 'ArrowRight' : 'ArrowLeft'
        const move = i ? 'x' : 'z'
        if (keys || pad || touch) {
          const n = Math.round((Math.abs(d) * 120) / (touch ? 487 : 352))
          if (touch) {
            const [x, y] = grips[i]
            // Start on the inner edge of each circular grip so that both
            // directions can hit the same speed even on the smallest phone.
            const start = x + (i ? -18 : 18)
            await fingers('touchStart', [[start, y]])
            await fingers('touchMove', [[start + sign * 45, y]])
          } else if (keys) {
            await page.keyboard.down(move)
            await page.keyboard.down(direction)
          } else await buttons([4 + i], sign, 0)
          await frame(page, n)
          if (touch) await fingers('touchEnd', [])
          else if (keys) {
            await page.keyboard.up(direction)
            await page.keyboard.up(move)
          } else await buttons()
        } else {
          const button = i ? 'right' : 'left'
          const start = w * (sign > 0 ? 0.19 : 0.81)
          const travel = (d * Math.min(h / 461, w / 586)) / 1.16
          await page.mouse.move(start, h / 2)
          await page.mouse.down({ button })
          for (let j = 1; j <= 9; j++) {
            await page.mouse.move(start + (travel * j) / 9, h / 2)
            await frame(page, j < 9 ? 10 : 6)
          }
          await page.mouse.up({ button })
        }
        s = await frame(page, 38)
        assert.notEqual(s.end, 1, 'flat when aiming at ' + target + ' after ' + s.places + ' sets')
        highest = Math.max(highest, s.x)
        if ([5, 12, 14, 21, 27, 39, 53].includes(s.places)) await shot('set' + s.places)
        if (s.end === 2) break
      }
      if (leg === route)
        assert.equal(s.loaded, 1, 'Fork reached kernel (x=' + s.x + ', best=' + highest + ')')
    }
    assert(highest > 4040)
    assert.equal(s.end, 2, JSON.stringify({ x: s.x, places: s.places, slips: s.slips }))
    assert.equal(s.thumb, 1)
    assert(s.steps > 6000)
    assert.equal(await view(page), 'finale')
    await frame(page, 520)
    await shot('wide')
    if (keys) {
      await frame(page, 1660)
      await shot('screen')
      await frame(page, 1150)
    } else await press('#skip', 'Enter')
    assert.equal(await view(page), 'win')
    await shot('record')
    assert.match(await page.locator('#panel-title').innerText(), /Front row/)
    const record = await page.evaluate(() => JSON.parse(localStorage.getItem('a-little-wider.1.book')))
    assert.equal(record.wins, 1)
    assert.equal(record.deaths, 1)
    assert.equal(record.best, 1)
    assert.equal(record.fewest, s.places)
    await press('[data-act=restart]')
    assert.equal(await view(page), 'play')
    const fresh = await frame(page, 1)
    assert.equal(fresh.places + fresh.loaded + fresh.end, 0)
    await press('[data-act=pause]', 'Escape', 9)
    assert.equal(await page.locator('#panel-title').innerText(), 'House call paused')
    await press('[data-act=resume]', 'Escape', 9)
    assert.equal(await page.locator('#overlay').isVisible(), false)
    assert.deepEqual(errors, [])
    console.log(
      engine,
      method,
      'win, X-ray, retry, film, replay and pause in',
      s.steps,
      'Blood steps;',
      s.places,
      'placements,',
      s.clock.toFixed(2),
      's,',
      s.tucks,
      'tucks'
    )
  } catch (e) {
    await shot('error')
    throw e
  } finally {
    await page.close()
  }
}

try {
  for (const engine of engines) {
    const browser = await launch(engine)
    try {
      for (const method of methods || [
        'keyboard',
        'mouse',
        'pad',
        ...(engine === 'chromium' ? ['touch'] : []),
      ])
        await tripTest(browser, engine, method)
    } finally {
      await browser.close()
    }
  }
} finally {
  app.close()
}
