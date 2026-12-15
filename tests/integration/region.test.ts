import { Scene, Texture } from 'three'
import { expect, it, vi } from 'vitest'
import manifest from '../../public/assets/world/blackwood/region.json'
import iris from '../../public/assets/world/silent-creek/iris-interior.json'
import bar from '../../public/assets/world/silent-creek/bar-interior.json'
import igreja from '../../public/assets/world/silent-creek/igreja-interior.json'
import fazenda from '../../public/assets/world/silent-creek/fazenda-interior.json'
import oficina from '../../public/assets/world/raven-falls/oficina-raven-interior.json'
import arquivo from '../../public/assets/world/raven-falls/arquivo-mina-interior.json'
import galeria from '../../public/assets/world/raven-falls/galeria-interior.json'
import estacao from '../../public/assets/world/raven-falls/estacao-interior.json'
import refugio from '../../public/assets/world/raven-falls/refugio-raven-interior.json'
import { parseManifests } from '../../src/data/manifests'
import { decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import { milestones, newProgression, validateProgression } from '../../src/progression/progression'
import { fitsInTrainingArea } from '../../src/vehicles/car-footprint'
import { TrainingCar } from '../../src/vehicles/training-car'
import { parseInterior } from '../../src/world/blackwood/interior-data'
import { nearestDoor } from '../../src/world/blackwood/layout'
import { planRoute, RegionalGps } from '../../src/world/region/gps'
import { createRegionalLayout } from '../../src/world/region/layout'
import { allLandmarks, cityAt, regionalPlaces } from '../../src/world/region/places'
import { destinations, roadNodes, roads } from '../../src/world/region/roads'
import { createSceneResources } from '../../src/world/scene-resources'
import { SectorStream } from '../../src/world/sector-stream'
import { isGroundFree } from '../../src/world/training-ground'
import { catalog } from '../fixtures/manifests'

const { sectors } = parseManifests(catalog, manifest)
const { ground } = createRegionalLayout(sectors)

it('percorre a rede das três cidades nas duas direções e recalcula ao perder uma conversão', () => {
  for (const start of destinations) for (const goal of destinations) {
    for (const rural of [true, false]) {
      const path = planRoute(roadNodes[start], goal, rural)
      expect(path.at(-1)?.name).toBe(start === goal ? undefined : roadNodes[goal].name)
    }
  }
  const gps = new RegionalGps()
  gps.select('raven-falls', true, roadNodes.blackwood)
  expect(gps.remaining.map(point => point.name)).toContain(roadNodes.westMine.name)
  expect(gps.remaining.map(point => point.name)).not.toContain(roadNodes.bridge.name)
  gps.update(roadNodes.cabana, 1)
  gps.update(roadNodes.junction, 1)
  expect(gps.next?.name).toBe(roadNodes.westNorth.name)
  gps.update(roadNodes.farm, 1)
  expect(gps.next?.name).not.toBe(roadNodes.westNorth.name)
  const road = planRoute(roadNodes.blackwood, 'raven-falls')
  expect(road.map(point => point.name)).toContain(roadNodes.bridge.name)
})

it('mantém colisão independente das malhas em todos os eixos das vias', () => {
  for (const { from, to } of roads) {
    const a = roadNodes[from]
    const b = roadNodes[to]
    const yaw = Math.atan2(a.x - b.x, a.z - b.z)
    const length = Math.hypot(a.x - b.x, a.z - b.z)
    const count = Math.ceil(length / 0.5)
    for (let i = 0; i <= count; i += 1) {
      const x = a.x + (b.x - a.x) * i / count
      const z = a.z + (b.z - a.z) * i / count
      expect(fitsInTrainingArea({ x, z, yaw }, ground), `${from}/${to} em ${x}, ${z}`).toBe(true)
    }
  }
  expect(fitsInTrainingArea({ x: 19, z: -933, yaw: 0 }, ground)).toBe(false)
  expect(fitsInTrainingArea({ x: 8, z: -1278, yaw: 0 }, ground)).toBe(false)
})

it('atravessa cidades repetidamente com três assentos, sem lacunas e com descarte de setores', () => {
  const scene = new Scene()
  const resources = createSceneResources(new Texture())
  const stream = new SectorStream(scene, sectors, resources)
  const car = new TrainingCar(undefined, ground)
  for (const id of ['jim', 'sam', 'bob'] as const) expect(car.board(id, car.pose)).toBeTruthy()
  const cities = new Set<string>()
  let work = 0
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => (work += 0.2))
  try {
    stream.update(car.pose.z, -15)
    for (let crossing = 0; crossing < 10; crossing += 1) {
      const south = crossing % 2 === 0
      // A simulação usa a velocidade de avanço nos dois sentidos sem depender de inputs em tempo real.
      car.pose.yaw = south ? 0 : Math.PI
      car.speed = 0
      for (let tick = 0; tick < 3400; tick += 1) {
        stream.update(car.pose.z, south ? -15 : 15)
        car.step('jim', 1, 0, 1 / 30, () => false)
        expect(stream.isReady(car.pose.z, 2.6), `travessia ${crossing} em ${car.pose.z}`).toBe(true)
        expect(stream.size).toBeLessThanOrEqual(9)
        const city = cityAt(car.pose.z)
        if (city) cities.add(city)
        if (south ? car.pose.z < -1428 : car.pose.z > -245) break
      }
      expect(cityAt(car.pose.z)).toBe(south ? 'raven-falls' : 'blackwood')
      expect(car.occupant('front')).toBe('sam')
      expect(car.occupant('rearLeft')).toBe('bob')
    }
    expect(cities).toEqual(new Set(['blackwood', 'silent-creek', 'raven-falls']))
  } finally {
    clock.mockRestore()
    stream.dispose()
    resources.dispose()
  }
  expect(scene.children).toHaveLength(0)
})

