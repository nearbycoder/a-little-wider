import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { resolve, extname, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.vtt': 'text/vtt',
}
export function server(root, mount = '/') {
  return createServer((req, res) => {
    try {
      let url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      if (!url.startsWith(mount)) throw Error('Path outside project')
      const path = url.slice(mount.length)
      if (path.includes('\\') || path.split('/').some(segment => segment.startsWith('.')))
        throw Error('Private or relative paths')
      const file = resolve(root, path + (path.endsWith('/') || !path ? 'index.html' : ''))
      if (!file.startsWith(resolve(root) + sep)) throw Error('Invalid path')
      const stats = statSync(file)
      if (stats.isDirectory()) {
        res.writeHead(301, { location: url + '/' })
        return res.end()
      }
      const size = stats.size
      let start = 0,
        end = size - 1
      let status = 200
      res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream')
      res.setHeader('Accept-Ranges', 'bytes')
      res.setHeader('Access-Control-Allow-Origin', '*')
      res.setHeader('Cache-Control', 'no-store')
      const match = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
      if (match) {
        start = Number(match[1])
        end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1
        if (start > end) {
          res.writeHead(416)
          return res.end()
        }
        res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`)
        status = 206
      }
      res.writeHead(status, { 'Content-Length': end - start + 1 })
      if (req.method === 'HEAD') return res.end()
      createReadStream(file, { start, end }).pipe(res)
    } catch {
      res.writeHead(404)
      res.end('Not found')
    }
  })
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 4317)
  const root = fileURLToPath(new URL('../', import.meta.url))
  server(root).listen(port, '127.0.0.1', () => console.log('A Little Wider at http://127.0.0.1:' + port))
}
