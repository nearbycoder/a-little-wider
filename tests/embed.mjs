// This reader intentionally has a different origin from the files. Using a
// real media element catches failures that a CORS header check alone misses.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { launch, host } from './harness.mjs'

const app = await host(process.env.QA_ROOT)
const shell = createServer((_, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(`<!doctype html><html lang="en"><title>Cross-origin playback test</title>
    <button id="watch">Watch</button><button id="cc">English</button>
    <video width="640" height="360" crossorigin="anonymous" id="film" playsinline controls preload="none">
      <source type="video/mp4" src="${app.base}media/trailer-720.mp4">
      <track kind="captions" srclang="en" label="English" src="${app.base}media/trailer.vtt">
    </video>
    <script>
      const movie=document.getElementById('film')
      document.getElementById('watch').onclick=()=>movie.play()
      document.getElementById('cc').onclick=()=>{movie.textTracks[0].mode='showing'}
    </script></html>`)
}).listen(0, '127.0.0.1')
await once(shell, 'listening')
const reader = 'http://127.0.0.1:' + shell.address().port + '/'
assert.notEqual(new URL(reader).origin, new URL(app.base).origin)
try {
  for (const name of (process.env.QA_BROWSERS || 'chromium').split(',')) {
    const b = await launch(name)
    try {
      const p = await b.newPage()
      const errors = []
      p.on('pageerror', e => errors.push(e.message))
      p.on('response', r => {
        if (r.status() >= 400) errors.push([r.url(), r.status()])
      })
      await p.goto(reader)
      await p.locator('#watch').click()
      await p.locator('#cc').click()
      await p.waitForFunction(
        () =>
          film.error || (film.readyState >= 2 && film.currentTime > 0.15 && film.textTracks[0].cues?.length)
      )
      const state = () =>
        p.locator('#film').evaluate(v => ({
          error: v.error?.message,
          tracks: v.textTracks.length,
          mode: v.textTracks[0]?.mode,
          cues: v.textTracks[0]?.cues?.length,
          active: v.textTracks[0]?.activeCues?.[0]?.text || '',
          audio: v.muted ? 'muted' : 'on',
        }))
      const result = await state()
      assert(
        !result.error &&
          result.tracks === 1 &&
          result.cues === 20 &&
          result.mode === 'showing' &&
          result.audio === 'on',
        JSON.stringify(result)
      )
      await p.locator('#film').evaluate(v => {
        v.pause()
        v.currentTime = 24.38
      })
      await p.waitForFunction(
        () =>
          !film.seeking &&
          film.readyState >= 2 &&
          film.currentTime > 24 &&
          film.textTracks[0].activeCues?.length
      )
      assert.match((await state()).active, /drop both/)
      // CORS also permits reader thumbnails from a sampled frame.
      const pixels = await p.locator('#film').evaluate(v => {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        ctx.drawImage(v, 0, 0, 100, 56)
        return new Set(ctx.getImageData(0, 0, 100, 56).data).size
      })
      assert(pixels > 20, 'The frame decoded but contains no picture')
      await p.locator('#film').evaluate(v => {
        v.currentTime = 43.5
        return v.play()
      })
      await p.waitForFunction(() => film.currentTime > 43.6 && !film.paused)
      assert.match((await state()).active, /bites on the way out/)
      assert.deepEqual(errors, [])
      console.log(name, 'cross-origin movie, English captions, seek and frame sampling passed')
    } finally {
      await b.close()
    }
  }
} finally {
  shell.close()
  app.close()
}
