import { clearPath, moveOnGround } from '../world/training-ground'
import type { Point, GroundLayout } from '../world/training-ground'
import { gate } from './depths'

export type Beam = { on:boolean; yaw:number; pitch:number }
export type Quarry = { position:Point; speed:number; quiet:boolean }
export type Stalker = 'sombra' | 'cego'

// Match the spot's shoulder offset, pitch and cone angle, including the vertical component.
export function inBeam(p:Point, beam:Beam, target:Point, ground:GroundLayout) {
  if (!beam.on) return false
  const s=Math.sin(beam.yaw), c=Math.cos(beam.yaw)
  const origin={x:p.x+c*.24,z:p.z-s*.24}
  const dx=target.x-origin.x,dz=target.z-origin.z,dy=-.51
  const reach=8*Math.cos(beam.pitch), lift=8*Math.sin(beam.pitch)-.69
  const ax=-s*reach-c*.24, az=-c*reach+s*.24
  const range=Math.hypot(dx,dy,dz)
  return range<=12 && (ax*dx+az*dz+lift*dy) >= Math.cos(.43)*range*Math.hypot(ax,az,lift)
    && clearPath(origin,target,ground)
}

export class Pursuit {
  readonly point:Point
  readonly side:number
  state:'waiting'|'chasing'|'held'|'faded'|'warning'='waiting'
  exposure=0
  private cooldown=0
  private warning=0
  private memory=0
  private lastX=0
  private lastZ=0
  yaw=0
  stride=0
  constructor(readonly kind:Stalker) {
    this.side=kind==='sombra'?-1:1
    this.point={x:this.side*2.85,z:kind==='sombra'?-22:-26}
  }
  // Each creature is tethered to its own rail. The crosscuts serve as refuges.
  step(dt:number, hunter:Quarry, beam:Beam, ground:GroundLayout, code:number) {
    const p=hunter.position, a=this.point
    const dx=p.x-a.x, dz=p.z-a.z
    const range=Math.hypot(dx,dz)
    if (code===7) { this.state='faded'; return 0 }
    if (this.cooldown>0) {
      this.cooldown-=dt
      if (this.cooldown<=0) {
        a.x=this.side*2.85
        a.z=p.z < -23 ? -15 : -31
        this.state='waiting'
      }
      return 0
    }
    const inLane=p.z<gate-.35 && p.z>=-33 && p.x*this.side>1.05
    const sees=inLane && range<=16 && clearPath(a,p,ground)
    const blind=this.kind==='cego'
    if (!blind && sees && inBeam(p,beam,a,ground)) {
      this.state='held'
      this.exposure+=dt
      this.warning=0
      if (this.exposure>=.85) this.vanish(7)
      return 0
    }
    this.exposure=0
    if (blind) {
      if (sees && !hunter.quiet && hunter.speed>.2 && range<=(hunter.speed>4?16:6)) {
        this.lastX=p.x
        this.lastZ=p.z
        this.memory=2
      } else this.memory=Math.max(0,this.memory-dt)
    }
    if (!sees || (blind && !this.memory)) {
      this.warning=0
      this.state='waiting'
      return 0
    }
    this.yaw=blind?Math.atan2(this.lastX-a.x,this.lastZ-a.z):Math.atan2(dx,dz)
    if (range<1.2) {
      this.state='warning'
      this.warning+=dt
      if (this.warning>=.63) {
        this.vanish(4)
        return blind?14:10
      }
      return 0
    }
    this.warning=0
    this.state='chasing'
    const tx=Math.max(1.62,Math.min(3.52,(blind?this.lastX:p.x)*this.side))*this.side-a.x
    const tz=Math.max(-32,Math.min(-10.6,blind?this.lastZ:p.z))-a.z
    const step=Math.min(1,dt*(blind?5.25:3.1)/Math.max(.001,Math.hypot(tx,tz)))
    moveOnGround(a,{x:tx*step,z:tz*step},.35,undefined,ground)
    this.stride+=step*Math.hypot(tx,tz)*3
    return 0
  }
  private vanish(seconds:number) {
    this.state='faded'
    this.cooldown=seconds
    this.warning=this.memory=this.exposure=0
  }
}
