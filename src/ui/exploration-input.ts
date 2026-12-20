import { cameraSensitivity } from './preferences'
import { createTouchControls } from './touch-controls'
const combatKeys = new Set(['KeyT', 'KeyC', 'Space', 'Digit4', 'Digit5'])

const controls = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'PageUp', 'PageDown', 'Home', 'KeyQ', 'KeyE', 'KeyK', 'Comma', 'Period', 'ShiftLeft', 'ShiftRight',
])

function stick(x: number, y: number): [number, number] {
  const magnitude = Math.hypot(x, y)
  const deadzone = 0.18
  if (magnitude <= deadzone) return [0, 0]
  const strength = (Math.min(magnitude, 1) - deadzone) / (1 - deadzone)
  return [x / magnitude * strength, y / magnitude * strength]
}

export function gamepadInput(pad?: Gamepad) {
  if (!pad) return { right: 0, forward: 0, turn: 0, tilt: 0, sprint: false }
  const [right, down] = stick(pad.axes[0] || 0, pad.axes[1] || 0)
  const [turn, tilt] = stick(pad.axes[2] || 0, pad.axes[3] || 0)
  const pressed = (index: number) => Number(Boolean(pad.buttons[index]?.pressed))
  return {
    right: right || pressed(15) - pressed(14),
    forward: -down || pressed(12) - pressed(13),
    turn: -turn, tilt: -tilt,
    sprint: !!pressed(10),
  }
}

