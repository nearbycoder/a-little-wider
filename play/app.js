import { boot } from './simulation.js'
import { World } from './world.js'
import { Resolution } from './resolution.js'
import { Guide, Sound } from './sound.js'
import { Controls } from './controls.js'
import { Book, preferences, stamp } from './storage.js'
import { Menu } from './menu.js'
import { Film, END_TIME, theatre } from './film.js'
import { clamp, smooth, mint, cherry, gold } from './paint.js'

const $ = id => document.getElementById(id)
const root = $('game'),
  cv = $('stage'),
  c = cv.getContext('2d', { alpha: false })
const stars = $('stars'),
  sky = stars.getContext('2d')
const prefs = preferences(),
  book = new Book(),
  audio = new Sound(prefs)
const film = new Film(),
  panel = new Menu(book, prefs)
const guide = new Guide(audio, book, caption)
const names = ['The front teeth', 'The milk steps', 'The gold bridge', 'The needle’s eye', 'The last molar']
const resolution = new Resolution()
const TICK = 1 / 120
const flags = [...document.querySelectorAll('.route b')]
const route = document.querySelector('.route')
const breath = document.querySelector('.breath-track i')
const danger = document.querySelector('#danger i')
const grips = [$('grip-a'), $('grip-b')]
const shortcuts = {
  mouse: [
    'Left',
    'Right',
    'Hold left and drag right. Pass the teal prop.',
    'Now hold right and pass the red prop.',
  ],
  keyboard: [
    'Z',
    'X',
    'Hold Z and press → to pass teal. Release Z to plant.',
    'Now hold X and press → to pass red.',
  ],
  touch: ['I', 'II', 'Drag the red prop past the teal one.', 'Drag the teal prop past the red one.'],
  pad: [
    'LB',
    'RB',
    'Hold LB. Move the stick right past teal, then release.',
    'Use RB to move teal past red.',
  ],
}
let scene,
  sim,
  s,
  controls,
  ready = false
let view = 'title',
  age = 0,
  startTime = 0,
  uiTime = 0,
  lastSave = 0,
  skipToReplay = false
let delay = 0,
  deathVoice = false,
  radiograph = false,
  stack = [],
  focusBefore = null
let width = 0,
  height = 0,
  dpr = 1,
  previous = 0,
  canvasTime = 0,
  lag = 0
let firstVisit = false,
  lastInput = '',
  retryInfo = '',
  frontBest = 0,
  storedCaptions = null
let regrip = false
const active = () => view === 'play' && !panel.type

