import { BoxGeometry, InstancedMesh, Mesh, Scene, Texture } from 'three'
import { expect, it, vi } from 'vitest'
import motel from '../../public/assets/world/blackwood/motel-interior.json'
import cabin from '../../public/assets/world/blackwood/cabana-interior.json'
import farm from '../../public/assets/world/silent-creek/fazenda-interior.json'
import { hunterRadius } from '../../src/characters/exploration'
import { huntSites } from '../../src/hunts/catalog'
import { HuntEncounter } from '../../src/hunts/encounter'
import { createHuntView } from '../../src/hunts/view'
import { scenes } from '../../src/missions/season'
import { fixtureMesh } from '../../src/world/blackwood/fixture-geometry'
import { parseInterior } from '../../src/world/blackwood/interior-data'
import { createInteriorMaterials, createInteriorView } from '../../src/world/blackwood/interior-view'
import { allLandmarks } from '../../src/world/region/places'
import { createSceneResources } from '../../src/world/scene-resources'
import { clearPath, isGroundFree, moveOnGround, trainingGround } from '../../src/world/training-ground'

function room(data: typeof motel | typeof cabin | typeof farm) {
  return parseInterior(data, allLandmarks.find(l => l.id === data.id)!)
}

it.each([motel, cabin, farm])('permite alcançar a pia em $id sem criar lotes extras', data => {
  const layout = room(data)
  const box = new BoxGeometry()
  const view = createInteriorView(box, layout)
  const target = view.tap!.point
  const point = { x: target.x, z: target.z + .89 }
  expect(isGroundFree(point, hunterRadius, layout.ground)).toBe(true)
  expect(clearPath(point, target, layout.ground)).toBe(true)
  const batches = view.root.children.filter(child => child instanceof InstancedMesh)
  expect(view.root.children.length).toBe(data.id === 'cabana' ? 3 : 2)
  const count = () => batches.reduce((sum, batch) => sum + batch.count, 0)
  const off = count()
  view.setRunning(true)
  expect(count()).toBe(off + (data.id === 'motel' ? 10 : 2))
  view.setRunning(false)
  expect(count()).toBe(off)
  const solid = view.root.children.find(child => child instanceof Mesh && !(child instanceof InstancedMesh)) as Mesh
  expect(solid.geometry.getAttribute('plaster').count).toBe(solid.geometry.getAttribute('position').count)
  expect(solid.geometry.index!.count).toBeGreaterThanOrEqual(3600)
  const geometryBytes = Object.values(solid.geometry.attributes).reduce((n, attr) => n + attr.array.byteLength, 0)
    + solid.geometry.index!.array.byteLength
  expect(geometryBytes).toBeLessThan(256 * 1024)
  const release = vi.spyOn(solid.geometry, 'dispose')
  const dispose = vi.spyOn(box, 'dispose')
  view.dispose()
  expect(release).toHaveBeenCalledOnce()
  expect(dispose).not.toHaveBeenCalled()
  box.dispose()
})

it('bloqueia a torneira pela divisória e conserva o acesso pelo corredor', () => {
  const layout = room(motel)
  const outside = { x: -1.67, z: -3.1 }
  const tap = { x: -3.28, z: -3.4 }
  expect(clearPath(outside, tap, layout.ground)).toBe(false)
  expect(clearPath(outside, tap, { ...layout.ground, obstacles: layout.cameraWalls })).toBe(false)
  const p = { ...layout.doorways[0]!.spawn }
  moveOnGround(p, { x: 0, z: -5.4 }, hunterRadius, undefined, layout.ground)
  expect(p.z).toBeCloseTo(-2.55)
  expect(clearPath(p, tap, layout.ground)).toBe(true)
  expect(() => room({ ...motel, furniture: [...motel.furniture, motel.furniture[3]!] })).toThrow('Planta')
})

