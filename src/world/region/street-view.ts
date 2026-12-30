import { locals } from './square'
import { Sphere,Color, DynamicDrawUsage, InstancedMesh, MeshLambertMaterial, Matrix4 } from 'three'
import type { Frustum,Scene } from 'three'
import type { SceneResources } from '../scene-resources'
import { surface } from '../surface-atlas'
import { staff } from './roster'
import { createStreetLife, parked } from './street-life'

import type { StreetBody } from './street-life'

const cabins = {
  sedan: {offset:-.18, depth:2.38, height:.49},
  wagon: {offset:-.46, depth:3.02, height:.64},
  coupe: {offset:-.24, depth:1.96, height:.39},
}
const outfits = [
  {hair:0x392823, pants:0x30374b, accent:0xd29a55},
  {hair:0x956241, pants:0x44372d, accent:0x386577},
  {hair:0x221d1b, pants:0x253638, accent:0xb25340},
  {hair:0x99928a, pants:0x494755, accent:0x61806e},
]
const sides = [-1, 1]
export function createStreetView(scene: Scene, resources: SceneResources, ready: (z: number) => boolean) {
  const life = createStreetLife()
  const paint = surface(new MeshLambertMaterial(), resources.surfaces, 'paint')
  const batch = new InstancedMesh(resources.box, paint, (parked.length + life.traffic.length) * 16 + life.residents.length * 16)
  batch.instanceMatrix.setUsage(DynamicDrawUsage)
  batch.frustumCulled = false
  // Allocate colours before warm-up so the very first visible car uses
  // the same shader variant. Remember each slot across culling and LOD changes.
  const shades = new Int32Array(batch.count).fill(-1)
  batch.setColorAt(0,new Color())
  batch.instanceColor!.setUsage(DynamicDrawUsage)
  let firstMatrix = Infinity, lastMatrix = -1, firstColor = Infinity, lastColor = -1
  batch.count = 0
  const part = new Matrix4()
  const tint = new Color()
  scene.add(batch)
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, tilt = 0) {
    // Street parts only rotate around Z. Compose directly into the shared
    // matrix and compare only the eight components that can change.
    const c = tilt ? Math.cos(tilt) : 1, s = tilt ? Math.sin(tilt) : 0
    const index = batch.count++
    const data = batch.instanceMatrix.array, offset = index * 16
    if (data[offset+12] !== Math.fround(x) || data[offset+14] !== Math.fround(z) ||
        data[offset+13] !== Math.fround(y) || data[offset+10] !== Math.fround(d) ||
        data[offset] !== Math.fround(c*w) || data[offset+1] !== Math.fround(s*w) ||
        data[offset+4] !== Math.fround(-s*h) || data[offset+5] !== Math.fround(c*h)) {
      part.set(c*w,-s*h,0,x, s*w,c*h,0,y, 0,0,d,z, 0,0,0,1)
      batch.setMatrixAt(index,part)
      firstMatrix = Math.min(firstMatrix,index)
      lastMatrix = index
    }
    if (shades[index] !== color) {
      shades[index] = color
      batch.setColorAt(index,tint.setHex(color))
      firstColor = Math.min(firstColor,index)
      lastColor = index
    }
  }
  function upload(attribute: typeof batch.instanceMatrix, first:number, last:number) {
    if (last < 0) return
    // A hidden batch may still have a pending upload from an earlier frame.
    const pending = attribute.updateRanges[0]
    const start = Math.min(first*attribute.itemSize, pending?.start ?? Infinity)
    const end = Math.max((last+1)*attribute.itemSize, pending ? pending.start+pending.count : 0)
    attribute.clearUpdateRanges()
    attribute.addUpdateRange(start,end-start)
    attribute.needsUpdate = true
  }
  function vehicle(body: StreetBody, x: number, z: number, color: number, parkedCar: boolean, close: boolean, braking = false) {
    function panel(a: number, y: number, b: number, w: number, h: number, d: number, shade: number) {
      if (parkedCar) box(x+b,y,z-a,d,h,w,shade)
      else box(x+a,y,z+b,w,h,d,shade)
    }
    panel(0,.62,0,1.82,.66,4.2,color)
    const {height,depth,offset} = cabins[body]
    panel(0,.915+height/2,offset,1.6,height,depth,0x253342)
    panel(0,.95+height,offset,1.63,.1,depth-.26,color)
    for (const side of sides) {
      panel(0,.32,side*1.36,1.89,.57,.57,0x191a1f)
      panel(side*.61,.74,2.11,.42,.19,.04,parkedCar ? 0xa6a59a : 0xfff1be)
      if (!close) continue
      panel(side*.62,.74,-2.11,.46,.18,.04,braking ? 0xff3927 : 0x76221f)
      panel(side*.81,.915+height/2,offset,.04,height,body === 'wagon' ? .2 : .12,color)
      for (const axle of sides) panel(side*.95,.32,axle*1.36,.04,.31,.31,0x928d82)
    }
    if (close) panel(0,.49,2.12,1.84,.13,.08,0x878682)
  }
  const bounds=new Sphere()
  const counts = { residents: 0, traffic: 0, parked: 0, alarmed: 0 }
  const detailed = new WeakSet<object>()
  return { ...life, counts,
    draw(x: number, z: number, inside: boolean, frustum:Frustum) {
      function seen(px:number,pz:number,radius:number) {
        bounds.center.set(px,1,pz)
        bounds.radius=radius
        return frustum.intersectsSphere(bounds)
      }
      batch.count = counts.residents = counts.traffic = counts.parked = counts.alarmed = 0
      batch.visible = false
      if (inside) return
      firstMatrix = firstColor = Infinity
      lastMatrix = lastColor = -1
      for (const p of parked) {
        const distance = Math.hypot(x-p.x,z-p.z)
        if (distance > 82 || !ready(p.z)) continue
        if(seen(p.x,p.z,2.6)) vehicle(p.body,p.x,p.z,p.color,true,distance < 36)
        counts.parked++
      }
      for (const c of life.traffic) {
        if (!c.visible) continue
        if(seen(c.x,c.z,2.6)) vehicle(c.body,c.x,c.z,c.color,false,Math.abs(c.z-z) < 36,c.braking)
        counts.traffic++
      }
      for (const p of life.residents) {
        if (!p.visible) continue
        counts.residents++
        if (p.fear>0) counts.alarmed++
        if(!seen(p.x,p.z,1.36)) continue
        const near = Math.hypot(x-p.x,z-p.z) < (detailed.has(p) ? 36 : 30)
        if(near) detailed.add(p)
        else detailed.delete(p)
        const worker = p.local ? locals[p.local] : p.worker && staff[p.worker]
        const skin = worker?.skin ?? (p.late ? 0xab7251 : 0xe2ae86)
        const outfit = outfits[p.style]
        const afraid=p.fear>0
        const crouch=afraid && Math.abs(p.stride)<.001 ? -.18 : 0
        const bob = Math.abs(p.stride)*(afraid ? .05 : .025)+crouch
        box(p.x,1.1+bob,p.z,.33,.66,.48,p.color)
        box(p.x,1.59+bob,p.z,.27,.31,.27,skin)
        if (near) {
          box(p.x-.04*p.direction,1.74+bob,p.z,.31,.15,.3,worker?.hair ?? outfit?.hair ?? 0x342525)
          if (outfit) {
            const facing = p.direction
            if (p.umbrella) {
              // Two overlapping slopes, a ferrule and shaft. Retain the 16-slot budget.
              const cx = p.x+.08*facing
              box(p.x+.28*facing,1.54+bob,p.z+.3,.028,1.02,.028,0x47474c)
              for (const side of sides) box(cx+side*.27,2.025+bob,p.z,.59,.065,1.02,outfit.accent,-side*.29)
              box(cx,2.14+bob,p.z,.06,.09,.06,0x29252b)
            } else if (p.style === 0) {
              box(p.x-.22*facing,1.14+bob,p.z,.17,.48,.4,outfit.accent)
              box(p.x-.31*facing,1.04+bob,p.z,.06,.2,.3,0x65442d)
            } else if (p.style === 1) {
              box(p.x,1.82+bob,p.z,.32,.12,.33,outfit.accent)
              box(p.x+.19*facing,1.78+bob,p.z,.18,.035,.31,outfit.accent)
            } else if (p.style === 2) {
              box(p.x,1.42+bob,p.z,.38,.14,.48,outfit.accent)
              box(p.x+.18*facing,1.23+bob,p.z-.08,.055,.32,.13,outfit.accent)
            } else {
              box(p.x,1.28+bob,p.z,.35,.07,.49,outfit.accent)
            }
          }
          if (worker) {
            box(p.x+.168*p.direction,1.26+bob,p.z,.031,.09,.13,worker.trim)
            const miner = p.worker === 'nara' || p.worker === 'ivo' || p.local === 'lara' || p.local === 'davi'
            box(p.x,1.83+bob,p.z,.34,.094,.34,miner ? worker.trim : worker.tint)
            if (miner) {
              box(p.x+.17*p.direction,1.82+bob,p.z,.06,.09,.095,0xffefbf)
              box(p.x,1.07+bob,p.z,.34,.063,.49,worker.trim)
            }
            box(p.x+.127*p.direction,1.78+bob,p.z,.24,.04,.34,worker.trim)
          }
        }
        for (const s of sides) {
          const swing = s * p.stride * p.direction
          box(p.x+.15*swing,.46,p.z+s*.125,.19,.8,.2,outfit?.pants ?? 0x30374b,-.4*swing)
          // Keep a recognizable silhouette at medium range without detailed hands/boots.
          if (!near) {
            box(p.x,1.06+bob,p.z+s*.3,.15,.55,.14,p.color,afraid ? .7*p.escape : 0)
            continue
          }
          box(p.x+.3*swing+.05*p.direction,.13,p.z+s*.125,.3,.15,.21,0x221c19)
          if (p.umbrella && s === 1) {
            box(p.x+.12*p.direction,1.23+bob,p.z+.3,.15,.43,.14,p.color,.69*p.direction)
            box(p.x+.28*p.direction,1.08+bob,p.z+.3,.13,.14,.13,skin)
            continue
          }
          box(p.x-.12*swing,1.06+bob,p.z+s*.3,.16,.61,.14,p.color,afraid ? .75*p.escape+.55*swing : .42*swing)
          box(p.x-.25*swing,.73+bob,p.z+s*.3,.14,.15,.13,skin)
        }
      }
      if (batch.count) {
        batch.visible = true
        upload(batch.instanceMatrix,firstMatrix,lastMatrix)
        upload(batch.instanceColor!,firstColor,lastColor)
      }
    },
    dispose() { scene.remove(batch); batch.dispose(); paint.dispose() },
  }
}
