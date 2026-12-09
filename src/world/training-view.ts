import { Group, InstancedMesh, MeshBasicMaterial, MeshLambertMaterial, Object3D } from 'three'
import type { BoxGeometry } from 'three'
import { trainingBounds, trainingObstacles } from './training-ground'

export function createTrainingView(box: BoxGeometry) {
  const root = new Group()
  const barricadeMaterial = new MeshLambertMaterial()
  const boundaryMaterial = new MeshBasicMaterial({ color: 0xad8956 })
  const barriers = new InstancedMesh(box, barricadeMaterial, trainingObstacles.length)
  const { minX, maxX, minZ, maxZ } = trainingBounds
  const boundaries = new InstancedMesh(box, boundaryMaterial, 4)
  const marker = new Object3D()

  trainingObstacles.forEach((obstacle, index) => {
    marker.position.set((obstacle.minX + obstacle.maxX) / 2, obstacle.height / 2, (obstacle.minZ + obstacle.maxZ) / 2)
    marker.scale.set(obstacle.maxX - obstacle.minX, obstacle.height, obstacle.maxZ - obstacle.minZ)
    marker.updateMatrix()
    barriers.setMatrixAt(index, marker.matrix)
  })
  // O material branco é modulado pela cor da instância.
  const tint = barricadeMaterial.color.clone()
  trainingObstacles.forEach((obstacle, index) => barriers.setColorAt(index, tint.setHex(obstacle.color)))

  setBoundary(0, minX, (minZ + maxZ) / 2, 0.08, maxZ - minZ)
  setBoundary(1, maxX, (minZ + maxZ) / 2, 0.08, maxZ - minZ)
  setBoundary(2, (minX + maxX) / 2, minZ, maxX - minX, 0.08)
  setBoundary(3, (minX + maxX) / 2, maxZ, maxX - minX, 0.08)
  barriers.computeBoundingSphere()
  boundaries.computeBoundingSphere()
  root.add(barriers, boundaries)

  return {
    root,
    dispose() {
      root.removeFromParent()
      barriers.dispose()
      boundaries.dispose()
      barricadeMaterial.dispose()
      boundaryMaterial.dispose()
    },
  }

  function setBoundary(index: number, x: number, z: number, width: number, length: number) {
    marker.position.set(x, 0.06, z)
    marker.scale.set(width, 0.01, length)
    marker.updateMatrix()
    boundaries.setMatrixAt(index, marker.matrix)
  }
}
