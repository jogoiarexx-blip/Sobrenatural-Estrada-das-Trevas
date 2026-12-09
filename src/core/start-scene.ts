import {
  Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer,
} from 'three'
import type { Texture } from 'three'
import type { Manifests } from '../data/manifests'
import { loadManifests } from '../data/manifests'
import { profiles } from '../performance/budgets'
import type { Quality } from '../performance/budgets'
import { createSceneResources, loadGroundTexture } from '../world/scene-resources'
import { SectorStream } from '../world/sector-stream'
import { FixedClock } from './fixed-clock'

interface SceneUi {
  viewport: HTMLElement
  quality: HTMLSelectElement
  pause: HTMLButtonElement
  status: HTMLElement
  metrics: HTMLElement
}

export async function startScene(ui: SceneUi, signal: AbortSignal) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { antialias: false })
  if (!context) throw new Error('WebGL2 indisponível. Verifique o navegador e a aceleração gráfica.')
  const renderer = new WebGLRenderer({ canvas, context, antialias: false })
  let texture: Texture
  let manifests: Manifests
  try {
    manifests = await loadManifests(signal)
    texture = await loadGroundTexture(manifests.ground)
  } catch (error) {
    renderer.dispose()
    renderer.forceContextLoss()
    throw error
  }
  if (signal.aborted) {
    texture.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    return
  }

  const resources = createSceneResources(texture)
  const scene = new Scene()
  scene.background = new Color(0x293949)
  scene.fog = new Fog(0x293949, 100, 430)
  const camera = new PerspectiveCamera(58, 1, 0.2, 480)
  const moon = new DirectionalLight(0xb9c8e5, 1.15)
  moon.position.set(-30, 55, 10)
  scene.add(moon, new HemisphereLight(0x9cb3d0, 0x534a37, 1.25))
  const stream = new SectorStream(scene, manifests.sectors, resources)
  const clock = new FixedClock()
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = reducedMotion.matches
  let contextLost = false
  let active = false
  let frame = 0
  let lastTime: number | undefined
  let nextMetrics = 0
  let phase = 0
  let previousPhase = 0

  canvas.setAttribute('aria-label', 'Cena técnica 3D de uma estrada cercada por árvores')
  canvas.setAttribute('role', 'img')
  ui.viewport.replaceChildren(canvas)
  ui.status.textContent = 'Cena técnica CP00 pronta.'
  ui.pause.disabled = false

  function resize() {
    const { clientWidth: width, clientHeight: height } = ui.viewport
    if (width === 0 || height === 0) return
    const quality = profiles[ui.quality.value as Quality] ?? profiles.low
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1) * quality.scale)
    renderer.setSize(width, height, false)
    const anisotropy = Math.min(quality.anisotropy, renderer.capabilities.getMaxAnisotropy())
    if (texture.anisotropy !== anisotropy) {
      texture.anisotropy = anisotropy
      texture.needsUpdate = true
    }
  }

  function resetClock() {
    lastTime = undefined
    previousPhase = phase
    clock.reset()
  }

  function updatePauseButton() {
    ui.pause.textContent = paused ? 'Retomar câmera' : 'Pausar câmera'
    ui.pause.setAttribute('aria-pressed', String(paused))
  }

  function syncLoop() {
    const shouldRun = !contextLost && !document.hidden
    if (shouldRun === active) return
    active = shouldRun
    resetClock()
    if (active) frame = requestAnimationFrame(render)
    else cancelAnimationFrame(frame)
  }

  function render(now: number) {
    if (!active) return
    const delta = lastTime === undefined ? 0 : (now - lastTime) / 1000
    lastTime = now
    const canMove = !paused && document.hasFocus()
    const alpha = canMove ? clock.advance(delta, step => {
      previousPhase = phase
      phase += step * 0.14
    }) : 1
    const interpolated = previousPhase + (phase - previousPhase) * alpha
    const z = Math.sin(interpolated) * 560
    camera.position.set(0, 4, z)
    camera.lookAt(0, 2, z - 60)
    stream.update(z, canMove ? Math.cos(interpolated) : 0)
    renderer.render(scene, camera)
    if (now >= nextMetrics) {
      const { calls, triangles } = renderer.info.render
      ui.metrics.dataset.calls = String(calls)
      ui.metrics.dataset.triangles = String(triangles)
      ui.metrics.dataset.sectors = String(stream.size)
      ui.metrics.textContent = `${stream.size} setores ativos · ${calls} draw calls · ${triangles} triângulos`
      nextMetrics = now + 250
    }
    frame = requestAnimationFrame(render)
  }

  const listeners = { signal }
  const observer = new ResizeObserver(resize)
  observer.observe(ui.viewport)
  ui.quality.addEventListener('change', resize, listeners)
  ui.pause.addEventListener('click', () => {
    paused = !paused
    resetClock()
    updatePauseButton()
  }, listeners)
  reducedMotion.addEventListener('change', event => {
    paused = event.matches
    resetClock()
    updatePauseButton()
  }, listeners)
  document.addEventListener('visibilitychange', syncLoop, listeners)
  window.addEventListener('focus', resetClock, listeners)
  window.addEventListener('blur', resetClock, listeners)
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    contextLost = true
    ui.status.textContent = 'Contexto gráfico perdido. Aguardando recuperação…'
    syncLoop()
  }, listeners)
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false
    resize()
    ui.status.textContent = 'Cena técnica CP00 pronta.'
    syncLoop()
  }, listeners)
  signal.addEventListener('abort', () => {
    active = false
    cancelAnimationFrame(frame)
    observer.disconnect()
    stream.dispose()
    resources.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }, { once: true })
  updatePauseButton()
  resize()
  syncLoop()
}
