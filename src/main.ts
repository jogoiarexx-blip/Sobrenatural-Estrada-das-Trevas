import { loadManifests } from './data/manifests'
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
let sceneLifecycle: AbortController | undefined
lifecycle.signal.addEventListener('abort', () => sceneLifecycle?.abort(), { once: true })
const recovery = document.createElement('div')
recovery.id = 'scene-recovery'
recovery.hidden = true
const retry = document.createElement('button')
retry.textContent = 'Tentar novamente'
retry.addEventListener('click', () => { if (shell) shell.retry(); else void launchScene().catch(() => {}) })
const back = document.createElement('button')
back.textContent = 'Voltar ao menu'
back.addEventListener('click', () => { recovery.hidden = true; if (shell) shell.showTitle(); else location.assign('./') })
recovery.append(retry, back)
const statusPanel = document.createElement('div')
statusPanel.id = 'scene-status-panel'
status.before(statusPanel)
statusPanel.append(status, recovery)

function launchScene() {
  sceneLifecycle?.abort()
  const attempt = sceneLifecycle = new AbortController()
  if (lifecycle.signal.aborted) attempt.abort()
  recovery.hidden = true
  status.classList.remove('scene-ready')
  status.textContent = 'Carregando a cena…'
  pause.disabled = hunter.disabled = true
  game.dataset.loading = 'true'
  // Start both JSON requests only after launch, in parallel with the 3D chunk.
  const begin = performance.now()
  return Promise.all([
    import('./core/start-scene'),
    loadManifests(attempt.signal, blackwood ? 'assets/world/blackwood/region.json' : undefined),
  ]).then(async ([{ startScene }, manifests]) => {
      attempt.signal.throwIfAborted()
      await startScene({ viewport, quality, pause, status, metrics, hunter, controls, technical, blackwood, shell }, attempt.signal, manifests)
      attempt.signal.throwIfAborted()
      metrics.dataset.launchMs = (performance.now() - begin).toFixed(1)
      status.classList.add('scene-ready')
      if (!shell) viewport.querySelector('canvas')?.focus({ preventScroll: true })
    })
    .catch((error: unknown) => {
      attempt.abort()
      if (lifecycle.signal.aborted || sceneLifecycle !== attempt) throw error
      status.classList.remove('scene-ready')
      status.textContent = error instanceof Error ? error.message : 'Falha ao iniciar a cena 3D.'
      pause.disabled = hunter.disabled = true
      recovery.hidden = false
      retry.focus()
      throw error
    })
    .finally(() => { if (sceneLifecycle === attempt) game.dataset.loading = 'false' })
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
} else void launchScene().catch(() => {})
