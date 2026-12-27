// Verify the lightweight movie is the first and only stream on a wide
// touch phone. The 1080p master should be fetched only as a download.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { launch, host } from './harness.mjs'

const app = await host(process.env.QA_ROOT)
const shots = process.env.QA_CAPTURE
if (shots) await mkdir(shots, { recursive: true })
try {
  for (const name of (process.env.QA_BROWSERS || 'chromium').split(',')) {
    const b = await launch(name)
    try {
      const p = await b.newPage({
        viewport: { width: 844, height: 390 },
        hasTouch: true,
        isMobile: name !== 'firefox',
        deviceScaleFactor: 2,
        reducedMotion: 'reduce',
      })
      const videos = [],
        errors = []
      p.on('request', r => {
        if (r.url().endsWith('.mp4')) videos.push(r.url())
      })
      p.on('pageerror', e => errors.push(e.message))
      await p.addInitScript(() =>
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw Error('Storage blocked')
          },
        })
      )
      await p.goto(app.base)
      assert(await p.locator('body.quiet').count())
      if (name === 'chromium') {
        const network = await p.context().newCDPSession(p)
        await network.send('Network.enable')
        await network.send('Network.emulateNetworkConditions', {
          offline: false,
          latency: 90,
          downloadThroughput: 512 * 1024,
          uploadThroughput: 240 * 1024,
        })
      }
      const begun = performance.now()
      await p.locator('.hero [data-watch]').tap()
      await p.waitForFunction(
        () => movie.error || (movie.currentTime > 0.1 && movie.readyState >= 2 && !movie.paused),
        null,
        { timeout: 14000 }
      )
      const ms = Math.round(performance.now() - begun)
      const movie = p.locator('#movie')
      const meta = await movie.evaluate(v => [v.videoWidth, v.videoHeight, v.muted, v.error?.message || ''])
      assert.deepEqual(meta, [1280, 720, false, ''])
      assert(
        videos.length && videos.every(url => url.endsWith('/media/trailer-720.mp4')),
        videos.join(', ')
      )
      assert(await p.locator('#cinema a[download][href="./media/trailer.mp4"]').count())
      await p.waitForFunction(() => movie.textTracks[0].cues?.length === 20)
      await movie.evaluate(v => {
        v.pause()
        v.currentTime = 34.85
      })
      await p.waitForFunction(
        () =>
          movie.currentTime > 34 &&
          movie.readyState >= 2 &&
          !movie.seeking &&
          movie.textTracks[0].activeCues?.length
      )
      assert.match(await movie.evaluate(v => v.textTracks[0].activeCues[0].text), /backwards/)
      if (shots)
        await p.screenshot({ path: shots + '/' + name + '-wide-film.jpg', type: 'jpeg', quality: 91 })
      await p.locator('#cinema [data-close]').tap()
      await p.waitForFunction(() => !cinema.open)
      assert.deepEqual(errors, [])
      console.log(
        name,
        'wide touch, reduced motion, storage denied, startup in',
        ms,
        'ms, 720p only, captions and seek passed'
      )
    } finally {
      await b.close()
    }
  }
} finally {
  app.close()
}
