import { prisonPlan } from "./prison"
import { furnishDepths } from '../../mine/fixtures'
import { furnishBunker } from './bunker-fixtures'
import { furnishIris } from './iris-fixtures'
import { furnishRaven } from './raven-fixtures'
import { Color, Group, InstancedMesh, MeshBasicMaterial, MeshLambertMaterial, Object3D } from 'three'
import { roomTextureScale, surface as applySurface } from '../surface-atlas'
import type { BoxGeometry, Texture } from 'three'
import type { Interior } from './interior-data'
import { fixtureMesh, packedInteriorMaterial } from './fixture-geometry'
import { furnishCreek } from './creek-fixtures'
import { furnish } from './room-fixtures'
import type { Piece } from './room-fixtures'

// O espaço local da sala não ocupa coordenadas jogáveis do exterior.
export const interiorOffsetX = 2048

// A campaign has at most one accessible room view. Retain three material
// instances (and their compiled programs) across visits, not room geometry.
export function createInteriorMaterials(atlas?: Texture) {
  const lamps = new MeshBasicMaterial({ color: 0xffd591 })
  const surface = applySurface(new MeshLambertMaterial(), atlas, 'wood', roomTextureScale)
  const packed = packedInteriorMaterial(atlas)
  return { lamps, surface, packed, dispose() { lamps.dispose(); surface.dispose(); packed.dispose() } }
}

