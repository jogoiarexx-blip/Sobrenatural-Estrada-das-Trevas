import { prefetchRow } from '../../src/world/sector-selection'
import { expect, it } from 'vitest'
import { hunterRadius } from '../../src/characters/exploration'
import { distanceToCar, fitsInTrainingArea, pointFromCar } from '../../src/vehicles/car-footprint'
import { TrainingCar } from '../../src/vehicles/training-car'
import { TrainingRoute } from '../../src/vehicles/training-route'
import { isGroundFree, trainingBounds } from '../../src/world/training-ground'

const dt = 1 / 30
const clear = () => false

it('ocupa três assentos exclusivos e rejeita embarque duplicado ou distante', () => {
  const car = new TrainingCar()
  expect(car.board('jim', { x: 0, z: 8 })).toBeUndefined()
  expect(car.board('jim', car.pose)).toBe('driver')
  expect(car.board('jim', car.pose)).toBeUndefined()
  expect(car.board('sam', car.pose)).toBe('front')
  expect(car.board('bob', car.pose)).toBe('rearLeft')
  expect(car.occupant('rearRight')).toBeUndefined()
  expect(car.takeWheel('sam')).toBe(false)
})

it('mantém o assento sem saída e usa a porta oposta antes de liberar o motorista', () => {
  const car = new TrainingCar()
  car.board('jim', car.pose)
  car.board('sam', car.pose)
  expect(car.leave('jim', () => false)).toBeUndefined()
  expect(car.occupant('driver')).toBe('jim')
  const exit = car.leave('jim', point => point.x > car.pose.x && isGroundFree(point, hunterRadius))
  expect(exit?.x).toBeGreaterThan(car.pose.x)
  expect(car.seatOf('jim')).toBeUndefined()
  expect(car.takeWheel('sam')).toBe(true)
  expect(car.occupant('front')).toBeUndefined()
  expect(car.occupant('driver')).toBe('sam')
})

it('bloqueia comando de passageiro e desembarque em movimento', () => {
  const car = new TrainingCar()
  car.board('jim', car.pose)
  car.board('sam', car.pose)
  for (let i = 0; i < 30; i += 1) car.step('sam', 1, 1, dt, clear)
  expect(car.pose).toEqual({ x: 5.2, z: 8, yaw: 0 })
  for (let i = 0; i < 10; i += 1) car.step('jim', 1, 0, dt, clear)
  expect(car.speed).toBeGreaterThan(1)
  expect(car.leave('jim', () => true)).toBeUndefined()
  expect(car.board('bob', car.pose)).toBeUndefined()
  expect(car.seatOf('jim')).toBe('driver')
})

it('freia até zero antes de aplicar ré e esterça com sinal invertido em ré', () => {
  const car = new TrainingCar()
  car.board('jim', car.pose)
  for (let i = 0; i < 9; i += 1) car.step('jim', 1, 0, dt, clear)
  const forwardSpeed = car.speed
  car.step('jim', -1, 0, dt, clear)
  expect(car.speed).toBeGreaterThan(0)
  expect(car.speed).toBeLessThan(forwardSpeed)
  for (let i = 0; i < 9; i += 1) car.step('jim', -1, 1, dt, clear)
  expect(car.speed).toBeLessThan(0)
  expect(car.pose.yaw).toBeGreaterThan(0)
})

it('para na barreira e respeita o limite com a carroceria inteira', () => {
  const car = new TrainingCar({ x: 0, z: 8, yaw: 0 })
  car.board('jim', car.pose)
  for (let i = 0; i < 150; i += 1) car.step('jim', 1, 0, dt, clear)
  expect(car.pose.z).toBeGreaterThanOrEqual(-0.19)
  expect(car.pose.z).toBeLessThan(0.08)
  expect(car.speed).toBe(0)
  expect(fitsInTrainingArea(car.pose)).toBe(true)
  expect(fitsInTrainingArea({ x: trainingBounds.maxX - 0.99, z: 0, yaw: Math.PI / 4 })).toBe(false)
  expect(fitsInTrainingArea({ x: 0, z: -5, yaw: Math.PI / 4 })).toBe(false)
})

it('transforma a posição de uma porta no giro e bloqueia um pedestre', () => {
  const turned = { x: 0, z: 0, yaw: Math.PI / 2 }
  expect(pointFromCar(turned, { x: 1.5, z: 0 }).z).toBeCloseTo(-1.5)
  expect(distanceToCar(turned, { x: 0, z: -1.5 })).toBeCloseTo(0.53)
  const car = new TrainingCar()
  const hunter = { x: car.pose.x, z: 1 }
  car.board('jim', car.pose)
  for (let i = 0; i < 90; i += 1) {
    car.step('jim', 1, 0, dt, pose => distanceToCar(pose, hunter) < hunterRadius)
  }
  expect(car.pose.z).toBeGreaterThanOrEqual(3.67)
  expect(car.pose.z).toBeLessThan(3.95)
  expect(car.speed).toBe(0)
})

it('orienta o GPS no referencial do carro e avança os pontos em ordem', () => {
  const route = new TrainingRoute()
  expect(route.guidance({ x: 5.2, z: 8, yaw: 0 })).toMatchObject({
    instruction: 'Siga em frente', distance: 25,
  })
  expect(route.guidance({ x: 5.2, z: 8, yaw: Math.PI })).toMatchObject({ instruction: 'Retorne' })
  route.update({ x: 3.6, z: -65 })
  expect(route.index).toBe(0)
  route.update({ x: 5.2, z: -17 })
  expect(route.index).toBe(1)
  route.update({ x: 5.2, z: -65 })
  expect(route.index).toBe(2)
  expect(route.guidance({ x: 5.2, z: -65, yaw: 0 })).toBeUndefined()
})

it('modula a entrada do volante pela velocidade e centraliza em dois passos', () => {
  const car = new TrainingCar()
  car.board('jim', car.pose)
  car.step('jim', 0, 1, dt, clear)
  expect(car.steering).toBeCloseTo(1/3)
  car.sync()
  car.speed = 15
  car.step('jim', 1, 1, dt, clear)
  expect(car.steering).toBeCloseTo(1/6)
  const yaw = car.pose.yaw
  car.step('jim', 1, -1, dt, clear)
  expect(car.pose.yaw).toBeGreaterThan(yaw)
  for (let i=0;i<6;i++) car.step('jim', 1, -1, dt, clear)
  expect(car.steering).toBeCloseTo(-1)
  for (let i=0;i<2;i++) car.step('jim', 1, 0, dt, clear)
  expect(car.steering).toBe(0)
})

it('antecipa a estrada na aceleração e interrompe a previsão no bloqueio', () => {
  const car = new TrainingCar()
  car.board('jim', car.pose)
  car.step('jim', 1, 0, dt, clear)
  expect(prefetchRow(-10, -car.speed)).toBe(0)
  expect(prefetchRow(-10, car.travelVelocityZ)).toBe(-1)
  expect(car.travelVelocityZ).toBeLessThan(-10)
  expect(car.travelVelocityZ).toBeGreaterThan(-15)
  car.step('jim', 1, 0, dt, () => true)
  expect(car.travelVelocityZ).toBe(0)
  car.step('jim', -1, 0, dt, clear)
  expect(car.travelVelocityZ).toBeGreaterThan(4)
  car.pose.yaw = Math.PI / 2
  car.step('jim', -1, 0, dt, clear)
  expect(car.travelVelocityZ).toBe(0)
})
