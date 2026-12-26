import { Color, DynamicDrawUsage, InstancedMesh, MeshBasicMaterial, Object3D } from 'three'
import type { BoxGeometry, Scene } from 'three'
import type { Point } from '../world/training-ground'
import type { Strike } from '../hunts/encounter'

// Register the actual batch before compileAsync traverses both light variants.
export function createStrikeView(scene:Scene, box:BoxGeometry) {
  const material = new MeshBasicMaterial({depthWrite:false})
  const batch = new InstancedMesh(box,material,24)
  const pose = new Object3D(), color = new Color()
  batch.instanceMatrix.setUsage(DynamicDrawUsage)
  batch.setColorAt(0,color)
  batch.instanceColor!.setUsage(DynamicDrawUsage)
  batch.frustumCulled = false
  batch.visible = false
  batch.name = 'combat-sparks'
  scene.add(batch)
  const pool = Array.from({length:3},()=>({age:1,x:0,y:0,z:0,yaw:0,hit:false,tx:0,tz:0,melee:false,scatter:false}))
  let cursor = 0, count = 0
  function spark(x:number,y:number,z:number,a:number,w:number,h:number,d:number,tint:number) {
    pose.position.set(x,y,z)
    pose.rotation.set(0,a,0)
    pose.scale.set(w,h,d)
    pose.updateMatrix()
    batch.setMatrixAt(count,pose.matrix)
    batch.setColorAt(count++,color.setHex(tint))
  }
  return {
    emit(origin:Point,yaw:number,strike:Strike,target?:Point,crouched=false) {
      const slot = pool[cursor++ % pool.length]!
      slot.age = 0
      slot.yaw = yaw
      slot.melee = strike === 'melee'
      slot.scatter = strike === 'scatter'
      slot.y = crouched ? 1.12 : 1.38
      slot.x = origin.x - Math.sin(yaw)*.92 + Math.cos(yaw)*.22
      slot.z = origin.z - Math.cos(yaw)*.92 - Math.sin(yaw)*.22
      slot.hit = !!target
      slot.tx = target?.x ?? 0
      slot.tz = target?.z ?? 0
    },
    update(dt:number,reduced:boolean) {
      count = 0
      for (const s of pool) {
        if (s.age >= .18) continue
        const t = s.age / .18
        s.age += dt
        if (reduced) continue
        if (!s.melee && t < .4) {
          const width = (s.scatter ? .19 : .12)*(1-t)
          spark(s.x,s.y,s.z,s.yaw,width,width,.38,0xffb44c)
          spark(s.x,s.y,s.z,s.yaw,width*.6,width*1.7,.16,0xfff3bb)
        }
        if (s.hit) for (let i=0;i<6;i++) {
          const a = i*Math.PI/3 + s.yaw, r = .15 + t*.52
          spark(s.tx+Math.sin(a)*r,1.14+t*(i%3-.65)-t*t*.3,s.tz+Math.cos(a)*r,
            a,.038*(1-t),.044*(1-t),.17*(1-t),s.melee ? 0xffd696 : 0x98efde)
        }
      }
      batch.visible = count > 0
      batch.count = count
      if (count) { batch.instanceMatrix.needsUpdate = true; batch.instanceColor!.needsUpdate = true }
    },
    dispose() { batch.removeFromParent(); batch.dispose(); material.dispose() },
  }
}
