// Make the lightweight site movie directly from the published 1080p
// master. Preserve the exact AAC track, running time and caption timing.
import { spawnSync } from 'node:child_process'
import { mkdirSync, statSync } from 'node:fs'

const work = '.work/reel'
const output = 'media/trailer-720.mp4'
mkdirSync(work, { recursive: true })
for (const pass of [1, 2]) {
  const job = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-nostdin',
      '-nostats',
      '-loglevel',
      'warning',
      '-y',
      '-threads',
      '2',
      '-i',
      'media/trailer.mp4',
      '-map',
      '0:v:0',
      '-map',
      '0:a:0',
      '-filter_threads',
      '1',
      '-vf',
      'scale=1280:720:flags=lanczos,format=yuv420p',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-c:v',
      'libx264',
      '-threads',
      '1',
      '-preset',
      'slow',
      '-profile:v',
      'high',
      '-level:v',
      '3.1',
      '-g',
      '30',
      '-keyint_min',
      '15',
      '-b:v',
      '1690k',
      '-maxrate',
      '2250k',
      '-bufsize',
      '4000k',
      '-pass',
      String(pass),
      '-passlogfile',
      work + '/stream',
      ...(pass === 1 ? ['-an', '-f', 'null', '-'] : ['-c:a', 'copy', '-movflags', '+faststart', output]),
    ],
    { stdio: 'inherit' }
  )
  if (job.error) throw job.error
  if (job.status !== 0) throw Error('Streaming encode failed on pass ' + pass)
  console.log('Streaming encode pass', pass, 'complete')
}
const size = statSync(output).size
if (size > 12e6) throw Error('Streaming file exceeded the 12 MB budget')
console.log(output, (size / 1e6).toFixed(2), 'MB')
