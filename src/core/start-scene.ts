import {
  Frustum, Matrix4, Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer,
} from 'three'
import type { createShell } from '../ui/shell'
import type { Texture } from 'three'
import type { Manifests } from '../data/manifests'
import { loadManifests } from '../data/manifests'
import { profiles } from '../performance/budgets'
import type { Quality } from '../performance/budgets'
import { loadSurfaceAtlas } from '../world/surface-atlas'
import { createSceneResources, loadGroundTexture } from '../world/scene-resources'
import { SectorStream } from '../world/sector-stream'
import { FixedClock } from './fixed-clock'
import { createExplorationMode } from './exploration-mode'
import { createTechnicalMode } from './technical-mode'
import { createRegionalLayout } from '../world/region/layout'
import { EnvironmentCycle } from '../world/environment/cycle'
import { createWeatherView } from '../world/environment/weather-view'
import { createBlackwoodViews } from '../world/blackwood/sector-view'

interface SceneUi {
  viewport: HTMLElement
  quality: HTMLSelectElement
  pause: HTMLButtonElement
  status: HTMLElement
  metrics: HTMLElement
  hunter: HTMLSelectElement
  controls: HTMLElement
  technical: boolean
  blackwood: boolean
  shell?: ReturnType<typeof createShell>
}

export async function startScene(ui: SceneUi, signal: AbortSignal) {
  let active = false
  let frame = 0
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { antialias: false })
  if (!context) throw new Error('WebGL2 indisponível. Verifique o navegador e a aceleração gráfica.')
  const renderer = new WebGLRenderer({ canvas, context, antialias: false })
  let texture: Texture
  let surfaces: Texture | undefined
  let manifests: Manifests
  try {
    manifests = await loadManifests(signal, ui.blackwood ? 'assets/world/blackwood/region.json' : undefined)
    const atlas = ui.blackwood && manifests.surfaces ? loadSurfaceAtlas(manifests.surfaces) : undefined
    try {
      texture = await loadGroundTexture(manifests.ground)
    } catch (error) {
      void atlas?.then(map => map?.dispose())
      throw error
    }
    surfaces = await atlas
  } catch (error) {
    renderer.dispose()
    renderer.forceContextLoss()
    throw error
  }
  if (signal.aborted) {
    surfaces?.dispose()
    texture.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    return
  }

  ui.metrics.dataset.atlas = surfaces ? 'ready' : 'off'
  const resources = createSceneResources(texture, surfaces)
  const cleanup: (() => void)[] = [
    () => { renderer.dispose(); renderer.forceContextLoss() },
    () => resources.dispose(),
  ]
  signal.addEventListener('abort', () => {
    active = false
    cancelAnimationFrame(frame)
    for (const dispose of cleanup.reverse()) dispose()
    canvas.remove()
  }, { once: true })
  const scene = new Scene()
  scene.background = new Color(0x293949)
  const fog = new Fog(0x293949, 100, 430)
  scene.fog = fog
  const camera = new PerspectiveCamera(58, 1, 0.2, 480)
  const moon = new DirectionalLight(0xb9c8e5, 1.15)
  moon.position.set(-30, 55, 10)
  const ambient = new HemisphereLight(0x9cb3d0, 0x534a37, 1.25)
  scene.add(moon, ambient)
  const environment = ui.blackwood ? new EnvironmentCycle() : undefined
  const atmosphere = environment && createWeatherView(scene, fog, moon, ambient, resources)
  if (atmosphere) cleanup.push(() => atmosphere.dispose())
  const region = ui.blackwood ? createRegionalLayout(manifests.sectors) : undefined
  const views = region ? createBlackwoodViews(resources, region.treesByRow, true, camera.position) : undefined
  if (views) cleanup.push(() => views.dispose())
  const stream = new SectorStream(scene, manifests.sectors, resources, views?.build, { prepare: views?.prepare })
  cleanup.push(() => stream.dispose())
  const clock = new FixedClock()
  const frustum = new Frustum(),projection = new Matrix4()
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = ui.technical && reducedMotion.matches
  let contextLost = false
  let frozen=false
  let lastTime: number | undefined
  let nextMetrics = 0
  const ready = ui.technical ? 'Cena técnica CP00 pronta.' : ui.blackwood ? 'Blackwood pronta.' : 'Área de treino pronta.'
  const journal = ui.blackwood ? document.querySelector<HTMLDialogElement>('#investigation-journal') : undefined
  const services = ui.blackwood ? document.querySelector<HTMLDialogElement>('#services-dialog') : undefined
  const progression = ui.blackwood ? document.querySelector<HTMLDialogElement>('#progression-dialog') : undefined
  const gps = ui.blackwood ? document.querySelector<HTMLDialogElement>('#gps-dialog') : undefined
  const property = ui.blackwood ? document.querySelector<HTMLDialogElement>('#property-dialog') : undefined
  const fieldLens = ui.blackwood ? document.querySelector<HTMLDialogElement>('#field-lens') : null
  const lens = ui.blackwood ? document.querySelector<HTMLDialogElement>('#iris-lens') : undefined
  const parish = ui.blackwood ? document.querySelector<HTMLDialogElement>('#iris-book') : undefined
  const trainDialog = ui.blackwood ? document.querySelector<HTMLDialogElement>('#train-dialog') : undefined
  const moonDialog = ui.blackwood ? document.querySelector<HTMLDialogElement>('#moon-dialog') : undefined
  const radio = ui.blackwood ? document.querySelector<HTMLDialogElement>('#broadcast-dialog') : undefined
  const season = ui.blackwood ? document.querySelector<HTMLDialogElement>('#season-dialog') : undefined
  const network = ui.blackwood ? document.querySelector<HTMLDialogElement>('#network-dialog') : undefined
  const equipment = ui.blackwood ? document.querySelector<HTMLDialogElement>('#equipment-wheel') : undefined
  const photo = document.querySelector<HTMLDialogElement>('#cabin-photo')
  const switcher = document.querySelector<HTMLDialogElement>('#switch-dialog')
  const square = document.querySelector<HTMLDialogElement>('#square-dialog')
  const echo = document.querySelector<HTMLDialogElement>('#echo-dialog')
  const watch = document.querySelector<HTMLDialogElement>('#watch-dialog')
  const rescue = document.querySelector<HTMLDialogElement>('#rescue-dialog')
  const conversation = document.querySelector<HTMLDialogElement>('#line-dialog')
  const canPlay = () => !square?.open && !echo?.open && !fieldLens?.open && !watch?.open && !rescue?.open && !switcher?.open && !conversation?.open && !photo?.open && !equipment?.open && active && !paused && (ui.shell?.canPlay() ?? true) && !journal?.open && !services?.open && !progression?.open && !gps?.open && !property?.open && !network?.open && !radio?.open && !moonDialog?.open && !trainDialog?.open && !lens?.open && !parish?.open && !season?.open && document.hasFocus()
  const mode = ui.technical
    ? createTechnicalMode(camera)
    : createExplorationMode(
      scene, camera, resources, canvas, ui.hunter, ui.metrics, signal,
      canPlay,
      region && environment && views ? { ground: region.ground, stream, environment, setWatchLight:views.setWatchLight } : undefined,
      resetClock,ui.shell?.resumeTravel,
    )
  cleanup.push(() => mode.dispose())
  if (ui.technical) {
    canvas.setAttribute('aria-label', 'Cena técnica 3D de uma estrada cercada por árvores')
    canvas.setAttribute('role', 'img')
  } else {
    canvas.tabIndex = 0
    canvas.setAttribute('aria-label', ui.blackwood ? 'Blackwood 3D' : 'Área de treino 3D')
    canvas.setAttribute('aria-describedby', 'play-controls')
    ui.controls.hidden = false
    ui.hunter.disabled = false
  }
  ui.viewport.replaceChildren(canvas)


  let qualityId: Quality = 'low'
  let riding = false
  let scale = 1
  let frames = 0
  let slowFrames = 0
  let stableWindows = 0

  function resize() {
    frozen=false
    const { clientWidth: width, clientHeight: height } = ui.viewport
    if (width === 0 || height === 0) return
    const requested = ui.quality.value as Quality
    qualityId = Object.hasOwn(profiles, requested) ? requested : 'low'
    const quality = profiles[qualityId]
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    // O perfil baixo reduz a área de desenho 3D dentro do carro, com o HUD na resolução da janela.
    const lowPixels = riding ? 754 * 424 : 845 * 476
    const lowBudget = ui.blackwood && qualityId === 'low' ? Math.min(1, Math.sqrt(lowPixels / (width * height))) : 1
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1) * quality.scale * lowBudget * (qualityId === 'low' ? scale : 1))
    renderer.setSize(width, height, false)
    const anisotropy = Math.min(quality.anisotropy, renderer.capabilities.getMaxAnisotropy())
    if (surfaces && surfaces.anisotropy !== anisotropy) {
      surfaces.anisotropy = anisotropy
      surfaces.needsUpdate = true
    }
    if (texture.anisotropy !== anisotropy) {
      texture.anisotropy = anisotropy
      texture.needsUpdate = true
    }
  }

  function resetClock() {
    frozen=false
    lastTime = undefined
    mode.reset()
    clock.reset()
  }

  function updatePauseButton() {
    const subject = ui.technical ? 'câmera' : 'jogo'
    ui.pause.textContent = `${paused ? 'Retomar' : 'Pausar'} ${subject}`
    ui.pause.setAttribute('aria-pressed', String(paused))
  }

  function syncLoop() {
    const shouldRun = !contextLost && !document.hidden && (ui.shell?.visible ?? true)
    if (shouldRun === active) return
    active = shouldRun
    resetClock()
    if (active) frame = requestAnimationFrame(render)
    else cancelAnimationFrame(frame)
  }

  function render(now: number) {
    if (!active) return
    // A paused title overlay has no live 3D interaction. Keep the last frame until a resize or resume.
    if (square?.open || echo?.open || (ui.shell?.paused && frozen) || (fieldLens?.open && fieldLens.dataset.exposed)) {
      frame=requestAnimationFrame(render)
      return
    }
    frozen=!!ui.shell?.paused
    const delta = lastTime === undefined ? 0 : (now - lastTime) / 1000
    lastTime = now
    const canMove = canPlay()
    // Only adjust the low preset, with hysteresis. Never scale DOM or change simulation time.
    if (ui.blackwood && canMove && qualityId === 'low' && delta > 0 && delta < .15) {
      if (delta > .026) slowFrames++
      if (++frames === 45) {
        stableWindows = slowFrames === 0 ? stableWindows + 1 : 0
        const previous = scale
        if (slowFrames >= 6) scale = Math.max(.84, scale - .08)
        else if (stableWindows >= 5) { scale = Math.min(1, scale + .08); stableWindows = 0 }
        frames = slowFrames = 0
        if (previous !== scale) resize()
      }
    }
    const alpha = canMove ? clock.advance(delta, elapsed => mode.step(elapsed)) : 1
    const { z, direction, routeZ, interior, darkness } = mode.placeCamera(alpha)
    const seat = ui.metrics.dataset.seat
    const inVehicle = ui.blackwood && !!seat && seat !== 'foot'
    if (inVehicle !== riding) {
      riding = inVehicle
      if (qualityId === 'low') resize()
    }
    if (environment) atmosphere?.update(environment, camera, qualityId, !!interior, reducedMotion.matches, canMove ? alpha * clock.step : 0, darkness)
    if(ui.blackwood) {
      camera.updateMatrixWorld()
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      mode.drawStreet?.(frustum)
    }
    stream.update(z, canMove ? direction : 0, routeZ, fog.far,ui.blackwood ? frustum : undefined)
    renderer.render(scene, camera)
    if(fieldLens?.open) mode.afterRender?.()
    if (now >= nextMetrics) {
      const { calls, triangles } = renderer.info.render
      ui.metrics.dataset.calls = String(calls)
      ui.metrics.dataset.triangles = String(triangles)
      ui.metrics.dataset.fogFar = String(Math.round(fog.far))
      ui.metrics.dataset.sectors = String(stream.size)
      ui.metrics.dataset.cachedSectors = String(stream.cachedCount)
      ui.metrics.dataset.sectorCacheBytes = String(stream.cachedBytes)
      ui.metrics.dataset.ready = String(stream.isReady(z))
      if (atmosphere) ui.metrics.dataset.rain = String(atmosphere.raining)
      if (ui.technical) ui.metrics.textContent = `${stream.size} setores ativos · ${calls} draw calls · ${triangles} triângulos`
      nextMetrics = now + 250
    }
    frame = requestAnimationFrame(render)
  }

  const listeners = { signal }
  const observer = new ResizeObserver(resize)
  cleanup.push(() => observer.disconnect())
  observer.observe(ui.viewport)
  ui.quality.addEventListener('change', resize, listeners)
  function togglePause() {
    if (ui.shell) { ui.shell.togglePause(); return }
    paused = !paused
    resetClock()
    updatePauseButton()
  }
  ui.pause.addEventListener('click', togglePause, listeners)
  ui.shell?.onPauseChange(() => {
    resetClock()
    ui.pause.setAttribute('aria-pressed', String(ui.shell?.paused ?? false))
    syncLoop()
  }, signal)
  if (ui.technical) {
    reducedMotion.addEventListener('change', event => {
      paused = event.matches
      resetClock()
      updatePauseButton()
    }, listeners)
  } else {
    canvas.addEventListener('keydown', event => {
      if (event.code !== 'Escape' || event.repeat) return
      event.preventDefault()
      togglePause()
    }, listeners)
  }
  document.addEventListener('visibilitychange', syncLoop, listeners)
  window.addEventListener('focus', resetClock, listeners)
  window.addEventListener('blur', resetClock, listeners)
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    contextLost = true
    ui.status.classList.remove('scene-ready')
    ui.status.textContent = 'Contexto gráfico perdido. Aguardando recuperação…'
    syncLoop()
  }, listeners)
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false
    resize()
    ui.status.textContent = ready
    ui.status.classList.add('scene-ready')
    syncLoop()
  }, listeners)
  await mode.loaded
  if(signal.aborted) return
  updatePauseButton()
  resize()
  syncLoop()
  // Submit the first streamed frame before handing the controller to the player.
  if (active && ui.blackwood) {
    cancelAnimationFrame(frame)
    render(performance.now())
    // The shell keeps gameplay locked while the current sector is still being
    // assembled over several frames. Do not report a partially drawn start.
    await new Promise<void>((resolve, reject) => {
      let checkFrame = 0
      const abort = () => { cancelAnimationFrame(checkFrame); reject(signal.reason) }
      function check() {
        if (signal.aborted) { abort(); return }
        if (stream.isReady(mode.placeCamera(1).z)) {
          signal.removeEventListener('abort', abort)
          resolve()
        } else checkFrame = requestAnimationFrame(check)
      }
      signal.addEventListener('abort', abort, { once: true })
      check()
    })
  }
  ui.status.textContent = ready
  ui.pause.disabled = false
}