export function createInteriorView(geometry: BoxGeometry, room: Interior, atlas?: Texture, shared?: ReturnType<typeof createInteriorMaterials>) {
  const root = new Group()
  root.position.x = interiorOffsetX
  const materials = shared ?? createInteriorMaterials(atlas)
  const { lamps } = materials
  lamps.color.setHex(0xffd591)
  materials.surface.color.setHex(0xffffff)
  materials.packed.color.setHex(0xffffff)
  const { minX, maxX, minZ, maxZ } = room.ground.bounds
  const w = maxX - minX
  const middle = (minZ + maxZ) / 2
  const d = maxZ - minZ
  const h = room.height
  const cabin = room.doorways.some(entry => entry.door.id === 'varanda')
  const cabinet = cabin ? room.furniture[2] : undefined
  const table = cabin ? room.furniture[3] : undefined
  const pieces: Piece[] = [
    { x: 0, y: -0.05, z: middle, w, d, h: 0.1, tint: room.floor },
    { x: 0, y: h + 0.08, z: middle, w, d, h: 0.16, tint: room.walls },
    ...[minX, maxX].map(x => ({
      x, y: h / 2, z: middle, w: 0.18, h, d, tint: room.walls,
    })),
    ...room.furniture.filter(item => item !== table && !item.kind && !(room.id === 'prisao' && item.width === .25)).map(item => ({
      x: item.x, y: item.height / 2, z: item.z,
      w: item.width, d: item.depth, h: item.height, tint: item.color,
    })),
  ]
  const lit: Piece[] = []
  const running: Piece[] = []
  let tap: ReturnType<typeof furnish>
  for (const item of room.furniture) {
    if (item.kind) tap = furnish(item, pieces, lit, running) ?? tap
  }
  if (room.id === 'bunker') furnishBunker(pieces, lit)
  if (room.id === 'iris') furnishIris(pieces, lit, running)
  furnishCreek(room.id, pieces, lit)
  furnishRaven(room.id, pieces, lit)
  if (room.id === 'prisao') { const plan = prisonPlan(); pieces.push(...plan.pieces); lit.push(...plan.lit) }
  if (room.id === 'galeria') furnishDepths(pieces,lit)
  if (cabin) {
    const timber = 0x523728
    if (table) {
      const { x, z, width, depth, height } = table
      pieces.push({ x, z, y: height - .06, w: width, h: .12, d: depth, tint: table.color })
      for (const side of [-1, 1]) {
        for (const end of [-1, 1]) {
          pieces.push({ x: x + side * (width / 2 - .12), y: height / 2, z: z + end * (depth / 2 - .12),
            w: .105, h: height, d: .105, tint: timber })
        }
        pieces.push({ x: x + side * .39, y: height + .072, z, w: .34, h: .145, d: .44, tint: 0x4c2b22 })
        pieces.push({ x: x + side * .39, y: height + .072, z: z + .009, w: .32, h: .101, d: .44, tint: 0xc6b690 })
      }
    }
    pieces.push({ x: .45, y: .012, z: -.4, w: 3.8, d: 3.4, h: .022, tint: 0x723735 })
    pieces.push({ x: .45, y: .029, z: -.4, w: 3.55, d: 3.15, h: .018, tint: 0xb08c5d })
    pieces.push({ x: .45, y: .045, z: -.4, w: 3.44, d: 3.04, h: .016, tint: 0x602f2c })
    for (const x of [minX + .14, maxX - .14]) {
      lit.push({ x, y: 1.74, z: -.65, w: .05, h: 1.42, d: 2.18, tint: 0x8b9fa8 })
      for (const dz of [-1, 0, 1]) {
        pieces.push({ x, y: 1.74, z: -.65 + dz, w: .13, h: 1.58, d: .09, tint: timber })
      }
      for (const y of [1, 1.74, 2.48]) {
        pieces.push({ x, y, z: -.65, w: .15, h: .1, d: 2.32, tint: timber })
      }
      for (const side of [-1, 1]) {
        for (let fold = 0; fold < 4; fold++) {
          pieces.push({ x: x - Math.sign(x) * (.13 + .035 * (fold % 2)), y: 1.76,
            z: -.65 + side * (.81 + fold * .12), w: .09, h: 1.86, d: .13, tint: fold % 2 ? 0x683d31 : 0x925644 })
        }
      }
    }
    for (const z of [-3, -.65, 1.7]) {
      pieces.push({ x: 0, y: h - .13, z, w, h: .22, d: .18, tint: timber })
    }
    // Keep every projection within the collision footprints of the bed and sofa.
    const [bed, sofa] = room.furniture
    if (bed && sofa) {
      pieces.push(
        { x: bed.x, y: .68, z: bed.z, w: bed.width, h: .15, d: bed.depth, tint: 0xc7bea5 },
        { x: bed.x, y: .81, z: bed.z - .81, w: 1.42, h: .14, d: .54, tint: 0xe3d9bd },
        { x: bed.x, y: .80, z: bed.z + .49, w: bed.width, h: .09, d: 1.42, tint: 0x643732 },
        { x: sofa.x + .58, y: .86, z: sofa.z, w: .31, h: .75, d: sofa.depth, tint: 0x473527 },
      )
      for (const side of [-1, 1]) {
        pieces.push({ x: sofa.x, y: .78, z: sofa.z + side * 1.15, w: 1.46, h: .29, d: .27, tint: 0x563d2d })
        pieces.push({ x: sofa.x - .15, y: .71, z: sofa.z + side * .5, w: 1.12, h: .1, d: .97, tint: 0x83644c })
      }
    }
    for (const x of [-3.6, 4]) {
      pieces.push({ x, y: 1.76, z: minZ + .11, w: .94, h: .82, d: .07, tint: 0x362820 })
      pieces.push({ x, y: 1.76, z: minZ + .16, w: .79, h: .65, d: .04, tint: 0xbca982 })
      pieces.push({ x, y: 1.72, z: minZ + .19, w: .62, h: .44, d: .03, tint: 0x494443 })
    }
  }
  for (const item of room.furniture) {
    if (room.id === 'prisao' || room.id === 'galeria' || item.kind || item === cabinet || item.height < 1.25 || item.width < .75) continue
    const front = item.z + item.depth / 2
    for (const side of [-1, 1]) {
      pieces.push({ x: item.x + side * item.width * .245, y: item.height / 2, z: front,
        w: item.width * .46, d: .034, h: item.height * .9, tint: 0x674832 })
      pieces.push({ x: item.x + side * .09, y: item.height / 2, z: front + .04,
        w: .035, d: .055, h: .21, tint: 0xdcad69 })
    }
  }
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
    const inside = z < 0 ? 1 : -1
    pieces.push({ x: doorway.threshold.x + 1.1, y: 1.34, z: z + inside * .115,
      w: .19, h: .28, d: .065, tint: 0xe2d6b9 })
    lit.push({ x: doorway.threshold.x + 1.1, y: 1.35, z: z + inside * .16,
      w: .08, h: .12, d: .04, tint: 0xffd695 })
    for (const y of [.57, 1.58]) pieces.push({
      x: doorway.threshold.x, y, z: z + inside * .09, w: 1.14, h: .77, d: .045, tint: 0x37403b,
    })
    pieces.push({ x: doorway.threshold.x + .53, y: 1.05, z: z + inside * .14,
      w: .18, h: .053, d: .09, tint: 0xe1b85d })
    lit.push({ x: doorway.threshold.x, y: 2.25, z, w: 1.56, h: 0.14, d: 0.24, tint: 0xffffff })
  }
  for (const x of [-w * 0.3, w * 0.3]) lit.push({ x, y: h - 0.18, z: minZ + 0.12, w: 1.6, h: 0.16, d: 0.23, tint: 0xffffff })
  const drawerParts: Piece[] = []
  if (cabinet) {
    const { x, z, width, depth } = cabinet
    const face = x + width / 2
    for (const y of [.29, .71, 1.47]) {
      pieces.push({ x: face, y, z, w: .065, h: y > 1.4 ? .21 : .37, d: depth - .07, tint: 0x68402d })
      pieces.push({ x: face + .075, y, z, w: .095, h: .04, d: .26, tint: 0xcba269 })
    }
    drawerParts.push(
      { x: face, y: 1.14, z, w: .065, h: .37, d: depth - .07, tint: 0x966442 },
      { x: face + .075, y: 1.14, z, w: .095, h: .04, d: .26, tint: 0xe5c484 },
      { x: face - .23, y: 1, z, w: .46, h: .07, d: depth - .12, tint: 0x563625 },
      { x: face - .22, y: 1.045, z, w: .31, h: .015, d: .47, tint: 0xffedc7 },
      { x: face - .22, y: 1.059, z, w: .26, h: .015, d: .39, tint: 0x394243 },
    )
    for (const side of [-1, 1]) drawerParts.push({
      x: face - .23, y: 1.11, z: z + side * (depth / 2 - .085),
      w: .46, h: .27, d: .05, tint: 0x69452f,
    })
  }
  const transform = new Object3D()
  const tint = new Color()
  // The mirror, water or latent images only occupy the tail of the light batch.
  const lights = batch([...lit, ...running], lamps)
  lights.count = lit.length
  // Pack the long gallery relative to its centre so millimetre coordinates fit in signed shorts.
  const fixed = pieces.length >= 100 ? fixtureMesh(geometry, pieces, atlas, room.id === 'galeria' || room.id === 'prisao' ? middle : undefined, materials.packed) : undefined
  const surface = fixed && !drawerParts.length ? fixed.material
    : materials.surface
  const batches = fixed ? [lights] : [batch(pieces, surface), lights]
  if (fixed) root.add(fixed)
  const drawer = drawerParts.length ? batch(drawerParts, surface) : undefined
  if (drawer) batches.push(drawer)
  root.add(...batches)
  return {
    root,
    tap,
    setRunning(on: boolean) {
      lights.count = lit.length + (on ? running.length : 0)
    },
    drawerPoint: cabinet && { x: cabinet.x + cabinet.width / 2 + .06, z: cabinet.z },
    setDrawer(open: boolean) {
      if (drawer) drawer.position.x = open ? .44 : 0
    },
    setLighting(lit: boolean) {
      lamps.color.setHex(lit ? 0xffd591 : 0x534941)
      surface.color.setHex(lit ? 0xffffff : 0x8798af)
      fixed?.material.color.copy(surface.color)
    },
    dispose() {
      root.removeFromParent()
      batches.forEach(mesh => mesh.dispose())
      fixed?.geometry.dispose()
      if (!shared) materials.dispose()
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
