// Build the Wasm every time, then copy only the files needed for serving.
import './compile.mjs'
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
} from 'node:fs'
import { resolve, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const target = resolve(root, 'dist')
if (existsSync(target) && lstatSync(target).isSymbolicLink()) throw Error('dist is a symbolic link')
rmSync(target, { recursive: true, force: true })
const files = [
  '.nojekyll',
  'index.html',
  'site.css',
  'site.js',
  'lesson.js',
  'common.css',
  'LICENSE',
  'ASSETS.md',
  'NOTICES.md',
  'docs/licenses/blood-MIT.txt',
  'media/trailer.mp4',
  'media/trailer-720.mp4',
  'media/trailer.vtt',
]
function list(folder, filter) {
  for (const name of readdirSync(folder).sort()) {
    if (filter.test(name)) files.push(folder + '/' + name)
  }
}
list('play', /^[\w.-]+\.(js|wasm|css|html|png|webmanifest)$/)
list('art', /^[\w-]+\.(svg|webp)$/)
list('media', /^[\w-]+\.jpg$/)
list('fonts', /^[\w-]+\.(woff2|txt)$/)
for (const k of ['fx', 'voice', 'music']) list('audio/' + k, /^[\w-]+\.mp3$/)

let bytes = 0
for (const key of files) {
  const src = resolve(root, key)
  const stats = lstatSync(src)
  if (!stats.isFile() || (!stats.size && key !== '.nojekyll')) throw Error('Invalid asset ' + key)
  const out = resolve(target, key)
  mkdirSync(dirname(out), { recursive: true })
  cpSync(src, out)
  bytes += stats.size
}
// All runtime references must work with the site below a path prefix.
for (const page of files.filter(s => /\.(html|css)$/.test(s))) {
  const raw = readFileSync(resolve(target, page), 'utf8')
  for (const match of raw.matchAll(/(?:\b(?:src|href|poster|content)=["']|url\(["']?)([^)"'\s#]+)/g)) {
    let ref = match[1].split('?')[0]
    if (!ref.startsWith('.') && !ref.startsWith('/')) continue
    if (ref.endsWith('/')) ref += 'index.html'
    const asset = resolve(target, dirname(page), ref)
    if (relative(target, asset).startsWith('..') || !existsSync(asset) || !statSync(asset).isFile()) {
      throw Error('Broken local reference in ' + page + ' to ' + ref)
    }
  }
}
console.log(
  'Ready to serve',
  files.length,
  'files in dist,',
  (bytes / 1e6).toFixed(1),
  'MB including video.'
)
