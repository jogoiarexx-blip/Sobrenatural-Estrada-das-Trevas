import { expect, test } from 'vitest'
import { Box3, BoxGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial } from 'three'
import { dialAngle, dialSpeed, driveGear } from '../../src/ui/speedometer'
import { createCarView } from '../../src/vehicles/car-view'
import { carHalfLength, carHalfWidth } from '../../src/vehicles/car-footprint'

test('o velocímetro converte m/s, distingue a ré e limita o ponteiro à escala', () => {
  expect([0, 60, 120, 140].map(dialAngle)).toEqual([-28, 0, 28, 28])
  expect(dialAngle(-15)).toBe(dialAngle(15))
  expect([0, 15, -4.8].map(dialSpeed)).toEqual([0, 54, 17])
  expect([0, .35, -.35, .36, -.36].map(driveGear)).toEqual(['P', 'P', 'P', 'D', 'R'])
})

test('sedã respeita o volume de colisão, gira as rodas, esterça só o eixo dianteiro, acende o freio e libera recursos', () => {
  const box = new BoxGeometry()
  const view = createCarView(box)
  expect(view.root.levels.map(level => level.distance)).toEqual([0, 20, 60])
  const near = view.root.levels[0]!.object
  const bounds = new Box3().setFromObject(near, true)
  expect(Math.max(-bounds.min.x, bounds.max.x)).toBeLessThanOrEqual(carHalfWidth + .001)
  expect(Math.max(-bounds.min.z, bounds.max.z)).toBeLessThanOrEqual(carHalfLength + .001)
  const wheels = near.children.find(node => node instanceof InstancedMesh) as InstancedMesh
  const tail = near.children.find(node => node.name === 'brake-lights') as Mesh
  const light = tail.material as MeshBasicMaterial
  const initial = light.color.r
  expect(wheels.count).toBe(4)
  const matrix = (i: number) => {
    const result = new Matrix4()
    wheels.getMatrixAt(i, result)
    return result
  }
  const parked = [0, 1, 2, 3].map(matrix)
  view.drive(0, 1, false)
  expect(parked.map((m,i) => m.equals(matrix(i)))).toEqual([false,false,true,true])
  view.drive(.3, 0, true)
  expect(parked.every((m,i) => !m.equals(matrix(i)))).toBe(true)
  expect(light.color.r).toBeGreaterThan(initial)
  view.drive(-.3, 0, false)
  expect(parked.every((m,i) => m.equals(matrix(i)))).toBe(true)
  expect(light.color.r).toBe(initial)
  let disposed = 0
  wheels.geometry.addEventListener('dispose', () => disposed++)
  box.addEventListener('dispose', () => disposed++)
  view.dispose()
  expect(disposed).toBe(1)
  box.dispose()
})
