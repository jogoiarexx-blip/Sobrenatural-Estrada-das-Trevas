import { DoubleSide, Group, Mesh, MeshLambertMaterial, MeshBasicMaterial } from 'three'
import type { PerspectiveCamera, Object3D } from 'three'
import { Panels } from './coachwork'
import type { SeatId } from './training-car'
import { createInstruments } from './instruments'

// Local coordinates in metres. The approach points on the doors are independent of the hips.
export const places = {
  driver:    { x:-.368, z:-.132, eye:1.224 },
  front:     { x: .368, z:-.132, eye:1.224 },
  rearLeft:  { x:-.368, z: .644, eye:1.189 },
  rearRight: { x: .368, z: .644, eye:1.189 },
}
export const column = { x:places.driver.x, y:.858, z:-.575, tilt:-.38, radius:.186 }
type Triple = [number,number,number]
const leather = 0x573629, hide = 0x804c36, piping = 0xba8960, coal = 0x18191b, walnut = 0x603118
const silver = 0xc7c4b9, trim = 0x777870, dark = 0x302826

// Elliptical, tapered sections for cushions, upholstery and clothing.
export function cushion(p: Panels, x:number,y:number,z:number, w:number,h:number,d:number,
  color:number, tilt=0) {
  const ring = (height:number, size:number): Triple[] => Array.from({length:13},(_,i)=>{
    const a = Math.PI*i/6
    const round = (n:number) => Math.sign(n)*Math.sqrt(Math.abs(n))
    return [x+w*.5*size*round(Math.cos(a)), y+h*height, z+d*.5*size*round(Math.sin(a))+height*tilt]
  })
  let last = ring(-.5,0)
  for (const [height, size] of [[-.49,.86],[-.32,1],[.32,1],[.49,.86],[.5,0]] as const) {
    const next = ring(height,size)
    if (height === -.49 || !size) {
      // A single triangle at each end avoids degenerate faces at the poles.
      for (let i=1;i<next.length;i++) {
        if (size) p.triangle(last[0]!,next[i-1]!,next[i]!,color)
        else p.triangle(last[i-1]!,next[0]!,last[i]!,color)
      }
    } else p.strip(last,next,color)
    last = next
  }
}

function buildCabin() {
  const p = new Panels()
  p.bar(0,.343,.1,1.58,.02,2.52,dark)
  p.bar(0,.405,-.14,.19,.115,1.92,coal)
  p.bar(0,1.431,.094,1.275,.025,1.12,0x40362e)
  p.bar(0,1.412,.094,.19,.014,.115,0xc7ad80)
  p.bar(0,.878,1.134,1.565,.137,.484,coal)
  for (const s of [-1,1]) {
    const x = s*.368
    for (const hip of [places.driver,places.rearLeft]) {
      // Pleated leather, matching bolsters, welting and low backs.
      const z = hip.z
      const top = z > 0 ? .998 : 1.027
      cushion(p,x,.518,z-.135,.7,.17,.47,leather)
      cushion(p,x,(.52+top)/2,z+.206,.698,top-.52,.113,leather,.08)
      for (let i=-4; i<=4; i++) {
        const u = x+.058*i
        const col = i%2 ? 0x92583e : hide
        p.bar(u,.605,z-.15,.054,.019,.353,col)
        const line = (y:number,v:number):Triple => [u+v,y,z+.132+(y-.75)*.16]
        p.face(line(.631,-.027),line(top-.042,-.027),line(top-.042,.027),line(.631,.027),col)
      }
      p.bar(x,top-.02,z+.166,.53,.013,.028,piping)
      p.bar(x,.822,z+.266,.56,.014,.011,piping)
      p.bar(x,.525,z-.361,.504,.014,.014,piping)
      p.bar(s*.071,.64,z-.046,.039,.067,.062,coal)
      p.bar(s*.071,.674,z-.046,.031,.007,.044,0xb6432e)
    }
    // Interior door cards and continuous sills, including the latch and armrest.
    p.bar(s*.804,.641,.028,.057,.602,2.264,coal)
    p.bar(s*.773,.94,.02,.069,.055,2.128,dark)
    for (const z of [-.462,.555]) {
      p.bar(s*.772,.65,z,.018,.397,.938,leather)
      p.bar(s*.753,.806,z,.027,.062,.929,walnut)
      p.bar(s*.747,.846,z,.016,.009,.932,silver)
      p.bar(s*.717,.678,z,.102,.055,.362,hide)
      p.bar(s*.722,.791,z-.196,.045,.025,.104,silver)
      p.bar(s*.745,.888,z+.37,.022,.121,.022,trim)
    }
    p.bar(s*.719,1.177,.053,.043,.455,.04,coal)
    p.bar(s*.37,1.384,-.493,.49,.04,.143,dark)
    p.bar(s*.278,.951,1.129,.282,.016,.128,trim)
    for (let j=-3;j<=3;j++) p.bar(s*.278,.961,1.129+j*.015,.261,.008,.009,coal)
  }
  // Dash pad, walnut fascia, lower trim, glove box and radio pushbuttons.
  p.bar(0,.805,-.945,1.56,.285,.258,coal)
  p.bar(0,.836,-.809,1.528,.193,.033,walnut)
  p.bar(0,.958,-.946,1.543,.057,.322,0x292428)
  p.bar(0,.932,-.785,1.522,.012,.028,silver)
  p.bar(0,.744,-.789,1.52,.017,.022,silver)
  p.bar(.504,.829,-.786,.436,.133,.012,coal)
  p.bar(.504,.829,-.778,.425,.12,.009,leather)
  p.bar(.504,.856,-.77,.078,.014,.014,silver)
  p.bar(.508,.769,-.77,.392,.006,.013,piping)
  for (let i=-2;i<=2;i++) p.bar(.099+i*.041,.783,-.77,.034,.024,.056,silver)
  for (const x of [-.707,-.032,.228,.732]) {
    p.bar(x,.838,-.775,.048,.053,.062,trim)
    p.bar(x,.838,-.738,.038,.044,.014,coal)
  }
  for (const x of [-.45,-.292]) {
    p.bar(x,.542,-.764,.021,.25,.026,trim)
    p.bar(x,.482,-.722,.113,.09,.065,coal)
    for (let i=-1;i<=1;i++) p.bar(x,.482+i*.026,-.686,.096,.008,.008,trim)
  }
  p.bar(column.x,.779,-.709,.064,.076,.241,dark)
  p.bar(0,1.349,-.592,.023,.097,.022,trim)
  p.bar(0,1.301,-.592,.241,.072,.028,coal)
  p.bar(0,1.302,-.576,.229,.057,.009,0x697c86)
  return p.build()
}

