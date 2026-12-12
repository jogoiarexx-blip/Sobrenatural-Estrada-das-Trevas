import { expect, it } from 'vitest'
import { createStreetLife, parked } from '../../src/world/region/street-life'
import { createRegionalLayout } from '../../src/world/region/layout'
import manifest from '../../public/assets/world/blackwood/region.json'
import { isGroundFree } from '../../src/world/training-ground'

const focus = { x: 26, z: -170 }
const day = {period: 'day', weather: 'clear'} as const
const ready = () => true
const free = () => false

it('mantém seis vagas ocupadas e os trajetos de pedestres livres', () => {
  const {ground} = createRegionalLayout(manifest.sectors)
  expect(parked).toHaveLength(6)
  for (const p of parked) expect(isGroundFree(p,.4,ground)).toBe(false)
  const life = createStreetLife()
  for (const person of life.residents) {
    for (let x = person.start; x <= person.start+9; x+=.5) {
      expect(isGroundFree({x,z:person.z},.35,ground)).toBe(true)
    }
  }
})

it('suspende rotinas distantes ou descarregadas e recolhe moradores à noite', () => {
  const life = createStreetLife()
  const person = life.residents[0]!
  const start = person.x
  life.step(.1, focus, day, free, free)
  expect(person.x).toBe(start)
  life.step(.1, focus, day, ready, free)
  expect(person.x).toBeGreaterThan(start)
  const count = () => life.residents.filter(p => p.visible).length
  const busy = count()
  life.step(.1, focus, {...day, period:'night'}, ready, free)
  expect(count()).toBe(busy / 2)
  const before = person.x
  life.step(.1, {x:0,z:-1000}, day, ready, free)
  expect(person.x).toBe(before)
  expect(person.visible).toBe(false)
})

it('freia antes do grupo, espera e retoma o percurso', () => {
  const life = createStreetLife()
  const car = life.traffic[0]!
  const player = {x:car.x,z:-25}
  for (let i=0;i<120;i++) life.step(1/30, player, day, ready, (_,z) => Math.abs(z-player.z)<2.2)
  expect(car.speed).toBe(0)
  expect(car.z).toBeLessThan(player.z-3)
  life.step(1/30, player, day, ready, free)
  expect(car.speed).toBeGreaterThan(0)
})
