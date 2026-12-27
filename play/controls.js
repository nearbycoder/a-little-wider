import { clamp } from './paint.js'

const axis = value =>
  Math.abs(value) < 0.16 ? 0 : Math.sign(value) * clamp((Math.abs(value) - 0.16) / 0.84)
const keys = new Map([
  ['KeyZ', 1],
  ['KeyQ', 1],
  ['KeyX', 2],
  ['KeyE', 2],
  ['ArrowLeft', 'left'],
  ['ArrowRight', 'right'],
  ['ArrowUp', 'up'],
  ['ArrowDown', 'down'],
  ['KeyW', 'up'],
  ['KeyA', 'left'],
  ['KeyS', 'down'],
  ['KeyD', 'right'],
])
const shortcuts = {
  Escape: 'back',
  KeyP: 'pause',
  KeyM: 'mute',
  KeyH: 'help',
  KeyR: 'retry',
  Enter: 'accept',
  Space: 'accept',
}
function hand() {
  return { dx: 0, dy: 0, angle: 0, stick: 0, held: false, latch: false, edge: 0 }
}
function leaning(dy, slack, factor) {
  return clamp(Math.sign(dy) * Math.max(0, Math.abs(dy) - slack) * factor, -252, 252)
}

// A long, captured drag can suppress the browser's first compatibility
// mouse click on the next button. Accept a stationary, single-finger tap
// directly. Leave scrolls, multi-touch, links and range controls alone.
function touchButtons(activate) {
  let tap = null
  document.addEventListener(
    'touchstart',
    e => {
      const button = e.target.closest('button[data-act]:enabled')
      tap = e.touches.length === 1 && button ? { button, point: e.touches[0] } : null
    },
    { passive: true }
  )
  document.addEventListener(
    'touchcancel',
    () => {
      tap = null
    },
    { passive: true }
  )
  function moved(e) {
    if (!tap) return
    const p = e.changedTouches[0]
    const a = tap.point
    if (p.identifier !== a.identifier || Math.hypot(p.clientX - a.clientX, p.clientY - a.clientY) > 12)
      tap = null
  }
  document.addEventListener('touchmove', moved, { passive: true })
  document.addEventListener(
    'touchend',
    e => {
      moved(e)
      if (!tap) return
      const button = tap.button
      tap = null
      if (!e.cancelable || !button.isConnected || button.closest('[hidden],[inert]')) return
      const p = e.changedTouches[0]
      if (!button.contains(document.elementFromPoint(p.clientX, p.clientY))) return
      e.preventDefault()
      activate(button)
    },
    { passive: false }
  )
}

