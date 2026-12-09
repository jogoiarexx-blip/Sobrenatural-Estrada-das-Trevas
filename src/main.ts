import './ui/style.css'

const lifecycle = new AbortController()
const viewport = document.querySelector<HTMLElement>('#viewport')!
const quality = document.querySelector<HTMLSelectElement>('#quality')!
const pause = document.querySelector<HTMLButtonElement>('#pause')!
const status = document.querySelector<HTMLElement>('#status')!
const metrics = document.querySelector<HTMLElement>('#metrics')!
const hunter = document.querySelector<HTMLSelectElement>('#hunter')!
const controls = document.querySelector<HTMLElement>('#play-controls')!
const technical = new URLSearchParams(location.search).get('modo') === 'cp00'
const modeLink = document.querySelector<HTMLAnchorElement>('#mode-link')!

if (technical) {
  hunter.closest('label')!.hidden = true
  pause.textContent = 'Pausar câmera'
  modeLink.textContent = 'Área de treino'
  modeLink.href = './'
} else {
  metrics.hidden = true
}

window.addEventListener('pagehide', event => {
  if (!event.persisted) lifecycle.abort()
})
import.meta.hot?.dispose(() => lifecycle.abort())

void import('./core/start-scene')
  .then(({ startScene }) => startScene({ viewport, quality, pause, status, metrics, hunter, controls, technical }, lifecycle.signal))
  .catch((error: unknown) => {
    if (lifecycle.signal.aborted) return
    status.textContent = error instanceof Error ? error.message : 'Falha ao iniciar a cena 3D.'
  })