it('alterna detalhes, distingue o mineiro e oculta o sobrevivente resgatado', () => {
  const scene = new Scene()
  const resources = createSceneResources(new Texture())
  const view = createHuntView(scene, resources)
  const shared = vi.spyOn(resources.ground, 'dispose')
  const survivor = scene.getObjectByName('survivor')!
  const walker = huntSites.find(site => site.species === 'wendigo')!
  const miner = scenes.find(scene => scene.chapter === 5)!.hunt!
  expect(miner.survivor).toBe('miner')
  let prior: Mesh | undefined
  for (const site of [walker, miner]) {
    const hunt = new HuntEncounter(site, trainingGround)
    const v = site.victim!
    const render = (dz: number) => view.update(1000, { x: v.x, z: v.z + dz }, site, 3, hunt)
    render(19)
    expect(survivor.visible).toBe(false)
    render(10)
    const head = survivor.getObjectByName('gaze') as Mesh
    expect(head).not.toBe(prior)
    prior = head
    expect(survivor.visible).toBe(true)
    const count = head.geometry.drawRange.count
    expect(count).toBeLessThan(head.geometry.index!.count)
    render(2)
    expect(head.geometry.drawRange.count).toBeGreaterThan(count)
    render(8.5)
    expect(head.geometry.drawRange.count).toBeGreaterThan(count)
    render(9.5)
    expect(head.geometry.drawRange.count).toBe(count)
    hunt.counter(v)
    expect(hunt.rescued).toBe(true)
    render(1)
    expect(survivor.visible).toBe(false)
  }
  view.dispose()
  expect(scene.children).toHaveLength(0)
  expect(shared).not.toHaveBeenCalled()
  resources.dispose()
})

it('preserva a escala do atlas e o acabamento ao agrupar as peças fixas', () => {
  const box = new BoxGeometry()
  const map = new Texture()
  const part = { x: 1, y: 2, z: -1, w: 1.2, h: .72, d: .6, tint: 0xeeddbb }
  const panel = fixtureMesh(box, [part, { ...part, h: 3 }], map)
  const geometry = panel.geometry
  expect(panel.material.map).toBe(map)
  const n = box.getAttribute('position').count
  const uv = geometry.getAttribute('uv')
  const normal = geometry.getAttribute('normal')
  for (let i = 0; i < n; i++) {
    expect(geometry.getAttribute('plaster').getX(i)).toBe(0)
    expect(geometry.getAttribute('plaster').getX(i+n)).toBe(1)
    const expectedU = normal.getX(i) ? .25 : .5
    const expectedV = normal.getY(i) ? .25 : .3
    expect(uv.getX(i)).toBeCloseTo(box.getAttribute('uv').getX(i) * expectedU)
    expect(uv.getY(i)).toBeCloseTo(box.getAttribute('uv').getY(i) * expectedV)
  }
  geometry.computeBoundingBox()
  expect(geometry.boundingBox!.min.y).toBeCloseTo(.5)
  expect(geometry.boundingBox!.max.y).toBeCloseTo(3.5)
  expect(geometry.index!.count).toBe(2 * box.index!.count)
  geometry.dispose()
  panel.material.dispose()
  map.dispose()
  box.dispose()
})

it('reutiliza materiais entre interiores, reinicia a cor e libera só a geometria da visita',()=>{
  const box=new BoxGeometry(),atlas=new Texture()
  const materials=createInteriorMaterials(atlas)
  const packedDispose=vi.spyOn(materials.packed,'dispose')
  const atlasDispose=vi.spyOn(atlas,'dispose')
  const first=createInteriorView(box,room(motel),atlas,materials)
  first.setLighting(false)
  expect(materials.packed.color.getHex()).toBe(0x8798af)
  const fixed=first.root.children.find(child=>child instanceof Mesh && !(child instanceof InstancedMesh)) as Mesh
  const release=vi.spyOn(fixed.geometry,'dispose')
  first.dispose()
  expect(release).toHaveBeenCalledOnce()
  expect(packedDispose).not.toHaveBeenCalled()
  const second=createInteriorView(box,room(cabin),atlas,materials)
  expect(materials.packed.color.getHex()).toBe(0xffffff)
  const secondFixed=second.root.children.find(child=>child instanceof Mesh && !(child instanceof InstancedMesh)) as Mesh
  expect(secondFixed.material).toBe(materials.packed)
  expect(secondFixed.geometry).not.toBe(fixed.geometry)
  second.dispose()
  materials.dispose()
  expect(packedDispose).toHaveBeenCalledOnce()
  expect(atlasDispose).not.toHaveBeenCalled()
  atlas.dispose();box.dispose()
})
