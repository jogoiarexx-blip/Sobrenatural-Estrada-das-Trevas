import { arcade, counters, squareSites } from '../region/square'
import { furnishSquare, squareFloor } from '../region/square-view'
import type { InstanceRange } from '../../performance/instance-filter'
import { instanceFilter } from '../../performance/instance-filter'
import { watchPost } from '../region/watch-view'
import { mast } from '../../missions/watchlight'
import {
  CanvasTexture, Color, Group, LOD, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  Object3D, PlaneGeometry, SRGBColorSpace,
} from 'three'
import type { BufferGeometry, Material } from 'three'
import type { SectorDef } from '../../data/manifests'
import { applyGroundHaze } from '../environment/lighting'
import { surface } from '../surface-atlas'
import { budgets } from '../../performance/budgets'
import { sectorRow } from '../sector-selection'
import type { SceneResources } from '../scene-resources'
import type { SectorVisual, SectorTask } from '../sector-stream'
import type { Rectangle } from '../training-ground'
import { buildings, landmarks, plaza, rectangle, streets } from './layout'
import type { Landmark, Tree } from './layout'
import { relays } from '../environment/relays'
import { sectorDetail } from '../environment/visibility'
import { roadEvents } from '../environment/road-events'
import { pumps, allLandmarks, districtPlaces, extensionBuildings, regionalTerrain } from '../region/places'
import { districtRoads, dirtRoads, regionalPavement, routeSigns } from '../region/roads'

import { furnishHighlands } from '../region/highland-view'
import type { Part } from '../region/highland-view'
import { highlandBlocks, laybys } from '../region/highlands'

const size = budgets.sectorSize

