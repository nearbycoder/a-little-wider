// Optional production notes in executable form. The game builds from the
// final MP3s. Unedited Sound takes and continuation data are not distributed.
import { readFileSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

function ffmpeg(...args) {
  const run = spawnSync('ffmpeg', ['-nostdin', '-hide_banner', '-loglevel', 'info', '-y', ...args], {
    encoding: 'utf8',
  })
  if (run.status !== 0) throw Error(run.stderr)
  return run.stderr
}
const path = n => '.work/sound/' + n + '.wav'
function length(file) {
  return +spawnSync(
    'ffprobe',
    ['-v', 'error', '-of', 'csv=p=0', '-show_entries', 'format=duration', file],
    { encoding: 'utf8' }
  ).stdout
}
function cut(name, start, end, destination, kind) {
  const speech = kind === 'voice'
  const music = kind === 'music'
  const src = path(name)
  const track = ['-ss', String(start), '-t', String(end - start), '-i', src]
  // Reduce extended inter-phrase rests, keep breathing room and natural
  // consonant tails. All splice points are taken in measured silence.
  const pauses = speech ? ffmpeg(...track, '-af', 'silencedetect=n=-46dB:d=0.68', '-f', 'null', '-') : ''
  const rests = [...pauses.matchAll(/silence_start: (\S+)\s.*?silence_end: (\S+)/g)]
    .map(m => [+m[1], +m[2]])
    .filter(([a, b]) => a > 0.04 && b < end - start - 0.05)
  const trims = rests.map(([a, b]) => 'between(t,' + (a + 0.23) + ',' + (b - 0.17) + ')')
  const cleanup = speech
    ? 'pan=mono|c0=0.5*c0+0.5*c1,aresample=32000,aformat=sample_fmts=fltp,highpass=f=62,'
    : 'anull,'
  const trim = trims.length
    ? "asetnsamples=n=128:p=0,aselect='not(" + trims.join('+') + ")',asetpts=N/SR/TB,"
    : ''
  const pre = cleanup + trim
  const duration = end - start - rests.reduce((total, [a, b]) => total + b - a - 0.4, 0)
  const analysis = ffmpeg(...track, '-af', pre + 'loudnorm=print_format=json', '-f', 'null', '-')
  const meters = JSON.parse(analysis.slice(analysis.lastIndexOf('{'), analysis.lastIndexOf('}') + 1))
  const level = speech ? -18 : music ? -18 : -19
  // A mono conversion can otherwise choose a different gain matrix for
  // codec output than for analysis. Keep the entire speech chain in float,
  // apply light peak control and measure the decoded encode as a last gate.
  const boost = Math.min(level - Number(meters.input_i), (speech ? 3 : -2.5) - Number(meters.input_tp))
  const limiter = speech ? 'alimiter=limit=0.698:attack=5:release=72:level=0:latency=1,' : ''
  const tail = music ? 0.22 : Math.min(0.04, duration / 6)
  const fx =
    pre +
    'volume=' +
    boost.toFixed(3) +
    'dB,' +
    limiter +
    'afade=in:st=0:d=0.007,afade=out:st=' +
    (duration - tail).toFixed(3) +
    ':d=' +
    tail
  ffmpeg(
    ...track,
    '-af',
    fx,
    '-ar',
    speech ? '32000' : '44100',
    '-map_metadata',
    '-1',
    '-codec:a',
    'libmp3lame',
    '-q:a',
    music ? '2' : '3',
    destination
  )
  const readback = ffmpeg('-i', destination, '-af', 'loudnorm=print_format=json', '-f', 'null', '-')
  const actual = JSON.parse(readback.slice(readback.lastIndexOf('{'), readback.lastIndexOf('}') + 1))
  if (!(Number(actual.input_tp) <= -1.5)) throw Error(destination + ' too hot, dBTP ' + actual.input_tp)
  console.log(destination, actual.input_i, 'LUFS', actual.input_tp, 'dBTP')
  return Math.round(length(destination) * 1000) / 1000
}

if (process.argv.includes('--voice')) {
  const cuts = JSON.parse(readFileSync('scripts/voice-cuts.json'))
  let promo = false
  const lines = {}
  for (const [name, [src, start, end, text]] of Object.entries(cuts)) {
    if (name === 'knight') promo = true
    const output = (promo ? 'media' : 'audio') + '/voice/' + name + '.mp3'
    const seconds = cut(src, start, end, output, 'voice')
    if (!promo) lines[name] = { text, seconds, speaker: src === 'nell2' ? 'Nell' : 'Projectionist' }
  }
  writeFileSync(
    'play/lines.js',
    '// Captions and the length of each edited line, in seconds.\nexport const lines = ' +
      JSON.stringify(lines, null, 2) +
      '\n'
  )
}
if (process.argv.includes('--score')) {
  const cuts = JSON.parse(readFileSync('scripts/score-cuts.json'))
  for (const [name, [src, begin, end, kind]] of Object.entries(cuts)) {
    const output = (name === 'marquee' ? 'media/' : 'audio/' + kind + '/') + name + '.mp3'
    cut(src, begin, end ?? length(path(src)), output, kind)
  }
}