function caption(line) {
  storedCaptions = line
  if (!line || !prefs.captions) return void ($('cc').hidden = true)
  $('cc').dataset.speaker = line.speaker
  $('cc').firstElementChild.textContent = (line.speaker === 'Nell' ? 'Nell  ·  ' : '') + line.text
  $('cc').hidden = false
}
function settings() {
  root.classList.toggle('reduced', prefs.reduced)
  for (const el of document.querySelectorAll('.volume')) {
    el.querySelector('use').setAttribute('href', '../art/icons.svg#' + (prefs.mute ? 'mute' : 'sound'))
    el.setAttribute('aria-label', prefs.mute ? 'Unmute' : 'Mute')
    el.title = (prefs.mute ? 'Unmute' : 'Mute') + ' (M)'
  }
  caption(storedCaptions)
  audio.apply()
}
function updateSound() {
  settings()
  book.update(prefs)
}
function sizeCanvas(canvas, ratio) {
  const w = Math.floor(width * ratio)
  const h = Math.floor(height * ratio)
  if (canvas.width === w && canvas.height === h) return
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0)
}
function sizeStage() {
  dpr = resolution.ratio(width, height, devicePixelRatio)
  sizeCanvas(cv, dpr)
  scene?.place(width, height, dpr, width / height < 0.9)
}
function resize() {
  width = root.clientWidth
  height = root.clientHeight
  if (!height || !width) return
  resolution.clear()
  sizeStage()
  sizeCanvas(stars, Math.min(dpr, 1.4))
  scene?.follow(s, 0, prefs.reduced, true)
  render()
}
function nearest(x, y) {
  const distances = [s.a, s.b].map(p => {
    const [u, v] = scene.screen(p.x, (p.bottom - p.top) / 2)
    const pos = u + clamp((v - y) / (s.jaw * scene.scale), -1, 1) * scene.scale * p.lean * 0.5
    return Math.abs(pos - x)
  })
  return distances[0] <= distances[1] ? 0 : 1
}
function save() {
  if (ready && view === 'play') book.keep(sim)
}
function blockers(on) {
  for (const k of ['title', 'hud', 'retry', 'skip', 'stage']) $(k).inert = on
}
function setView(next) {
  stack = []
  panel.hide()
  blockers(false)
  age = 0
  view = next
  root.dataset.view = view
  $('hud').hidden = view !== 'play'
  $('title').hidden = view !== 'title'
  $('retry').hidden = view !== 'flat'
  $('skip').hidden = view !== 'finale'
  cv.tabIndex = view === 'play' ? 0 : -1
  controls?.reset()
  audio.mix(1)
  lag = 0
  if (view === 'play') cv.focus({ preventScroll: true })
  else if (view === 'title') {
    $('start-label').textContent = book.save ? 'Continue trip' : 'Start house call'
    $('fresh').hidden = !book.save
    $('teaser').innerHTML = book.save
      ? 'Your knight is waiting.<br>The dragon is still asleep.'
      : 'One knight. Two props.<br>A very deep sleeper.'
    if (controls.method === 'keyboard' || controls.method === 'pad')
      $('begin').focus({ preventScroll: true })
  } else if (view === 'flat' || view === 'finale') document.activeElement?.blur()
}
function openPanel(type) {
  if (!ready) return
  if (!panel.type) {
    save()
    if (view === 'play') {
      controls.reset()
      guide.clear()
      audio.mix(0.32)
    }
    focusBefore = document.activeElement
    blockers(true)
  } else stack.push({ type: panel.type, act: document.activeElement?.dataset.act })
  panel.show(type, s, controls.method)
}
function closePanel(clear = false) {
  if (panel.type === 'win' && !clear) {
    action('title')
    return
  }
  if (stack.length && !clear) {
    const last = stack.pop()
    panel.show(last.type, s, controls.method)
    if (last.act)
      $('panel')
        .querySelector('[data-act="' + last.act + '"]')
        ?.focus({ preventScroll: true })
    return
  }
  stack = []
  panel.hide()
  blockers(false)
  if (view === 'play') {
    controls.reset()
    regrip = s.a.mode === 1 || s.b.mode === 1 || !s.supports
    cv.focus({ preventScroll: true })
    audio.mix(1)
    guide.cooldown = guide.now + 0.54
  } else if (focusBefore?.isConnected) focusBefore.focus({ preventScroll: true })
}
function enter({ resume = false, retry = false } = {}) {
  const continued = resume && book.save && sim.resume(book.save)
  if (!continued) {
    sim.reset()
    book.clear()
  }
  setView('play')
  regrip = continued && (s.a.mode === 1 || s.b.mode === 1 || !s.supports)
  delay = continued || prefs.reduced ? 0 : retry ? 0.46 : 0.83
  firstVisit = !continued && !book.data.played
  frontBest = 0
  startTime = s.time
  lastInput = ''
  guide.begin(s, firstVisit, !!continued)
  if (!continued) audio.fx('coin', 0.66, 1.15)
  if (continued) retryInfo = 'Trip resumed'
  else if (!retry) retryInfo = ''
  scene.follow(s, 0, prefs.reduced, true)
  showHUD()
  render()
}
function flat() {
  const p = s.a.mode === 2 || s.b.mode === 2
  retryInfo = s.thumb
    ? 'The basket still needs a clean landing.'
    : p
      ? 'Watch for gaps. A red outline won’t hold.'
      : s.loaded
        ? 'The loaded sling needs a notch or firm enamel.'
        : 'Keep one prop planted while you move the other.'
  if (s.slips && p) retryInfo = 'A curling foot will slip. Replant it early.'
  book.finish(s)
  setView('flat')
  deathVoice = false
  radiograph = false
  $('reason').textContent = retryInfo
  guide.crushed(s)
}
function finale(rewatch = false) {
  skipToReplay = rewatch
  if (!rewatch) book.finish(s)
  setView('finale')
  film.start(audio, guide)
  if (rewatch) age = 1.01
}
function returnTitle() {
  save()
  guide.clear()
  audio.leave()
  setView('title')
  render()
}
function endFilm() {
  guide.clear()
  audio.leave()
  if (skipToReplay) returnTitle()
  else {
    setView('win')
    openPanel('win')
  }
}
function action(act) {
  if (!ready) return
  if (['up', 'down', 'left', 'right'].includes(act)) {
    if (!active()) panel.move(act)
    return
  }
  if (act === 'mute') {
    prefs.mute = !prefs.mute
    updateSound()
    if (panel.type === 'settings') refreshToggle('mute')
    return
  }
  if (act === 'accept' || act === 'start') {
    if (panel.type === 'pause' && act === 'start') return closePanel(true)
    if (panel.type || view === 'title') {
      const current = document.activeElement
      if (panel.list().includes(current)) {
        if (current.matches('input')) panel.move('down')
        else current.click()
      } else if (view === 'title' && !panel.type) enter({ resume: true })
      return
    }
    if (view === 'flat') return action('retry')
    if (view === 'finale' && age > 0.35) return endFilm()
    return
  }
  if (act === 'pause' || act === 'back') {
    if (panel.type) return closePanel()
    if (view === 'play') openPanel('pause')
    else if (view === 'finale') endFilm()
    else if (view === 'flat') enter({ retry: true })
    return
  }
  if (act === 'help' || act === 'settings' || act === 'records') {
    if (act === panel.type) return closePanel()
    if (['play', 'win', 'title'].includes(view)) openPanel(act)
    return
  }
  if (act === 'title') return returnTitle()
  if (act === 'begin') return enter({ resume: true })
  if (act === 'new') return s.started || book.save ? openPanel('new') : enter()
  if (act === 'restart') {
    guide.clear()
    return enter()
  }
  if (act === 'resume') return closePanel(true)
  if (act === 'show-film') return finale(true)
  if (act === 'finish') return endFilm()
  if (act === 'retry' && view === 'flat' && age > 0.1) return enter({ retry: true })
  if (act === 'expand') {
    const request = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()
    request.catch(() => {
      $('announcer').textContent = 'Fullscreen is unavailable here.'
    })
    return
  }
  if (act.startsWith('page-')) {
    panel.show('help', s, act.slice(5))
    return
  }
  if (act.startsWith('toggle-')) {
    const key = act.slice(7)
    prefs[key] = !prefs[key]
    updateSound()
    refreshToggle(key)
  }
}
function refreshToggle(key) {
  const el = $('panel').querySelector('[data-act="toggle-' + key + '"]')
  if (!el) return
  el.setAttribute('aria-checked', String(prefs[key]))
  el.firstElementChild.textContent = prefs[key] ? 'On' : 'Off'
}

