import { fieldBar } from './ui/field-bar'
import './ui/style.css'
import './ui/campaign-style.css'
import './ui/iris.css'
import './ui/road-hud.css'
import './ui/crews.css'
import './ui/rescue.css'
import './ui/watch.css'
import './ui/pact.css'
import './ui/traces.css'
import './ui/echo.css'
import './ui/depths.css'
import './ui/square.css'
import './road/title.css'
import { createShell } from './ui/shell'

const lifecycle = new AbortController()
const viewport = document.querySelector<HTMLElement>('#viewport')!
const quality = document.querySelector<HTMLSelectElement>('#quality')!
const pause = document.querySelector<HTMLButtonElement>('#pause')!
const status = document.querySelector<HTMLElement>('#status')!
const metrics = document.querySelector<HTMLElement>('#metrics')!
const hunter = document.querySelector<HTMLSelectElement>('#hunter')!
const controls = document.querySelector<HTMLElement>('#play-controls')!
const mode = new URLSearchParams(location.search).get('modo')
const technical = mode === 'cp00'
const blackwood = !technical && mode !== 'treino'
if (blackwood) document.body.classList.add('campaign-ui')
const worldLink = document.querySelector<HTMLAnchorElement>('#world-link')!
const modeLink = document.querySelector<HTMLAnchorElement>('#mode-link')!

if (technical) {
  hunter.closest('label')!.hidden = true
  pause.textContent = 'Pausar câmera'
  modeLink.hidden = true
} else {
  metrics.hidden = true
}

if (!blackwood) {
  worldLink.textContent = 'Blackwood'
  worldLink.href = './'
}

window.addEventListener('pagehide', event => {
  if (!event.persisted) lifecycle.abort()
})
import.meta.hot?.dispose(() => lifecycle.abort())

const game = document.querySelector<HTMLElement>('#game-interface')!
let shell: ReturnType<typeof createShell> | undefined

function launchScene() {
  game.dataset.loading = 'true'
  return import('./core/start-scene')
    .then(async ({ startScene }) => {
      await startScene({ viewport, quality, pause, status, metrics, hunter, controls, technical, blackwood, shell }, lifecycle.signal)
      status.classList.add('scene-ready')
      if (!shell) viewport.querySelector('canvas')?.focus({ preventScroll: true })
    })
    .catch((error: unknown) => {
      if (lifecycle.signal.aborted) return
      status.textContent = error instanceof Error ? error.message : 'Falha ao iniciar a cena 3D.'
    })
    .finally(() => { game.dataset.loading = 'false' })
}

if (blackwood) {
  fieldBar()
  const interactions = document.querySelector('#driving-interactions')!
  for (const id of ['vehicle-action', 'driver-action', 'place-action', 'team-rescue', 'contact-action', 'road-event-action']) {
    interactions.append(document.getElementById(id)!)
  }
  game.hidden = true
  document.querySelector<HTMLElement>('#launcher')!.hidden = false
  const direct = new URLSearchParams(location.search).get('jogar') === '1'
  shell = createShell(quality, lifecycle.signal, launchScene, direct)
} else launchScene()