export function createExplorationInput(canvas: HTMLCanvasElement, signal: AbortSignal, combat = () => false, campaign = false) {
  const held = new Set<string>()
  const listeners = { signal }
  let drag: number | undefined
  let dragX = 0, dragY = 0
  let look = 0, rise = 0
  let center = false
  let pointerAim = false
  let pointerFire = false
  const touch = createTouchControls(canvas, signal)

  // While aiming, relative motion keeps both axes usable at the screen edge.
  // Embedded players may block pointer lock. Keep drag and keyboard input live.
  const wantsLock = () => pointerAim || held.has('KeyZ')
  const locked = () => document.pointerLockElement === canvas
  let hadLock = false
  let pendingLock = false
  function release() {
    if (locked() && !wantsLock()) document.exitPointerLock()
  }
  function captureMouse() {
    if (locked() || pendingLock || !canvas.requestPointerLock) return
    pendingLock = true
    try {
      canvas.requestPointerLock()?.then(() => {
        if (signal.aborted && locked()) document.exitPointerLock()
        else release()
      }, () => { pendingLock = false })
    } catch { pendingLock = false }
  }
  document.addEventListener('pointerlockerror', () => { pendingLock = false }, listeners)
  document.addEventListener('pointerlockchange', () => {
    // A short capture can end before either notification is delivered.
    // Denied requests use pointerlockerror and retain keyboard controls.
    const wasCapturing = hadLock || pendingLock
    pendingLock = false
    if (locked()) {
      hadLock = true
      release()
    } else if (wasCapturing) {
      hadLock = false
      if (wantsLock()) reset()
    }
  }, listeners)
  signal.addEventListener('abort', reset, { once: true })

  function reset() {
    touch.reset()
    held.clear()
    look = rise = 0
    center = false
    pointerAim = pointerFire = false
    release()
    if (drag !== undefined && canvas.hasPointerCapture(drag)) canvas.releasePointerCapture(drag)
    drag = undefined
  }

  canvas.addEventListener('keydown', event => {
    const allowed = controls.has(event.code) || (campaign && event.code === 'KeyZ') || (combat() && combatKeys.has(event.code))
    if (!allowed || event.altKey || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    if (event.code === 'KeyZ' && event.repeat) return
    if (event.code === 'Home') center = true
    held.add(event.code)
    if (event.code === 'KeyZ' && !event.repeat) captureMouse()
  }, listeners)
  canvas.addEventListener('keyup', event => {
    held.delete(event.code)
    if (event.code === 'KeyZ') release()
  }, listeners)
  canvas.addEventListener('blur', reset, listeners)
  window.addEventListener('blur', reset, listeners)
  canvas.addEventListener('pointercancel', reset, listeners)
  canvas.addEventListener('contextmenu', event => {
    event.preventDefault()
  }, listeners)
  canvas.addEventListener('mousedown', event => {
    if (event.button === 2 && campaign) {
      pointerAim = true
      captureMouse()
    }
    if (event.button === 0 && combat()) pointerFire = true
  }, listeners)
  window.addEventListener('mouseup', event => {
    if (event.button === 2) { pointerAim = false; release() }
    if (event.button === 0) pointerFire = false
  }, listeners)
  canvas.addEventListener('pointerdown', event => {
    if (locked()) return
    if ((event.button !== 0 && event.button !== 2) || drag !== undefined) return
    canvas.focus({ preventScroll: true })
    drag = event.pointerId
    dragX = event.clientX
    dragY = event.clientY
    canvas.setPointerCapture(drag)
  }, listeners)
  window.addEventListener('pointermove', event => {
    // A browser can warp the cursor to the origin just before lock is granted.
    if (locked() || pendingLock) return
    const captured = event.pointerId === drag
    if (!captured && !(event.pointerType === 'mouse' && (pointerAim || held.has('KeyZ')))) return
    // Preserve signed deltas, including simultaneous right and left button use.
    look -= (captured ? event.clientX - dragX : event.movementX) * .006
    rise -= (captured ? event.clientY - dragY : event.movementY) * .004
    dragX = event.clientX
    dragY = event.clientY
  }, listeners)
  window.addEventListener('mousemove', event => {
    if (!hadLock || !locked() || !wantsLock()) return
    // Ignore cursor warps that carry no pressed buttons during a right drag.
    if (pointerAim && !(event.buttons & 2)) return
    look -= event.movementX * .006
    rise -= event.movementY * .004
  }, listeners)
  canvas.addEventListener('lostpointercapture', event => {
    if (event.pointerId === drag) {
      // Chromium may release capture when just one of two buttons goes up.
      // Keep tracking the other button until its own mouseup or a real cancel.
      drag = undefined
      if (locked() || pendingLock) return
      if (!(event.buttons & 2)) pointerAim = false
      if (!(event.buttons & 1)) pointerFire = false
    }
  }, listeners)

  const down = (...keys: string[]) => Number(keys.some(key => held.has(key)))
  return {
    reset,
    read() {
      const mobile = touch.read()
      const pad = navigator.getGamepads?.().find(candidate => candidate?.connected && candidate.mapping === 'standard')
      const gamepad = gamepadInput(pad ?? undefined)
      const fighting = combat()
      const aim = campaign && (mobile.down('aim') || pointerAim || held.has('KeyZ') || (pad?.buttons[6]?.value ?? 0) > 0.35)
      const motion = {
        right: (down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft')) || mobile.right || gamepad.right,
        forward: (down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown')) || mobile.forward || gamepad.forward,
        turn: ((down('KeyQ', 'Comma') - (down('Period') || (!campaign ? down('KeyE') : 0))) || gamepad.turn) * cameraSensitivity(),
        look: look * cameraSensitivity(),
        rise: rise * cameraSensitivity(true),
        tilt: (down('PageUp') - down('PageDown') || gamepad.tilt) * cameraSensitivity(true),
        center,
        interact: !!pad?.buttons[0]?.pressed,
        door: !!pad?.buttons[2]?.pressed,
        crouch: campaign && (held.has('KeyK') || mobile.down('crouch')),
        sprint: !!down('ShiftLeft', 'ShiftRight') || mobile.down('sprint') || gamepad.sprint,
        aim,
        fire: fighting && aim && (mobile.down('fire') || pointerFire || held.has('Space') || (pad?.buttons[7]?.value ?? 0) > 0.35),
        reload: fighting && (mobile.down('reload') || held.has('KeyT') || !!pad?.buttons[3]?.pressed),
        dodge: fighting && (mobile.down('dodge') || (!aim && held.has('Space')) || !!pad?.buttons[1]?.pressed),
        melee: fighting && (mobile.down('melee') || held.has('KeyC') || !!pad?.buttons[5]?.pressed),
        weapon: held.has('Digit4') ? 'pulse' as const : held.has('Digit5') ? 'scatter' as const : undefined,
        cycleWeapon: fighting && (mobile.down('cycleWeapon') || !!pad?.buttons[4]?.pressed),
      }
      look = rise = 0
      center = false
      return motion
    },
  }
}