function put(el, value) {
  if (el.textContent !== value) el.textContent = value
}
function showHUD() {
  const method = controls.method
  const touch = method === 'touch'
  const changed = lastInput !== method
  if (changed) {
    lastInput = method
    root.classList.toggle('touch', touch)
    $('touch').hidden = !touch
    $('tool-tip').hidden = touch
    const hint = shortcuts[method]
    $('tool-tip').innerHTML = '<span><b>I</b> ' + hint[0] + '</span><span><b>II</b> ' + hint[1] + '</span>'
  }
  put($('leg'), s.loaded ? '← Back to the lip' : 'Get the popcorn →')
  put($('place'), names[s.section])
  put($('watch'), stamp(s.clock))
  put($('count'), s.places + ' set' + (s.places === 1 ? '' : 's'))
  $('journey').style.width = (100 * (s.loaded ? s.progress * 2 - 1 : s.progress * 2)).toFixed(2) + '%'
  route.classList.toggle('return', !!s.loaded)
  flags.forEach((node, i) => node.classList.toggle('lit', s.loaded ? i >= s.section : i <= s.section))
  const breathe = s.phase < 0.455
  const force = s.phase > 0.56 && s.phase < 0.97
  put($('breathing'), breathe ? 'Inhale' : s.loaded && force ? 'Bite!' : 'Exhale')
  $('breath').style.setProperty('--tone', breathe ? mint : s.loaded ? cherry : gold)
  $('lung').style.setProperty('--in', String(s.air))
  breath.style.transform = 'scaleX(' + (0.08 + s.air * 0.92) + ')'
  $('danger').hidden = !!s.supports
  danger.style.transform = 'scaleX(' + (1 - s.bite) + ')'
  const rear = s.a.x < s.b.x === !s.loaded ? 0 : 1
  const bad = [s.a, s.b].findIndex(p => p.mode === 2)
  const moving = s.a.mode === 1 || s.b.mode === 1
  const foot = shortcuts[method][Math.max(0, bad)]
  const elapsed = s.time - startTime
  // Never cover a rescue with a tutorial. The player stays in control.
  let tip = ''
  if (regrip) tip = 'Grab a prop to resume.'
  else if (!s.supports) tip = 'Release over a tooth!'
  else if (bad >= 0 && !moving)
    tip = 'No grip! Move ' + (touch ? (bad ? 'teal' : 'red') : foot) + ' to a tooth.'
  else if (s.loaded && s.pickup < 3.6) tip = 'Kernel aboard! Head left.'
  else if (Math.max(s.a.curl, s.b.curl) > 0.42) tip = 'Slipping! Set the other foot.'
  else if (s.loaded && s.x < 411) tip = 'Keep going left, past the flag!'
  else if (s.loaded && s.x > 2360 && s.x < 2550) tip = 'The gold groove faces you now.'
  else if (s.x > 1570 && s.x < 1935 && !s.loaded) tip = 'Use the silver peg or tuck both on an inhale.'
  else if (s.x > 890 && s.x < 1210 && !s.loaded && !moving) tip = 'Mint notches lock the feet.'
  else if (!s.started && elapsed < 2 && retryInfo) tip = retryInfo
  else if (!s.started && !touch && method === 'mouse') tip = 'Hold the left button. Drag red past teal.'
  else if (moving && s.places < 2) tip = 'Aim for SAFE or LOCK, then release.'
  else if (!s.loaded && s.x < 425 && s.places < 5) tip = shortcuts[method][2 + rear]
  else if (!s.loaded && s.x < 650 && !moving && firstVisit) tip = 'Keep passing the props. Stay upright.'
  if (!moving && !tip && !s.loaded && elapsed > 4 && s.x < frontBest - 225)
    tip = 'The kernel is to the right.'
  frontBest = Math.max(s.x, frontBest)
  put($('advice'), tip)
}

