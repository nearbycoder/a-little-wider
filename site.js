import { preferences } from './play/storage.js'
const $ = name => document.getElementById(name)
const all = selector => [...document.querySelectorAll(selector)]
const symbol = (parent, key) => parent.querySelector('use')?.setAttribute('href', './art/icons.svg#' + key)
const prefs = preferences()
const reduced = prefs.reduced || matchMedia('(prefers-reduced-motion:reduce)').matches
if (reduced) document.body.classList.add('quiet')
const mobile = matchMedia('(max-width:740px)')
const nav = $('nav-toggle')
function expand(open) {
  nav.closest('nav').classList.toggle('expanded', open)
  nav.setAttribute('aria-expanded', String(open))
  nav.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation')
  symbol(nav, open ? 'close' : 'menu')
}
nav.addEventListener('click', () => {
  const open = nav.getAttribute('aria-expanded') === 'false'
  expand(open)
  if (open) $('nav-menu').querySelector('a').focus({ preventScroll: true })
})
document.addEventListener('focusin', e => {
  if (!e.target.closest('.bar') && nav.getAttribute('aria-expanded') === 'true') expand(false)
})
mobile.addEventListener('change', () => expand(false))
document.addEventListener('click', e => {
  if (!nav.contains(e.target)) expand(false)
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.getAttribute('aria-expanded') === 'true') {
    expand(false)
    nav.focus()
  }
})

function fx(key) {
  if (prefs.mute || !prefs.fx) return
  const sound = new Audio('./audio/fx/' + key + '.mp3')
  sound.volume = (0.54 * prefs.fx) / 100
  sound.play().catch(() => {})
}
const clip = $('clip')
const listen = $('listen')
function stop() {
  clip.pause()
  clip.currentTime = 0
  listen.setAttribute('aria-pressed', 'false')
  symbol(listen, 'sound')
}
listen.setAttribute('aria-label', 'Listen to the projectionist. Easy now. Just a little wider.')
listen.addEventListener('click', () => {
  if (!clip.paused) {
    stop()
    return
  }
  listen.setAttribute('aria-pressed', 'true')
  symbol(listen, 'pause')
  clip.volume = 0.87
  clip.play().catch(stop)
})
clip.addEventListener('ended', stop)

const dialog = $('cinema'),
  video = $('movie')
const english = video.querySelector('track').track
function syncCaptions() {
  $('subtitles').setAttribute('aria-pressed', String(english.mode === 'showing'))
}
// Some WebKit hosts leave even a default track disabled at metadata time.
// Enable it for the first screening, then follow the viewer's own choice.
video.addEventListener(
  'playing',
  () => {
    english.mode = 'showing'
    syncCaptions()
  },
  { once: true }
)
video.textTracks.addEventListener('change', syncCaptions)
$('subtitles').addEventListener('click', () => {
  english.mode = english.mode === 'showing' ? 'disabled' : 'showing'
  syncCaptions()
})
function show(panel) {
  stop()
  if (!panel.open) panel.showModal()
}
for (const a of all('[data-watch]')) {
  a.addEventListener('click', e => {
    if (!dialog.showModal || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    show(dialog)
    if (video.ended) video.currentTime = 0
    video.play().catch(() => {})
  })
}
dialog.addEventListener('close', () => video.pause())
for (const panel of all('dialog')) {
  panel.addEventListener('click', e => {
    if (e.target === panel || e.target.closest('[data-close]')) panel.close()
  })
}
$('credits').addEventListener('click', () => show($('credit-roll')))
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stop()
    video.pause()
  }
})