it('dá acesso às nove plantas com espaço para a equipe e saída acessível', () => {
  const plants = [iris, bar, igreja, fazenda, oficina, arquivo, refugio, estacao, galeria]
  for (const [index, place] of regionalPlaces.entries()) {
    const interior = parseInterior(plants[index], place)
    for (const { door, spawn, threshold } of interior.doorways) {
      expect(nearestDoor(door.outside, allLandmarks)?.place).toBe(place)
      expect(isGroundFree(door.outside, 0.4, ground)).toBe(true)
      expect(isGroundFree(threshold, 0.4, interior.ground)).toBe(true)
      expect([-0.9, 0, 0.9].every(offset => isGroundFree({ x: spawn.x + offset, z: spawn.z }, 0.36, interior.ground))).toBe(true)
    }
  }
})

it('persiste as duas visitas regionais e evita duplicar os 28 XP de cada chegada', () => {
  const state = newProgression()
  const previous = { ...state, route: 7 }
  expect(validateProgression(previous)).toEqual(previous)
  const arrivals = [
    { type: 'regionalRoute', index: 0, hunter: 'jim' },
    { type: 'regionalRoute', index: 1, hunter: 'sam' },
  ] as const
  const updated = milestones(previous, arrivals)
  expect(updated.route).toBe(7)
  expect(updated.regionalRoute).toBe(3)
  const campaign = { ...newCampaign(42), progression: updated }
  const save = encodeCampaign(campaign)
  expect(decodeCampaign(save)).toEqual(campaign)
  expect(decodeCampaign({ ...save, regionalRoute: 1 })).toBeUndefined()
  expect(decodeCampaign({ ...save, regionalRoute: undefined, regionalIntegrityHash: undefined })).toEqual(save.payload)
  expect(updated.hunters.jim.xp).toBe(28)
  expect(updated.hunters.sam.xp).toBe(28)
  expect(milestones(updated, arrivals)).toBe(updated)
})
