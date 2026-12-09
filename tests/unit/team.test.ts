import { expect, it } from 'vitest'
import { Companions } from '../../src/ai/companions'
import { distance, localPath } from '../../src/ai/local-navigation'
import { Recovery } from '../../src/ai/recovery'
import { Exploration } from '../../src/characters/exploration'
import { TrainingCar } from '../../src/vehicles/training-car'
import { isGroundFree } from '../../src/world/training-ground'
import type { GroundLayout } from '../../src/world/training-ground'

const ground: GroundLayout = {
  bounds: { minX: -12, maxX: 12, minZ: -12, maxZ: 12 },
  obstacles: [{ minX: -1.4, maxX: 1.4, minZ: -2, maxZ: 2 }],
}

it('contorna uma parede com waypoints e preserva o destino do outro lado', () => {
  const goal = { x: 5, z: 0 }
  const points = localPath({ x: -5, z: 0 }, goal, ground)
  expect(points).toHaveLength(3)
  expect(Math.abs(points[0]!.z)).toBeGreaterThan(2)
  expect(points.at(-1)).toEqual(goal)
  expect(points.every(point => isGroundFree(point, 0.36, ground))).toBe(true)
})

it('obedece aguardar, depois percorre o desvio sem atravessar a parede', () => {
  const exploration = new Exploration()
  const party = new Companions(exploration)
  const goal = { x: 5, z: 0 }
  exploration.place('sam', { x: -5, z: 0 }, 0)
  party.setOrder('sam', 'hold')
  const step = () => party.step(1 / 30, (id, order) =>
    id === 'sam' && order !== 'hold' ? { ground, point: goal, activity: 'Seguindo', speed: 6, reach: 0.4 } : undefined,
  () => false)
  for (let frame = 0; frame < 20; frame += 1) step()
  expect(exploration.states.sam.position).toEqual({ x: -5, z: 0 })
  party.setOrder('sam', 'regroup')
  for (let frame = 0; frame < 100; frame += 1) {
    step()
    expect(isGroundFree(exploration.states.sam.position, 0.36, ground)).toBe(true)
  }
  expect(distance(exploration.states.sam.position, goal)).toBeLessThan(0.5)
})

it('rejeita caçador incapacitado e mantém vida e posição em trocas sucesivas', () => {
  const exploration = new Exploration()
  exploration.damage('sam', 65)
  exploration.place('sam', { x: -3, z: -20 }, 0)
  expect(exploration.select('sam')).toBe(true)
  expect(exploration.hunter.hp).toBe(35)
  exploration.select('jim')
  exploration.select('sam')
  expect(exploration.hunter.position).toEqual({ x: -3, z: -20 })
  expect(exploration.hunter.hp).toBe(35)
  exploration.damage('bob', 100)
  expect(exploration.select('bob')).toBe(false)
  expect(exploration.activeId).toBe('sam')
})

it('cancela um socorro fora de alcance, conclui um válido e impede cura duplicada', () => {
  const exploration = new Exploration()
  const recovery = new Recovery()
  exploration.damage('sam', 100)
  recovery.start('jim', 'sam')
  expect(recovery.step(exploration, 0.8, () => true)).toBeUndefined()
  expect(recovery.step(exploration, 0.8, () => false)).toBeUndefined()
  expect(recovery.working).toBeUndefined()
  expect(exploration.states.sam.hp).toBe(0)
  recovery.start('jim', 'sam')
  expect(recovery.step(exploration, 0.8, () => true)).toBeUndefined()
  expect(recovery.step(exploration, 0.8, () => true)).toBe('sam')
  expect(exploration.states.sam.hp).toBe(35)
  expect(exploration.revive('sam')).toBe(false)
})

it('respeita o assento escolhido sem ocupar o lugar do motorista', () => {
  const car = new TrainingCar()
  expect(car.board('sam', car.pose, 'front')).toBe('front')
  expect(car.board('bob', car.pose, 'front')).toBeUndefined()
  expect(car.board('bob', car.pose, 'rearLeft')).toBe('rearLeft')
  expect(car.occupant('driver')).toBeUndefined()
  expect(car.board('jim', car.pose)).toBe('driver')
  expect(car.seatOf('sam')).toBe('front')
})
