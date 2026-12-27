import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import { launch, host } from './harness.mjs'
const require = createRequire(import.meta.url)
const app = await host(process.env.QA_ROOT)
const shots = process.env.QA_CAPTURE
if (shots) await mkdir(shots, { recursive: true })
const failures = []
const report = []
const audit = async (p, label) => {
  if (!(await p.evaluate(() => !!window.axe)))
    await p.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const result = await p.evaluate(async () =>
    (
      await window.axe.run(document, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
        },
      })
    ).violations.map(v => [v.id, v.nodes.slice(0, 5).map(n => n.target.join(' '))])
  )
  if (result.length) report.push([label, result])
}

async function preview(browser, name, w, h, interact = false) {
  const phone = w < h
  const p = await browser.newPage({
    viewport: { width: w, height: h },
    hasTouch: phone,
    deviceScaleFactor: 1,
  })
  p.setDefaultTimeout(16000)
  const slug = name + '-' + w + 'x' + h
  const shot = async (label, fullPage = false) => {
    if (shots)
      await p.screenshot({
        path: shots + '/' + slug + '-' + label + '.jpg',
        type: 'jpeg',
        quality: 93,
        fullPage,
      })
  }
  const click = async sel => {
    const el = p.locator(sel)
    return phone ? el.tap() : el.click()
  }
  const loaded = expression => p.waitForFunction(expression, null, { timeout: 25000 })
  const scroll = selector =>
    p.locator(selector).evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
  p.on('pageerror', e => failures.push([slug, e.message]))
  p.on('response', res => {
    if (res.status() >= 400) failures.push([res.status(), res.url()])
  })
  try {
    await p.goto(app.base)
    await p.evaluate(() => document.fonts.ready)
    const geometry = await p.evaluate(() => {
      const button = document.querySelector('.actions .cta').getBoundingClientRect()
      return [document.documentElement.scrollWidth - innerWidth, button.x, button.width, button.height]
    })
    assert(
      geometry[0] <= 1 && geometry[1] >= 0 && geometry[2] > 84 && geometry[3] >= 37,
      slug + ' ' + geometry
    )
    await shot('hero')
    if (!interact) return
    await click('#crown')
    assert.match(await p.locator('#gold-line').textContent(), /penny/)
    if (w < 741) {
      await click('#nav-toggle')
      await click('a[href="#controls"]')
      await loaded(() => location.hash === '#controls')
      await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    }
    await click('.hero [data-watch]')
    const movie = p.locator('#movie')
    await loaded(() => movie.currentTime > 0.22 || movie.error)
    const initial = await movie.evaluate(v => ({
      width: v.videoWidth,
      height: v.videoHeight,
      error: v.error?.message,
      tracks: v.textTracks.length,
      playing: !v.paused,
      duration: v.duration,
    }))
    assert(
      initial.playing &&
        initial.width === 1920 &&
        initial.height === 1080 &&
        initial.tracks === 1 &&
        Math.abs(initial.duration - 46) < 0.06,
      JSON.stringify(initial)
    )
    await loaded(() => movie.textTracks[0].cues?.length === 20)
    assert.equal(await movie.evaluate(v => v.textTracks[0].mode), 'showing')
    await movie.evaluate(v => {
      v.currentTime = 24.02
    })
    await loaded(() => !movie.seeking && movie.currentTime > 24 && movie.readyState >= 2)
    await movie.evaluate(v => v.pause())
    await shot('movie')
    assert.match(await movie.evaluate(v => v.textTracks[0].activeCues?.[0]?.text || ''), /drop both/)
    await click('#subtitles')
    assert.equal(await movie.evaluate(v => v.textTracks[0].mode), 'disabled')
    await movie.evaluate(v => {
      v.currentTime = 40.54
    })
    await loaded(() => !movie.seeking && movie.currentTime >= 40)
    await click('#subtitles')
    assert.equal(await movie.evaluate(v => v.textTracks[0].mode), 'showing')
    await movie.evaluate(v => {
      v.currentTime = 44.9
      return v.play()
    })
    await loaded(() => movie.ended)
    await p.keyboard.press('Escape')
    await loaded(() => !cinema.open)
    await scroll('#story')
    await click('#listen')
    await loaded(() => clip.currentTime > 0.12)
    await click('#listen')
    assert(await p.locator('#clip').evaluate(e => e.paused))
    await shot('story')
    await scroll('#controls')
    for (const [mode, word] of Object.entries({
      mouse: 'left button',
      touch: 'round grip',
      keyboard: 'Z',
      pad: 'LB',
    })) {
      await click('[data-mode=' + mode + ']')
      assert((await p.locator('#device-line').textContent()).includes(word))
    }
    await click('[data-load="0"]')
    await loaded(() => document.getElementById('test-result').textContent.includes('holds'))
    await click('[data-load="1"]')
    await loaded(() => document.getElementById('test-result').textContent.includes('slips'))
    await shot('manual')
    await click('.drawer summary')
    await p.locator('#wax').focus()
    await p.keyboard.press('Enter')
    assert.match(await p.locator('#scuff').textContent(), /polished/)
    await p.locator('.drawer').evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await shot('tin')
    await scroll('#gallery')
    await click('[data-still=gold]')
    assert.equal(await p.locator('#description').innerText(), 'The gold bridge')
    await click('#still')
    await loaded(() => enlarged.open)
    await p.keyboard.press('ArrowRight')
    assert.equal(await p.locator('#large-title').innerText(), 'The shortcut')
    await p.keyboard.press('Escape')
    await click('#gallery [data-delta="-1"]')
    assert.equal(await p.locator('#index').innerText(), '2 / 6')
    await shot('gallery')
    await click('#credits')
    assert(await p.locator('#credit-roll').isVisible())
    await click('#credit-roll [data-close]')
    await p.evaluate(() => {
      for (const i of document.images) i.loading = 'eager'
    })
    await loaded(() => [...document.images].every(i => !i.src || (i.complete && i.naturalWidth)))
    if (name === 'chromium') await audit(p, slug + ' site')
    await shot('complete', true)
    await click('.stub .cta')
    await p.waitForURL(app.base + 'play/')
    await p.locator('#begin:not(:disabled)').waitFor()
    if (name === 'chromium') await audit(p, slug + ' title')
    await click('#begin')
    await p.locator('#hud').waitFor()
    if (name === 'chromium') await audit(p, slug + ' gameplay')
    await click('#hud [data-act=pause]')
    await click('#panel [data-act=settings]')
    if (name === 'chromium') await audit(p, slug + ' settings')
    console.log(
      slug,
      'navigation, clip, trailer seek/end, 20 captions, both loads, wax, controls, gallery and play passed'
    )
  } catch (e) {
    await shot('error')
    throw e
  } finally {
    await p.close()
  }
}
try {
  for (const name of (process.env.QA_BROWSERS || 'chromium').split(',')) {
    const browser = await launch(name)
    try {
      if (name === 'chromium')
        for (const [w, h] of [
          [320, 568],
          [375, 667],
          [568, 320],
          [844, 390],
          [640, 960],
          [768, 1024],
          [1024, 600],
          [1920, 1080],
        ])
          await preview(browser, name, w, h)
      await preview(browser, name, 1366, 768, true)
      await preview(browser, name, 390, 844, true)
    } finally {
      await browser.close()
    }
  }
  assert.deepEqual(failures, [])
  assert.deepEqual(report, [])
} finally {
  if (report.length) console.log(JSON.stringify(report))
  app.close()
}
