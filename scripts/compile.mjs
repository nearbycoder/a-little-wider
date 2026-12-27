import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, chmodSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
execFileSync(
  'scripts/blood',
  ['build', 'wider', '--target', 'wasm32-unknown-unknown', '--emit', 'cdylib', '-o', '../play/wider.wasm'],
  { stdio: 'inherit' }
)
chmodSync('play/wider.wasm', 0o644)

// The ABI is deliberately made entirely of f64 fields and nested records.
// Keep offsets and constants out of the host's handwritten source.
const source = ['course', 'contact', 'game']
  .map(name => readFileSync(`simulation/src/${name}.blood`, 'utf8'))
  .join('\n')
const constants = Object.fromEntries(
  [...source.matchAll(/^pub const (\w+): f64 = ([\d.]+)$/gm)].map(([, key, value]) => [key, Number(value)])
)
const structs = {}
for (const [, name, definition] of source.matchAll(/@repr\(C\).*\npub struct (\w+) \{([^}]+)\}/g)) {
  const fields = definition
    .split('\n')
    .map(s => s.trim())
    .filter(s => s && !s.startsWith('//'))
  structs[name] = fields.flatMap(line => {
    const [, field, type] = line.match(/^(\w+): (\w+)/)
    return type === 'f64' ? [field] : structs[type].map(f => field + '.' + f)
  })
}
writeFileSync(
  'play/layout.js',
  '// Generated from the @repr(C) records by npm run compile.\n' +
    Object.entries({ ...structs, ...constants })
      .map(([k, v]) => 'export const ' + k + ' = ' + JSON.stringify(v))
      .join('\n') +
    '\n'
)
const {
  instance: { exports: wasm },
} = await WebAssembly.instantiate(readFileSync('play/wider.wasm'))
wasm.__wasm_call_ctors?.()
if (structs.Game.length * 8 !== wasm.aw_size()) throw Error('Host layout mismatch')
