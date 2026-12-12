import { Color, Group, InstancedMesh, MeshBasicMaterial, MeshLambertMaterial, Object3D } from 'three'
import { surface as applySurface } from '../surface-atlas'
import type { BoxGeometry, Texture } from 'three'
import type { Interior } from './interior-data'

interface Piece {
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  tint: number
}

// O espaço local da sala não ocupa coordenadas jogáveis do exterior.
export const interiorOffsetX = 2048

export function createInteriorView(geometry: BoxGeometry, room: Interior, atlas?: Texture) {
  const root = new Group()
  root.position.x = interiorOffsetX
  const surface = applySurface(new MeshLambertMaterial(), atlas, 'wood', 2.4)
  const lamps = new MeshBasicMaterial({ color: 0xffd591 })
  const { minX, maxX, minZ, maxZ } = room.ground.bounds
  const w = maxX - minX
  const d = maxZ - minZ
  const h = room.height
  const pieces: Piece[] = [
    { x: 0, y: -0.05, z: 0, w, d, h: 0.1, tint: room.floor },
    { x: 0, y: h + 0.08, z: 0, w, d, h: 0.16, tint: room.walls },
    ...[minX, maxX].map(x => ({
      x, y: h / 2, z: 0, w: 0.18, h, d, tint: room.walls,
    })),
    ...room.furniture.map(item => ({
      x: item.x, y: item.height / 2, z: item.z,
      w: item.width, d: item.depth, h: item.height, tint: item.color,
    })),
  ]
  const lit: Piece[] = []
  for (const z of [minZ, maxZ]) {
    const doorway = room.doorways.find(entry => !!entry.door.rear === (z < 0))
    if (!doorway) {
      pieces.push({ x: 0, y: h / 2, z, w, d: 0.18, h, tint: room.walls })
      continue
    }
    const left = doorway.threshold.x - 0.72
    const right = doorway.threshold.x + 0.72
    pieces.push(
      { x: (minX + left) / 2, y: h / 2, z, w: left - minX, h, d: 0.18, tint: room.walls },
      { x: (right + maxX) / 2, y: h / 2, z, w: maxX - right, h, d: 0.18, tint: room.walls },
      { x: doorway.threshold.x, y: 1.09, z, w: 1.44, h: 2.18, d: 0.16, tint: 0x4c514e },
      { x: doorway.threshold.x, y: (h + 2.18) / 2, z, w: 1.44, h: h - 2.18, d: 0.18, tint: room.walls },
    )
    lit.push({ x: doorway.threshold.x, y: 2.25, z, w: 1.56, h: 0.14, d: 0.24, tint: 0xffffff })
  }
  for (const x of [-w * 0.3, w * 0.3]) lit.push({ x, y: h - 0.18, z: minZ + 0.12, w: 1.6, h: 0.16, d: 0.23, tint: 0xffffff })
  const transform = new Object3D()
  const tint = new Color()
  const batches = [batch(pieces, surface), batch(lit, lamps)]
  root.add(...batches)
  return {
    root,
    dispose() {
      root.removeFromParent()
      batches.forEach(mesh => mesh.dispose())
      surface.dispose()
      lamps.dispose()
    },
  }

  function batch(parts: Piece[], material: MeshLambertMaterial | MeshBasicMaterial) {
    const mesh = new InstancedMesh(geometry, material, parts.length)
    parts.forEach((part, index) => {
      transform.position.set(part.x, part.y, part.z)
      transform.scale.set(part.w, part.h, part.d)
      transform.updateMatrix()
      mesh.setMatrixAt(index, transform.matrix)
      mesh.setColorAt(index, tint.setHex(part.tint))
    })
    mesh.computeBoundingSphere()
    return mesh
  }
}