function playStep() {
  const f = controls.frame(TICK)
  if (f[0]) {
    delay = 0
    regrip = false
  }
  if (regrip) return
  if (!book.data.played && f[0]) {
    book.data.played = 1
    book.commit()
  }
  sim.tick(...f)
  guide.observe(s)
  scene.follow(s, TICK, prefs.reduced)
  if (s.end === 1) flat()
  else if (s.end === 2) finale()
  else if (s.started && (s.time - lastSave > 1.6 || s.time < lastSave)) {
    lastSave = s.time
    save()
  }
}
function render() {
  if (!width || !height) return
  if (view === 'title') {
    theatre(sky, width, height, uiTime, prefs.reduced)
    return
  }
  if (!ready) return
  if (view === 'play') {
    scene.paint(c, s, {
      first: s.places === 0 && !s.started,
      reduce: prefs.reduced,
      entrance: delay ? smooth((age / delay - 0.28) / 0.72) : 1,
      coin: delay ? (age / delay) * 2.2 : -1,
    })
  } else if (view === 'flat') {
    if (age < 0.13 && !prefs.reduced) scene.paint(c, s, { splat: 1, quiet: true })
    else film.xray(c, s, age, width, height, prefs.reduced, book.data.deaths)
  } else if (view === 'finale' || view === 'win') {
    if (age < 1 && !skipToReplay && view === 'finale') {
      scene.paint(c, s, { quiet: true, reduce: prefs.reduced, outro: prefs.reduced ? 1 : smooth(age) })
    } else film.scene(c, s, view === 'win' ? END_TIME : age, width, height, prefs.reduced, book.data.deaths)
  }
}
function animation(now) {
  requestAnimationFrame(animation)
  const elapsed = previous ? (now - previous) / 1000 : 0
  previous = now
  if (document.hidden) return
  const dt = clamp(elapsed, 0, 0.116)
  controls.gamepads(now)
  root.classList.toggle('navigating', controls.method === 'pad')
  if (panel.type) return
  uiTime += dt
  age += dt
  if (view === 'title') {
    put(
      $('title-hint'),
      controls.method === 'pad'
        ? 'Press A to start'
        : controls.method === 'touch'
          ? ''
          : 'Press Enter to start'
    )
    if (uiTime - canvasTime > 0.043) {
      canvasTime = uiTime
      render()
    }
    return
  }
  guide.advance(dt)
  if (active()) {
    if (resolution.sample(elapsed, cv.width * cv.height)) sizeStage()
    lag += dt
    while (lag + 1e-8 >= TICK && active()) {
      lag -= TICK
      playStep()
    }
    if (active()) showHUD()
  } else if (view === 'flat') {
    if (!radiograph && age > 0.13) {
      radiograph = true
      audio.fx('xray', 0.19, 0.89)
    }
    if (!deathVoice && age > 0.39) {
      deathVoice = true
      if (guide.obit) guide.say(guide.obit, true)
    }
    if (age >= 2.72) enter({ retry: true })
  } else if (view === 'finale') {
    film.update(age, audio, guide)
    if (age >= END_TIME) endFilm()
  }
  render()
}
function suspend() {
  if (active() && s.started) openPanel('pause')
  if (document.hidden) audio.ctx?.suspend().catch(() => {})
}
function start(model) {
  sim = model
  s = sim.s
  scene = new World(sim.course)
  controls = new Controls(cv, grips, {
    active,
    action,
    nearest,
    unlock: () => audio.unlock(),
    scale: () => scene.scale,
  })
  ready = true
  if (book.save && !sim.resume(book.save)) book.clear()
  $('begin').disabled = false
  setView('title')
  settings()
  resize()
  new ResizeObserver(resize).observe(root)
  window.addEventListener('resize', resize)
  window.addEventListener('blur', suspend)
  window.addEventListener('pagehide', save)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend()
    else {
      previous = 0
      if (audio.ctx) audio.unlock()
    }
  })
  root.addEventListener('click', e => {
    const button = e.target.closest('[data-act]')
    if (!button) return
    if (!button.dataset.act.startsWith('toggle-')) audio.fx('click', 0.42)
    action(button.dataset.act)
  })
  cv.addEventListener('pointerup', () => {
    if (view === 'flat' && age > 0.3) enter({ retry: true })
  })
  document.addEventListener('fullscreenchange', () => {
    if (panel.type === 'settings') panel.show('settings', s)
    resize()
  })
  document.addEventListener('keydown', e => {
    if (e.code === 'Tab' && panel.type) {
      e.preventDefault()
      panel.move(e.shiftKey ? 'up' : 'down')
    }
  })
  $('panel').addEventListener('input', e => {
    const key = e.target.dataset.volume
    if (!key) return
    prefs[key] = Number(e.target.value)
    e.target.nextElementSibling.textContent = e.target.value
    updateSound()
  })
  $('overlay').addEventListener('click', e => {
    if (e.target === $('overlay') && panel.type !== 'win') closePanel()
  })
  requestAnimationFrame(animation)
  // The most important clips are fetched before a first gesture. The sound
  // graph itself is only created by the visitor's first interaction.
  if (!prefs.mute) audio.prepare()
  film.prepare()
}
settings()
boot()
  .then(start)
  .catch(err => {
    console.error(err)
    $('start-label').textContent = 'Reload'
    $('begin').disabled = false
    $('begin').addEventListener('click', () => location.reload(), { once: true })
    // The other menu handlers require a live Blood instance.
    for (const node of root.querySelectorAll('#title .upper, .menu-row, #title-hint, #teaser'))
      node.hidden = true
    $('load-message').textContent = 'We couldn’t load the chair. Check your connection and reload.'
    $('begin').focus({ preventScroll: true })
  })
