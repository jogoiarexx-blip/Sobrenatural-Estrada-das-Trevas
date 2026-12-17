import { Color, InstancedMesh, MeshBasicMaterial, Object3D } from 'three'
import type { Scene, BoxGeometry } from 'three'
import type { Pursuit } from './pursuit'
import { controls } from './depths'
import { amber, blue } from './fixtures'
import { interiorOffsetX } from '../world/blackwood/interior-view'

// Move individual limb segments in a shared batch. The eyes and relay lamps remain readable in the dark.
export function createStalkerView(scene:Scene, box:BoxGeometry, foes:Pursuit[]) {
  const material=new MeshBasicMaterial()
  const batch=new InstancedMesh(box,material,88)
  batch.frustumCulled=false
  batch.position.x=interiorOffsetX
  const part=new Object3D(), tint=new Color()
  scene.add(batch)
  let yaw=0, cos=1, sin=0, px=0, pz=0
  function add(x:number,y:number,z:number,w:number,h:number,d:number,color:number,angle=0,tilt=0) {
    part.position.set(px+x*cos+z*sin,y,pz+z*cos-x*sin)
    part.rotation.set(angle,yaw,tilt,'YXZ')
    part.scale.set(w,h,d)
    part.updateMatrix()
    batch.setMatrixAt(batch.count,part.matrix)
    batch.setColorAt(batch.count++,tint.setHex(color))
  }
  function body(foe:Pursuit,reduced:boolean) {
    const blind=foe.kind==='cego'
    const striking=foe.state==='warning'
    const held=foe.state==='held'
    const skin=held?0x807767:blind?0x58463f:0x262330
    const bone=held?0xffdd89:blind?0xb59b83:0x7a7791
    const glow=striking?0xff4b31:blind?blue:amber
    const cycle=reduced?0:foe.stride
    const walk=Math.sin(cycle)
    const lean=held?-.38:striking?.46:.2
    const hip=(blind?.79:.99)+.04*Math.sin(2*cycle)
    const shoulder=hip+(blind?.42:.59)
    yaw=foe.yaw
    px=foe.point.x
    pz=foe.point.z
    cos=Math.cos(yaw)
    sin=Math.sin(yaw)
    add(0,hip,0,.33,.21,.24,skin)
    add(0,(hip+shoulder)/2,lean*.4,.32,shoulder-hip+.14,.22,skin,lean)
    add(0,shoulder,lean*.7,.58,.22,.31,skin,lean)
    for (let i=0;i<4;i++) add(0,shoulder-.08*i,lean*.6+.15,.45-.034*i,.034,.06,bone,.1)
    add(0,shoulder+.18,lean*.88,.18,.32,.2,bone,lean)
    const head=shoulder+.31
    add(0,head,lean+.07,.31,.37,.31,skin,lean*.7)
    add(0,head-.1,lean+.23,.21,.045,.045,glow)
    if (blind) add(0,head+.03,lean+.22,.34,.115,.08,bone)
    for(const side of [-1,1]) {
      const swing=side*walk
      const leg=hip*.46
      const knee=.15+.16*swing
      add(side*.136,hip-leg*.46,knee*.5,.15,leg+.07,.155,skin,-knee)
      add(side*.15,leg*.65,.065+.18*swing,.115,leg+.12,.13,skin,.24)
      add(side*.15,.114+.059*Math.max(0,swing),.136+.2*swing,.16,.12,.32,bone)
      const reach=striking?.72:held?-.21:.23-.32*swing
      add(side*.34,shoulder-.21,lean*.69+reach*.4,.118,.6,.14,skin,-reach,side*.24)
      add(side*.42,shoulder-.62,lean*.7+reach,.095,.57,.115,bone,-reach)
      for (const finger of [-1,0,1]) add(side*.42+finger*.047,shoulder-.977,lean*.71+reach*1.34,.028,.23,.03,skin,-reach,finger*.09)
      if (!blind) {
        add(side*.085,head+.035,lean+.232,.081,.039,.041,glow,0,side*.28)
        add(side*.18,head+.239,lean,.056,.34,.067,bone,-.31,-side*.35)
      } else add(side*.21,head+.095,lean,.118,.34,.14,bone,-.28,-side*.31)
    }
  }
  // Keep static poses and relay lamps on the GPU while the crew explores the foyer.
  let lastCode=-1,lastReduced=false
  const poses=foes.map(()=>({x:0,z:0,yaw:0,stride:0,state:''}))
  function changed(foe:Pursuit,index:number) {
    const pose=poses[index]!
    return pose.x!==foe.point.x || pose.z!==foe.point.z || pose.yaw!==foe.yaw ||
      pose.stride!==foe.stride || pose.state!==foe.state
  }
  function draw(foe:Pursuit,index:number) {
    const pose=poses[index]!
    pose.x=foe.point.x
    pose.z=foe.point.z
    pose.yaw=foe.yaw
    pose.stride=foe.stride
    pose.state=foe.state
    if (foe.state!=='faded') body(foe,lastReduced)
  }
  return {
    render(code:number,reduced:boolean) {
      if (code===lastCode && (code===7 || (lastReduced===reduced && !foes.some(changed)))) return
      lastCode=code
      lastReduced=reduced
      batch.count=0
      px=pz=yaw=sin=0
      cos=1
      for(const c of controls) {
        const done=!!(code&c.bit)
        const x=c.x-Math.sign(c.x)*.307
        add(x,1.62,c.z-(c.bit===4?.39:0),c.bit===4?.48:.077,.117,c.bit===4?.11:.61,
          done?0x67ff9e:c.bit===2?blue:amber)
      }
      if(code!==7) foes.forEach(draw)
      batch.instanceMatrix.needsUpdate=true
      batch.instanceColor!.needsUpdate=true
    },
    dispose(){batch.removeFromParent();batch.dispose();material.dispose()},
  }
}
