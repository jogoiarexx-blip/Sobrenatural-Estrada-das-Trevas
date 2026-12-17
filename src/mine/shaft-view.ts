import { Color, InstancedMesh, MeshBasicMaterial, Object3D } from 'three'
import type { BoxGeometry, Scene, Texture } from 'three'
import { fixtureMesh } from '../world/blackwood/fixture-geometry'
import { interiorOffsetX } from '../world/blackwood/interior-view'
import type { Piece } from '../world/blackwood/room-fixtures'
import { chains, drained, freed, impactRadius, landing, lift, miners } from './shaft'
import type { Stage, Undertow } from './shaft'

const brass=0xf6ad44, iron=0x46525e, dark=0x17232d, foam=0x95e7e6
function shell() {
  const pieces:Piece[]=[]
  function put(x:number,y:number,z:number,w:number,h:number,d:number,tint:number) {
    pieces.push({x,y,z,w,h,d,tint})
  }
  put(0,-.1,-62,15,.2,31,0x35454a)
  put(0,6,-62,15,.2,31,dark)
  for (const z of [-46.9,-77]) put(0,3,z,15,6,.22,iron)
  for(const side of [-1,1]) {
    put(7.4*side,3,-62,.4,6,31,0x34414b)
    put(5.73*side,.016,-64,2.96,.032,20,0x9b7852)
    for(let i=0;i<30;i++) put(5.73*side,.035,-54.4-.66*i,2.96,.014,.046,dark)
    for (const x of [4.35,6.95]) put(x*side,.046,-64,.106,.055,20,brass)
    for (let i=0;i<4;i++) put(7.04*side,1.6+i*.34,-62,.25,.23,30,i===1?0xb66031:iron)
    for(let i=0;i<8;i++) {
      const z=-48.5-3.8*i
      put(7.1*side,2.95,z,.28,5.9,.32,0x613d2e)
      put(6.95*side,.43,z,.48,.86,.56,iron)
      put(6.95*side,4.6,z,.66,.95,.71,iron)
      put(5.8*side,5.24,z,2.99,.46,.42,0x915934)
      put(5.42*side,4.91,z,.96,.28,.72,dark)
      if(side===1) put(0,5.61,z,14.5,.44,.43,0x755038)
    }
    put(side*4.3,2,-76.6,3.45,4,.66,dark)
    for (let i=-3;i<=3;i++) put(side*4.3+i*.45,2,-76.15,.13,4,.17,iron)
    for(let i=0;i<5;i++) put(side*4.3,.29+i*.76,-76,3.72,.19,.16,0x776252)
  }
  put(0,.02,-51,4.3,.04,3.8,iron)
  for (let i=-6;i<=6;i++) put(i*.29,.056,-51,.125,.022,3.75,dark)
  for (let i=-3;i<=3;i++) put(i*.44,.03,-54.7,.28,.06,.34,brass)
  return pieces
}

function batch(scene:Scene,box:BoxGeometry,capacity:number) {
  const mesh=new InstancedMesh(box,new MeshBasicMaterial(),capacity)
  mesh.position.x=interiorOffsetX
  mesh.frustumCulled=false
  mesh.count=0
  const part=new Object3D(),color=new Color()
  scene.add(mesh)
  function put(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,roll=0,yaw=0,pitch=0) {
    part.position.set(x,y,z)
    part.rotation.set(pitch,yaw,roll,'YXZ')
    part.scale.set(w,h,d)
    part.updateMatrix()
    mesh.setMatrixAt(mesh.count,part.matrix)
    mesh.setColorAt(mesh.count++,color.setHex(tint))
  }
  function finish() {
    mesh.instanceMatrix.needsUpdate=true
    mesh.instanceColor!.needsUpdate=true
  }
  return {mesh,put,finish,dispose(){mesh.removeFromParent();mesh.dispose();mesh.material.dispose()}}
}