// Input is expressed as world travel per simulation tick. Mouse buttons
// retain their identities across a crossover. Mouse events (not just pointer
// events) are essential when both buttons on one device are held together.
export class Controls {
  constructor(canvas, pads, host) {
    this.canvas = canvas
    this.host = host
    this.pads = pads
    this.method = matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse'
    this.reset()
    this.gamepad = null
    this.lastButtons = []
    this.lastStick = 0
    this.nextRepeat = 0
    this.gamepadBlocked = false
    const unlock = e => {
      if (e.type !== 'keydown' || !e.repeat) host.unlock()
    }
    document.addEventListener('pointerdown', unlock, { capture: true })
    document.addEventListener('keydown', unlock, { capture: true })
    document.addEventListener('touchend', unlock, { capture: true })
    touchButtons(button => {
      this.method = 'touch'
      button.click()
    })
    window.addEventListener('keydown', e => this.key(e, true))
    window.addEventListener('keyup', e => this.key(e, false))
    const stop = e => e.preventDefault()
    canvas.addEventListener('contextmenu', stop)
    canvas.addEventListener('dragstart', stop)
    canvas.addEventListener('selectstart', stop)
    canvas.addEventListener('mousedown', e => {
      if (!host.active() || ![0, 2].includes(e.button) || e.sourceCapabilities?.firesTouchEvents) return
      e.preventDefault()
      this.method = 'mouse'
      canvas.focus({ preventScroll: true })
      this.lastX = e.clientX
      this.lastY = e.clientY
      this.mouse = e.buttons & 3
      if (e.button === 0 && e.shiftKey) {
        this.swap = true
        this.mouse = 2
      }
      this.reconcile()
    })
    window.addEventListener('mousemove', e => this.moveMouse(e))
    window.addEventListener('mouseup', e => {
      if (!this.mouse) return
      this.moveMouse(e)
      this.mouse = e.buttons & 3
      if (!this.mouse) this.swap = false
      this.reconcile()
    })
    ;[canvas, ...pads].forEach((target, i) => {
      target.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && target === canvas) return
        if (!host.active()) return
        e.preventDefault()
        this.method = 'touch'
        canvas.focus({ preventScroll: true })
        let which = i - 1
        if (which === -1) which = host.nearest(e.clientX, e.clientY)
        if (this.touches.size >= 2) return
        if ([...this.touches.values()].some(t => t.which === which)) which = 1 - which
        this.touches.set(e.pointerId, {
          which,
          startX: e.clientX,
          startY: e.clientY,
          prevX: e.clientX,
          stick: i !== 0,
        })
        target.setPointerCapture(e.pointerId)
        this.reconcile()
      })
      target.addEventListener('pointermove', e => this.touchMove(e))
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
        target.addEventListener(type, e => {
          const t = this.touches.get(e.pointerId)
          if (!t) return
          if (type === 'pointerup') this.touchMove(e)
          this.touches.delete(e.pointerId)
          this.reconcile()
          if (type === 'pointercancel' && host.active()) host.action('pause')
        })
      target.addEventListener('contextmenu', stop)
    })
    window.addEventListener('gamepaddisconnected', e => {
      if (e.gamepad.index === this.gamepad) {
        this.gamepad = null
        this.lastButtons = []
        if (host.active() && this.method === 'pad') host.action('pause')
      }
    })
    window.addEventListener('gamepadconnected', () => {
      this.gamepadBlocked = false
    })
  }
  reset() {
    for (const pad of this.pads) pad.classList.remove('held')
    this.keyboard = new Set()
    this.mouse = 0
    this.swap = false
    this.padMask = 0
    this.padX = 0
    this.padY = 0
    this.touches = new Map()
    this.hands = [hand(), hand()]
    this.waitForPad = true
  }
  key(e, down) {
    // Keyup must still free a pad if a system modifier went down mid-drag.
    if (down && (e.altKey || e.metaKey || e.ctrlKey)) return
    const k = e.code
    const key = keys.get(k)
    const shortcut = shortcuts[k]
    if (!key && !shortcut) return
    if (!down) {
      this.keyboard.delete(k)
      this.reconcile()
      return
    }
    this.method = 'keyboard'
    if (this.host.active() && key) {
      e.preventDefault()
      this.keyboard.add(k)
      this.reconcile()
      return
    }
    if (e.repeat && shortcut) {
      e.preventDefault()
      return
    }
    if (key && k.startsWith('Arrow')) {
      e.preventDefault()
      this.host.action(key)
    } else if (shortcut) {
      // Let normal keyboard activation reach focused menu buttons.
      if (shortcut === 'accept' && document.activeElement.matches('button,a,input')) return
      e.preventDefault()
      this.host.action(shortcut)
    }
  }
  reconcile() {
    let mask = this.mouse | this.padMask
    for (const press of this.keyboard) {
      const v = keys.get(press)
      if (typeof v === 'number') mask |= v
    }
    for (const touch of this.touches.values()) mask |= 1 << touch.which
    this.hands.forEach((h, i) => {
      const held = !!(mask & (1 << i))
      if (held && !h.held) {
        h.dy = 0
        h.dx = 0
        h.angle = 0
        h.latch = true
      } else if (!held) {
        h.stick = 0
        h.edge = 0
      }
      h.held = held
      this.pads[i].classList.toggle('held', held)
    })
  }
  moveMouse(e) {
    if (!this.mouse || !this.host.active()) return
    const dx = e.clientX - this.lastX,
      dy = e.clientY - this.lastY
    this.lastX = e.clientX
    this.lastY = e.clientY
    const scale = Math.max(0.85, this.host.scale())
    this.hands.forEach((h, i) => {
      if (!(this.mouse & (1 << i))) return
      h.dx += (dx / scale) * 1.16
      h.dy += dy
      // A fast flick may end between two animation frames. Feed its last
      // motion to Blood for one tick before releasing the spring.
      if (dx || dy) h.latch = true
      h.angle = leaning(h.dy, 23, 1.72 / Math.max(1, scale * 0.86))
      h.edge = e.clientX <= 5 ? -1 : e.clientX >= innerWidth - 5 ? 1 : 0
    })
    if (!e.buttons && e.type === 'mousemove') {
      this.mouse = 0
      this.reconcile()
    }
  }
  touchMove(e) {
    const t = this.touches.get(e.pointerId)
    if (!t || !this.host.active()) return
    if (e.cancelable) e.preventDefault()
    const h = this.hands[t.which]
    const dx = e.clientX - t.startX
    const dy = e.clientY - t.startY
    const scale = this.host.scale()
    if (t.stick) {
      // A relative joystick so either grip can reach the opposite edge
      // without the finger running out of screen.
      const travel = clamp((Math.abs(dx) - 4) / 37)
      h.stick = Math.sign(dx) * Math.pow(travel, 1.35)
    } else {
      h.dx += ((e.clientX - t.prevX) / scale) * 1.26
      h.edge = e.clientX < 18 ? -1 : e.clientX > innerWidth - 18 ? 1 : 0
    }
    const angle = leaning(dy, 26, t.stick ? 2.8 : 1.99 / Math.max(1, scale * 0.7))
    if (h.dx || angle !== h.angle) h.latch = true
    h.angle = angle
    t.prevX = e.clientX
  }
  gamepads(now) {
    if (this.gamepadBlocked || !navigator.getGamepads) return
    let list
    try {
      list = Array.from(navigator.getGamepads()).filter(Boolean)
    } catch {
      this.gamepadBlocked = true
      return
    }
    if (!list.length) return
    const pad =
      list.find(p => p.buttons.some(b => b.pressed)) ?? list.find(p => p.index === this.gamepad) ?? list[0]
    const down = i => !!pad.buttons[i]?.pressed
    const pressed = i => down(i) && !this.lastButtons[i]
    if (pad.buttons.some((_, i) => pressed(i))) this.host.unlock()
    const px = axis(pad.axes[0] || 0) || +down(15) - down(14)
    const py = axis(pad.axes[1] || 0) || +down(13) - down(12)
    const mask = +(down(4) || down(6)) | (down(5) || down(7) ? 2 : 0)
    if (mask || px || py || pad.buttons.some(b => b.pressed)) {
      this.gamepad = pad.index
      this.method = 'pad'
    }
    if (this.waitForPad && !mask) this.waitForPad = false
    const active = this.host.active()
    if (!active) {
      const stick =
        Math.abs(py) > 0.42
          ? py > 0
            ? 'down'
            : 'up'
          : Math.abs(px) > 0.42
            ? px > 0
              ? 'right'
              : 'left'
            : null
      if (stick && (stick !== this.lastStick || now > this.nextRepeat)) {
        this.host.action(stick)
        this.nextRepeat = now + (stick === this.lastStick ? 145 : 365)
      }
      this.lastStick = stick
    }
    if (pressed(9)) this.host.action(active ? 'pause' : 'start')
    else if (pressed(1)) this.host.action('back')
    else if (pressed(0) && !active) this.host.action('accept')
    else if (pressed(3)) this.host.action('help')
    else if (pressed(8)) this.host.action('mute')
    this.lastButtons = pad.buttons.map(b => !!b.pressed)
    this.padX = px
    this.padY = py
    const next = active && !this.waitForPad ? mask : 0
    if (next !== this.padMask) {
      this.padMask = next
      this.reconcile()
    }
  }
  frame(dt) {
    let mask = 0
    let kx = 0,
      ky = 0
    for (const code of this.keyboard) {
      switch (keys.get(code)) {
        case 'left':
          kx = -1
          break
        case 'right':
          kx = 1
          break
        case 'down':
          ky = 1
          break
        case 'up':
          ky = -1
          break
      }
    }
    const moves = []
    for (const [i, h] of this.hands.entries()) {
      const kb = this.keyboard.has(i ? 'KeyX' : 'KeyZ') || this.keyboard.has(i ? 'KeyE' : 'KeyQ')
      const gp = !!(this.padMask & (1 << i))
      if (h.held || h.latch) mask |= 1 << i
      if (kb || gp) {
        const v = ky || this.padY
        if (v) h.angle = clamp(h.angle + v * 218 * dt, -252, 252)
      }
      const digital = kb ? kx : gp ? this.padX : 0
      const travel = (digital * 352 + h.stick * 487 + h.edge * 295) * dt
      moves.push(h.dx + travel, h.angle)
      h.dx = 0
      h.latch = false
    }
    return [mask, ...moves]
  }
}
