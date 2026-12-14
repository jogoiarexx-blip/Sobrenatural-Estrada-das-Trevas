import { Vector3, type PerspectiveCamera } from 'three'

// Angles are relative to the existing composition (on foot, shoulder, car or room).
export function verticalLook(previous: number, motion: { rise: number; tilt: number; center: boolean }, dt: number) {
  if (motion.center) return 0
  return Math.max(-1.02, Math.min(1.14, previous + motion.rise + motion.tilt * 1.65 * dt))
}

export function inclineCamera(camera: PerspectiveCamera, pitch: number, x: number, z: number, ceiling: number) {
  if (!pitch) return
  // Rotate the shortened camera arm after collision resolution. Never extend it
  // through the wall again. The reticle stays at the centre of the viewport.
  const p = camera.position
  const dx = p.x - x, dz = p.z - z
  const length = Math.hypot(dx, dz)
  const scale = Math.cos(pitch)
  p.x = x + dx * scale
  p.z = z + dz * scale
  p.y = Math.max(.46, Math.min(ceiling - .23, p.y - Math.sin(pitch) * length))
  const matrix = camera.quaternion
  const base = Math.asin(Math.min(1, Math.max(-1, 2 * (matrix.x * matrix.w - matrix.y * matrix.z))))
  camera.rotateX(Math.min(1.35 - base, Math.max(-1.35 - base, pitch)))
}

const projected = new Vector3()

// Test the vertical span of an on-screen figure against the middle of the HUD.
// Use the rendered camera so shortening its arm near walls also affects the result.
export function overlapsReticleRow(camera: PerspectiveCamera, figure: { x: number; z: number; radius: number }) {
  const height = Math.max(2.15, figure.radius * 2.8)
  projected.set(figure.x, height * .5, figure.z).applyMatrix4(camera.matrixWorldInverse)
  if (projected.z >= 0) return false
  const up = camera.matrixWorldInverse.elements[5]
  const extent = Math.abs(up) * height * .5 + Math.sqrt(Math.max(0, 1 - up * up)) * figure.radius
  return Math.abs(projected.y) <= extent
}
