// npm run stills, npm run trailer or node scripts/record.mjs 2.4 18.6 ...
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { launch, host } from '../tests/harness.mjs'
const folder = '.work/reel'
await mkdir(folder, { recursive: true })
const app = await host()
const b = await launch()
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
  p.on('pageerror', err => console.error(err))
  await p.goto(app.base + 'scripts/studio.html')
  await p.waitForFunction(() => window.printFrame, null, { timeout: 25000 })
  const capture = async (input, quality = 0.972) =>
    Buffer.from(await p.evaluate(([n, q]) => window.printFrame(n, q), [input, quality]), 'base64')
  if (process.argv.includes('--stills')) {
    const names = await p.evaluate(() => window.plates)
    for (const name of names) {
      await writeFile('media/' + name + '.jpg', await capture(name, 0.937))
      console.log('Captured', name)
    }
  } else if (process.argv.includes('--trailer')) {
    const fps = 30
    const digest = createHash('sha256')
    const enc = spawn(
      'ffmpeg',
      [
        '-nostdin',
        '-loglevel',
        'warning',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-c:v',
        'mjpeg',
        '-i',
        'pipe:0',
        '-filter_threads',
        '1',
        '-vf',
        'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-c:v',
        'libx264',
        // Serial VBV decisions keep the encoded stream reproducible.
        '-threads',
        '1',
        '-profile:v',
        'high',
        '-level:v',
        '4.1',
        '-g',
        '60',
        '-crf',
        '17',
        '-preset',
        'medium',
        '-maxrate',
        '8200k',
        '-bufsize',
        '14M',
        '-an',
        folder + '/picture.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] }
    )
    const finished = once(enc, 'exit')
    try {
      for (let frame = 0; frame < 46 * fps; frame++) {
        if (frame % (fps * 5) === 0) console.log('Capturing second', frame / fps)
        const jpeg = await capture(frame / fps)
        digest.update(jpeg)
        if (!enc.stdin.write(jpeg)) await once(enc.stdin, 'drain')
      }
    } finally {
      enc.stdin.end()
    }
    if ((await finished)[0]) throw Error('Video encoding failed')
    console.log('Captured frame stream SHA-256', digest.digest('hex'))
  } else {
    for (const num of process.argv.slice(2)) {
      await writeFile(folder + '/' + num + '.jpg', await capture(Number(num)))
    }
  }
} finally {
  await b.close()
  app.close()
}
