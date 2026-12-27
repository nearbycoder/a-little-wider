// Mix the selected Sound recordings to picture. Only the edited public MP3
// stems are needed. Run with --audio to audition a mix before picture lock.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const root = '.work/reel/'
mkdirSync(root, { recursive: true })
const rate = 48000
const tags = JSON.parse(readFileSync('scripts/voice-cuts.json'))
const rateArgs = ['-ar', String(rate), '-ac', '2']
const rawArgs = ['-f', 'f32le', ...rateArgs]
const db = x => 10 ** (x / 20)
const clamp = x => Math.max(0, Math.min(1, x))
const bus = new Float32Array(46 * rate * 2)
const cache = new Map()

function ffmpeg(args) {
  const r = spawnSync('ffmpeg', ['-nostdin', '-y', '-hide_banner', ...args], { maxBuffer: 64000000 })
  if (r.status !== 0) throw Error(r.stderr.toString())
  return r
}
function read(file) {
  if (!cache.has(file)) {
    const { stdout: b } = ffmpeg(['-v', 'error', '-i', file, ...rawArgs, 'pipe:1'])
    cache.set(file, new Float32Array(b.buffer, b.byteOffset, b.length / 4))
  }
  return cache.get(file)
}
function lay(file, at, trim = 0, { pan = 0, stop = Infinity, fade = 0.1, curve = null } = {}) {
  const data = read(file)
  const begin = Math.round(at * rate)
  const end = Math.min(bus.length / 2 - begin, data.length / 2, Math.round(stop * rate))
  const l = Math.sqrt(1 - pan) * db(trim),
    r = Math.sqrt(1 + pan) * db(trim)
  for (let i = 0; i < end; i++) {
    const env =
      (curve ? curve(i / rate) : 1) * clamp((end - i) / (rate * (stop === Infinity ? 0.004 : fade)))
    bus[(i + begin) * 2] += env * l * data[i * 2]
    bus[(i + begin) * 2 + 1] += env * r * data[i * 2 + 1]
  }
}
const voice = [
  [0.74, 'knight', 1.3],
  [2.92, 'props', 2],
  [4.82, 'fork', 2.1],
  [8.25, 'seat', 3],
  [12.15, 'molar', 1.7],
  [16.3, 'mind', 2.35],
  [23.1, 'both', 1.9],
  [26.56, 'another', 2],
  [33.14, 'got', 1.5],
  [34.36, 'backwards', 2],
  [41.16, 'title', 1.4],
  [42.9, 'bites', 1.3],
]
const captions = [
  [0.01, 0.79, '[A coin clinks]'],
  [11.37, 12.22, '[Nell snores]'],
  [19.45, 21.42, '[Springs squeak. A pad clicks into place.]'],
  [25.53, 26.54, '[Chomp! Silence.]'],
  [28.32, 30.4, '[The orchestra races ahead]'],
  [31.97, 33.11, '[Pop!]'],
  [37.77, 39.7, '[A rubber foot squeals]'],
  [39.89, 41.13, '[Another chomp]'],
]
const phrases = []
for (const [at, name, level] of voice) {
  const file = 'media/voice/' + name + '.mp3'
  const len = read(file).length / (2 * rate)
  lay(file, at, level)
  const end = Math.min(45.7, at + Math.max(len, 1.08))
  phrases.push([at, end])
  captions.push([at + 0.08, end, tags[name][3]])
}
const automation = [
  [0, 6],
  [6, 6],
  [10, 4.3],
  [11.4, 1.3],
  [12, 1],
  [16, 1.4],
  [18, -1],
  [20, -0.2],
  [23, -0.8],
  [25.5, -1.8],
  [27.8, -2.4],
  [28.6, -3.3],
  [32, -3.6],
  [37, -3.3],
  [39, -3.8],
  [40.4, -3.8],
  [41, 1],
  [46, 1],
]
function score(t) {
  let index = 1
  while (automation[index][0] < t) ++index
  const [a, v] = automation[index - 1],
    [b, w] = automation[index]
  let duck = 0
  for (const [inPoint, out] of phrases) {
    const shape = Math.min(clamp((t - inPoint + 0.16) / 0.27), clamp((out + 0.32 - t) / 0.43))
    duck = Math.max(duck, shape)
  }
  return db(v + ((w - v) * (t - a)) / (b - a) - duck * (t < 11.48 ? 2.2 : t < 20 ? 6 : 9.6))
}
lay('media/marquee.mp3', 0, 0, { curve: score })
// Times refer to the start of the recording, including the spring windup.
const fx = (name, at, vol = -6, pan = 0, options = {}) =>
  lay('audio/fx/' + name + '.mp3', at, vol, { pan, ...options })
