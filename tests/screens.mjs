// Compare bounds and hit targets in the standalone player both before and
// after a save. Include small phones and a landscape display with a cutout.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { launch, host, instrument, ready, frame } from './harness.mjs'

const sizes = [
  [320, 480],
  [320, 568],
  [360, 640],
  [390, 844],
  [428, 926],
  [480, 720],
  [568, 320],
  [640, 360],
  [844, 390, true],
  [852, 393],
  [768, 1024],
  [1024, 768],
  [1280, 720],
]
const shots = process.env.QA_CAPTURE
if (shots) await mkdir(shots, { recursive: true })
const app = await host(process.env.QA_ROOT),
  browser = await launch()
const findings = []
try {
  const p = await browser.newPage({ hasTouch: true, deviceScaleFactor: 1 })
  await instrument(p)
  p.on('pageerror', err => findings.push(err.message))
  for (const [width, height, notch] of sizes) {
    const slug = width + 'x' + height
    await p.setViewportSize({ width, height })
    await p.goto(app.base + 'play/')
    await ready(p)
    if (notch) await p.addStyleTag({ content: ':root{--l:48px;--r:48px;--b:21px}' })
    await frame(p, 40)
    async function inspect(step, selectors) {
      const result = await p.evaluate(selectors => {
        const rects = selectors
          .map(selector => {
            const el = document.querySelector(selector)
            if (!el) return null
            const { left, top, bottom, right, width, height } = el.getBoundingClientRect()
            if (!width || !height || getComputedStyle(el).visibility === 'hidden') return null
            const offscreen =
              left < -0.5 || top < -0.5 || right > innerWidth + 0.5 || bottom > innerHeight + 0.5
            const hit = el.matches('button,a')
              ? el.contains(document.elementFromPoint(left + width / 2, top + height / 2))
              : true
            return { selector, left, right, top, bottom, offscreen, hit }
          })
          .filter(Boolean)
        const errors = []
        for (const [i, a] of rects.entries()) {
          if (a.offscreen || !a.hit) errors.push([a.selector, a.offscreen ? 'outside screen' : 'blocked'])
          for (const b of rects.slice(i + 1)) {
            const x = Math.min(a.right, b.right) - Math.max(a.left, b.left)
            const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
            if (Math.min(x, y) > 1) errors.push([a.selector, b.selector, Math.round(x), Math.round(y)])
          }
        }
        return errors
      }, selectors)
      if (result.length) findings.push([slug, step, result])
      if (shots)
        await p.screenshot({
          path: shots + '/screen-' + slug + '-' + step + '.jpg',
          quality: 93,
          type: 'jpeg',
        })
    }
    const menu = [
      '#title h1',
      '#teaser',
      '#begin',
      '.menu-row button:first-child',
      '.menu-row button:last-child',
      '#fresh',
      '#title .home',
      '#title .upper',
      '.prelude',
    ]
    await inspect('title', menu)
    await p.locator('#begin').tap()
    await frame(p, 143)
    await inspect('chair', [
      '#objective',
      '#score',
      '#hud .upper',
      '#cc',
      '#breath',
      '#advice',
      '#grip-a',
      '#grip-b',
    ])
    await p.locator('#grip-a').tap()
    await frame(p, 27)
    await p.locator('#hud [data-act=pause]').tap()
    await p.locator('#panel [data-act=title]').tap()
    await frame(p, 20)
    await inspect('saved', menu)
    assert.equal(await p.locator('#start-label').innerText(), 'Continue trip')
    await p.evaluate(() => localStorage.clear())
  }
  assert.deepEqual(findings, [])
  console.log(
    'Player layout and tap targets passed on',
    sizes.length,
    'screens, including saved trips and simulated safe areas'
  )
} finally {
  await browser.close()
  app.close()
}