function buildSteering() {
  const p = new Panels()
  const radius = column.radius
  const rim = (a:number):Triple[] => Array.from({length:9},(_,i)=>{
    const t = i*Math.PI/4
    const r = radius + Math.cos(t)*.013
    return [r*Math.cos(a),r*Math.sin(a),Math.sin(t)*.014]
  })
  for (let i=0;i<40;i++) p.strip(rim(i*Math.PI/20),rim((i+1)*Math.PI/20),0x361e16)
  for (const s of [-1,1]) {
    p.face([0,.014,0],[s*.184,.047,0],[s*.184,.029,0],[0,-.016,0],silver)
    p.face([0,.004,.002],[s*.166,.036,.002],[s*.166,.032,.002],[0,-.003,.002],coal)
  }
  p.bar(0,-.092,0,.018,.18,.012,silver)
  p.bar(0,0,.009,.116,.057,.028,silver)
  p.bar(0,0,.026,.104,.046,.015,coal)
  p.bar(0,0,.036,.044,.009,.005,0xd1a45d)
  return p.build()
}

export function createCabin() {
  const root = new Group()
  root.name = 'cabin'
  const upholstery = new MeshLambertMaterial({side:DoubleSide,vertexColors:true,emissive:0x0d0907})
  const chrome = new MeshBasicMaterial({side:DoubleSide,vertexColors:true})
  const body = new Mesh(buildCabin(),upholstery)
  const steering = new Mesh(buildSteering(),chrome)
  steering.name = 'steering'
  steering.position.set(column.x,column.y,column.z)
  steering.rotation.x = column.tilt
  root.add(body,steering)
  const instruments = createInstruments(root)
  return {
    root, steering, instruments,
    turn(input:number) { steering.rotation.z = -.52 * input },
    dispose() {
      instruments.dispose()
      body.geometry.dispose()
      steering.geometry.dispose()
      chrome.dispose()
      upholstery.dispose()
      root.removeFromParent()
    },
  }
}

export function cabinCamera(camera: PerspectiveCamera, car: Object3D, seat:SeatId, yaw:number, pitch:number) {
  const origin = places[seat]
  camera.position.set(origin.x,origin.eye+.014,origin.z-.038).applyQuaternion(car.quaternion).add(car.position)
  camera.rotation.set(pitch-.224, yaw, 0,'YXZ')
  camera.quaternion.premultiply(car.quaternion)
}
