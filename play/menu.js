import { stamp } from './storage.js'
import { clamp } from './paint.js'

const $ = id => document.getElementById(id)
const icon = k => `<svg aria-hidden="true"><use href="../art/icons.svg#${k}"/></svg>`
const button = (act, label, style = 'sub', sym = '') =>
  `<button class="${style}" data-act="${act}">${sym ? icon(sym) : ''}${label}</button>`
const done = () => button('back', 'Done', 'cta after')
const controls = {
  mouse: [
    'mouse',
    'Mouse',
    'Hold the <strong>left button</strong> anywhere for the red prop. Hold the <strong>right button</strong> for teal. Drag sideways, then release to plant. Shift + left also moves teal.',
  ],
  keyboard: [
    'keys',
    'Keys',
    'Hold <strong>Z</strong> for red or <strong>X</strong> for teal. Press <strong>← / →</strong> to move and <strong>↑ / ↓</strong> to tilt. Release Z or X to plant. Escape pauses.',
  ],
  touch: [
    'hand',
    'Touch',
    'Drag a <strong>striped prop</strong> directly. Or hold its round grip below and slide a thumb left or right to steer. Lift to plant. Use two fingers to tuck both.',
  ],
  pad: [
    'pad',
    'Gamepad',
    'Hold <strong>LB</strong> for red or <strong>RB</strong> for teal. Move with the <strong>left stick</strong> or D-pad. Release to plant. A selects, B goes back, Start pauses.',
  ],
}
const metrics = (key, value) => `<div class="metric"><span>${key}</span><b>${value}</b></div>`
const award = (on, name, task) =>
  `<div class="award ${on ? 'unlocked' : ''}">${icon(on ? 'medal' : 'spark')}<div><strong>${name}</strong> <small>${on ? 'Earned · ' : ''}${task}</small></div></div>`
const slider = (channel, name, prefs) =>
  `<label class="slider"><span>${name}</span><input aria-label="${name} volume" type="range" data-volume="${channel}" min="0" max="100" step="5" value="${prefs[channel]}"><output>${prefs[channel]}</output></label>`
const toggle = (key, title, settings) =>
  `<button role="switch" data-act="toggle-${key}" class="toggle" aria-checked="${settings[key]}">${title}<i>${settings[key] ? 'On' : 'Off'}</i></button>`

