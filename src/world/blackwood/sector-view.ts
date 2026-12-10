import {
  CanvasTexture, Color, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  Object3D, PlaneGeometry, SRGBColorSpace,
} from 'three'
import type { BufferGeometry, Material } from 'three'
import type { SectorDef } from '../../data/manifests'
import { budgets } from '../../performance/budgets'
import type { SceneResources } from '../scene-resources'
import type { SectorVisual } from '../sector-stream'
import type { Rectangle } from '../training-ground'
import { buildings, landmarks, plaza, rectangle, streets } from './layout'
import type { Landmark, Tree } from './layout'
import { roadEvents } from '../environment/road-events'
import { allLandmarks, extensionBuildings, regionalTerrain } from '../region/places'
import { dirtRoads, regionalPavement, routeSigns } from '../region/roads'

type Position = readonly [number, number, number]
interface Part {
  at: Position
  scale: Position
  color?: number
  tilt?: number
}

const size = budgets.sectorSize

export function createBlackwoodViews(resources: SceneResources, treesByRow: Map<number, Tree[]>, regional = false) {
  const walls = new MeshLambertMaterial({ color: 0xffffff })
  const roof = new MeshLambertMaterial({ color: 0x424049 })
  const paving = new MeshLambertMaterial({ color: 0x75736a })
  const glass = new MeshBasicMaterial({ color: 0xd3ab78 })
  const darkGlass = new MeshLambertMaterial({ color: 0x354657 })
  const glow = new MeshBasicMaterial({ color: 0xf5cc8c })
  const dirt = new MeshLambertMaterial({ color: 0x695747 })
  const water = new MeshLambertMaterial({ color: 0x485e64 })
  const places = regional ? allLandmarks : landmarks
  const structures = regional ? [...buildings, ...extensionBuildings] : buildings
  const labels = [
    ...places.map(place => ({ text: place.sign, width: place.id === 'cabana' ? 5 : 8 })),
    ...(regional ? routeSigns.map(item => ({ text: item.name, width: 4.8 })) : []),
  ]
  const board = document.createElement('canvas')
  board.width = 512
  board.height = regional ? 512 : 256
  const ctx = board.getContext('2d')!
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const labelGeometry = labels.map(({ text, width }, index) => {
    const column = regional ? index % 2 : 0
    const row = regional ? Math.floor(index / 2) : index
    const cellWidth = regional ? 256 : 512
    const cellHeight = regional ? 72 : 80
    const left = column * cellWidth + 4
    const top = row * cellHeight + 4
    const labelWidth = cellWidth - 8
    const labelHeight = cellHeight - 8
    ctx.fillStyle = ['#513830', '#294c49', '#372e27'][index % 3]!
    ctx.fillRect(left, top, labelWidth, labelHeight)
    ctx.fillStyle = '#fff0cb'
    ctx.font = `bold ${regional ? 23 : 32}px sans-serif`
    ctx.fillText(text, left + labelWidth / 2, top + labelHeight / 2, labelWidth - 10)
    const geometry = new PlaneGeometry(width, 1.14)
    const uv = geometry.getAttribute('uv')
    for (let i = 0; i < uv.count; i += 1) {
      uv.setXY(i, (left + uv.getX(i) * labelWidth) / board.width,
        1 - (top + (1 - uv.getY(i)) * labelHeight) / board.height)
    }
    return geometry
  })
  const atlas = new CanvasTexture(board)
  atlas.colorSpace = SRGBColorSpace
  const sign = new MeshBasicMaterial({ map: atlas })
  const scratch = new Object3D()
  const tint = new Color()

  return {
    build(definition: SectorDef): SectorVisual {
      const center = definition.row * size
      const root = new Group()
      root.position.z = center
      const floor = new Mesh(resources.ground, resources.terrain)
      floor.rotation.x = -Math.PI / 2
      floor.scale.set(size, size, 1)
      root.add(floor)
      const near = new Group()
      const far = new Group()
      root.add(near, far)
      far.visible = false
      const owned: InstancedMesh[] = []
      const mainRoad = regional ? rectangle(0, (streets[0]!.maxZ + regionalPavement.minZ) / 2, 10, streets[0]!.maxZ - regionalPavement.minZ) : streets[0]!
      const roadParts = [mainRoad, ...streets.slice(1), ...places.map(place => place.lot)].flatMap(box => {
        const clipped = clip(box)
        return clipped ? [slab(clipped, 0.025)] : []
      })
      batch(root, resources.box, resources.asphalt, roadParts)
      const square = clip(plaza)
      if (square) batch(root, resources.box, paving, [slab(square, 0.054)])
      const road = clip(mainRoad)
      const markings: Part[] = []
      const lights: Part[] = []
      const posts: Part[] = []
      if (road) {
        for (let z = Math.ceil(road.minZ / 8) * 8 + 2; z < road.maxZ - 2; z += 8) {
          markings.push({ at: [0, 0.055, z - center], scale: [0.12, 0.014, 3.4] })
        }
        for (let z = Math.ceil(road.minZ / 24) * 24 + 4; z < road.maxZ - 1; z += 24) {
          const x = z % 48 === 4 || z % 48 === -44 ? -6.5 : 6.5
          posts.push({ at: [x, 2.5, z - center], scale: [0.16, 5, 0.16] })
          lights.push({ at: [x, 5, z - center], scale: [0.66, 0.21, 0.45] })
        }
      }
      const body: Part[] = []
      const roofs: Part[] = []
      const windows: Part[] = []
      const doors: Part[] = []
      for (const building of structures) {
        const box = building.bounds
        const z = (box.minZ + box.maxZ) / 2
        if (z < center - size / 2 || z >= center + size / 2) continue
        const x = (box.minX + box.maxX) / 2
        const width = box.maxX - box.minX
        const depth = box.maxZ - box.minZ
        const h = building.height
        body.push({ at: [x, h / 2, z - center], scale: [width, h, depth], color: building.color })
        roofs.push({ at: [x, h + 0.12, z - center], scale: [width + 0.45, 0.24, depth + 0.58] })
        const place = places.find(item => item === building)
        if (place) decorateLandmark(place, near, z - center)
        for (let facade = box.minX + 1.8; facade < box.maxX - 1; facade += 3.3) {
          if (place?.doors.some(door => !door.rear && Math.abs(door.threshold.x - facade) < 1.6)) continue
          windows.push({ at: [facade, 1.95, box.maxZ + 0.027 - center], scale: [1.35, 1.02, 0.08] })
        }
        if (place) {
          for (const door of place.doors) doors.push({
            at: [door.threshold.x, 1.05, door.threshold.z - center + (door.rear ? -0.06 : 0.06)],
            scale: [1.35, 2.1, 0.14],
          })
        }
      }
      if (square && square.minZ === plaza.minZ) {
        const z = -258 - center
        roofs.push({ at: [23, 0.48, z], scale: [8, 0.9, 8] })
        windows.push({ at: [23, 0.96, z], scale: [6.8, 0.04, 6.8] })
        for (const x of [13, 33]) {
          posts.push({ at: [x, 1.7, z], scale: [0.14, 3.4, 0.14] })
          lights.push({ at: [x, 3.4, z], scale: [0.3, 0.3, 0.3] })
        }
      }
      if (regional && center <= -512) {
        const slabs = (boxes: readonly Rectangle[], top: number) => boxes.flatMap(box => {
          const cut = clip(box)
          return cut ? [slab(cut, top)] : []
        })
        batch(root, resources.box, dirt, slabs(dirtRoads, 0.018))
        batch(root, resources.box, water, slabs([regionalTerrain.creek], 0.007))
        batch(root, resources.box, paving, slabs([regionalTerrain.bridge], 0.041))
        batch(root, resources.box, dirt, slabs(regionalTerrain.fields, 0.024))
        batch(near, resources.box, paving, slabs(regionalTerrain.fields.flatMap(box => {
          const lines: Rectangle[] = []
          for (let x = box.minX + 2; x < box.maxX - 1; x += 2.7) {
            lines.push(rectangle(x, (box.minZ + box.maxZ) / 2, 0.35, box.maxZ - box.minZ - 2))
          }
          return lines
        }), 0.042))
        const banks = regionalTerrain.bank.flatMap(box =>
          [box.minZ - 0.18, box.maxZ + 0.18].map(z => rectangle((box.minX + box.maxX) / 2, z, box.maxX - box.minX, 0.33)))
        batch(root, resources.box, roof, slabs(banks, 0.55))
        batch(root, resources.box, roof, regionalTerrain.rails.flatMap(box => {
          const cut = clip(box)
          return cut ? [slab(cut, 0.83)] : []
        }))
        if (clip(regionalTerrain.cemetery)) {
          for (const { x, z } of regionalTerrain.graves) {
            if (z < center - size / 2 || z >= center + size / 2) continue
            body.push({ at: [x, 0.27, z - center], scale: [0.55, 0.54, 0.23], color: 0x8b8a81 })
          }
        }
        const wreck = roadEvents.cache.position
        if (wreck.z >= center - size / 2 && wreck.z < center + size / 2) {
          const localZ = wreck.z - center
          body.push({ at: [wreck.x, 0.54, localZ], scale: [1.9, 0.68, 4.4], color: 0x695545 })
          roofs.push({ at: [wreck.x, 0.98, localZ + 0.24], scale: [1.55, 0.3, 2.1] })
          doors.push({ at: [wreck.x, 1.16, localZ + 0.16], scale: [1.42, 0.19, 1.63] })
        }
        routeSigns.forEach((item, index) => {
          if (item.z < center - size / 2 || item.z >= center + size / 2) return
          const label = new Mesh(labelGeometry[places.length + index]!, sign)
          label.position.set(item.x + 2.4, 2.8, item.z - center + 0.2)
          const reverse = new Mesh(label.geometry, sign)
          reverse.position.copy(label.position)
          reverse.position.z -= 0.41
          reverse.rotation.y = Math.PI
          near.add(label, reverse)
          posts.push({ at: [item.x, 1.68, item.z - center], scale: [0.23, 3.36, 0.23] })
          posts.push({ at: [item.x + 4.8, 2.8, item.z - center], scale: [0.16, 1.12, 0.18] })
          posts.push({ at: [item.x + 2.4, 2.8, item.z - center], scale: [4.8, 1.14, 0.2] })
        })
      }
      batch(root, resources.box, walls, body)
      batch(near, resources.box, roof, [...roofs, ...posts])
      batch(near, resources.box, glass, windows)
      batch(near, resources.box, darkGlass, doors)
      batch(near, resources.box, glow, lights)
      batch(near, resources.box, resources.stripe, markings)
      const trees = treesByRow.get(definition.row) ?? []
      batch(near, resources.box, resources.bark, trees.map(tree => ({
        at: [tree.x, tree.size * 0.27, tree.z - center], scale: [0.46, tree.size * 0.54, 0.46],
      })))
      batch(near, resources.simpleCrown, resources.leaves, trees.map(tree => ({
        at: [tree.x, tree.size * 0.64, tree.z - center],
        scale: [tree.size * 0.22, tree.size * 0.83, tree.size * 0.22],
        color: tint.setScalar(tree.shade).getHex(),
      })))
      batch(far, resources.canopyProxy, resources.leaves, trees
        .filter((_, index) => index % 4 === 0)
        .map(tree => ({
          at: [tree.x, tree.size * 0.58, tree.z - center],
          scale: [3.8, tree.size, 4.9],
        })))

      return {
        group: root,
        updateDetail(distance) {
          const distant = distance > (far.visible ? 213 : 242)
          far.visible = distant
          near.visible = !distant
        },
        dispose() {
          root.removeFromParent()
          for (const mesh of owned) mesh.dispose()
        },
      }

      function clip(box: Rectangle): Rectangle | undefined {
        const minZ = Math.max(box.minZ, center - size / 2)
        const maxZ = Math.min(box.maxZ, center + size / 2)
        return maxZ > minZ ? { ...box, minZ, maxZ } : undefined
      }

      function slab(box: Rectangle, y: number): Part {
        return {
          at: [(box.minX + box.maxX) / 2, y / 2, (box.minZ + box.maxZ) / 2 - center],
          scale: [box.maxX - box.minX, y, box.maxZ - box.minZ],
        }
      }

      function decorateLandmark(place: Landmark, target: Group, localZ: number) {
        const index = places.indexOf(place)
        const label = new Mesh(labelGeometry[index]!, sign)
        label.position.set((place.bounds.minX + place.bounds.maxX) / 2, place.height + 0.88, place.bounds.maxZ + 0.38 - center)
        target.add(label)
        if (place.id === 'motel') {
          roofs.push({ at: [25, 2.88, localZ + 7.1], scale: [27.2, 0.23, 2.35] })
          for (const x of [12.3, 24, 37.7]) posts.push({ at: [x, 1.45, localZ + 8.1], scale: [0.18, 2.9, 0.18] })
        } else if (place.id === 'posto') {
          body.push({ at: [-20, 4.05, localZ + 15.5], scale: [15.4, 0.5, 8.3], color: 0x937e4f })
          for (const x of [-26, -14]) {
            posts.push({ at: [x, 1.95, localZ + 16], scale: [0.27, 3.9, 0.27] })
            body.push({ at: [x + 1.1, 0.65, localZ + 15.5], scale: [0.8, 1.3, 0.55], color: 0x97a79b })
          }
        } else if (place.id === 'cabana') {
          for (const side of [-1, 1]) roofs.push({
            at: [22 + side * 3.7, 4.62, localZ], scale: [8.14, 0.22, 13.1], tilt: -side * 0.22,
          })
          const porch = slab(rectangle(22, -508, 11, 2.4), 0.14)
          roofs.push(porch)
        } else {
          const { minX, maxX, maxZ } = place.bounds
          const x = (minX + maxX) / 2
          const z = maxZ - center
          roofs.push({ at: [x, 2.55, z + 0.9], scale: [maxX - minX + 0.5, 0.2, 2.7] })
          if (place.id === 'igreja') {
            body.push({ at: [x, 7.3, localZ], scale: [3.5, 4, 3.5], color: place.color })
            roofs.push({ at: [x, 9.5, localZ], scale: [4, 0.4, 4] })
          }
          if (place.id === 'arquivo-mina' || place.id === 'oficina-raven') {
            for (const offset of [-5.3, 5.3]) posts.push({ at: [x + offset, 1.28, z + 1.5], scale: [0.22, 2.55, 0.22] })
          }
        }
      }

      function batch(parent: Group, geometry: BufferGeometry, material: Material, parts: readonly Part[]) {
        if (!parts.length) return
        const mesh = new InstancedMesh(geometry, material, parts.length)
        parts.forEach((item, index) => {
          scratch.position.set(...item.at)
          scratch.scale.set(...item.scale)
          scratch.rotation.z = item.tilt ?? 0
          scratch.updateMatrix()
          mesh.setMatrixAt(index, scratch.matrix)
          if (item.color !== undefined) mesh.setColorAt(index, tint.setHex(item.color))
        })
        mesh.computeBoundingSphere()
        parent.add(mesh)
        owned.push(mesh)
      }
    },
    dispose() {
      atlas.dispose()
      labelGeometry.forEach(geometry => geometry.dispose())
      for (const material of [walls, roof, paving, glass, darkGlass, glow, sign, dirt, water]) material.dispose()
    },
  }
}
