import { DoubleSide, Color, CylinderGeometry, DynamicDrawUsage, Group, InstancedMesh, Mesh, MeshLambertMaterial, Object3D, Vector3 } from 'three'
import type { HunterId } from '../characters/exploration'
import type { createHunterViews } from '../characters/hunter-view'
import type { TrainingCar, SeatId } from './training-car'
import { Panels } from './coachwork'
import { column, cushion, places } from './cabin'

type Riders = ReturnType<typeof createHunterViews>['views']

// A separate seated pose keeps walking, backpacks and other overlays off the upholstery.
// The face and hair still use the hunter's original geometry and materials.
function seatedBody(view: NonNullable<ReturnType<Riders['get']>>, driving:boolean) {
  const body = new Panels()
  const { coat, shirt, pants, skin } = view.palette
  const dark = 0x222125
  const w = .45 * view.root.scale.x
  cushion(body,0,.838,.001,w,.436,.228,coat,.045)
  body.bar(0,.867,-.103,.154,.326,.04,shirt)
  body.bar(0,.727,-.088,.378,.048,.058,dark)
  body.bar(0,.728,-.126,.076,.033,.022,0xbe9b66)
  cushion(body,0,1.059,.022,.15,.151,.129,skin)
  for (const s of [-1,1]) {
    const x = s*.13
    body.face([0,.931,-.131],[.09*s,1.043,-.115],[.162*s,1.011,-.09],[.072*s,.906,-.128],coat)
    body.bar(.144*s,.88,-.106,.088,.011,.014,shirt)
    cushion(body,x,.689,-.135,.205,.141,.43,pants)
    cushion(body,x,.549,-.321,.161,.321,.153,pants,-.044)
    cushion(body,x,.411,-.405,.176,.11,.256,dark)
    if (!driving) {
      cushion(body,.246*s,.852,-.027,.139,.325,.158,coat,.091)
      cushion(body,.219*s,.779,-.15,.123,.113,.25,coat,-.035)
      cushion(body,.178*s,.785,-.287,.094,.08,.111,skin)
    }
  }
  return body.build()
}

function createArms() {
  const geometry = new CylinderGeometry(1,1,1,10)
  const cloth = new MeshLambertMaterial()
  const mesh = new InstancedMesh(geometry, cloth, 8)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.name = 'driver-arms'
  const pose = new Object3D(), up = new Vector3(0,1,0)
  const shoulder = new Vector3(), elbow = new Vector3(), grip = new Vector3(), axis = new Vector3()
  const color = new Color()
  let count = 0
  function segment(from:Vector3,to:Vector3,r:number,paint:number) {
    axis.subVectors(to,from)
    pose.position.lerpVectors(from,to,.5)
    pose.scale.set(r,axis.length()+.032,r)
    pose.quaternion.setFromUnitVectors(up,axis.normalize())
    pose.updateMatrix()
    mesh.setMatrixAt(count,pose.matrix)
    mesh.setColorAt(count++,color.setHex(paint))
  }
  let lastAngle = Infinity
  let lastColor = -1
  return {
    mesh,
    update(wheel:Object3D, coat:number, skin:number) {
      if (wheel.rotation.z === lastAngle && coat === lastColor) return
      lastAngle = wheel.rotation.z
      lastColor = coat
      count = 0
      for (const s of [-1,1]) {
        grip.set(s*column.radius*.943,column.radius*.333,0).applyQuaternion(wheel.quaternion).add(wheel.position)
        shoulder.set(places.driver.x+s*.22,.999,places.driver.z)
        elbow.set(places.driver.x+s*.27,.754+(grip.y-column.y)*.32,places.driver.z-.138)
        segment(shoulder,elbow,.068,coat)
        const wrist = shoulder.lerpVectors(elbow,grip,.77)
        segment(elbow,wrist,.058,coat)
        const cuff = elbow.lerpVectors(wrist,grip,.26)
        segment(wrist,cuff,.052,0x262227)
        segment(cuff,grip,.041,skin)
      }
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
    },
    dispose() { mesh.removeFromParent(); mesh.dispose(); geometry.dispose(); cloth.dispose() },
  }
}

export function createRiders(parent:Group, views:Riders) {
  const material = new MeshLambertMaterial({vertexColors:true, side:DoubleSide})
  const arms = createArms()
  arms.mesh.visible = false
  parent.add(arms.mesh)
  const seats = [...views].map(([id,view])=>{
    const root = new Group()
    root.name = 'seated-'+id
    const head = view.root.getObjectByName('head')!.clone()
    head.rotation.set(0,Math.PI,0)
    head.scale.set(.87,.83,.88)
    const body = new Mesh(seatedBody(view,false),material)
    const driver = seatedBody(view,true)
    const passenger = body.geometry
    root.add(body,head)
    root.visible = false
    parent.add(root)
    let current: SeatId | undefined
    return {
      id,root,head,body,
      glance(yaw:number,nod:number){view.model?.glance(yaw,nod)},
      update(place:SeatId | undefined, inside:boolean,wheel:Object3D) {
        root.visible = !!place
        if (!place) {view.model?.leave();current=undefined;return}
        head.visible = !inside && !view.model
        body.visible = !view.model
        if (current === place) {
          view.model?.sit(root,place,wheel,inside)
          return
        }
        current = place
        const {x,z,eye} = places[place]
        root.position.set(x,0,z)
        const height = id==='sam' ? .011 : id==='bob' ? -.012 : 0
        head.position.set(0,eye+height,.022)
        body.geometry = place === 'driver' ? driver : passenger
        view.model?.sit(root,place,wheel,inside)
      },
      dispose() { root.removeFromParent(); driver.dispose(); passenger.dispose() },
    }
  })
  return {
    seats,
    update(car:TrainingCar, wheel:Object3D, viewer?:HunterId) {
      const driver = car.occupant('driver')
      arms.mesh.visible = !!driver && !views.get(driver)?.model
      if (driver && arms.mesh.visible) {
        const {coat,skin} = views.get(driver)!.palette
        arms.update(wheel,coat,skin)
      }
      for (const rider of seats) rider.update(car.seatOf(rider.id),viewer===rider.id,wheel)
    },
    dispose() { seats.forEach(r=>r.dispose()); arms.dispose(); material.dispose() },
  }
}
