import './ui/style.css'

const lifecycle = new AbortController()
const viewport = document.querySelector<HTMLElement>('#viewport')!
const quality = document.querySelector<HTMLSelectElement>('#quality')!
const pause = document.querySelector<HTMLButtonElement>('#pause')!
const status = document.querySelector<HTMLElement>('#status')!
const metrics = document.querySelector<HTMLElement>('#metrics')!

window.addEventListener('pagehide', event => {
  if (!event.persisted) lifecycle.abort()
})
import.meta.hot?.dispose(() => lifecycle.abort())

void import('./core/start-scene')
  .then(({ startScene }) => startScene({ viewport, quality, pause, status, metrics }, lifecycle.signal))
  .catch((error: unknown) => {
    if (lifecycle.signal.aborted) return
    status.textContent = error instanceof Error ? error.message : 'Falha ao iniciar a cena técnica.'
  })