const devices = {
  mouse: [
    'Hold the <strong>left button</strong> for red or the <strong>right button</strong> for teal. Drag the rear prop past the other. Release to plant.',
    'Hold both buttons',
  ],
  keyboard: [
    'Hold <strong>Z</strong> for red or <strong>X</strong> for teal. Use <strong>← →</strong> to pass the other prop and <strong>↑ ↓</strong> to tilt. Let go to plant. Escape pauses.',
    'Hold Z and X',
  ],
  touch: [
    'Drag a <strong>striped prop</strong> past the other, or hold its <strong>round grip</strong> and slide your thumb to steer. Lift your finger to plant.',
    'Use two fingers',
  ],
  pad: [
    'Hold <strong>LB</strong> for red or <strong>RB</strong> for teal. Move the rear prop with the left stick or D-pad. Release to plant. A selects and Start pauses.',
    'Hold both bumpers',
  ],
}
function mode(name) {
  for (const btn of all('[data-mode]')) btn.setAttribute('aria-pressed', String(btn.dataset.mode === name))
  const [instructions, action] = devices[name]
  $('device-line').innerHTML = instructions
  $('tuck').innerHTML =
    '<strong>Feeling brave?</strong> ' + action + ' on an inhale and swing over the missing tooth.'
}
for (const btn of all('[data-mode]')) btn.addEventListener('click', () => mode(btn.dataset.mode))
mode(matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse')

// The observer may warm the simulation, but only the visitor picks a load
// or starts playback. Keep that intent even when the module is in flight.
const demo = $('demo')
const replay = $('demo-play')
const result = $('test-result')
const choices = all('[data-load]')
let lesson = null
let preparing = false
let load = 0
let step = 0
let playing = false
let raf = 0
let lastFrame = 0

function previewButton(done = false) {
  replay.setAttribute(
    'aria-label',
    playing ? 'Pause demonstration' : done ? 'Replay demonstration' : 'Play demonstration'
  )
  symbol(replay, playing ? 'pause' : done ? 'reset' : 'play')
}
function pause(done = false) {
  cancelAnimationFrame(raf)
  raf = 0
  playing = false
  previewButton(done)
}
function advanceDemo(now) {
  if (!playing) return
  if (reduced || now - lastFrame >= 28) {
    step += Math.min(8, (now - lastFrame) * 0.12)
    lastFrame = now
    if (lesson(load, reduced ? Infinity : step)) {
      result.textContent = load ? 'The loaded chair slips.' : 'The empty chair holds.'
      step = 0
      pause(true)
      return
    }
  }
  raf = requestAnimationFrame(advanceDemo)
}
function showDemo() {
  result.textContent = ''
  if (!reduced || !playing) lesson(load, step)
  if (!playing) return
  lastFrame = performance.now()
  if (reduced) advanceDemo(lastFrame)
  else raf = requestAnimationFrame(advanceDemo)
}
async function prepare() {
  if (preparing || lesson) return
  preparing = true
  demo.setAttribute('aria-busy', 'true')
  result.textContent = 'Setting the props…'
  try {
    const module = await import('./lesson.js')
    lesson = await module.prepare($('tooth'))
    // Read the latest choice once, after both JavaScript and Wasm arrive.
    showDemo()
  } catch {
    pause()
    result.textContent = 'Couldn’t load the chair. Press play to retry.'
  } finally {
    preparing = false
    demo.setAttribute('aria-busy', 'false')
  }
}
function select(n = null) {
  cancelAnimationFrame(raf)
  if (n !== null) {
    step = 0
    load = n
    for (const k of choices) k.setAttribute('aria-pressed', String(+k.dataset.load === load))
  }
  playing = true
  previewButton()
  if (lesson) showDemo()
  else prepare()
}
for (const k of choices) k.addEventListener('click', () => select(+k.dataset.load))
replay.addEventListener('click', () => (playing ? pause() : select()))
if ('IntersectionObserver' in window) {
  const observe = new IntersectionObserver(
    entries => {
      if (entries.at(-1).isIntersecting) prepare()
      else if (playing) {
        // A fast scroll can leave an older "outside" notification queued.
        const bounds = demo.getBoundingClientRect()
        if (bounds.bottom < -220 || bounds.top > innerHeight + 220) pause()
      }
    },
    { rootMargin: '220px' }
  )
  observe.observe(demo)
} else prepare()

const rack = all('[data-still]')
const enlarge = $('enlarged')
let chosen = 0
function choose(i) {
  chosen = (i + rack.length) % rack.length
  rack.forEach((b, index) => b.setAttribute('aria-pressed', String(index === chosen)))
  const btn = rack[chosen]
  const img = btn.querySelector('img')
  const label = btn.querySelector('span').textContent
  $('index').textContent = chosen + 1 + ' / ' + rack.length
  $('description').textContent = label
  $('large-title').textContent = label
  for (const k of [$('still').querySelector('img'), $('still-full')]) {
    k.src = img.src
    k.alt = img.alt
  }
  $('still').href = img.src
  $('download-still').href = img.src
}
for (const [i, btn] of rack.entries()) btn.addEventListener('click', () => choose(i))
for (const btn of all('[data-delta]'))
  btn.addEventListener('click', () => choose(chosen + +btn.dataset.delta))
$('still').addEventListener('click', e => {
  if (!enlarge.showModal || e.metaKey || e.ctrlKey || e.shiftKey) return
  e.preventDefault()
  choose(chosen)
  show(enlarge)
})
for (const area of [enlarge, $('gallery')]) {
  area.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      choose(chosen + (e.key === 'ArrowRight' ? 1 : -1))
      if (rack.includes(e.target)) rack[chosen].focus()
    }
  })
}
for (const area of [$('still'), $('still-full')]) {
  let start = null
  area.addEventListener(
    'touchstart',
    e => {
      start = e.touches.length === 1 ? e.touches[0] : null
    },
    { passive: true }
  )
  area.addEventListener(
    'touchend',
    e => {
      if (!start || !e.cancelable) return
      const dx = e.changedTouches[0].clientX - start.clientX
      const dy = e.changedTouches[0].clientY - start.clientY
      if (Math.abs(dx) > 46 && Math.abs(dx) > 2 * Math.abs(dy)) {
        e.preventDefault()
        choose(chosen - Math.sign(dx))
      }
      start = null
    },
    { passive: false }
  )
}

