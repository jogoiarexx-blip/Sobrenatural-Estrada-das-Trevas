const controls = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight',
])

function stick(x: number, y: number): [number, number] {
  const magnitude = Math.hypot(x, y)
  const deadzone = 0.18
  if (magnitude <= deadzone) return [0, 0]
  const strength = (Math.min(magnitude, 1) - deadzone) / (1 - deadzone)
  return [x / magnitude * strength, y / magnitude * strength]
}

export function gamepadInput(pad?: Gamepad) {
  if (!pad) return { right: 0, forward: 0, turn: 0, sprint: false }
  const [right, down] = stick(pad.axes[0] || 0, pad.axes[1] || 0)
  const [turn] = stick(pad.axes[2] || 0, pad.axes[3] || 0)
  const pressed = (index: number) => Number(Boolean(pad.buttons[index]?.pressed))
  return {
    right: right || pressed(15) - pressed(14),
    forward: -down || pressed(12) - pressed(13),
    turn: -turn,
    sprint: !!pressed(10),
  }
}

export function createExplorationInput(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const held = new Set<string>()
  const listeners = { signal }
  let drag: number | undefined
  let look = 0

  function reset() {
    held.clear()
    look = 0
    if (drag !== undefined && canvas.hasPointerCapture(drag)) canvas.releasePointerCapture(drag)
    drag = undefined
  }

  canvas.addEventListener('keydown', event => {
    if (!controls.has(event.code) || event.altKey || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    held.add(event.code)
  }, listeners)
  canvas.addEventListener('keyup', event => held.delete(event.code), listeners)
  canvas.addEventListener('blur', reset, listeners)
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag !== undefined) return
    canvas.focus({ preventScroll: true })
    drag = event.pointerId
    canvas.setPointerCapture(drag)
  }, listeners)
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId === drag) look -= event.movementX * 0.006
  }, listeners)
  canvas.addEventListener('lostpointercapture', event => {
    if (event.pointerId === drag) drag = undefined
  }, listeners)

  const down = (...keys: string[]) => Number(keys.some(key => held.has(key)))
  return {
    reset,
    read() {
      const pad = navigator.getGamepads?.().find(candidate => candidate?.connected && candidate.mapping === 'standard')
      const gamepad = gamepadInput(pad ?? undefined)
      const motion = {
        right: (down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft')) || gamepad.right,
        forward: (down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown')) || gamepad.forward,
        turn: (down('KeyQ') - down('KeyE')) || gamepad.turn,
        look,
        interact: !!pad?.buttons[0]?.pressed,
        door: !!pad?.buttons[2]?.pressed,
        sprint: !!down('ShiftLeft', 'ShiftRight') || gamepad.sprint,
      }
      look = 0
      return motion
    },
  }
}
