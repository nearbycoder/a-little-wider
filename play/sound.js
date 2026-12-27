import { lines } from './lines.js'

const names = [
  'lift',
  'plant',
  'click',
  'inhale',
  'exhale',
  'swing',
  'coin',
  'bite',
  'xray',
  'pop',
  'ting',
  'catch',
  'creak',
  'projector',
  'chirp',
  'squeal',
]
const nextFrame = () => new Promise(resolve => setTimeout(resolve, 10))
const url = (channel, name) => new URL('../audio/' + channel + '/' + name + '.mp3', import.meta.url)

// Four stages of gain: source trim, music duck, individual preference,
// then a single safety compressor with dry headroom. No autoplay on load.
export class Sound {
  constructor(settings) {
    this.settings = settings
    this.data = new Map()
    this.buffers = new Map()
    this.active = []
    this.music = null
    this.ctx = null
    this.spoken = 0
    this.volume = 1
    this.cue = 0
    this.primed = false
    this.lastEffect = {}
    this.theme = 'sleep'
  }
  prepare() {
    if (this.primed) return
    this.primed = true
    for (const name of ['quiet', 'popcorn', 'walk']) this.prefetch('voice', name)
    for (const name of ['coin', 'lift', 'plant', 'inhale']) this.prefetch('fx', name)
    this.prefetch('music', 'sleep')
  }
  prefetch(kind, name) {
    if (!this.data.has(name)) {
      this.data.set(
        name,
        fetch(url(kind, name))
          .then(r => {
            if (!r.ok) throw Error('Missing recording')
            return r.arrayBuffer()
          })
          .catch(() => null)
      )
    }
    return this.data.get(name)
  }
  async buffer(kind, name) {
    if (!this.ctx) return null
    if (!this.buffers.has(name)) {
      this.buffers.set(
        name,
        this.prefetch(kind, name).then(async data => {
          if (!data) return null
          // Keep the encoded buffer for a second context after device sleep.
          try {
            return await this.ctx.decodeAudioData(data.slice(0))
          } catch {
            return null
          }
        })
      )
    }
    return this.buffers.get(name)
  }
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')
        this.ctx.resume().catch(() => {})
      return
    }
    const Constructor = window.AudioContext || window.webkitAudioContext
    if (!Constructor) return
    try {
      const ctx = (this.ctx = new Constructor())
      this.master = ctx.createGain()
      const comp = ctx.createDynamicsCompressor()
      comp.threshold.value = -6
      comp.knee.value = 7
      comp.ratio.value = 16
      comp.attack.value = 0.003
      comp.release.value = 0.14
      this.master.connect(comp).connect(ctx.destination)
      this.bus = {}
      for (const k of ['fx', 'music', 'voice']) {
        const bus = (this.bus[k] = ctx.createGain())
        bus.connect(this.master)
      }
      this.duck = ctx.createGain()
      this.duck.connect(this.bus.music)
      this.apply(true)
      const start = ctx.createBufferSource()
      start.buffer = ctx.createBuffer(1, 4, ctx.sampleRate)
      start.connect(this.master)
      start.start(0)
      ctx.resume().catch(() => {})
      this.warm()
    } catch {
      this.ctx = null
    }
  }
  async warm() {
    for (const k of names) {
      this.buffer('fx', k)
      await nextFrame()
    }
    for (const k of ['sleep', 'rush', 'credits']) this.prefetch('music', k)
    for (const k of Object.keys(lines)) {
      this.prefetch('voice', k)
      await nextFrame()
    }
  }
  apply(initial = false) {
    if (!this.ctx) return
    const settings = this.settings
    const adjust = (node, to) => {
      if (initial) node.gain.value = to
      else node.gain.setTargetAtTime(to, this.ctx.currentTime, 0.018)
    }
    for (const k of ['fx', 'music', 'voice']) adjust(this.bus[k], Math.pow(settings[k] / 100, 1.4))
    adjust(this.master, settings.mute ? 0 : 0.8 * this.volume)
  }
  mix(volume) {
    this.volume = volume
    this.apply()
  }
  async play(kind, name, gain, rate = 1, loop = false, guard = null, fade = 0) {
    const ctx = this.ctx
    if (!ctx) return null
    const requested = ctx.currentTime
    const buf = await this.buffer(kind, name)
    if (!buf || (guard && !guard()) || ctx !== this.ctx) return null
    const delay = ctx.currentTime - requested
    if (kind === 'fx' && delay > 0.34) return null
    if (kind === 'voice' && delay > 0.8) return null
    const source = ctx.createBufferSource(),
      level = ctx.createGain()
    source.buffer = buf
    source.loop = loop
    source.playbackRate.value = rate
    level.gain.value = fade ? 0 : gain
    if (fade) level.gain.linearRampToValueAtTime(gain, ctx.currentTime + fade)
    source.connect(level).connect(kind === 'music' ? this.duck : this.bus[kind])
    const track = {
      kind,
      name,
      source,
      level,
      stop: (seconds = 0.06) => {
        const time = ctx.currentTime
        level.gain.cancelScheduledValues(time)
        level.gain.setValueAtTime(level.gain.value, time)
        level.gain.linearRampToValueAtTime(0, time + seconds)
        try {
          source.stop(time + seconds + 0.03)
        } catch {}
      },
    }
    source.onended = () => {
      this.active = this.active.filter(t => t !== track)
      if (kind === 'voice' && !this.active.some(t => t.kind === 'voice')) {
        this.duck.gain.setTargetAtTime(1, ctx.currentTime, 0.21)
      }
    }
    this.active.push(track)
    if (kind === 'voice' && this.settings.voice > 0)
      this.duck.gain.setTargetAtTime(0.36, ctx.currentTime, 0.035)
    source.start()
    return track
  }
  fx(name, gain = 0.6, rate = 1) {
    if (!this.ctx || this.settings.mute || !this.settings.fx) return
    const now = this.ctx.currentTime
    if (now - (this.lastEffect[name] ?? -1) < 0.065) return
    this.lastEffect[name] = now
    this.play('fx', name, gain, rate)
  }
  hush() {
    ++this.spoken
    for (const track of this.active) if (track.kind === 'voice') track.stop(0.05)
  }
  say(name) {
    this.hush()
    if (!this.ctx || !this.settings.voice || this.settings.mute) return
    const id = this.spoken
    this.play('voice', name, name === 'heavy' ? 1.35 : 1, 1, false, () => id === this.spoken)
  }
  score(name) {
    this.theme = name
    ++this.cue
    for (const t of this.active) if (t.kind === 'music') t.stop(0.47)
    if (!name || !this.ctx) return
    const id = this.cue
    this.play(
      'music',
      name,
      name === 'credits' ? 0.81 : 0.89,
      1,
      name !== 'credits',
      () => id === this.cue,
      0.51
    )
  }
  leave() {
    this.hush()
    this.score(null)
    for (const t of this.active) if (t.kind === 'fx') t.stop(0.06)
  }
}

