import {
  Frustum, Matrix4, Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer,
} from 'three'
import type { createShell } from '../ui/shell'
import type { Object3D, Texture } from 'three'
import type { Manifests } from '../data/manifests'
import { loadManifests } from '../data/manifests'
import { profiles } from '../performance/budgets'
import { frameDiagnostics } from '../performance/frame-diagnostics'
import type { Quality } from '../performance/budgets'
import { loadSurfaceAtlas } from '../world/surface-atlas'
import { createSceneResources, loadGroundTexture } from '../world/scene-resources'
import { SectorStream } from '../world/sector-stream'
import { warmLightVariants } from './shader-warmup'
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
  let initialized = false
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
  // No additional per-frame clock reads or history unless explicitly requested.
  const diagnostics = new URLSearchParams(location.search).get('diagnostico') === '1' ? frameDiagnostics() : undefined
  delete ui.metrics.dataset.frameDiagnostics
  let hitches = 0, maxFrameMs = 0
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
  async function prepareRoom(root: Object3D) {
    if (contextLost || signal.aborted) return
    const begin = performance.now()
    ui.metrics.dataset.roomShaderWarmup = 'compiling'
    ui.metrics.dataset.roomShaderWarmup = await warmLightVariants(
      () => renderer.compileAsync(root, camera, scene), mode.shaderLight, signal, 2400,
    )
    ui.metrics.dataset.roomShaderWarmupMs = (performance.now() - begin).toFixed(1)
  }
  const mode = ui.technical
    ? createTechnicalMode(camera)
    : createExplorationMode(
      scene, camera, resources, canvas, ui.hunter, ui.metrics, signal,
      canPlay,
      region && environment && views ? { ground: region.ground, stream, environment, setWatchLight:views.setWatchLight } : undefined,
      resetClock,ui.shell?.resumeTravel,prepareRoom,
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

  let bufferWidth = 0, bufferHeight = 0, bufferRatio = 0
  let bufferChanges = 0, lastResizeFrame = -1, renderedFrames = 0
  let hitchesAfterResize = 0, hitchesAfterStreaming = 0

  function resize() {
    frozen=false
    const { clientWidth: width, clientHeight: height } = ui.viewport
    if (width === 0 || height === 0) return
    const requested = ui.quality.value as Quality
    qualityId = Object.hasOwn(profiles, requested) ? requested : 'low'
    const quality = profiles[qualityId]
    if (camera.aspect !== width / height) {
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    // O perfil baixo reduz a área de desenho 3D dentro do carro, com o HUD na resolução da janela.
    const lowPixels = riding ? 754 * 424 : 845 * 476
    const lowBudget = ui.blackwood && qualityId === 'low' ? Math.min(1, Math.sqrt(lowPixels / (width * height))) : 1
    const ratio = Math.min(devicePixelRatio, 1) * quality.scale * lowBudget * (qualityId === 'low' ? scale : 1)
    // setPixelRatio internally calls setSize. Commit both dimensions and the
    // ratio together, even when boarding and adaptive scaling coincide.
    if (width !== bufferWidth || height !== bufferHeight || ratio !== bufferRatio) {
      renderer.setDrawingBufferSize(width, height, ratio)
      bufferWidth = width
      bufferHeight = height
      bufferRatio = ratio
      bufferChanges++
      lastResizeFrame = renderedFrames
    }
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
    diagnostics?.discontinuity()
    mode.reset()
    clock.reset()
  }

  function updatePauseButton() {
    const subject = ui.technical ? 'câmera' : 'jogo'
    ui.pause.textContent = `${paused ? 'Retomar' : 'Pausar'} ${subject}`
    ui.pause.setAttribute('aria-pressed', String(paused))
  }

  function syncLoop() {
    const shouldRun = initialized && !contextLost && !document.hidden && (ui.shell?.visible ?? true)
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
      lastTime=undefined // A suspended render is not a slow gameplay frame.
      diagnostics?.discontinuity()
      frame=requestAnimationFrame(render)
      return
    }
    frozen=!!ui.shell?.paused
    const delta = lastTime === undefined ? 0 : (now - lastTime) / 1000
    lastTime = now
    const canMove = canPlay()
    diagnostics?.begin(delta * 1000, canMove)
    if(canMove && delta>0){
      maxFrameMs=Math.max(maxFrameMs,delta*1000)
      if(delta>.1) {
        hitches++
        // Correlation only: requestAnimationFrame includes browser/GPU waits.
        if (lastResizeFrame >= 0 && renderedFrames - lastResizeFrame <= 1) hitchesAfterResize++
        if (stream.assembledLastUpdate) hitchesAfterStreaming++
      }
    }
    let sizeChanged = false
    // Only adjust the low preset, with hysteresis. Never scale DOM or change simulation time.
    if (ui.blackwood && canMove && qualityId === 'low' && delta > 0 && delta < .15) {
      if (delta > .026) slowFrames++
      if (++frames === 45) {
        stableWindows = slowFrames === 0 ? stableWindows + 1 : 0
        const previous = scale
        if (slowFrames >= 6) scale = Math.max(.84, scale - .08)
        else if (stableWindows >= 5) { scale = Math.min(1, scale + .08); stableWindows = 0 }
        frames = slowFrames = 0
        sizeChanged = previous !== scale
      }
    }
    const alpha = canMove ? clock.advance(delta, elapsed => mode.step(elapsed)) : 1
    diagnostics?.mark('simulation')
    const { z, direction, routeZ, interior, darkness } = mode.placeCamera(alpha)
    const seat = ui.metrics.dataset.seat
    const inVehicle = ui.blackwood && !!seat && seat !== 'foot'
    if (inVehicle !== riding) {
      riding = inVehicle
      if (qualityId === 'low') sizeChanged = true
    }
    if (sizeChanged) resize()
    diagnostics?.mark('presentation')
    if (environment) atmosphere?.update(environment, camera, qualityId, !!interior, reducedMotion.matches, canMove ? alpha * clock.step : 0, darkness)
    if(ui.blackwood) {
      if (!interior) {
        camera.updateMatrixWorld()
        frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      }
      mode.drawStreet?.(frustum)
    }
    diagnostics?.mark('world')
    stream.update(z, canMove ? direction : 0, routeZ, fog.far,ui.blackwood ? frustum : undefined,delta>.04,!!interior)
    diagnostics?.mark('streaming')
    renderer.render(scene, camera)
    renderedFrames++
    if(fieldLens?.open) mode.afterRender?.()
    diagnostics?.mark('submission')
    if (now >= nextMetrics) {
      const { calls, triangles } = renderer.info.render
      ui.metrics.dataset.calls = String(calls)
      ui.metrics.dataset.triangles = String(triangles)
      ui.metrics.dataset.fogFar = String(Math.round(fog.far))
      ui.metrics.dataset.sectors = String(stream.size)
      ui.metrics.dataset.exteriorHidden = String(!!interior)
      ui.metrics.dataset.streamBacklog = String(stream.backlog)
      ui.metrics.dataset.streamUrgent = String(stream.urgentBacklog)
      ui.metrics.dataset.streamCancelled = String(stream.cancelledTasks)
      ui.metrics.dataset.streamCacheHits = String(stream.cacheHits)
      ui.metrics.dataset.streamWorkMs = stream.lastWorkMs.toFixed(2)
      ui.metrics.dataset.geometries = String(renderer.info.memory.geometries)
      ui.metrics.dataset.textures = String(renderer.info.memory.textures)
      ui.metrics.dataset.programs = String(renderer.info.programs?.length??0)
      ui.metrics.dataset.hitches = String(hitches)
      ui.metrics.dataset.bufferChanges = String(bufferChanges)
      ui.metrics.dataset.hitchesAfterResize = String(hitchesAfterResize)
      ui.metrics.dataset.hitchesAfterStreaming = String(hitchesAfterStreaming)
      ui.metrics.dataset.maxFrameMs = maxFrameMs.toFixed(1)
      ui.metrics.dataset.cachedSectors = String(stream.cachedCount)
      ui.metrics.dataset.sectorCacheBytes = String(stream.cachedBytes)
      ui.metrics.dataset.ready = String(stream.isReady(z))
      if (atmosphere) ui.metrics.dataset.rain = String(atmosphere.raining)
      if (ui.technical) ui.metrics.textContent = `${stream.size} setores ativos · ${calls} draw calls · ${triangles} triângulos`
      if (diagnostics) ui.metrics.dataset.frameDiagnostics = JSON.stringify(diagnostics.report())
      nextMetrics = now + 250
    }
    diagnostics?.mark('metrics')
    diagnostics?.finish()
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
    bufferRatio = 0 // Restore the GL viewport even if the CSS size is unchanged.
    resize()
    ui.status.textContent = initialized ? ready : 'Carregando a cena…'
    if (initialized) ui.status.classList.add('scene-ready')
    syncLoop()
  }, listeners)
  await mode.loaded
  if(signal.aborted) return
  updatePauseButton()
  resize()
  if (ui.blackwood && (ui.shell?.visible ?? true) && !document.hidden) {
    // Assemble the first neighboring geometry while the loading overlay is up.
    // Do not simulate gameplay or submit an uncached first frame.
    const initial=mode.placeCamera(1)
    await new Promise<void>((resolve,reject)=>{
      let checkFrame=0
      const abort=()=>{cancelAnimationFrame(checkFrame);reject(signal.reason)}
      function check(){
        if(signal.aborted){abort();return}
        try {
          stream.update(initial.z,0,initial.routeZ,fog.far)
          if(stream.isReady(initial.z)) {
            signal.removeEventListener('abort',abort)
            resolve()
          } else checkFrame=requestAnimationFrame(check)
        } catch(error) {
          signal.removeEventListener('abort',abort)
          reject(error)
        }
      }
      signal.addEventListener('abort',abort,{once:true})
      check()
    })
    if(signal.aborted) return
    if(environment) atmosphere?.update(environment,camera,qualityId,!!initial.interior,reducedMotion.matches,0,initial.darkness)
    const begin=performance.now()
    ui.metrics.dataset.shaderWarmup='compiling'
    // Upload the shared textures once and compile materials using the real scene's
    // lights, fog, skinning and instancing variants, rather than dummy materials.
    let uploaded = false
    ui.metrics.dataset.shaderWarmup=await warmLightVariants(()=>{
      if (!uploaded) {
        renderer.initTexture(texture)
        if(surfaces) renderer.initTexture(surfaces)
        uploaded = true
      }
      return renderer.compileAsync(scene,camera)
    },mode.shaderLight,signal)
    ui.metrics.dataset.shaderWarmupMs=(performance.now()-begin).toFixed(1)
    if(signal.aborted) return
  }
  // A loss during asset loading/warm-up must not report a playable scene.
  if (contextLost || context.isContextLost()) throw new Error('Contexto gráfico perdido durante a abertura. Tente novamente.')
  initialized=true
  syncLoop()
  if(active){
    cancelAnimationFrame(frame)
    render(performance.now())
  }
  if (contextLost || context.isContextLost()) throw new Error('Contexto gráfico perdido durante a abertura. Tente novamente.')
  ui.status.textContent = ready
  ui.pause.disabled = false
}
