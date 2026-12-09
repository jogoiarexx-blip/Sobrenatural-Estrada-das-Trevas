import type { PerspectiveCamera } from 'three'
import type { SceneMode } from './scene-mode'

export function createTechnicalMode(camera: PerspectiveCamera): SceneMode {
  let phase = 0
  let previousPhase = 0
  return {
    step(elapsed) {
      previousPhase = phase
      phase += elapsed * 0.14
    },
    reset() {
      previousPhase = phase
    },
    placeCamera(alpha) {
      const interpolated = previousPhase + (phase - previousPhase) * alpha
      const z = Math.sin(interpolated) * 560
      camera.position.set(0, 4, z)
      camera.lookAt(0, 2, z - 60)
      return { z, direction: Math.cos(interpolated) }
    },
    dispose() {},
  }
}