// Play cues are driven by physical events, never by the renderer's frame rate.
export class Guide {
  constructor(sound, book, caption) {
    this.sound = sound
    this.book = book
    this.caption = caption
    this.now = 0
    this.until = 0
    this.cooldown = 0
    this.spoken = ''
    this.ambient = 0
  }
  begin(s, fresh, resumed = false) {
    this.stage = new Set()
    this.was = {
      a: s.a.mode,
      b: s.b.mode,
      phase: 1,
      loaded: s.loaded,
      places: s.places,
      rescues: s.rescues,
      curl: 0,
      tucks: s.tucks,
      drop: s.pickup >= 0.68,
    }
    this.lastSqueak = -10
    this.lastSlide = -10
    this.nextBreath = 0
    this.lastVoice = this.now
    this.intro = fresh
    if (
      this.sound.theme !== (s.loaded ? 'rush' : 'sleep') ||
      !this.sound.active.some(t => t.kind === 'music')
    )
      this.sound.score(s.loaded ? 'rush' : 'sleep')
    if (fresh) this.say('quiet', true)
    if (resumed) {
      this.intro = false
      this.clear()
    }
  }
  advance(dt) {
    this.now += dt
    if (this.spoken && this.now > this.until) {
      this.spoken = ''
      this.caption(null)
    }
  }
  clear() {
    this.sound.hush()
    this.caption(null)
    this.spoken = ''
    this.until = this.now
    this.cooldown = this.now
  }
  say(id, interrupt = false, wait = 1.1) {
    if (!interrupt && this.now < this.cooldown) return false
    this.stage.add(id)
    this.book.heard.add(id)
    this.until = this.now + Math.max(1.7, lines[id].seconds + 0.14)
    this.cooldown = this.until + wait
    this.lastVoice = this.now
    this.spoken = id
    this.caption(lines[id])
    this.sound.say(id)
    return true
  }
  chatter(s) {
    if (this.now < this.cooldown) return
    const used = this.book.heard
    const x = s.x
    const stages = s.loaded
      ? [
          [s.pickup < 7, 'home'],
          [x > 3370, 'basket'],
          [x > 2280 && !used.has('skylight'), 'skylight'],
          [x < 3250 && x > 2180 && !used.has('half'), 'half'],
          [x < 3100 && x > 2400, 'weight'],
          [x < 2520 && x > 1960, 'drop'],
          [x < 2180 && x > 800, 'ends'],
          [x < 666 && x > 298, 'applause'],
        ]
      : [
          [x < 480, 'popcorn'],
          [x < 625 && s.places <= 2, 'walk'],
          [x > 508 && x < 1550, 'saturday'],
          [x < 880, 'feather'],
          [x > 830 && x < 1500, 'silver'],
          [x > 1430 && x < 1920, 'peg'],
          [x > 1630 && x < 1930 && used.has('peg'), 'inbreath'],
          [x > 1920 && x < 3400, 'skylight'],
          [x > 2580 && x < 3580, 'half'],
          [x > 2015 && x < 2750, 'groove'],
          [x > 3350 && x < 3580, 'wider'],
        ]
    for (const [condition, id] of stages) {
      if (!condition || this.stage.has(id)) continue
      if (used.has(id)) {
        const repeat = ['saturday', 'half', 'applause', 'wider', 'ends'].includes(id)
        if (!repeat || this.book.data.deaths % 4 !== 3 || this.now - this.lastVoice < 16) continue
      }
      if (!s.started && ['walk', 'feather'].includes(id) && this.now - this.lastVoice < 9) continue
      this.say(id, false, this.intro ? 0.88 : 1.35)
      return
    }
  }
  observe(s) {
    const z = this.was,
      audio = this.sound
    if (z.phase > s.phase && this.now >= this.nextBreath) {
      const rate = s.loaded ? 1.32 : 1.04
      audio.fx('inhale', 0.23, rate)
      this.nextBreath = this.now + 1.2
    } else if (z.phase < 0.465 && s.phase >= 0.465)
      audio.fx('exhale', s.loaded ? 0.36 : 0.24, s.loaded ? 1.26 : 1)
    for (const name of ['a', 'b']) {
      const p = s[name]
      if (z[name] !== p.mode) {
        const pitch = name === 'a' ? 1 : 0.86
        if (p.mode === 1) audio.fx('lift', 0.4, pitch)
        else if (p.mode === 0) {
          audio.fx('plant', 0.68, pitch)
          if (p.grade === 2) audio.fx('ting', 0.32, pitch * 1.25)
        } else audio.fx('swing', 0.58, 1.45)
      }
      z[name] = p.mode
    }
    if (z.tucks < s.tucks) audio.fx('swing', 0.64, 0.94)
    if (z.rescues < s.rescues) {
      audio.fx('creak', 0.8, 0.8)
      const key = ['held', 'postcard', 'meant', 'coat'][this.book.data.rescues % 4]
      if (this.now > this.until && this.now - this.lastVoice > 4.3) this.say(key)
    }
    if (!z.loaded && s.loaded) {
      audio.fx('pop', 1)
      audio.score('rush')
      this.say('heavy', true, 0.65)
    }
    if (!z.drop && s.pickup >= 0.68) {
      z.drop = true
      audio.fx('catch', 0.9)
    }
    const curl = Math.max(s.a.curl, s.b.curl)
    if (curl > 0.18 && this.now - this.lastSqueak > 1.3) {
      this.lastSqueak = this.now
      audio.fx('chirp', 0.35, 0.88 + curl * 0.4)
      if (!this.book.heard.has('squeaking') && s.supports) this.say('squeaking')
    }
    if (curl > 0.77 && this.now - this.lastSlide > 1.48) {
      this.lastSlide = this.now
      audio.fx('squeal', 0.48, 1.03)
    }
    if (!s.end) this.chatter(s)
    z.phase = s.phase
    z.loaded = s.loaded
    z.tucks = s.tucks
    z.rescues = s.rescues
    z.curl = curl
  }
  crushed(s) {
    this.clear()
    this.sound.fx('bite', 1)
    this.sound.score(null)
    const d = this.book.data.deaths
    const special = s.thumb ? 'thumb' : s.loaded ? 'coat' : s.x > 1640 ? 'gold' : null
    const retry = ['penny', 'rolls', 'helmet', 'sides', 'flat', 'bus']
    this.obit =
      special && !this.book.heard.has(special)
        ? special
        : retry.find(s => !this.book.heard.has(s)) ||
          (d % 4 === 0 ? retry[(d / 4 + 1) % retry.length] : null)
  }
}
