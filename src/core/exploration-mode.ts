import { MathUtils } from 'three'
import type { PerspectiveCamera, Scene } from 'three'
import { Exploration, isHunterId } from '../characters/exploration'
import { createHunterViews } from '../characters/hunter-view'
import { createExplorationInput } from '../ui/exploration-input'
import { createTrainingView } from '../world/training-view'
import type { SceneResources } from '../world/scene-resources'
import type { SceneMode } from './scene-mode'

export function createExplorationMode(
  scene: Scene,
  camera: PerspectiveCamera,
  resources: SceneResources,
  canvas: HTMLCanvasElement,
  selector: HTMLSelectElement,
  metrics: HTMLElement,
  signal: AbortSignal,
): SceneMode {
  const exploration = new Exploration()
  const input = createExplorationInput(canvas, signal)
  const ground = createTrainingView(resources.box)
  const hunters = createHunterViews()
  for (const hunter of hunters.views.values()) scene.add(hunter.root)
  scene.add(ground.root)
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let lastSnapshot = -Infinity

  function select() {
    if (isHunterId(selector.value)) exploration.select(selector.value)
    for (const [id, view] of hunters.views) view.root.visible = id === exploration.activeId
    input.reset()
    lastSnapshot = -Infinity
  }
  selector.addEventListener('change', select, { signal })
  select()

  return {
    step(elapsed) {
      exploration.step(input.read(), elapsed)
      const view = hunters.views.get(exploration.activeId)!
      view.animate(exploration.hunter.speed, elapsed)
    },
    reset() {
      input.reset()
      exploration.suspend()
    },
    placeCamera(alpha) {
      const { position, previous, facing } = exploration.hunter
      const x = MathUtils.lerp(previous.x, position.x, alpha)
      const z = MathUtils.lerp(previous.z, position.z, alpha)
      const hunter = hunters.views.get(exploration.activeId)!.root
      hunter.position.set(x, 0.065, z)
      hunter.rotation.y = facing
      const distance = reducedMotion.matches ? 6.3 : 5.8
      camera.position.set(x + Math.sin(exploration.yaw) * distance, 3.2, z + Math.cos(exploration.yaw) * distance)
      camera.lookAt(x, 1.25, z)
      const now = performance.now()
      if (now - lastSnapshot >= 100) {
        metrics.dataset.hunter = exploration.activeId
        metrics.dataset.x = position.x.toFixed(2)
        metrics.dataset.z = position.z.toFixed(2)
        metrics.dataset.yaw = exploration.yaw.toFixed(2)
        lastSnapshot = now
      }
      return { z, direction: position.z - previous.z }
    },
    dispose() {
      hunters.dispose()
      ground.dispose()
    },
  }
}
