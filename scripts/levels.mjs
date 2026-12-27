// Measure the *decoded* final files, including any overshoot added by lossy
// encoding. FFmpeg's loudnorm oversamples for the true peak measurement.
import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const groups = ['audio/voice', 'media/voice', 'audio/fx', 'audio/music']
const files = groups.flatMap(group =>
  readdirSync(group)
    .filter(f => f.endsWith('.mp3'))
    .map(f => group + '/' + f)
)
files.push('media/marquee.mp3', 'media/trailer.mp4', 'media/trailer-720.mp4')
const peaks = new Map()
for (const file of files) {
  const m = spawnSync(
    'ffmpeg',
    [
      '-nostdin',
      '-hide_banner',
      '-nostats',
      '-threads',
      '1',
      '-i',
      file,
      '-vn',
      '-af',
      'loudnorm=I=-16:TP=-2:LRA=12:print_format=json',
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8' }
  )
  if (m.error) throw m.error
  assert.equal(m.status, 0, m.stderr)
  const json = m.stderr.slice(m.stderr.lastIndexOf('{'), m.stderr.lastIndexOf('}') + 1)
  const result = JSON.parse(json)
  const peak = Number(result.input_tp),
    loudness = Number(result.input_i)
  assert(Number.isFinite(peak) && peak <= -1.5, file + ' true peak ' + peak)
  if (file.endsWith('.mp4')) {
    console.log(file, loudness, 'LUFS,', peak, 'dBTP')
    assert(Math.abs(loudness + 16) < 1)
  }
  const group = groups.find(prefix => file.startsWith(prefix)) || file
  peaks.set(group, Math.max(peak, peaks.get(group) ?? -Infinity))
}
for (const [group, value] of peaks) console.log(group, 'highest true peak', value, 'dBTP')
console.log(files.length, 'encoded files checked')
