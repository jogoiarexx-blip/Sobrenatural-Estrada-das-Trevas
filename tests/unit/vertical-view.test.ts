import { expect, test } from 'vitest'
import { PerspectiveCamera, Vector3 } from 'three'
import { inclineCamera, overlapsReticleRow, verticalLook } from '../../src/characters/vertical-view'
import { createHunterViews } from '../../src/characters/hunter-view'

test('inclinação não cria rolagem nem atravessa parede, piso ou teto', () => {
  const camera = new PerspectiveCamera()
  const forward = new Vector3()
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const x = Math.sin(yaw), z = Math.cos(yaw)
    for (const tilt of [-1, 1]) {
      const pitch = verticalLook(0, { tilt, rise: 0, center: false }, 1)
      expect(pitch).toBe(tilt < 0 ? -1.02 : 1.14)
      expect(verticalLook(pitch, { tilt, rise: 1, center: true }, 1)).toBe(0)
      camera.position.set(3 * x, 1.6, 3 * z)
      camera.lookAt(0, 1.6, 0)
      camera.updateMatrixWorld()
      const echo = { x: -10 * x, z: -10 * z, radius: .73 }
      expect(overlapsReticleRow(camera, echo)).toBe(true)
      inclineCamera(camera, pitch, 0, 0, 3.5)
      camera.getWorldDirection(forward)
      expect(overlapsReticleRow(camera, echo)).toBe(false)
      expect(forward.y).toBeCloseTo(Math.sin(pitch))
      expect(forward.x * z - forward.z * x).toBeCloseTo(0)
      expect(camera.matrixWorld.elements[1]).toBeCloseTo(0)
      expect(camera.position.y).toBeGreaterThanOrEqual(.46)
      expect(camera.position.y).toBeLessThanOrEqual(3.27)
      expect(Math.hypot(camera.position.x, camera.position.z)).toBeLessThanOrEqual(3)
    }
  }
})

test('os três caçadores dobram os joelhos, seguem o olhar e voltam ao repouso sem acumular ângulos', () => {
  const hunters = createHunterViews()
  try {
    expect(hunters.views.size).toBe(3)
    for (const view of hunters.views.values()) {
      const joint = (id: string) => view.root.getObjectByName(id)!
      const left = joint('knee-left'), right = joint('knee-right')
      expect(left.parent).toBe(joint('leg-left'))
      // A cadência varia por caçador. Verifique as duas metades do ciclo.
      const bends = []
      for (let i = 0; i < 45; i++) {
        view.animate(3.3, .025)
        bends.push(left.rotation.x - right.rotation.x)
      }
      expect(Math.max(...bends)).toBeGreaterThan(.4)
      expect(Math.min(...bends)).toBeLessThan(-.4)
      for (let i = 0; i < 60; i++) view.animate(0, .025, undefined, true, .8)
      expect(left.rotation.x).toBeCloseTo(1.27)
      expect(right.rotation.x).toBeCloseTo(1.27)
      expect(joint('head').rotation.x).toBeLessThan(-.39)
      expect(joint('leg-left').scale.y).toBe(1)
      for (let i = 0; i < 100; i++) view.animate(0, .025)
      expect(left.rotation.x).toBeCloseTo(0)
      expect(right.rotation.x).toBeCloseTo(0)
      expect(joint('leg-left').position.y).toBeCloseTo(.94)
      expect(joint('spine').rotation.x).toBeCloseTo(0)
      expect(Math.abs(joint('head').rotation.x)).toBeLessThan(.046)
    }
  } finally { hunters.dispose() }
})

test('ombros e braços acompanham a mira e os passos laterais não deixam inclinação residual', () => {
  const actors = createHunterViews()
  try {
    for (const view of actors.views.values()) {
      const angle = (name: string) => view.root.getObjectByName(name)!.rotation
      const pose = { clip: 'aim', progress: 0, weapon: 'pulse' } as const
      for (let i = 0; i < 60; i++) view.animate(0, 1 / 30, pose, false, .84)
      expect(angle('spine').x).toBeCloseTo(-.84 * .32)
      const arm = angle('arm-right').x
      expect(arm).toBeLessThan(-1.85)
      let step = 0
      for (let i = 0; i < 60; i++) {
        view.animate(2, 1 / 30, pose, false, -.8, 1, 0)
        step = Math.max(step, Math.abs(angle('leg-left').z))
      }
      expect(angle('arm-right').x - arm).toBeGreaterThan(.94)
      expect(step).toBeGreaterThan(.2)
      for (let i = 0; i < 90; i++) view.animate(0, 1 / 30)
      expect(angle('spine').x).toBeCloseTo(0)
      expect(angle('leg-left').z).toBeCloseTo(0)
      expect(Math.abs(angle('arm-right').x)).toBeLessThan(.05)
    }
  } finally { actors.dispose() }
})