// The tooth pays out pennies. The tin in the drawer polishes a knight.
const crown = $('crown'),
  line = $('gold-line')
let gold = 0,
  remove,
  wax = 0
function scatter() {
  if (reduced || !crown.animate) return
  for (let i = 0; i < 7; i++) {
    const dot = document.createElement('i')
    dot.className = 'speck'
    crown.append(dot)
    const x = (Math.random() - 0.5) * 145
    const y = 90 + Math.random() * 109
    const motion = dot.animate(
      [
        { transform: 'translate(0,0)' },
        { transform: 'translate(' + x * 0.46 + 'px,-27px) rotateY(230deg)', offset: 0.32 },
        { transform: 'translate(' + x + 'px,' + y + 'px) rotateY(750deg)', opacity: 0 },
      ],
      { duration: 740 + Math.random() * 520, delay: i * 40 }
    )
    motion.onfinish = () => dot.remove()
  }
}
crown.addEventListener('click', () => {
  gold++
  fx(gold % 3 ? 'ting' : 'coin')
  scatter()
  clearTimeout(remove)
  line.textContent =
    gold % 3 === 0 ? 'Free refills!' : gold % 3 === 1 ? 'Clink! A spare penny.' : 'One more knight.'
  remove = setTimeout(() => {
    line.textContent = ''
  }, 2450)
})
$('wax').addEventListener('click', () => {
  const drawer = $('wax').closest('.inside')
  drawer.classList.remove('polished')
  void drawer.offsetWidth
  drawer.classList.add('polished')
  $('scuff').textContent = [
    'Visor polished. Odds unchanged.',
    'He can see the future. It’s flat.',
    'That’s enough wax, Sir Clove.',
  ][wax++ % 3]
  fx(wax % 2 ? 'chirp' : 'ting')
})
if (!reduced) {
  const dots = document.querySelector('.motes')
  for (let i = 0; i < 29; i++) {
    const speck = document.createElement('i')
    speck.style.cssText =
      'left:' +
      Math.random() * 100 +
      '%;top:' +
      (26 + Math.random() * 71) +
      '%;animation-delay:-' +
      Math.random() * 11 +
      's;animation-duration:' +
      (7 + Math.random() * 8) +
      's'
    dots.append(speck)
  }
}
