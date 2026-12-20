import './touch-controls.css'

/** Touch buttons feed the same motion and action handlers as keyboard/gamepad. */
export function createTouchControls(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const host = document.createElement('div')
  host.id = 'touch-controls'
  host.setAttribute('role', 'group')
  host.setAttribute('aria-label', 'Controles por toque')
  const coarse = matchMedia('(any-pointer: coarse)')
  const enabled = () => { host.hidden = !coarse.matches }
  enabled()
  coarse.addEventListener('change', enabled, { signal })
  const held = new Map<number, string>()
  const metrics = document.getElementById('metrics')
  let right = 0, forward = 0, stickPointer: number | undefined
  const canAct = () => !signal.aborted && !document.hidden && !canvas.closest('[inert]') &&
    !document.querySelector('dialog[open]') && !canvas.closest('[hidden]')
  const pad = document.createElement('div')
  pad.id = 'touch-stick'
  pad.setAttribute('role', 'group')
  pad.setAttribute('aria-label', 'Mover ou dirigir')
  pad.textContent = 'Mover'
  const thumb = document.createElement('i')
  thumb.setAttribute('aria-hidden', 'true')
  pad.append(thumb)
  function move(event: PointerEvent) {
    const bounds = pad.getBoundingClientRect()
    const x = (event.clientX - bounds.x - bounds.width / 2) / (bounds.width * .35)
    const y = (event.clientY - bounds.y - bounds.height / 2) / (bounds.height * .35)
    const length = Math.hypot(x, y)
    const scale = length > 1 ? 1 / length : 1
    right = length < .15 ? 0 : x * scale
    forward = length < .15 ? 0 : -y * scale
    thumb.style.transform = `translate(${right * 32}px, ${-forward * 32}px)`
  }
  pad.addEventListener('pointerdown', event => {
    if (stickPointer !== undefined || !canAct()) return
    event.preventDefault()
    canvas.focus({ preventScroll: true })
    stickPointer = event.pointerId
    pad.setPointerCapture(event.pointerId)
    move(event)
  }, { signal })
  pad.addEventListener('pointermove', event => {
    if (event.pointerId === stickPointer) { event.preventDefault(); move(event) }
  }, { signal })
  const actions = document.createElement('div')
  actions.className = 'touch-actions'
  const holdButtons = new Map<string, HTMLButtonElement>()
  type Mode = 'explore' | 'combat' | 'support'
  let mode: Mode = 'explore'
  let engaged = false
  const tabs = document.createElement('div')
  tabs.className = 'touch-tabs'
  const tabButtons = new Map<Mode, HTMLButtonElement>()
  const definitions = [
    ['Ação', 'KeyE', 'explore'], ['Carro', 'KeyF', 'explore'], ['Porta', 'KeyG', 'explore'], ['Equipar', 'KeyY', 'explore'],
    ['Correr', 'sprint', 'explore'], ['Agachar', 'crouch', 'explore'], ['Investigar', 'KeyI', 'explore'], ['Missão', 'KeyN', 'explore'],
    ['Mira', 'aim', 'combat'], ['Atirar', 'fire', 'combat'], ['Recarregar', 'reload', 'combat'], ['Esquiva', 'dodge', 'combat'],
    ['Golpe', 'melee', 'combat'], ['Caçada', 'KeyB', 'combat support'], ['Arma', 'cycleWeapon', 'combat'], ['Socorrer', 'KeyR', 'combat support'],
    ['Caçador', 'KeyO', 'support'], ['Foto / Rádio', 'KeyC', 'support'], ['Evento', 'KeyH', 'support'], ['Contato', 'KeyV', 'support'],
  ] as const
  function reset() {
    if (!held.size && !right && !forward && stickPointer === undefined) return
    held.clear()
    right = forward = 0
    stickPointer = undefined
    thumb.style.transform = ''
    for (const button of holdButtons.values()) {
      button.setAttribute('aria-pressed', 'false')
    }
  }
  function choose(next: Mode) {
    if (mode !== next) {
      // Do not leave a hidden action pressed when switching panels.
      held.clear()
      for (const button of holdButtons.values()) button.setAttribute('aria-pressed', 'false')
    }
    mode = next
    host.dataset.mode = next
    for (const [key, button] of tabButtons) button.setAttribute('aria-pressed', String(key === next))
  }
  for (const [key, label] of [['explore', 'Explorar'], ['combat', 'Combate'], ['support', 'Apoio']] as const) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.addEventListener('click', () => { if (canAct()) choose(key) }, { signal })
    tabButtons.set(key, button)
    tabs.append(button)
  }
  choose(mode)
  actions.append(tabs)
  for (const [label, action, group] of definitions) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.dataset.action = action
    button.dataset.group = group
    const continuous = !action.startsWith('Key')
    if (continuous) { holdButtons.set(action, button); button.setAttribute('aria-pressed', 'false') }
    button.addEventListener('pointerdown', event => {
      event.preventDefault()
      if (!canAct()) return
      canvas.focus({ preventScroll: true })
      button.setPointerCapture(event.pointerId)
      if (continuous) {
        held.set(event.pointerId, action)
        button.setAttribute('aria-pressed', 'true')
      }
    }, { signal })
    // Discrete actions use click, so keyboard/assistive activation also works.
    button.addEventListener('click', () => {
      if (continuous || !canAct()) return
      canvas.focus({ preventScroll: true })
      canvas.dispatchEvent(new KeyboardEvent('keydown', { code: action, bubbles: true }))
      canvas.dispatchEvent(new KeyboardEvent('keyup', { code: action, bubbles: true }))
    }, { signal })
    actions.append(button)
  }
  function release(event: PointerEvent) {
    if (event.pointerId === stickPointer) {
      stickPointer = undefined
      right = forward = 0
      thumb.style.transform = ''
    }
    const action = held.get(event.pointerId)
    held.delete(event.pointerId)
    if (action && !Array.from(held.values()).includes(action)) holdButtons.get(action)?.setAttribute('aria-pressed', 'false')
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) host.addEventListener(type, release, { signal })
  window.addEventListener('blur', reset, { signal })
  document.addEventListener('visibilitychange', reset, { signal })
  const dialogs = new MutationObserver(() => { if (!canAct()) reset() })
  for (const dialog of document.querySelectorAll('dialog')) dialogs.observe(dialog, { attributes: true, attributeFilter: ['open'] })
  const hint = document.createElement('small')
  hint.textContent = 'Arraste o cenário para olhar.'
  host.append(pad, actions, hint)
  canvas.parentElement?.append(host)
  // The input is constructed before the canvas is mounted in the viewport.
  if (!host.isConnected) document.querySelector('#viewport')?.after(host)
  signal.addEventListener('abort', () => { reset(); dialogs.disconnect(); host.remove() }, { once: true })
  return {
    reset,
    read() {
      if (host.hidden || !canAct()) reset()
      if (!host.hidden) {
        const riding = !!metrics?.dataset.seat && metrics.dataset.seat !== 'foot'
        if (host.dataset.riding !== String(riding)) {
          reset()
          host.dataset.riding = String(riding)
        }
        const active = metrics?.dataset.combat === 'active' || !!metrics?.dataset.hunt
        if (engaged !== active) {
          engaged = active
          choose(active ? 'combat' : 'explore')
        }
      }
      const pressed = new Set(held.values())
      const down = (action: string) => pressed.has(action)
      return { right, forward, down }
    },
  }
}
