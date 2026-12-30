import { Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial } from 'three'
import type { Scene } from 'three'
import type { SceneResources } from '../scene-resources'
import type { CarPose } from '../../vehicles/car-footprint'
import { minutesPerDay, periodAt } from './cycle'

const stretches = [-455,-1220]
export const transmissions = {
  pursuit: 'Dois faróis atrás de você. Não deixe que ele emparelhe.',
  passing: 'Eu conheço essa estrada. Foi aqui que eu morri.',
  escaped: 'Perdi o seu sinal… por enquanto.',
}
type Signal = keyof typeof transmissions

export function createPhantomCar(scene:Scene, assets:SceneResources, ready:(z:number)=>boolean,
  radio:(signal:Signal,pan:number)=>void) {
  const root = new Group()
  root.visible = false
  scene.add(root)
  const paint = new MeshBasicMaterial({transparent:true,depthWrite:false})
  const body = new InstancedMesh(assets.box,paint,16)
  const matrix = new Matrix4(), tint = new Color()
  let parts = 0
  function part(x:number,y:number,z:number,w:number,h:number,d:number,color:number) {
    body.setMatrixAt(parts,matrix.makeScale(w,h,d).setPosition(x,y,z))
    body.setColorAt(parts++,tint.setHex(color))
  }
  // Longo capô, teto rebaixado, vidros escuros e dois rastros de luz.
  part(0,.56,0,1.76,.54,4.48,0x427483)
  part(0,.89,-1.36,1.5,.19,1.72,0x8dc8c7)
  part(0,1.07,.29,1.48,.5,1.98,0x102334)
  part(0,1.35,.29,1.54,.09,2.04,0x82d4dc)
  part(0,.58,-2.25,.85,.36,.05,0xb8ebef)
  part(0,.42,2.25,1.81,.09,.08,0xb8ebef)
  for (const side of [-1,1]) {
    for (const z of [-1.45,1.45]) part(side*.84,.36,z,.22,.66,.71,0x172c42)
    part(side*.67,.72,-2.26,.35,.22,.08,0xfffbd5)
    part(side*.67,.72,2.26,.32,.14,.08,0xff693e)
    part(side*.67,.71,3.19,.075,.045,1.8,0xffad82)
  }
  const pool = new Mesh(assets.ground,assets.pool.clone())
  pool.material.color.setHex(0x65eeff)
  pool.rotation.x = -Math.PI/2
  pool.scale.set(6,10,1)
  pool.position.set(0,.085,-1.4)
  root.add(body,pool)
  let night = -1, seen = 0, count = 0, age = 0, direction = 1, pan = 0
  let phase:Signal = 'pursuit'
  const pos = root.position
  function stop() { root.visible = false }
  return {
    get count() { return count },
    get active() { return root.visible },
    step(dt:number,minute:number,pose:CarPose,speed:number,driving:boolean,reduced:boolean) {
      if (!driving || periodAt(minute)!=='night' || Math.abs(pose.x)>5 || speed<0) return stop()
      const key = Math.floor((minute+240)/minutesPerDay)
      if (key!==night) {
        night = key
        seen = 0
        stop()
      }
      const heading = Math.cos(pose.yaw)
      if (!root.visible) {
        if (speed<6 || Math.abs(heading)<.92) return
        for (let i=0;i<stretches.length;i++) {
          if ((seen & (1<<i)) || Math.abs(pose.z-stretches[i]!)>12) continue
          direction = Math.sign(heading)
          const z = pose.z+direction*5.5
          if (!ready(z)) return
          const side = pose.x>=0 ? -1 : 1
          pan = direction*side*.7
          pos.set(side*2.65,0,z)
          root.rotation.y = direction===1 ? 0 : Math.PI
          root.visible = true
          phase = 'pursuit'
          age = 0
          seen |= 1<<i
          count++
          radio(phase,pan)
          break
        }
        if (!root.visible) return
      }
      if (heading*direction<.8) return stop()
      age += dt
      // A arrancada inicial coloca os faróis ao lado da câmera de perseguição.
      pos.z -= direction * dt * (age<1 ? speed+3 : 12)
      const lead = (pose.z-pos.z)*direction
      if (!ready(pos.z) || age>=9 || lead>=20 || lead<=-17) return stop()
      if (phase==='pursuit' && (lead>=1 || lead<=-10)) {
        phase = lead>=1 ? 'passing' : 'escaped'
        radio(phase,pan)
      }
      const fade = Math.min(1,age*2,9-age,(20-lead)/7,(17+lead)/7)
      paint.opacity = fade*.68
      pool.material.opacity = fade*(.65+(reduced ? 0 : Math.sin(age*3)*.13))
    },
    dispose() {
      root.removeFromParent()
      body.dispose()
      paint.dispose()
      pool.material.dispose()
    },
  }
}
