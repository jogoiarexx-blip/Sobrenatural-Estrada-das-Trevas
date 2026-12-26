import { expect, it } from 'vitest'
import { BoxGeometry, InstancedMesh, Matrix4, Scene } from 'three'
import { combatClips } from '../../src/combat/combat-clips'
import { meleeImpact, meleeTime } from '../../src/combat/maneuvers'
import { createStrikeView } from '../../src/combat/strike-view'

it('sincroniza a extensão do braço com o instante do golpe', () => {
  const arm = combatClips.melee.tracks[0]!
  const peak = arm.values.indexOf(Math.min(...arm.values))
  expect(arm.times[peak]! * meleeTime).toBeCloseTo(meleeImpact)
})

it('abaixa o clarão ao agachar e só desenha estilhaços com impacto', () => {
  const scene = new Scene(), box = new BoxGeometry(), fx = createStrikeView(scene, box)
  const batch = scene.getObjectByName('combat-sparks') as InstancedMesh
  const matrix = new Matrix4(), origin = { x: 0, z: 0 }
  fx.emit(origin, 0, 'pulse', undefined, true)
  fx.update(.2, false)
  expect(batch.count).toBe(2)
  batch.getMatrixAt(0, matrix)
  expect(matrix.elements[13]).toBeCloseTo(1.12)
  fx.emit(origin, 0, 'pulse', { x: 0, z: -5 })
  fx.update(.01, false)
  expect(batch.count).toBe(8)
  batch.getMatrixAt(0, matrix)
  expect(matrix.elements[13]).toBeCloseTo(1.38)
  fx.dispose()
  box.dispose()
})