function cage(put:ReturnType<typeof batch>['put'],down:boolean) {
  const z=down?landing.z:lift.z
  const back=down?-47.12:-38.87
  put(0,.042,z,3.6,.06,2.44,iron)
  put(0,3.1,z,3.72,.19,2.6,dark)
  for(const side of [-1,1]) {
    put(side*1.73,1.57,back,.15,3.1,.16,brass)
    put(side*1.62,4.6,z,.063,3,.063,iron)
    put(side*1.76,2.75,z,.12,.19,2.55,iron)
  }
  for(let i=-4;i<=4;i++) put(i*.36,.087,z,.19,.028,2.33,i%2?dark:brass)
  put(0,2.83,z+(down?-1:1)*1.22,2,.093,.12,0x67ffd4)
  put(1.52,1.6,back,.48,.9,.13,dark)
  put(1.52,1.79,back+(down?-.1:.1),.42,.18,.1,0x67ffd4)
}

export function createLift(scene:Scene,box:BoxGeometry) {
  const b=batch(scene,box,24)
  cage(b.put,false)
  b.finish()
  return b
}

export function createShaftView(scene:Scene,box:BoxGeometry,atlas?:Texture) {
  const room=fixtureMesh(box,shell(),atlas,-62)
  room.position.x=interiorOffsetX
  scene.add(room)
  const b=batch(scene,box,268),put=b.put
  const water=batch(scene,box,1)
  water.mesh.material.transparent=true
  water.mesh.material.opacity=.76
  water.mesh.material.depthWrite=false
  water.put(0,.28,-66,8.5,.035,22,0x1b7785)
  water.finish()
  function ring(x:number,z:number,r:number,y:number,tint:number) {
    for (let i=0;i<24;i++) {
      const a=i*Math.PI/12
      put(x+Math.sin(a)*r,y,z+Math.cos(a)*r,r*.28,.045,.092,tint,0,a)
    }
  }
  function worker(index:number,t:number,travel:number) {
    const m=miners[index]!,side=Math.sign(m.x)
    const x=m.x-side*Math.max(0,travel-8)*1.12
    const z=m.z+Math.min(8,travel)
    const moving=travel>0&&travel<12.2
    const swing=moving?Math.sin(t*10)*.52:0
    const coat=index?0xca622e:0x40a899
    put(x,.98,z,.49,.65,.33,coat)
    put(x,1.09,z,.51,.085,.36,0xffdc88)
    put(x,1.48,z,.32,.36,.3,0xb78863)
    put(x,1.69,z,.41,.18,.4,brass)
    put(x,1.64,z+.19,.47,.05,.16,brass)
    put(x,1.73,z+.24,.115,.1,.061,0xfff8ce)
    for(const d of [-1,1]) {
      put(x+.12*d,.39,z+.17*swing*d,.195,.69,.22,0x263740,0,0,d*swing)
      put(x+.12*d,.104,z+.05+.35*swing*d,.2,.15,.3,dark)
      const wave=travel===0&&d===side
      put(x+d*(wave?.42:.32),wave?1.48:1,z,.146,.72,.18,coat,d*(wave?-.48+.27*Math.sin(t*4):.13),0,-d*swing)
    }
    if(!travel) put(x,2.25+.08*Math.sin(3*t),z,.25,.25,.25,brass,Math.PI/4)
  }
  function monster(t:number,boss:Undertow,sink:number) {
    const hit=boss.attack,reach=hit?1-hit.remaining/hit.duration:0
    const x=hit?hit.target.x*.34*reach:0
    const y=2.25+.11*Math.sin(t*2)+reach*.56-sink,z=-74.1+reach*.75
    const skin=0x305363, shell=0x152835, glow=hit?0xff643c:foam
    put(x,y-1.2,z,1.36,2.65,1.11,shell)
    put(x,y,z,2.19,1.25,1.14,skin)
    put(x,y+.94,z+.25,1.02,.98,.91,shell)
    put(x,y+.66,z+.78,.72,.21,.19,glow)
    for(let i=0;i<5;i++) put(x,y+.29-i*.26,z+.61,1.81-.19*i,.106,.14,iron)
    for(const side of [-1,1]) {
      put(x+side*.26,y+1.05,z+.73,.24,.115,.16,glow,.24*side)
      put(x+side*.56,y+1.36,z+.16,.21,1.07,.21,0x879d8e,-.48*side)
      put(x+side*1.22,y+.41,z,.65,.68,.94,shell)
      const raise=reach*1.9
      put(x+side*1.53,y-.14+raise*.44,z+.06,.48,1.5,.66,skin,side*(.42+raise))
      put(x+side*1.88,y-.91+raise,z+.44,.51,1.16,.51,shell,.15*side,0,-.54)
      for(const d of [-1,0,1]) put(x+side*1.88+.16*d,y-1.53+raise,z+.78,.085,.54,.13,foam,.18*d)
      for(let i=0;i<9;i++) put(x+side*(.83+i*.161),.35-sink+.13*i+.22*Math.sin(t*2+i*.56),z+1.52+.14*i,.27,.42,.31,skin,-side*.43)
    }
  }
  return {
    render(s:Stage|undefined,boss:Undertow,time:number,travel:number[],reduced:boolean) {
      const t=reduced?0:time, dry=drained(s)
      b.mesh.count=0
      cage(put,true)
      for(const d of [-1,1]) for(let i=0;i<8;i++)
        put(5.42*d,4.74,-48.5-3.8*i,.82,.06,.57,i%2?0xffb967:foam)
      const draining=dry&&!reduced&&boss.recovery>0
      water.mesh.visible=!dry||draining
      water.mesh.position.y=dry?-.29*(1-boss.recovery/1.1):.018*Math.sin(2*t)
      if (!dry||draining) monster(t,boss,dry?5*(1-boss.recovery/1.1):0)
      for(const c of chains) {
        put(c.x,.31,c.z,1.02,.62,.94,dark)
        put(c.x,.65,c.z,.91,.084,.85,dry||s===c.id?0x6eb485:c.id==='west'?brass:0x469eff)
      }
      if (!dry) {
        for(let i=0;i<28;i++) put(3.93*Math.sin(i*17),.312+.019*Math.sin(2*t),-55.6-(i*7.31)%20+.19*Math.sin(i+t),
          .38+.21*Math.sin(i+.9*t),.01,.054,i%4?0x478d98:0x86c6c3)
        for(const c of chains) if(s!==c.id) {
          const color=c.id==='west'?brass:0x469eff
          for(let k=0;k<12;k++) put(c.x,.87+k*.4,c.z,k%2?.11:.32,.39,k%2?.32:.11,k%3?iron:color)
          ring(c.x,c.z,1.48,.34,color)
        }
      }
      if (s!=='safe') for(let i=0;i<2;i++) worker(i,t,freed(s,miners[i]!.id)?(travel[i]??12.2):0)
      if (boss.splash && boss.recovery>0 && !reduced) {
        const wave=1-boss.recovery/1.1
        ring(boss.splash.x,boss.splash.z,impactRadius*(.4+wave),.36+Math.sin(wave*Math.PI)*.37,foam)
      }
      if (boss.attack) {
        const {target,remaining,duration}=boss.attack
        ring(target.x,target.z,impactRadius,.38,0xff5037)
        ring(target.x,target.z,impactRadius*remaining/duration,.39,0xffb36e)
        put(target.x,.38,target.z,impactRadius*1.25,.04,.123,0xff5037,0,.78)
        put(target.x,.38,target.z,impactRadius*1.25,.04,.123,0xff5037,0,-.78)
      }
      b.finish()
    },
    dispose(){room.removeFromParent();room.geometry.dispose();room.material.dispose();water.dispose();b.dispose()},
  }
}
