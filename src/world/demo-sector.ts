import { Color, Group, InstancedMesh, LOD, Mesh, Object3D } from 'three'
import type { BufferGeometry, Material } from 'three'
import type { SectorDef } from '../data/manifests'
import { seededRandom } from '../data/random'
import { budgets } from '../performance/budgets'
import type { SceneResources } from './scene-resources'

interface Tree {
  x: number
  z: number
  height: number
  radius: number
  tone: number
}

const size = budgets.sectorSize

export function createDemoSector(definition: SectorDef, resources: SceneResources) {
  const group = new Group()
  group.position.z = definition.row * size
  const terrain = new Mesh(resources.ground, resources.terrain)
  terrain.rotation.x = -Math.PI / 2
  terrain.scale.set(size, size, 1)
  group.add(terrain)

  const road = new Mesh(resources.box, resources.asphalt)
  road.position.y = 0.02
  road.scale.set(9, 0.04, size)
  group.add(road)

  const transform = new Object3D()
  const tint = new Color()
  const batches: InstancedMesh[] = []
  const markings = batch(resources.box, resources.stripe, 16, index => {
    transform.position.set(0, 0.045, -60 + index * 8)
    transform.scale.set(0.12, 0.01, 3)
  })
  group.add(markings)

  const random = seededRandom(definition.seed)
  for (const side of [-1, 1]) {
    for (const offset of [-48, -16, 16, 48]) {
      const cluster = new LOD()
      cluster.position.set(side * 32, 0, offset)
      const trees: Tree[] = Array.from({ length: 9 }, () => ({
        x: (random() - 0.5) * 24,
        z: (random() - 0.5) * 25,
        height: 4 + random() * 6,
        radius: 1.2 + random() * 1.7,
        tone: 0.68 + random() * 0.32,
      }))

      const detailed = new Group()
      detailed.add(batch(resources.box, resources.bark, trees.length, index => {
        const tree = trees[index]!
        transform.position.set(tree.x, tree.height * 0.2, tree.z)
        transform.scale.set(0.35, tree.height * 0.4, 0.35)
      }), crowns(resources.detailedCrown, trees))
      cluster.addLevel(detailed, 0)
      cluster.addLevel(crowns(resources.simpleCrown, trees), 70, 0.12)
      group.add(cluster)
    }
  }

  // Representação agregada da vegetação do setor em uma chamada, com três volumes por faixa.
  const hlod = batch(resources.canopyProxy, resources.leaves, 6, index => {
    const side = index < 3 ? -1 : 1
    transform.position.set(side * 32, 4, -40 + (index % 3) * 40)
    transform.scale.set(15, 8, 22)
  })
  hlod.visible = false
  group.add(hlod)
  const clusters = group.children.filter(child => child instanceof LOD)

  return {
    group,
    updateDetail(distance: number) {
      const threshold = (budgets.nearSectors + 0.5) * size
      const distant = distance > threshold * (hlod.visible ? 0.88 : 1)
      hlod.visible = distant
      markings.visible = !distant
      for (const cluster of clusters) cluster.visible = !distant
    },
    dispose() {
      group.removeFromParent()
      for (const mesh of batches) mesh.dispose()
    },
  }

  function crowns(geometry: BufferGeometry, trees: Tree[]): InstancedMesh {
    return batch(geometry, resources.leaves, trees.length, (index, mesh) => {
      const tree = trees[index]!
      transform.position.set(tree.x, tree.height * 0.6, tree.z)
      transform.scale.set(tree.radius, tree.height * 0.8, tree.radius)
      mesh.setColorAt(index, tint.setScalar(tree.tone))
    })
  }

  function batch(
    geometry: BufferGeometry,
    material: Material,
    count: number,
    place: (index: number, mesh: InstancedMesh) => void,
  ): InstancedMesh {
    const mesh = new InstancedMesh(geometry, material, count)
    for (let index = 0; index < count; index += 1) {
      place(index, mesh)
      transform.updateMatrix()
      mesh.setMatrixAt(index, transform.matrix)
    }
    mesh.computeBoundingSphere()
    batches.push(mesh)
    return mesh
  }
}
