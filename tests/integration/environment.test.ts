import { expect, it } from 'vitest'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import { generateContract } from '../../src/missions/director'
import { EnvironmentCycle, climateZone, nextVisitTime, periodAt, startMinute, weatherAt } from '../../src/world/environment/cycle'
import { eventAvailable, nearbyRoadEvent, roadEvents } from '../../src/world/environment/road-events'
import { HuntEncounter } from '../../src/hunts/encounter'
import { huntSites } from '../../src/hunts/catalog'
import { TrainingCar } from '../../src/vehicles/training-car'
import { planRoute } from '../../src/world/region/gps'
import { roadNodes } from '../../src/world/region/roads'

it('atravessa os quatro períodos, a meia-noite e os horários do abrigo', () => {
  expect([329, 330, 420, 1080, 1200, 1440, 1770].map(periodAt))
    .toEqual(['night', 'dawn', 'day', 'dusk', 'night', 'night', 'dawn'])
  expect(nextVisitTime(1300, 'morning')).toBe(1830)
  expect(nextVisitTime(200, 'evening')).toBe(1170)
  expect(nextVisitTime(1170, 'evening')).toBe(2610)
})

it('varia por região e seed com neblina gradual e tração limitada', () => {
  expect([0, -900, -1300].map(climateZone)).toEqual(['woodland', 'farms', 'falls'])
  const zones = ['woodland', 'farms', 'falls'] as const
  const weather = zones.flatMap(zone => Array.from({ length: 100 }, (_, seed) => weatherAt(seed, 1280, zone)))
  expect(new Set(weather)).toEqual(new Set(['clear', 'fog', 'rain', 'storm']))
  expect(weatherAt(10, startMinute, 'woodland')).toBe('clear')
  const seed = Array.from({ length: 100 }, (_, n) => n).find(n => weatherAt(n, 1280, 'woodland') === 'storm')!
  const cycle = new EnvironmentCycle()
  cycle.step(1 / 30, seed, 0, 1280)
  expect(cycle.weather).toBe('storm')
  expect(cycle.precipitation).toBeGreaterThan(0)
  expect(cycle.precipitation).toBeLessThan(0.04)
  for (let i = 0; i < 180; i += 1) cycle.step(1 / 30, seed, 0)
  expect(cycle.precipitation).toBeGreaterThan(0.97)
  expect(cycle.visibility).toBeLessThan(0.65)
  expect(cycle.grip).toBeCloseTo(0.78, 2)
  const car = (grip: number) => {
    const driven = new TrainingCar({ x: 0, z: -45, yaw: 0 })
    expect(driven.board('jim', driven.pose)).toBe('driver')
    driven.speed = 9
    driven.step('jim', -1, 1, 1 / 30, () => false, 1, 1, grip)
    return driven
  }
  const dry = car(1)
  const wet = car(cycle.grip)
  expect(Math.abs(wet.pose.yaw)).toBeLessThan(Math.abs(dry.pose.yaw))
  expect(wet.speed).toBeGreaterThan(dry.speed)
})

it('limita o alcance visual das criaturas na neblina e fortalece o rastreio noturno do Wendigo', () => {
  const original = huntSites.find(place => place.species === 'wendigo')!
  const site = { ...original, start: { x: 0, z: 0 }, spawns: [{ x: -7, z: 0 }] }
  const ground = { bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 }, obstacles: [] }
  const hunter = { x: 9, z: 6 }
  const day = new HuntEncounter(site, ground)
  const dusk = new HuntEncounter(site, ground)
  const night = new HuntEncounter(site, ground)
  day.step(1 / 30, hunter, () => {}, undefined, 1, false)
  dusk.step(1 / 30, hunter, () => {}, undefined, 0.55, false)
  night.step(1 / 30, hunter, () => {}, undefined, 0.55, true)
  expect(day.targets[0]!.z).toBeGreaterThan(dusk.targets[0]!.z)
  expect(night.targets[0]!.z).toBeGreaterThan(day.targets[0]!.z)
})

it('limita eventos opcionais ao trecho e às condições apropriadas', () => {
  expect(nearbyRoadEvent({ x: 0, z: 0 }, 'night', 'storm', 0)).toBeUndefined()
  expect(eventAvailable('signal', 'day', 'clear', 0)).toBe(false)
  expect(eventAvailable('signal', 'day', 'fog', 0)).toBe(true)
  expect(nearbyRoadEvent(roadEvents.beacon.position, 'day', 'rain', 0)).toBeUndefined()
  expect(nearbyRoadEvent(roadEvents.beacon.position, 'night', 'clear', 0)).toBe('beacon')
  expect(nearbyRoadEvent(roadEvents.cache.position, 'night', 'clear', 1)).toBeUndefined()
})

it('oferece o desvio enquanto ainda há uma entrada útil para a rota de terra', () => {
  const alert = roadEvents.signal.position
  for (const offset of [-22, 0, 22]) {
    const car = { x: 5.2, z: alert.z + offset }
    expect(nearbyRoadEvent(car, 'night', 'fog', 0)).toBe('signal')
    const route = planRoute(car, 'raven-falls', true).map(waypoint => waypoint.name)
    expect(route).toContain(roadNodes.westCreek.name)
    expect(route).toContain(roadNodes.westMine.name)
  }
})

it('grava combustível, suprimento e recibos uma vez, com relógio monotônico', () => {
  const newState = newCampaign(51)
  const before = { ...newState, economy: { ...newState.economy, fuel: 1_000_000 } }
  const fuel = { type: 'road-event', event: 'cache', minute: 1300 } as const
  const medkit = { type: 'road-event', event: 'beacon', minute: 1310 } as const
  const filled = applyCampaign(before, fuel)
  expect(filled.economy.fuel).toBe(1_180_000)
  expect(applyCampaign(filled, fuel)).toBe(filled)
  expect(applyCampaign(filled, { ...medkit, minute: 1150 })).toBe(filled)
  const received = applyCampaign(filled, medkit)
  expect(received.economy.bag.medkit).toBe(1)
  expect(received.world).toEqual({ minute: 1310, roadside: 3 })
  expect(applyCampaign(received, { type: 'world-time', minute: 1290 })).toBe(received)
  const saved = encodeCampaign(received)
  expect(decodeCampaign(saved)).toEqual(received)
  expect(decodeCampaign({ ...saved, world: { minute: 1310, roadside: 0 } })).toBeUndefined()
  expect(decodeCampaign({ ...saved, world: undefined, worldIntegrityHash: undefined })).toEqual(saved.payload)
})

it('atravessa mudanças de clima sem invalidar contratos ou a segunda pista alternativa', () => {
  for (let seed = 0; seed < 1000; seed += 1) {
    const initial = newCampaign(seed)
    const offer = generateContract(seed, initial.index)
    const accepted = applyCampaign(initial, { type: 'accept', id: offer.id })
    const trace = applyCampaign(accepted, { type: 'evidence', id: offer.id, sign: 0 })
    const late = applyCampaign(trace, { type: 'world-time', minute: 3250 })
    const alternate = applyCampaign(late, { type: 'evidence', id: offer.id, sign: 2 })
    expect(applyCampaign(alternate, { type: 'settle', id: offer.id }).phase).toBe('settled')
  }
})