export class Menu {
  constructor(book, prefs) {
    this.book = book
    this.prefs = prefs
    this.type = ''
    this.device = 'mouse'
    this.overlay = $('overlay')
  }
  show(type, state, device = 'mouse') {
    this.type = type
    this.overlay.hidden = false
    this.device = device
    const b = this.book.data
    const s = state
    let html, title, kicker
    switch (type) {
      case 'pause':
        kicker = 'Intermission'
        title = 'House call paused'
        html = `<div class="panel-actions">
          ${button('resume', 'Resume', 'cta', 'play')}
          <div>${button('help', 'Controls', 'sub', 'book')}${button('settings', 'Settings', 'sub', 'knobs')}</div>
          <div>${button('records', 'Records', 'sub', 'medal')}${button('new', 'Restart', 'sub', 'reset')}</div>
          ${button('title', 'Title screen', 'plain', 'back')}
          </div><p class="aux">${s.loaded ? 'Kernel in the basket' : 'Looking for the kernel'} · ${stamp(s.clock)} · ${s.places} sets</p>`
        break
      case 'new':
        kicker = 'A fresh penny'
        title = 'Start over?'
        html = `<p>The current trip will end. Your records will stay in the book.</p><div class="panel-actions">${button('back', 'Keep this knight', 'cta')}${button('restart', 'Start a new trip', 'sub', 'reset')}</div>`
        break
      case 'settings':
        kicker = 'Make yourself comfortable'
        title = 'Settings'
        html = [
          toggle('mute', 'Mute all sound', this.prefs),
          slider('music', 'Music', this.prefs),
          slider('voice', 'Voices', this.prefs),
          slider('fx', 'Effects', this.prefs),
          toggle('captions', 'Captions', this.prefs),
          toggle('reduced', 'Reduced motion', this.prefs),
          document.fullscreenEnabled
            ? button(
                'expand',
                document.fullscreenElement ? 'Leave fullscreen' : 'Go fullscreen',
                'plain full',
                'expand'
              )
            : '',
          done(),
        ].join('')
        break
      case 'help':
        title = 'Walk the props'
        kicker = 'Get the popcorn. Get out.'
        html = `<nav aria-label="Choose controls">${Object.entries(controls)
          .map(
            ([mode, [id, name]]) =>
              `<button aria-pressed="${mode === device}" data-act="page-${mode}">${icon(id)}${name}</button>`
          )
          .join('')}</nav>
          <dl class="dl"><dt>1</dt><dd>${controls[device][2]}</dd>
          <dt>2</dt><dd>Move the <strong>rear prop past the other</strong>. Alternate colors. Land straight on flat enamel or lock into a <strong>mint notch</strong>.</dd>
          <dt>3</dt><dd>A curling foot will slide. Plant the other prop first! To save a bite, <strong>tilt sharply</strong> into a notch.</dd>
          <dt>4</dt><dd>Reach the kernel with your fork, then <strong>head left</strong>. The loaded chair pulls harder. Lose both feet and the whole trip is at stake.</dd></dl>
          <p class="aux">Feeling bold? On an inhale, hold both controls and swing across the missing tooth.</p>${done()}`
        break
      case 'records':
        kicker = 'The projectionist’s book'
        title = 'House records'
        html = `<div class="certificate"><span><strong>${b.wins}</strong>Visits won</span><span><strong>${b.deaths}</strong>X-rays</span><span><strong>${b.rescues}</strong>Rescues</span></div>
        ${metrics('Fastest return', b.fast ? stamp(b.fast, true) : '—')}
        ${metrics('Fewest prop placements', b.fewest || '—')}
        ${metrics('Furthest round trip', Math.floor(b.best * 100) + '%')}
        ${award(b.steady, 'Steady hands', 'Finish with a prop always planted.')}
        ${award(b.wedges, 'Jaws of life', 'Save a bite with a sideways jam.')}
        ${award(b.fast && b.fast < 65, 'The express', 'Finish in under 65 seconds.')}
        ${award(b.fewest && b.fewest <= 50, 'Cheap seats', 'Finish in 50 sets or fewer.')}
        ${b.wins ? button('show-film', 'Watch the ending', 'plain full', 'reel') : ''}
        ${done()}<p class="aux">${this.book.local ? 'Records and your current trip save in this browser.' : 'Browser storage is off. Records last for this visit.'}</p>`
        break
      case 'win':
        title = 'Front row for two'
        kicker = 'One successful house call'
        html = `<p>Nell got to see the whole picture.<br>And you got to keep the helmet.</p>
        <div class="certificate"><span><strong>${stamp(s.clock, true)}</strong>Time</span><span><strong>${s.places}</strong>Sets</span><span><strong>${s.rescues}</strong>Rescues</span></div>
        ${!s.tucks ? '<div class="ribbon">Steady hands · No double release</div>' : '<div class="divider"></div>'}
        ${metrics('Best time', stamp(b.fast, true))}${metrics('Fewest sets', b.fewest)}
        <div class="panel-actions" style="margin-top:1.4em">${button('restart', 'One more trip', 'cta', 'reset')}
        <div>${button('records', 'Records', 'sub', 'medal')}${button('title', 'Title screen', 'sub', 'back')}</div></div>`
        break
    }
    $('kicker').textContent = kicker
    $('panel-title').textContent = title
    $('return').hidden = type === 'win'
    $('panel').innerHTML = html
    $('frame').scrollTop = 0
    this.overlay.scrollTop = 0
    this.focusFirst()
  }
  focusFirst() {
    const list = this.list()
    const active =
      list.find(b => b.getAttribute('aria-pressed') === 'true') || list.find(b => b.id !== 'return')
    active?.focus({ preventScroll: true })
  }
  hide() {
    this.type = ''
    this.overlay.hidden = true
  }
  list() {
    const container = this.type ? this.overlay : $('game')
    return [...container.querySelectorAll('button:not(:disabled),a,input')].filter(
      b => b.getClientRects().length && !b.closest('[hidden], [inert]') && b.tabIndex >= 0
    )
  }
  move(direction, wrap = true) {
    const list = this.list()
    const current = document.activeElement
    const i = list.indexOf(current)
    const step = direction === 'down' || direction === 'right' ? 1 : -1
    if (current.matches('input') && (direction === 'left' || direction === 'right')) {
      current.value = clamp(+current.value + step * 5, 0, 100)
      current.dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    const v = i === -1 ? 0 : i + step
    const next = wrap ? (v + list.length) % list.length : clamp(v, 0, list.length - 1)
    list[next]?.focus()
    if (this.type) list[next]?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }
}