fx('projector', 0, -14, -0.14, { stop: 2.36, fade: 0.65 })
fx('coin', 0.34, 0, -0.34)
fx('creak', 0.74, -6, -0.1)
fx('inhale', 1.46, -14)
for (const [grab, plant, pan] of [
  [2.8, 3.52, -0.32],
  [3.85, 4.57, 0.23],
  [4.99, 5.89, -0.18],
  [6.3, 7.21, 0.14],
  [8.68, 9.32, 0.32],
  [9.64, 10.27, -0.28],
  [10.56, 11.2, 0.13],
  [16.47, 17.11, 0.15],
  [17.4, 18.04, -0.28],
  [18.34, 18.98, 0.36],
  [22.98, 23.62, -0.24],
  [24.02, 24.48, 0.25],
  [28.83, 29.16, 0.21],
  [29.39, 29.78, -0.38],
  [30.16, 30.55, 0.23],
  [30.71, 31.06, -0.32],
  [31.35, 32.32, 0.29],
  [34.76, 35.22, -0.22],
  [35.43, 35.87, 0.24],
  [36.13, 36.53, -0.35],
  [38.14, 38.74, 0.12],
]) {
  fx('lift', grab - 0.19, -5.5, pan)
  fx('plant', plant - 0.02, -4.4, -pan)
}
fx('ting', 7.32, -4, 0.25)
fx('creak', 8.21, -5, 0.24)
fx('exhale', 11.5, -11.4, 0.18)
fx('inhale', 14.31, -15, 0.28)
fx('chirp', 18.05, -8.3, -0.18)
fx('swing', 19.75, -1, 0.12)
fx('creak', 20.77, -2, -0.19)
fx('plant', 21.03, -0.8)
fx('ting', 21.04, -3, 0.22)
fx('squeal', 22.97, -8.7, -0.1)
fx('swing', 24.61, -4, 0.28)
fx('bite', 25.564, -0.7)
fx('xray', 25.8, -8)
fx('coin', 27.99, -1.1, -0.29)
fx('creak', 28.45, -6)
fx('ting', 30.57, -1.7, 0.14)
fx('pop', 32.48, 0.4, 0.32)
fx('catch', 33.46, -4, -0.1)
fx('creak', 33.56, -5, -0.25)
fx('exhale', 34.12, -12.3)
fx('swing', 36.65, -2, -0.12)
fx('plant', 37.64, -0.6)
fx('ting', 37.65, -2, -0.2)
fx('chirp', 38.2, -6, 0.25)
fx('squeal', 39.04, -3, 0.32)
fx('creak', 39.51, -2)
fx('bite', 40.305, -1.4)
fx('xray', 40.54, -6.2)
fx('ting', 41.4, -5, 0.15)
fx('coin', 44.55, -2.8, -0.17)

const format = s => new Date(Math.round(s * 1000)).toISOString().slice(11, 23)
const cues = captions
  .sort((a, b) => a[0] - b[0])
  .map(([a, b, text], i, list) => {
    const until = Math.min(b, (list[i + 1]?.[0] ?? 46) - 0.035)
    return format(a) + ' --> ' + format(until) + '\n' + text
  })
writeFileSync('media/trailer.vtt', 'WEBVTT\n\n' + cues.join('\n\n') + '\n')
writeFileSync(root + 'premix.f32', bus)
function meter(args) {
  const msg = ffmpeg([
    ...args,
    '-vn',
    '-af',
    'loudnorm=I=-16:TP=-2:LRA=12:print_format=json',
    '-f',
    'null',
    '-',
  ]).stderr.toString()
  const loudness = JSON.parse(msg.slice(msg.lastIndexOf('{'), msg.lastIndexOf('}') + 1))
  console.log(args.at(-1), loudness.input_i, 'LUFS', loudness.input_tp, 'dBTP')
  return [+loudness.input_i, +loudness.input_tp]
}
const input = [...rawArgs, '-i', root + 'premix.f32']
let trim = -15.9 - meter(input)[0]
for (let n = 0; n < 3; n++) {
  ffmpeg([
    ...input,
    '-af',
    'volume=' + trim + 'dB,aresample=192000,alimiter=limit=0.551:attack=4:release=70:level=0:latency=1',
    ...rateArgs,
    '-c:a',
    'pcm_s24le',
    root + 'mix.wav',
  ])
  const change = -15.9 - meter(['-i', root + 'mix.wav'])[0]
  if (Math.abs(change) < 0.2) break
  trim += change
}
if (!process.argv.includes('--audio')) {
  // Keep the web player to a single English track. A second in-band
  // mov_text track can displace the external VTT at loadedmetadata.
  ffmpeg([
    '-i',
    root + 'picture.mp4',
    '-i',
    root + 'mix.wav',
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-map_metadata',
    '-1',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '224k',
    '-metadata:s:a:0',
    'language=eng',
    '-metadata',
    'title=A Little Wider | Official gameplay trailer',
    '-movflags',
    '+faststart',
    'media/trailer.mp4',
  ])
  const [lu, tp] = meter(['-i', 'media/trailer.mp4'])
  if (tp > -1.5 || Math.abs(lu + 16) > 1) throw Error('Trailer outside release levels')
}
