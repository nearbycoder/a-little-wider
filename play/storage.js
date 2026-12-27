const key = 'a-little-wider.1'
const item = sub => key + '.' + sub
function read(sub) {
  try {
    return JSON.parse(localStorage.getItem(item(sub)))
  } catch {
    return null
  }
}
function write(sub, data) {
  try {
    if (data === null) localStorage.removeItem(item(sub))
    else localStorage.setItem(item(sub), JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
function accessible() {
  try {
    return !!window.localStorage
  } catch {
    return false
  }
}
export function preferences() {
  const prefs = read('sound')
  const defaults = {
    music: 55,
    voice: 95,
    fx: 80,
    mute: false,
    captions: true,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
  const settings = { ...defaults }
  if (prefs && typeof prefs === 'object')
    for (const k of Object.keys(settings)) {
      if (typeof prefs[k] !== typeof defaults[k]) continue
      if (typeof prefs[k] === 'number' && !(prefs[k] >= 0 && prefs[k] <= 100)) continue
      settings[k] = prefs[k]
    }
  return settings
}
export class Book {
  constructor() {
    const prev = read('book') || {}
    this.data = {
      deaths: 0,
      wins: 0,
      best: 0,
      fast: 0,
      fewest: 0,
      rescues: 0,
      steady: 0,
      wedges: 0,
      played: 0,
    }
    for (const k of Object.keys(this.data))
      if (Number.isFinite(prev[k]) && prev[k] >= 0) this.data[k] = prev[k]
    this.heard = Array.isArray(prev.heard)
      ? new Set(prev.heard.filter(v => typeof v === 'string'))
      : new Set()
    this.save = read('chair')
    this.local = accessible()
  }
  update(prefs) {
    this.local = write('sound', prefs)
  }
  commit() {
    this.local = write('book', { ...this.data, heard: [...this.heard] })
  }
  keep(sim) {
    const s = sim.s
    if (s.end || !s.started) return
    this.data.best = Math.max(this.data.best, s.best)
    this.save = sim.serialize()
    this.local = write('chair', this.save)
    this.commit()
  }
  clear() {
    this.save = null
    write('chair', null)
  }
  finish(s) {
    const b = this.data
    this.clear()
    b.best = Math.max(b.best, s.best)
    b.rescues += s.rescues
    b.wedges += s.wedges
    if (s.end === 1) b.deaths++
    if (s.end === 2) {
      b.wins++
      if (!s.tucks) b.steady++
      if (!b.fast || s.clock < b.fast) b.fast = s.clock
      if (!b.fewest || s.places < b.fewest) b.fewest = s.places
    }
    this.commit()
  }
}
export function stamp(seconds, decimals = false) {
  const n = Math.floor(seconds)
  return (
    Math.floor(n / 60) +
    ':' +
    String(n % 60).padStart(2, '0') +
    (decimals ? '.' + Math.floor((seconds - n) * 10) : '')
  )
}
