import { Scene, Texture } from 'three'
import { expect, it, vi } from 'vitest'
import manifest from '../../public/assets/world/blackwood/region.json'
import motel from '../../public/assets/world/blackwood/motel-interior.json'
import posto from '../../public/assets/world/blackwood/posto-interior.json'
import cabana from '../../public/assets/world/blackwood/cabana-interior.json'
import { hunterRadius } from '../../src/characters/exploration'
import { clues } from '../../src/investigation/case-file'
import { huntSites } from '../../src/hunts/catalog'
import { parseManifests } from '../../src/data/manifests'
import { fitsInTrainingArea } from '../../src/vehicles/car-footprint'
import { TrainingCar } from '../../src/vehicles/training-car'
import { TrainingRoute } from '../../src/vehicles/training-route'
import { parseInterior } from '../../src/world/blackwood/interior-data'
import { blackwoodRoute, createBlackwoodLayout, landmarks, nearestDoor } from '../../src/world/blackwood/layout'
import { createSceneResources } from '../../src/world/scene-resources'
import { SectorStream } from '../../src/world/sector-stream'
import { isGroundFree, moveOnGround } from '../../src/world/training-ground'
import { catalog } from '../fixtures/manifests'

const { sectors } = parseManifests(catalog, manifest)

it('preserva a travessia do carro e dos ocupantes de ida e volta', () => {
  const { ground } = createBlackwoodLayout(sectors)
  const car = new TrainingCar(undefined, ground)
  const route = new TrainingRoute(blackwoodRoute)
  expect(car.board('jim', { x: 3, z: 8 })).toBe('driver')
  expect(car.board('sam', { x: 3, z: 8 })).toBe('front')
  expect(car.board('bob', { x: 3, z: 8 })).toBe('rearLeft')
  const rows = new Set<number>()
  for (let frame = 0; frame < 1300; frame += 1) {
    car.step('jim', 1, 0, 1 / 30, () => false)
    route.update(car.pose)
    rows.add(Math.floor(car.pose.z / 128 + 0.5))
    expect(fitsInTrainingArea(car.pose, ground)).toBe(true)
  }
  expect(rows.size).toBeGreaterThanOrEqual(5)
  expect(route.index).toBe(3)
  expect(car.pose.z).toBeLessThan(-575)
  for (let frame = 0; frame < 3900; frame += 1) {
    car.step('jim', -1, 0, 1 / 30, () => false)
    expect(fitsInTrainingArea(car.pose, ground)).toBe(true)
  }
  expect(car.pose.z).toBeGreaterThan(8)
  expect(car.occupant('front')).toBe('sam')
  expect(car.occupant('rearLeft')).toBe('bob')
})

it('prioriza a faixa prevista, expondo prontidão separada para a fronteira', () => {
  const scene = new Scene()
  const resources = createSceneResources(new Texture())
  const stream = new SectorStream(scene, sectors, resources)
  let time = 0
  const now = vi.spyOn(performance, 'now').mockImplementation(() => ++time)
  try {
    stream.update(-60, -15)
    expect(stream.isReady(-60)).toBe(true)
    expect(stream.isReady(-63, 2.6)).toBe(false)
    stream.update(-60, -15)
    expect(stream.isReady(-63, 2.6)).toBe(true)
  } finally {
    now.mockRestore()
    stream.dispose()
    resources.dispose()
  }
})

it('valida todas as entradas e os pontos internos contra o mesmo piso de colisão', () => {
  const { ground } = createBlackwoodLayout(sectors)
  for (const [index, data] of [motel, posto, cabana].entries()) {
    const place = landmarks[index]!
    const room = parseInterior(data, place)
    expect(room.doorways).toHaveLength(place.id === 'cabana' ? 2 : 1)
    for (const entry of room.doorways) {
      expect(nearestDoor(entry.door.outside)?.place.id).toBe(place.id)
      expect(isGroundFree(entry.door.outside, 0.36, ground)).toBe(true)
      expect(isGroundFree(entry.spawn, 0.36, room.ground)).toBe(true)
      const point = { ...entry.spawn }
      moveOnGround(point, { x: 0, z: entry.door.rear ? -50 : 50 }, 0.36, undefined, room.ground)
      expect(Math.abs(point.z)).toBeCloseTo(data.depth / 2 - 0.36)
    }
  }
  expect(() => parseInterior({ ...motel, width: '12' }, landmarks[0]!)).toThrow('Planta')
  expect(() => parseInterior({ ...motel, furniture: [{ x: -3.12, z: 2.85, width: 1, depth: 1, height: 1, color: 5 }] }, landmarks[0]!)).toThrow('Planta')
})

it('coloca todas as pistas em piso acessível, incluindo as duas alternativas', () => {
  const { ground } = createBlackwoodLayout(sectors)
  const interiors = new Map(landmarks.map((place, index) =>
    [place.id, parseInterior([motel, posto, cabana][index], place).ground] as const))
  for (const clue of clues) {
    const surface = clue.area === 'outdoor' ? ground : interiors.get(clue.area)
    expect(surface, clue.id).toBeDefined()
    expect(isGroundFree(clue.point, hunterRadius, surface), clue.id).toBe(true)
  }
})

it('mantém vestígios, vítimas, contramedidas e criaturas em piso livre nas cinco caçadas', () => {
  const { ground } = createBlackwoodLayout(sectors)
  for (const site of huntSites) {
    const targets = [...site.spawns, site.start, site.device, ...(site.victim ? [site.victim] : []), ...(site.signs?.flatMap(sign => sign ? [sign.at] : []) ?? [])]
    for (const point of targets) {
      expect(isGroundFree(point, 0.72, ground), `${site.species} em ${point.x}, ${point.z}`).toBe(true)
    }
  }
})
