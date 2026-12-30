import { Scene, Texture } from 'three'
import { expect, test, vi } from 'vitest'
import { createSceneResources } from '../../src/world/scene-resources'
import { createPhantomCar } from '../../src/world/environment/phantom-car'

function setup(yaw=0) {
  const scene = new Scene()
  const assets = createSceneResources(new Texture())
  const ready = vi.fn(()=>true), radio = vi.fn()
  const car = createPhantomCar(scene,assets,ready,radio)
  const pose = {x:2,z:-455,yaw}
  function drive(speed:number,seconds:number) {
    for (let i=0;i<seconds*60;i++) {
      car.step(1/60,1280,pose,speed,true,false)
      pose.z -= speed*Math.cos(yaw)/60
    }
  }
  return {car,scene,assets,ready,radio,pose,drive}
}

test.each([0,Math.PI])('a velocidade decide a perseguição no sentido %s',yaw=>{
  for (const speed of [7,15]) {
    const {car,drive,radio,pose} = setup(yaw)
    drive(speed,1)
    expect(car.active).toBe(true)
    drive(speed,9)
    expect(car.active).toBe(false)
    expect(radio.mock.calls.map(row=>row[0])).toEqual(['pursuit',speed===7?'passing':'escaped'])
    expect(radio.mock.calls[0]![1]).toBeCloseTo(-.7*Math.cos(yaw))
    expect(pose.x).toBe(2)
  }
})

test('exige direção, noite, velocidade e setor disponível e interrompe ao perder o setor',()=>{
  const {car,pose,ready,radio,scene,assets} = setup()
  car.step(.1,1199,pose,9,true,false)
  car.step(.1,1280,pose,9,false,false)
  car.step(.1,1280,pose,5,true,false)
  car.step(.1,1280,{...pose,x:8},9,true,false)
  ready.mockReturnValue(false)
  car.step(.1,1280,pose,9,true,false)
  expect(radio).not.toHaveBeenCalled()
  ready.mockReturnValue(true)
  car.step(.1,1280,pose,9,true,true)
  expect(car.active).toBe(true)
  ready.mockReturnValue(false)
  car.step(.1,1280,pose,9,true,true)
  expect(car.active).toBe(false)
  const dispose = vi.spyOn(assets.pool,'dispose')
  car.dispose()
  expect(scene.children).toHaveLength(0)
  expect(dispose).not.toHaveBeenCalled()
  assets.dispose()
})

test('uma vez por trecho por noite, inclusive ao interromper e atravessar meia-noite',()=>{
  const {car,pose} = setup()
  car.step(.1,1439,pose,9,true,false)
  car.step(.1,1439,pose,9,false,false)
  expect(car.active).toBe(false)
  car.step(.1,1441,pose,9,true,false)
  expect(car.count).toBe(1)
  pose.z = -1220
  car.step(.1,1441,pose,9,true,false)
  expect(car.count).toBe(2)
  car.step(.1,1441,{...pose,x:7},9,true,false)
  expect(car.active).toBe(false)
  car.step(.1,2640,pose,9,true,false)
  expect(car.count).toBe(3)
})
