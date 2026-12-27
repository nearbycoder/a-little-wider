// A clean public GET for every served asset. Verify bytes and delivery
// headers and play the remote binary all the way home, twice.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { extname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { simulation } from '../play/simulation.js'
import { trip, express } from '../tests/trip.mjs'

const base = new URL(process.env.LIVE || 'https://nearbycoder.github.io/a-little-wider/')
assert(base.pathname.endsWith('/'), 'LIVE must be the site root including a trailing slash')
const root = new URL('../dist/', import.meta.url)
const asset = file => readFileSync(new URL(file, root))
const hash = body => createHash('sha256').update(body).digest('hex')
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter(d => d.isFile() && !d.name.startsWith('.'))
  .map(d => relative(fileURLToPath(root), join(d.parentPath, d.name)).split(sep).join('/'))
assert(files.length >= 100, 'Run npm run build to populate dist/')
const origin = process.env.EMBED_ORIGIN || 'https://games.nearbycoder.com'
const request = (path, headers = {}) =>
  fetch(new URL(path, base), {
    headers: { 'Cache-Control': 'no-cache', Origin: origin, ...headers },
    credentials: 'omit',
    signal: AbortSignal.timeout(90000),
  })
const types = {
  '.js': ['application/javascript', 'text/javascript'],
  '.wasm': ['application/wasm'],
  '.css': ['text/css'],
  '.html': ['text/html'],
  // The local server uses audio/mpeg. GitHub Pages serves audio/mp3.
  '.mp3': ['audio/mpeg', 'audio/mp3'],
  '.mp4': ['video/mp4'],
  '.vtt': ['text/vtt'],
  '.jpg': ['image/jpeg'],
  '.svg': ['image/svg+xml'],
  '.webp': ['image/webp'],
  '.woff2': ['font/woff2', 'application/font-woff2', 'application/octet-stream'],
}
const binary = 'play/wider.wasm'
let bytes = 0,
  verified = 0,
  wasm
const pending = files.slice()
async function download() {
  while (pending.length) {
    const key = pending.pop()
    const path = key.replace(/index\.html$/, '')
    const res = await request(path)
    assert.equal(res.status, 200, 'HTTP ' + res.status + ' for ' + path)
    const ext = extname(key)
    if (types[ext]) {
      const kind = res.headers.get('content-type')?.split(';')[0]
      assert(types[ext].includes(kind), 'Unexpected MIME type ' + kind + ' for ' + path)
    }
    if (['.mp4', '.vtt', '.mp3', '.jpg'].includes(ext)) {
      const allow = res.headers.get('access-control-allow-origin')
      assert(allow === '*' || allow === origin, 'Missing cross-origin media permission for ' + path)
    }
    if (path === 'play/') assert(!res.headers.has('x-frame-options'), 'Framing is disabled')
    const body = Buffer.from(await res.arrayBuffer())
    assert.equal(hash(body), hash(asset(key)), 'Bytes differ for ' + key)
    if (key === binary) wasm = body
    bytes += body.length
    ++verified
  }
}
await Promise.all(Array.from({ length: 5 }, () => download()))
assert.equal(verified, files.length)
console.log(
  base.href,
  verified,
  'files matched,',
  bytes,
  'bytes. MIME and cross-origin media checks passed.'
)

for (const trailer of ['media/trailer-720.mp4', 'media/trailer.mp4']) {
  const movie = asset(trailer)
  const start = movie.length - 4096
  const r = await request(trailer, { Range: 'bytes=' + start + '-' })
  assert.equal(r.status, 206, 'Trailer is not seekable')
  assert.equal(
    r.headers.get('content-range'),
    'bytes ' + start + '-' + (movie.length - 1) + '/' + movie.length
  )
  assert.deepEqual(Buffer.from(await r.arrayBuffer()), movie.subarray(start))
  console.log(trailer, 'byte-range request and final bytes verified')
}
const module = await WebAssembly.compile(wasm)
assert.equal(WebAssembly.Module.imports(module).length, 0)
console.log('Public Blood Wasm SHA-256', hash(wasm))
for (const replay of [trip, express]) {
  const { tick, s } = simulation(await WebAssembly.instantiate(module))
  for (const input of replay(s)) tick(...input)
  assert.equal(s.end, 2)
  assert.equal(s.places, replay === trip ? 55 : 49)
  assert.equal(s.rescues, replay === trip ? 0 : 2)
  console.log(
    'Verified',
    replay.name,
    'in',
    s.clock.toFixed(3),
    'seconds with',
    s.places,
    'sets and',
    s.rescues,
    'rescues'
  )
}