export function createBlackwoodViews(resources: SceneResources, treesByRow: Map<number, Tree[]>, regional = false, eye?:{x:number;z:number}) {
  const walls = new MeshLambertMaterial({ color: 0xffffff })
  const concrete = new MeshLambertMaterial({map:resources.terrain.map})
  const roof = new MeshLambertMaterial({ color: 0x424049 })
  const paving = new MeshLambertMaterial({ color: 0x75736a })
  const glass = resources.window
  const darkGlass = new MeshLambertMaterial({ color: 0x354657 })
  const glow = new MeshBasicMaterial({ color: 0xf5cc8c })
  const dirt = new MeshLambertMaterial({ color: 0x695747 })
  const water = new MeshLambertMaterial({ color: 0x485e64 })
  surface(walls, resources.surfaces, 'brick', 2.6)
  surface(roof, resources.surfaces, 'roof', 3)
  surface(darkGlass, resources.surfaces, 'wood', 1.8)
  surface(paving, resources.surfaces, 'plaster', 2)
  for (const material of [walls, concrete, roof, paving, darkGlass, glow, dirt, water]) applyGroundHaze(material, resources.lighting)
  const places = regional ? allLandmarks : landmarks
  const structures = regional ? [...buildings, ...extensionBuildings] : buildings
  // Geometry ownership uses the same half-open interval as sectorRow. Avoid
  // iterating (and yielding for) every building in the region for each sector.
  const structuresByRow = new Map<number, (typeof structures)[number][]>()
  for (const building of structures) {
    const row = sectorRow((building.bounds.minZ + building.bounds.maxZ) / 2)
    let local = structuresByRow.get(row)
    if (!local) structuresByRow.set(row, local = [])
    local.push(building)
  }
  const mainRoad = regional ? rectangle(0, (streets[0]!.maxZ + regionalPavement.minZ) / 2, 10, streets[0]!.maxZ - regionalPavement.minZ) : streets[0]!
  // The northern connection in Blackwood already exists in streets.
  const sideRoads = regional ? districtRoads.filter(box => !streets.slice(1).some(street =>
    street.minX <= box.minX && street.maxX >= box.maxX - 1 && street.minZ <= box.minZ && street.maxZ >= box.maxZ)) : []
  const roadBoxes = [mainRoad, ...streets.slice(1), ...sideRoads, ...(regional?laybys:[]),
    ...(regional?[rectangle(-7.75,-1402.5,5.5,14)]:[]), ...places.map(place => place.lot)]
  const labels = [
    ...places.map(place => ({ text: place.sign, width: place.id === 'cabana' ? 5 : 8 })),
    ...(regional ? counters.map(id=>({text:squareSites[id].name.toUpperCase(),width:5.45})):[]),
    ...(regional ? routeSigns.map(item => ({ text: item.name, width: 4.8 })) : []),
    ...(regional ? highlandBlocks.map(item=>({text:item.name.toUpperCase(),width:8})) : []),
  ]
  const board = document.createElement('canvas')
  board.width = 512
  board.height = regional ? 768 : 256
  const ctx = board.getContext('2d')!
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const labelGeometry = labels.map(({ text, width }, index) => {
    const column = regional ? index % 2 : 0
    const row = regional ? Math.floor(index / 2) : index
    const cellWidth = regional ? 256 : 512
    const cellHeight = regional ? Math.floor(board.height / Math.ceil(labels.length / 2)) : 80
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

  // Both levels must make the same decision even on the edge of the frustum.
  resources.pine.computeBoundingBox()
  resources.simpleCrown.computeBoundingBox()
  const crownBounds=resources.pine.boundingBox!.clone().union(resources.simpleCrown.boundingBox!)
  let watchTint=0xffe38e
  return {
    setWatchLight(color:number) { watchTint=color },
    build(definition: SectorDef): SectorVisual {
      const task = prepare(definition)
      let result = task.next()
      while (!result.done) result = task.next()
      return result.value
    },
    prepare,
    dispose() {
      atlas.dispose()
      labelGeometry.forEach(geometry => geometry.dispose())
      for (const material of [walls, roof, concrete, paving, darkGlass, glow, sign, dirt, water]) material.dispose()
    },
  }

  function* prepare(definition: SectorDef): SectorTask {
    const center = definition.row * size
    const root = new Group()
    root.position.z = center
    const floor = new Mesh(resources.ground, resources.terrain)
    floor.rotation.x = -Math.PI / 2
    floor.scale.set(size, size, 1)
    // Opaque roads and buildings write depth before the terrain.
    floor.renderOrder = 3
    root.add(floor)
    if(regional){
      const east=floor.clone()
      east.position.x=size
      root.add(east)
    }
    const near = new Group()
    const far = new Group()
    const close = new Group()
    const middle = new Group()
    const pools = new Group()
    const details: Part[] = []
    const halos: Part[] = []
    near.add(close, middle, pools)
    root.add(near, far)
    far.visible = false
    const owned: InstancedMesh[] = []
    let completed = false
    try {
      const filters:{mesh:InstancedMesh; filter:ReturnType<typeof instanceFilter>}[]=[]
      const roadParts = roadBoxes.flatMap(box => {
        const clipped = clip(box)
        if (!clipped) return []
        const { minX, maxX, minZ, maxZ } = clipped
        return [{ at: [(minX + maxX) / 2, .025, (minZ + maxZ) / 2 - center],
          scale: [maxX - minX, maxZ - minZ, 1], flat: true } satisfies Part]
      })

      yield
      const square = clip(plaza)
      if (square) batch(root, resources.box, paving, [slab(square, 0.054)])
      const road = clip(mainRoad)
      const markings: Part[] = []
      const lights: Part[] = []
      const posts: Part[] = []
      if(regional) {
        furnishHighlands(center,roadParts,markings,details,lights,posts,halos)
        highlandBlocks.forEach(({stop},i)=>{
          if(stop<center-size/2 || stop>=center+size/2) return
          const label=new Mesh(labelGeometry[places.length+counters.length+routeSigns.length+i]!,sign)
          label.position.set(118,[6.2,5.7,6.6][i]!,stop-center-7.8)
          near.add(label)
        })
      }
      const pavement = batch(root, resources.ground, resources.asphalt, roadParts)
      if (pavement) pavement.renderOrder = 2
      if (road) {
        for (const side of [-1, 1]) {
          const length = road.maxZ - road.minZ
          details.push({ at: [side * 4.62, .047, (road.minZ + road.maxZ) / 2 - center], scale: [.13, .01, length], color: 0xe2dfc9 })
        }
        for (let z = Math.ceil(road.minZ / 8) * 8 + 2; z < road.maxZ - 2; z += 8) {
          markings.push({ at: [0, 0.055, z - center], scale: [0.12, 0.014, 3.4] })
        }
        for (let z = Math.ceil(road.minZ / 24) * 24 + 4; z < road.maxZ - 1; z += 24) {
          if (regional && districtRoads.some(box => box.minX < 7 && z > box.minZ - 1 && z < box.maxZ + 1)) continue
          const x = z % 48 === 4 || z % 48 === -44 ? -6.5 : 6.5
          posts.push({ at: [x, 2.5, z - center], scale: [0.16, 5, 0.16] })
          const side = Math.sign(x)
          posts.push({ at: [x - side * 1.18, 5, z - center], scale: [2.52, .13, .14] })
          lights.push({ at: [x - side * 2.2, 4.86, z - center], scale: [.72, .16, .45] })
          details.push({ at: [x, .41, z - center], scale: [.34, .82, .34], color: 0x55585b })
          halos.push({ at: [side * 3.55, .08, z - center], scale: [8, 13, 1], flat: true })
        }
      }
      if (center === 0 && regional) {
        for (const side of [-1,1]) {
          const end = side < 0 ? -25 : -55
          for (let z = -5; z > end; z -= 4) {
            details.push({ at: [side*8.5,.52,z], scale:[.16,1.04,.16],color:0x866346 })
            details.push({ at: [side*8.5,1.03,z], scale:[.175,.12,.175],color:0xdcc998 })
            for (const y of [.38,.83]) details.push({ at:[side*8.58,y,z-2],scale:[.11,.14,4],color:0x9a7351 })
          }
        }
      }
      // Crosswalks, side-street markings and lamps use existing sector batches.
      if (regional) for (const shop of districtPlaces) {
        const front = shop.bounds.maxZ
        const parking = front + 6
        if (parking < center - size / 2 || parking >= center + size / 2) continue
        const z = parking - center
        for (const offset of [-4, -1, 2, 5]) {
          details.push({ at: [shop.lot.minX + 3, .041, z + offset], scale: [5, .012, .09], color: 0xe7e2c4 })
        }
        for (let offset = -3; offset <= 3; offset++) {
          details.push({ at: [40.6, .041, z + offset], scale: [1.65, .012, .48], color: 0xe7e2c4 })
        }
        for (const side of [-1,1]) {
          const x = side < 0 ? 41 : 51
          posts.push({ at: [x, 2.1, z + side * 7], scale: [.14, 4.2, .14] })
          lights.push({ at: [x, 4.25, z + side * 7], scale: [.72, .25, .54] })
          halos.push({ at: [x - side * 2, .08, z + side * 7], scale: [9, 11, 1], flat: true })
        }
      }
      if (regional) for (const box of districtRoads) {
        if (box.maxX - box.minX < 10) continue
        const z = (box.minZ + box.maxZ) / 2 - center
        if (z < -size / 2 || z >= size / 2) continue
        for (let x = Math.max(10,box.minX+8); x <= box.maxX-8; x += 7) markings.push({ at: [x, .047, z], scale: [3.2, .015, .12] })
      }
      const body: Part[] = []
      const roofs: Part[] = []
      const windows: Part[] = []
      const doors: Part[] = []
      for (const building of structuresByRow.get(definition.row) ?? []) {
        yield
        const box = building.bounds
        const z = (box.minZ + box.maxZ) / 2
        const x = (box.minX + box.maxX) / 2
        const width = box.maxX - box.minX
        const depth = box.maxZ - box.minZ
        const h = building.height
        body.push({ at: [x, h / 2, z - center], scale: [width, h, depth], color: building.color })
        roofs.push({ at: [x, h + 0.12, z - center], scale: [width + 0.45, 0.24, depth + 0.58] })
        const place = places.find(item => item === building)
        const front = box.maxZ - center
        const edge = x > 0 ? box.minX : box.maxX
        const facing = x > 0 ? -1 : 1
        details.push({ at: [x, .32, front], scale: [width + .12, .61, .2], color: 0x544e4a })
        details.push({ at: [edge, .32, z - center], scale: [.2, .61, depth], color: 0x544e4a })
        for (let floor = 1.95; place?.id !== 'galeria' && floor < h - .65; floor += 2.68) {
          for (let side = box.minZ + 1.75; side < box.maxZ - 1; side += 3) {
            windows.push({ at: [edge + facing * .04, floor, side - center], scale: [.095, 1.16, 1.38],
              color: Math.floor(side + floor) % 3 ? 0xffefda : 0x535a68 })
            details.push({ at: [edge + facing * .105, floor, side - center], scale: [.045, 1.25, .07], color: 0x332f33 })
            details.push({ at: [edge + facing * .07, floor - .62, side - center], scale: [.28, .1, 1.6], color: 0xbca888 })
          }
        }
        for (const end of [box.minX, box.maxX]) {
          details.push({ at: [end, h / 2, front], scale: [.2, h, .22], color: 0x554e47 })
        }
        if (h > 4 && place?.id !== 'igreja' && place?.id !== 'galeria') {
          details.push({ at: [x + 1.7, h + .68, z - center], scale: [1.82, .87, 1.28], color: 0x717675 })
          for (let slat = 0; slat < 4; slat++) details.push({
            at: [x + 1.7, h + .41 + slat * .16, z - center + .65], scale: [1.56, .08, .035], color: 0x303638,
          })
        }
        const residential = (!place || place.id === 'leal') && h < 6
        if (residential) {
          const rise = Math.min(width * .16, 2)
          const run = width / 2 + .45
          for (const side of [-1, 1]) {
            roofs.push({ at: [x + side * run / 2, h + rise / 2, z - center],
              scale: [Math.hypot(run, rise) + .08, .18, depth + .86], tilt: -side * Math.atan2(rise, run) })
          }
          for (let row = 0; row < 6; row++) {
            details.push({ at: [x, h + (row + .5) * rise / 6, z - center],
              scale: [width * (1 - row / 6), rise / 6, depth], color: building.color })
          }
          const chimneyX = x + width * .29
          details.push({ at: [chimneyX, h + rise * .65, z - center], scale: [.74, rise + 1, .82], color: 0x804f40 })
          details.push({ at: [chimneyX, h + rise * 1.15 + .5, z - center], scale: [.92, .17, 1], color: 0x423934 })
        }
        if (building===arcade) {
          batch(root,resources.ground,concrete,squareFloor(center))
          furnishSquare(center,body,details,windows,lights,halos)
          counters.forEach((key,i)=>{
            const title=new Mesh(labelGeometry[places.length+i]!,sign)
            title.position.set(squareSites[key].x,3.48,front+.38)
            title.scale.y=.84
            near.add(title)
          })
        }
        if (place) decorateLandmark(place, near, z - center)
        for (let facade = box.minX + 1.8; place?.id !== 'galeria' && facade < box.maxX - 1; facade += 3.3) {
          if (place?.doors.some(door => !door.rear && Math.abs(door.threshold.x - facade) < 1.6)) continue
          for (let y = building===arcade ? 4.63 : 1.95; y < h - .65; y += 2.68) {
            windows.push({ at: [facade, y, front + .027], scale: [1.35, 1.02, .08], color: 0xfff5dd })
            if (residential && Math.floor(facade + z) % 3 !== 0) {
              const shutter = x > 0 ? 0x394946 : 0x653d35
              for (const side of [-1, 1]) {
                details.push({ at: [facade + side * .96, y, front + .064], scale: [.37, 1.15, .085], color: shutter })
                for (const band of [-.32, .32]) details.push({
                  at: [facade + side * .96, y + band, front + .115], scale: [.38, .07, .04], color: 0x292726,
                })
              }
            }
            for (const offset of [-.71, 0, .71]) details.push({
              at: [facade + offset, y, front + .09], scale: [.066, 1.14, .07], color: 0x393533,
            })
            details.push({ at: [facade, y + .19, front + .09], scale: [1.43, .065, .07], color: 0x393533 })
            details.push({ at: [facade, y - .58, front + .09], scale: [1.63, .12, .25], color: 0xc8b79d })
          }
        }
        if (place) {
          for (const door of place.doors) {
            const x = door.threshold.x
            const z = door.threshold.z - center
            const side = door.rear ? -1 : 1
            for (const offset of [-.74, .74]) details.push({
              at: [x + offset, 1.1, z + side * .13], scale: [.13, 2.2, .17], color: 0xbc9870,
            })
            details.push({ at: [x, 2.17, z + side * .13], scale: [1.65, .16, .21], color: 0xbc9870 })
            lights.push({ at: [x, 2.38, z + side * .22], scale: [.47, .15, .24], color: 0xffbd66 })
            details.push({ at: [x + .49, 1, z + side * .19], scale: [.18, .06, .1], color: 0xe7b76b })
          }
          for (const door of place.doors) doors.push({
            at: [door.threshold.x, 1.05, door.threshold.z - center + (door.rear ? -0.06 : 0.06)],
            scale: [1.35, 2.1, 0.14],
          })
        }
      }
      yield
      if (square && square.minZ === plaza.minZ) {
        const z = -258 - center
        roofs.push({ at: [23, 0.48, z], scale: [8, 0.9, 8] })
        windows.push({ at: [23, 0.96, z], scale: [6.8, 0.04, 6.8] })
        for (const x of [13, 33]) {
          posts.push({ at: [x, 1.7, z], scale: [0.14, 3.4, 0.14] })
          lights.push({ at: [x, 3.4, z], scale: [0.3, 0.3, 0.3] })
        }
      }
      if (regional) {
        const slabs = (boxes: readonly Rectangle[], top: number) => boxes.flatMap(box => {
          const cut = clip(box)
          return cut ? [slab(cut, top)] : []
        })
        batch(root, resources.box, dirt, slabs(dirtRoads, 0.018))
        batch(root, resources.box, water, slabs([regionalTerrain.creek], 0.007))
        batch(root, resources.box, paving, slabs([regionalTerrain.bridge,regionalTerrain.highBridge], 0.041))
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
            details.push({at:[x,.08,z-center],scale:[.82,.16,.46],color:0x565953})
            if (x === -12 || x === -24) lights.push({at:[x,.65,z-center],scale:[.1,.22,.1],color:0xffb65a})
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
          const label = new Mesh(labelGeometry[places.length + counters.length + index]!, sign)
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
      yield
      if (regional) for (const relay of relays) {
        const z = relay.z - center
        if (z < -size / 2 || z >= size / 2) continue
        const x = relay.x
        body.push({ at: [x, .63, z], scale: [1.1, 1.26, 1.1], color: 0x5b706c })
        posts.push({ at: [x, 5, z], scale: [.18, 8, .18] })
        for (const y of [4, 6, 8]) posts.push({ at: [x, y, z], scale: [2, .11, .12] })
        for (const side of [-1, 1]) details.push({
          at: [x + side * .29, 3.48, z], scale: [.11, 4.49, .11], tilt: side * .12, color: 0xb16448,
        })
        lights.push({ at: [x, 9.12, z], scale: [.28, .33, .28], color: 0xff3820 })
        lights.push({ at: [x + .56, .86, z], scale: [.04, .2, .54], color: 0x8affec })
      }
      let lampIndex=-1
      if (regional && mast.z>=center-size/2 && mast.z<center+size/2) {
        const parts=watchPost(center)
        const lens=parts.pop()!
        lens.color=watchTint
        lampIndex=lights.push(lens)-1
        body.push(...parts)
      }
      // Keep long road markings separate. Small trim beyond the current block
      // can be hidden without removing building shells, lamps or navigation.
      const trim = new Map<number, Part[]>()
      for (const part of details) {
        const block = part.scale[2] > 32 ? Infinity : Math.floor(part.at[2] / 32)
        const list = trim.get(block)
        if (list) list.push(part)
        else trim.set(block, [part])
      }
      const blocks: {z:number; mesh:InstancedMesh}[] = []
      for (const [block, parts] of trim) {
        blocks.push({z: center + block * 32 + 16, mesh: batch(close, resources.box, walls, parts,
          eye && Number.isFinite(block) ? {eye,near:49,far:55} : undefined)!})
        yield
      }
      batch(pools, resources.ground, resources.pool, halos)
      yield
      batch(root, resources.box, walls, body)
      yield
      // Retain rooflines, sign supports and tall landmarks in the distant silhouette.
      batch(root, resources.box, roof, [...roofs, ...posts])
      yield
      batch(near, resources.box, glass, windows)
      yield
      batch(near, resources.box, darkGlass, doors)
      yield
      const lamps=batch(near, resources.box, glow, lights)
      yield
      // Mission state can change between yielded stages; refresh on first use.
      let lastTint=NaN
      batch(near, resources.box, resources.stripe, markings)
      yield
      const trees = treesByRow.get(definition.row) ?? []
      batch(near, resources.box, resources.bark, trees.map(tree => ({
        at: [tree.x, tree.size * 0.27, tree.z - center], scale: [0.46, tree.size * 0.54, 0.46],
      })))
      yield
      const crowns: Part[] = trees.map(tree => ({
        at: [tree.x, tree.size * 0.64, tree.z - center],
        scale: [tree.size * 0.22, tree.size * 0.83, tree.size * 0.22],
        color: tint.setScalar(tree.shade).getHex(),
      }))
      if (definition.row === 0) {
        const shade: Part[] = trees.filter(t=>Math.abs(t.x)<25).map(t => ({
          at:[t.x+.75,.04,t.z+1.5],scale:[t.size*.72,t.size,1],flat:true,
        }))
        batch(close,resources.ground,resources.shadow,shade)
        yield
      }
      if (definition.row === 0) {
        // Four outer groves switch back to full detail when explored on foot.
        batch(close, resources.pine, resources.leaves, crowns.filter(p => Math.abs(p.at[0]) < 28))
        yield
        for (const side of [-1,1]) for (const half of [-1,1]) {
          const x = side * 45, z = half * 32
          const grove = crowns.filter(p => side*p.at[0] >= 28 && Math.sign(p.at[2]) === half)
          if (!grove.length) continue
          const lod = new LOD()
          lod.position.set(x,0,z)
          for (const geometry of [resources.pine, resources.simpleCrown]) {
            const group = new Group()
            group.position.set(-x,0,-z)
            batch(group,geometry,resources.leaves,grove)
            yield
            lod.addLevel(group,geometry === resources.pine ? 0 : 39,.1)
          }
          close.add(lod)
        }
      } else if(eye){
        // The same footprint and hysteresis choose exactly one crown per tree.
        const range={eye,near:43,far:49,sharedBounds:crownBounds}
        batch(close,resources.pine,resources.leaves,crowns,range)
        yield
        batch(close,resources.simpleCrown,resources.leaves,crowns,{...range,distant:true})
        yield
      } else batch(close, resources.pine, resources.leaves, crowns)
      yield
      batch(middle, resources.simpleCrown, resources.leaves, crowns)
      yield
      batch(far, resources.canopyProxy, resources.leaves, trees
        .filter((_, index) => index % 4 === 0)
        .map(tree => ({
          at: [tree.x, tree.size * 0.58, tree.z - center],
          scale: [3.8, tree.size, 4.9],
        })))
      yield

      // The stream attaches sectors directly to the identity scene, even
      // after cache reuse. LOD, tint and instance buffers remain dynamic.
      root.updateMatrixWorld(true)
      root.traverse(node => {
        node.matrixAutoUpdate = false
        node.matrixWorldAutoUpdate = false
      })
      completed = true
      return {
        group: root,
        // Includes CPU/GPU instance data, the filter copies and object overhead.
        // Geometry, textures and materials belong to SceneResources/the view.
        estimatedBytes: owned.reduce((bytes, mesh) => bytes + 4096 +
          8 * (mesh.instanceMatrix.array.byteLength + (mesh.instanceColor?.array.byteLength ?? 0)), 8192),
        updateDetail(distance, range = 430, viewerZ = center,frustum) {
          const lod = sectorDetail(distance, range, far.visible, close.visible)
          root.visible = lod.visible
          far.visible = lod.distant
          near.visible = !lod.distant
          close.visible = lod.close
          middle.visible = !lod.close
          if (lod.close) for (const block of blocks) {
            if (Number.isFinite(block.z)) block.mesh.visible = Math.abs(viewerZ - block.z) < (block.mesh.visible ? 82 : 74)
          }
          if (lampIndex>=0 && lamps && watchTint!==lastTint) {
            lamps.setColorAt(lampIndex,tint.setHex(watchTint))
            lamps.instanceColor!.needsUpdate=true
            lastTint=watchTint
          }
          pools.visible = resources.pool.opacity > .005
          if (root.visible) for (const {mesh,filter} of filters) {
            let parent=mesh.parent
            while(parent && parent!==root && parent.visible) parent=parent.parent
            if(mesh.visible && parent===root) filter(frustum)
          }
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
        if (place.id === 'radio') {
          posts.push({ at: [-37, 7, localZ], scale: [.13, 6, .13] })
          for (const y of [7, 8, 9]) posts.push({ at: [-37, y, localZ], scale: [11 - y, .08, .09] })
          lights.push({ at: [-37, 10, localZ], scale: [.21, .28, .21], color: 0xff4332 })
          for (const y of [2.88, 3.16]) details.push({ at: [-33, y, localZ + 4.58], scale: [12, .14, .09], color: 0xf3c887 })
        } else if (place.id === 'leal') {
          roofs.push({ at: [28, 2.8, localZ + 5], scale: [5, .18, 1.5] })
          for (const x of [25.7, 30.3]) details.push({ at: [x, 1.38, localZ + 5.5], scale: [.14, 2.76, .14], color: 0xf0d9b5 })
        } else if (place.id === 'motel') {
          roofs.push({ at: [25, 2.88, localZ + 7.1], scale: [27.2, 0.23, 2.35] })
          for (const x of [12.3, 24, 37.7]) posts.push({ at: [x, 1.45, localZ + 8.1], scale: [0.18, 2.9, 0.18] })
        } else if (place.id === 'vale' || place.id === 'ponte') {
          const z = place.bounds.maxZ + 9 - center
          body.push({at:[20,4,z],scale:[16,.4,7],color:place.color})
          lights.push({at:[20,3.76,z],scale:[14,.08,.28],color:0xffe1aa})
          for (const pump of pumps) if (pump.z === place.bounds.maxZ + 9) {
            posts.push({at:[pump.x,2,z],scale:[.24,4,.24]})
            body.push({at:[pump.x,.8,z],scale:[1.2,1.6,1],color:0xc25132})
            details.push({at:[pump.x,1.2,z+.51],scale:[.93,.52,.05],color:0x192329})
            lights.push({at:[pump.x,1.3,z+.55],scale:[.61,.13,.04],color:0xa6edc9})
          }
        } else if (place.id === 'prisao') {
          for (const x of [14,46]) {
            body.push({at:[x,5,localZ+22],scale:[4,10,4],color:0x515550})
            windows.push({at:[x,9,localZ+24.05],scale:[3.6,1,.1]})
            roofs.push({at:[x,10.2,localZ+22],scale:[5,.4,5]})
          }
          for (let x=17;x<=43;x+=.55) if (Math.abs(x-30)>1.5)
            posts.push({at:[x,3.4,localZ+25.16],scale:[.08,6.8,.09]})
        } else if (place.id === 'posto') {
          body.push({ at: [-20, 4.05, localZ + 15.5], scale: [15.4, 0.5, 8.3], color: 0x937e4f })
          details.push({ at: [-20, 4.12, localZ + 19.67], scale: [15.45, .18, .08], color: 0xc35336 })
          for (const x of [-26, -14]) {
            details.push({ at: [x + 1.1, 1.32, localZ + 15.5], scale: [.83, .14, .58], color: 0xdb593f })
            details.push({ at: [x + 1.1, 1, localZ + 15.5], scale: [.62, .32, .59], color: 0x273735 })
            details.push({ at: [x + 1.1, 1.04, localZ + 15.5], scale: [.44, .09, .6], color: 0xc1dc9c })
            details.push({ at: [x + 1.1, .14, localZ + 15.5], scale: [1.24, .24, .92], color: 0x615f52 })
            posts.push({ at: [x, 1.95, localZ + 16], scale: [0.27, 3.9, 0.27] })
            body.push({ at: [x + 1.1, 0.65, localZ + 15.5], scale: [0.8, 1.3, 0.55], color: 0x97a79b })
          }
        } else if (place.id === 'cabana') {
          for (const side of [-1, 1]) roofs.push({
            at: [22 + side * 3.7, 4.62, localZ], scale: [8.14, 0.22, 13.1], tilt: -side * 0.22,
          })
          const porch = slab(rectangle(22, -508, 11, 2.4), 0.14)
          roofs.push(porch)
          const front = localZ + 6
          label.position.z = front + .55
          for (let row = 0; row < 8; row++) {
            details.push({ at: [22, 3.91 + row * .2, localZ], scale: [14 - row * 1.75, .21, 12.04], color: 0x815538 })
          }
          for (let row = 0; row < 13; row++) {
            details.push({ at: [15, .52 + row * .25, localZ], scale: [.05, .035, 12], color: 0x462e23 })
          }
          roofs.push({ at: [22, 2.92, front + 1.12], scale: [11.7, .2, 2.66] })
          for (const x of [16.7, 18.8, 21.2, 24.3, 27.3]) {
            details.push({ at: [x, 1.46, front + 1.96], scale: [.19, 2.92, .19], color: 0x68422c })
            details.push({ at: [x, .32, front + 1.96], scale: [.34, .52, .34], color: 0x898078 })
          }
          for (const [x, width] of [[17.75, 2.1], [24.25, 6.1]] as const) {
            for (const y of [.44, .99]) details.push({
              at: [x, y, front + 1.96], scale: [width, .11, .14], color: 0x956342,
            })
          }
          details.push({ at: [26, 4.88, localZ - 2], scale: [1, 2.9, .95], color: 0x825c48 })
          roofs.push({ at: [26, 6.36, localZ - 2], scale: [1.26, .18, 1.16] })
        } else {
          const { minX, maxX, maxZ } = place.bounds
          const x = (minX + maxX) / 2
          const z = maxZ - center
          if (place.id === 'galeria') {
            // Crags, timber portal and the narrow gauge railway on the forecourt.
            for (const side of [-1, 1]) {
              for (let i = 0; i < 6; i++) {
                const height = 5.6 + 1.7 * Math.sin(i * 2.38 + side)
                body.push({ at: [x + side * (3.8 + i * 1.07), height * .5, z - 1.3],
                  scale: [1.86, height, 2.95], color: i % 2 ? 0x4c4442 : 0x595457 })
              }
              details.push({ at: [x + side * 2.8, 2.1, z + .16], scale: [.52, 4.2, .42], color: 0x784227 })
              details.push({ at: [x + side * 2.29, 3.54, z + .16], scale: [.32, 1.7, .38], tilt: side * .8, color: 0x976238 })
              lights.push({ at: [x + side * 2.8, 2.62, z + .45], scale: [.29, .54, .25], color: 0xffb960 })
              posts.push({ at: [x + side * .72, .07, z + 5.5], scale: [.09, .054, 11] })
            }
            for (let i = 0; i < 14; i++) details.push({ at: [x, .04, z + .44 + i * .78],
              scale: [2.2, .025, .23], color: 0x583a2d })
            details.push({ at: [x, 4.36, z + .16], scale: [6.57, .57, .48], color: 0x83512b })
            lights.push({ at: [x, 3.83, z + .3], scale: [1.64, .12, .29], color: 0xffc578 })
            label.position.set(x, 5.17, z + .42)
            return
          }
          roofs.push({ at: [x, 2.55, z + 0.9], scale: [place.id === 'garagem' ? 4 : maxX - minX + 0.5, 0.2, 2.7] })
          if (place.id === 'iris') {
            for (let i = -8; i <= 8; i++) {
              details.push({ at: [x + i * .69, 2.49, z + 2.21], scale: [.69, .37, .25],
                color: i % 2 ? 0xb5493b : 0xf0dbc2 })
            }
            for (const side of [-1, 1]) {
              const dx = x + side * 3.35
              details.push({ at: [dx, 1.28, z + .2], scale: [2.6, 1.86, .23], color: 0x322732 })
              for (let i = -1; i <= 1; i++) {
                const cx = dx + i * .744
                lights.push({ at: [cx, 1.33, z + .34], scale: [.64, .94, .052], color: 0xffd1a3 })
                details.push({ at: [cx, 1.39, z + .39], scale: [.54, .72, .04], color: 0x30404b })
                details.push({ at: [cx, 1.47, z + .43], scale: [.2, .22, .04], color: 0xe8ae89 })
                details.push({ at: [cx, 1.16, z + .43], scale: [.36, .25, .04], color: 0x9c5056 })
              }
            }
          }
          if (place.id === 'mercado') {
            for (let i = 0; i < 16; i++) {
              details.push({ at: [minX + i + .5, 2.55, z + 2.29], scale: [1, .32, .12],
                color: i % 2 ? 0xf4dfb0 : 0xb73d27 })
            }
          } else if (place.id === 'pousada') {
            roofs.push({ at: [x, 3.32, z + .78], scale: [14, .18, 1.6] })
            posts.push({ at: [x, 4.14, z + 1.54], scale: [14, .09, .09] })
            for (let i = -7; i <= 7; i++) details.push({
              at: [x + i, 3.74, z + 1.54], scale: [.075, .84, .075], color: 0xc0ae8b,
            })
          } else if (place.id === 'garagem') {
            for (const side of [-1,1]) {
              const bay = x + side * 4.85
              body.push({ at: [bay, 1.92, z + .15], scale: [4.6, 3.84, .17], color: 0x58646b })
              for (let i = 1; i < 9; i++) details.push({
                at: [bay, i * .43, z + .26], scale: [4.55, .045, .075], color: 0xadb3a9,
              })
              lights.push({ at: [bay, 4.1, z + .2], scale: [2.2, .14, .2] })
            }
          }
          if (place.id === 'estacao') {
            roofs.push({ at: [x, 3.16, z + 1.84], scale: [20, .24, 4.5] })
            for (const side of [-1, 1]) {
              for (const offset of [3.1, 8.7]) {
                const bay = x + side * offset
                posts.push({ at: [bay, 1.56, z + 3.26], scale: [.18, 3.12, .18] })
                details.push({ at: [bay, 2.91, z + 3.26], scale: [.88, .29, .29], color: 0x477674 })
                lights.push({ at: [bay, 2.92, z + 2], scale: [.7, .17, .4], color: 0xffc377 })
              }
              for (let k = 0; k < 10; k++) details.push({
                at: [x + side * (k + .5), 3.03, z + 4.06], scale: [1, .24, .12], color: k % 2 ? 0x30595a : 0xe6ce99,
              })
            }
            for (const offset of [4.62, 5.68]) posts.push({ at: [x, .072, z + offset], scale: [21, .045, .094] })
            for (let k = -12; k <= 12; k++) details.push({
              at: [x + k * .83, .04, z + 5.15], scale: [.24, .05, 1.66], color: 0x553d32,
            })
          }
          if (place.id === 'igreja') {
            body.push({ at: [x, 7.3, localZ], scale: [3.5, 4, 3.5], color: place.color })
            roofs.push({ at: [x, 9.5, localZ], scale: [4, 0.4, 4] })
          }
          if (place.id === 'arquivo-mina' || place.id === 'oficina-raven') {
            for (const offset of [-5.3, 5.3]) posts.push({ at: [x + offset, 1.28, z + 1.5], scale: [0.22, 2.55, 0.22] })
          }
        }
      }

      function batch(parent: Group, geometry: BufferGeometry, material: Material, parts: readonly Part[],range?:InstanceRange) {
        if (!parts.length) return
        const mesh = new InstancedMesh(geometry, material, parts.length)
        parts.forEach((item, index) => {
          scratch.position.set(...item.at)
          scratch.scale.set(...item.scale)
          scratch.rotation.set(item.flat ? -Math.PI / 2 : 0, item.yaw ?? 0, item.tilt ?? 0)
          scratch.updateMatrix()
          mesh.setMatrixAt(index, scratch.matrix)
          if (item.color !== undefined) mesh.setColorAt(index, tint.setHex(item.color))
        })
        mesh.computeBoundingSphere()
        // These transparent pools are static. Preserve order and test the whole
        // projected quad, including spill from lamps outside the camera view.
        const staticPools = parent === pools && material === resources.pool && parts.length > 1
        if (staticPools || range || parts.length>=8 && material!==glow && !material.transparent && (parent===near||parent===close||parent===middle||parent===root||parent===far)){
          filters.push({mesh,filter:instanceFilter(mesh,center,range)})
        }
        parent.add(mesh)
        owned.push(mesh)
        return mesh
      }
    } finally {
      if (!completed) {
        root.removeFromParent()
        for (const mesh of owned) mesh.dispose()
      }
    }
  }
}
