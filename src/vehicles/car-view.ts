import {
  CylinderGeometry, Group, InstancedMesh, LOD, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, Object3D, RingGeometry,
} from 'three'
import type { BoxGeometry, BufferGeometry, Material } from 'three'

type Triplet = readonly [number, number, number]
type Part = readonly [Triplet, Triplet]

export function createCarView(box: BoxGeometry) {
  const root = new LOD()
  const wheelGeometry = new CylinderGeometry(1, 1, 1, 12)
  const rimGeometry = new CylinderGeometry(1, 1, 1, 8)
  const paint = new MeshLambertMaterial({ color: 0x333943 })
  const trim = new MeshLambertMaterial({ color: 0x949995 })
  const tires = new MeshLambertMaterial({ color: 0x18191a })
  const glass = new MeshLambertMaterial({ color: 0x678498, transparent: true, opacity: 0.37, depthWrite: false })
  const opaqueGlass = new MeshLambertMaterial({ color: 0x425969 })
  const headlights = new MeshBasicMaterial({ color: 0xf4d69c })
  const tailLights = new MeshBasicMaterial({ color: 0xb04938 })
  const batches: InstancedMesh[] = []
  const transform = new Object3D()

  const chassis: Part = [[0, 0.64, 0], [1.82, 0.58, 4.37]]
  const cabin: Part = [[0, 1.15, 0.18], [1.51, 0.53, 1.94]]
  const near = new Group()
  const medium = new Group()
  const far = new Group()
  near.add(
    batch(box, paint, [
      chassis,
      [[0, 0.98, -1.64], [1.71, 0.18, 1.18]],
      [[0, 0.95, 1.55], [1.72, 0.17, 1.23]],
      [[0, 1.47, 0.18], [1.44, 0.13, 1.84]],
      [[-0.75, 1.17, 0.2], [0.06, 0.48, 0.12]],
      [[0.75, 1.17, 0.2], [0.06, 0.48, 0.12]],
      [[0, 0.67, -2.22], [1.32, 0.16, 0.075]],
    ]),
    batch(box, trim, [
      [[0, 0.55, -2.23], [1.84, 0.085, 0.14]],
      [[0, 0.57, 2.24], [1.84, 0.09, 0.14]],
      ...[-1, 1].flatMap(side => [
        [[side * 0.921, 0.88, -0.17], [0.035, 0.042, 0.19]],
        [[side * 0.921, 0.88, 0.81], [0.035, 0.042, 0.19]],
        [[side * 0.919, 0.72, 0.24], [0.018, 0.25, 0.018]],
      ] satisfies Part[]),
    ]),
    batch(wheelGeometry, tires, wheelParts(0.4, 0.235, 0.85), true),
    batch(rimGeometry, trim, wheelParts(0.255, 0.03, 0.96), true),
    batch(box, headlights, [-1, 1].map(side => [[side * 0.64, 0.81, -2.226], [0.37, 0.17, 0.056]])),
    batch(box, tailLights, [-1, 1].map(side => [[side * 0.62, 0.81, 2.206], [0.42, 0.148, 0.05]])),
  )
  const windows = new Mesh(box, glass)
  windows.position.set(...cabin[0])
  windows.scale.set(...cabin[1])
  near.add(windows)
  const seated = new Group()
  near.add(seated)

  medium.add(
    batch(box, paint, [chassis, [[0, 1.46, 0.18], [1.44, 0.13, 1.84]]]),
    batch(box, opaqueGlass, [cabin]),
    batch(rimGeometry, tires, wheelParts(0.4, 0.23, 0.85), true),
    batch(box, tailLights, [[[0, 0.82, 2.21], [1.55, 0.14, 0.055]]]),
  )
  far.add(batch(box, paint, [chassis, cabin]))
  root.addLevel(near, 0)
  root.addLevel(medium, 20, 0.12)
  root.addLevel(far, 60, 0.12)
  return {
    root,
    seated,
    dispose() {
      root.removeFromParent()
      for (const mesh of batches) mesh.dispose()
      wheelGeometry.dispose()
      rimGeometry.dispose()
      for (const material of [paint, trim, tires, glass, opaqueGlass, headlights, tailLights]) material.dispose()
    },
  }

  function wheelParts(radius: number, thickness: number, x: number): Part[] {
    return [-1, 1].flatMap(side => [-1.39, 1.42].map(z =>
      [[side * x, 0.448, z], [radius, thickness, radius]] satisfies Part))
  }

  function batch(geometry: BufferGeometry, material: Material, parts: readonly Part[], wheel = false) {
    const mesh = new InstancedMesh(geometry, material, parts.length)
    parts.forEach(([position, scale], index) => {
      transform.position.set(...position)
      transform.scale.set(...scale)
      transform.rotation.z = wheel ? Math.PI / 2 : 0
      transform.updateMatrix()
      mesh.setMatrixAt(index, transform.matrix)
    })
    mesh.computeBoundingSphere()
    batches.push(mesh)
    return mesh
  }
}

export function createRouteMarker() {
  const geometry = new RingGeometry(1.8, 2, 32)
  const material = new MeshBasicMaterial({ color: 0xd6a45b })
  const root = new Mesh(geometry, material)
  root.rotation.x = -Math.PI / 2
  return {
    root,
    dispose() {
      root.removeFromParent()
      geometry.dispose()
      material.dispose()
    },
  }
}
