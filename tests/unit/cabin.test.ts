import { expect, test } from 'vitest'
import { Box3, BoxGeometry, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { createHunterViews } from '../../src/characters/hunter-view'
import { createCarView } from '../../src/vehicles/car-view'
import { cabinCamera, places } from '../../src/vehicles/cabin'
import { createRiders } from '../../src/vehicles/riders'
import { TrainingCar, seatOrder } from '../../src/vehicles/training-car'

function setup() {
  const box = new BoxGeometry()
  const view = createCarView(box)
  const hunters = createHunterViews()
  const riders = createRiders(view.seated,hunters.views)
  const car = new TrainingCar()
  const wheel = view.interior.steering
  return {view,riders,car,wheel,dispose() {
    riders.dispose()
    hunters.dispose()
    view.dispose()
    box.dispose()
  }}
}

test('os três caçadores cabem nos quatro lugares, sob o forro e o vidro inclinado',()=>{
  const {view,riders,car,wheel,dispose} = setup()
  const vertex = new Vector3()
  for (const rider of riders.seats) {
    for (const seat of seatOrder) {
      expect(car.board(rider.id,car.pose,seat)).toBe(seat)
      riders.update(car,wheel)
      view.root.updateMatrixWorld(true)
      const bounds = new Box3().setFromObject(rider.root,true)
      const label = rider.id+' '+seat
      expect(bounds.min.y,label).toBeGreaterThan(.353)
      expect(Math.max(-bounds.min.x,bounds.max.x),label).toBeLessThan(.699)
      expect(bounds.min.z,label).toBeGreaterThan(-1.09)
      expect(bounds.max.z,label).toBeLessThan(.895)
      let gap = Infinity
      rider.root.traverse(node=>{
        if (!(node instanceof Mesh)) return
        const points = node.geometry.getAttribute('position')
        for (let i=0;i<points.count;i++) {
          vertex.fromBufferAttribute(points,i).applyMatrix4(node.matrixWorld)
          const roof = vertex.z <= .776 ? 1.418 : 1.41-(vertex.z-.776)*.69
          gap = Math.min(gap,roof-vertex.y)
        }
      })
      expect(gap,label).toBeGreaterThan(.004)
      car.leave(rider.id,()=>true)
      riders.update(car,wheel)
      expect(rider.root.visible).toBe(false)
    }
  }
  dispose()
})

test('volante e braços acompanham a direção sem sair pela porta',()=>{
  const {view,riders,car,wheel,dispose} = setup()
  car.board('jim',car.pose)
  const arms = view.seated.getObjectByName('driver-arms') as InstancedMesh
  const hand = new Matrix4()
  const heights:number[]=[]
  for (const turn of [-1,0,1]) {
    view.drive(0,turn,false)
    riders.update(car,wheel,'jim')
    expect(arms.visible).toBe(true)
    arms.computeBoundingBox()
    expect(arms.boundingBox!.min.x).toBeGreaterThan(-.738)
    expect(arms.boundingBox!.max.x).toBeLessThan(0)
    arms.getMatrixAt(3,hand)
    heights.push(hand.elements[13])
  }
  expect(new Set(heights).size).toBe(3)
  car.leave('jim',()=>true)
  riders.update(car,wheel)
  expect(arms.visible).toBe(false)
  dispose()
})

test('a câmera segue o banco com o carro inclinado e só oculta a cabeça de quem observa',()=>{
  const {view,riders,car,wheel,dispose} = setup()
  car.board('jim',car.pose)
  car.board('sam',car.pose)
  view.root.rotation.set(.02,.9,-.05)
  view.root.position.set(14,0,-12)
  const camera = new PerspectiveCamera()
  for (const id of ['jim','sam'] as const) {
    riders.update(car,wheel,id)
    const seat = car.seatOf(id)!
    cabinCamera(camera,view.root,seat,1.58,.3)
    const local = view.root.worldToLocal(camera.position.clone())
    expect(local.x).toBeCloseTo(places[seat].x)
    expect(local.z).toBeCloseTo(places[seat].z-.038)
    for (const rider of riders.seats.filter(r=>r.root.visible)) {
      expect(rider.head.visible).toBe(rider.id!==id)
    }
  }
  riders.update(car,wheel)
  expect(riders.seats.every(r=>r.head.visible)).toBe(true)
  dispose()
})
