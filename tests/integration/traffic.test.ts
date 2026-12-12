import { expect, it } from 'vitest'
import { createStreetLife } from '../../src/world/region/street-life'
import { trafficGround } from '../../src/world/region/traffic-ground'
import { isGroundFree, moveOnGround } from '../../src/world/training-ground'
import { overlapsCar } from '../../src/vehicles/car-footprint'
import { TrainingCar } from '../../src/vehicles/training-car'

function setup(x: number, z: number) {
  const life = createStreetLife()
  const ground = trafficGround({
    bounds: {minX:-30,maxX:30,minZ:-1600,maxZ:40}, obstacles: [],
  }, life.traffic)
  const car = new TrainingCar({x,z,yaw:0},ground)
  car.board('jim', car.pose)
  return { life, ground, car, npc: life.traffic[0]! }
}

it('bloqueia impacto frontal, permite recuar e mantém a outra faixa livre', () => {
  const { car, npc } = setup(-2.45,-35)
  car.speed = 15
  let impact = 0
  for (let i=0;i<20;i++) impact = Math.max(impact,car.step('jim',1,0,1/30,()=>false))
  expect(impact).toBe(15)
  expect(overlapsCar(car.pose,npc.bounds)).toBe(false)
  const stopped = car.pose.z
  car.step('jim',-1,0,1/30,()=>false)
  expect(car.pose.z).toBeGreaterThan(stopped)
  const other = setup(1,-35).car
  for (let i=0;i<100;i++) other.step('jim',1,0,1/30,()=>false)
  expect(other.pose.z).toBeLessThan(-48)
})

it('evita desembarque pela porta obstruída e impede atravessar o sedã a pé', () => {
  const {car,ground,npc} = setup(-.35,-45)
  const exit = car.leave('jim', p => isGroundFree(p,.36,ground))!
  expect(exit.x).toBeGreaterThan(car.pose.x)
  const foot = {x:npc.x,z:-40}
  moveOnGround(foot,{x:0,z:-10},.36,undefined,ground)
  expect(foot.z).toBeCloseTo(npc.bounds.maxZ+.36)
})

it('protege entrada lateral fora da câmera e libera a pista depois', () => {
  const {life,car,npc} = setup(-2.45,-40.4)
  const step = () => life.step(1/30,{x:0,z:-900},{period:'day',weather:'clear'},
    ()=>false,()=>false,box=>overlapsCar(car.pose,box))
  step()
  expect(npc.z).toBe(-45)
  expect(npc.braking).toBe(true)
  expect(npc.visible).toBe(false)
  car.pose.x = 5
  step()
  expect(npc.z).toBeGreaterThan(-45)
  expect(npc.braking).toBe(false)
})

it('forma fila sem sobreposição durante bloqueio prolongado', () => {
  const {life,car} = setup(-2.45,-40)
  for (let tick=0;tick<6000;tick++) {
    life.step(1/30,car.pose,{period:'day',weather:'clear'},()=>true,()=>false,
      box=>overlapsCar(car.pose,box))
    for (const [i,c] of life.traffic.entries()) {
      const ahead = life.traffic[(i+life.traffic.length-1)%life.traffic.length]!
      if ((ahead.z-c.z+1800)%1800 < 4.26) throw new Error('Sobreposição na fila')
    }
  }
  expect(life.traffic.every(c=>c.braking)).toBe(true)
})
