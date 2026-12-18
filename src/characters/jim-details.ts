import { DoubleSide, Float32BufferAttribute, Mesh, MeshLambertMaterial, Vector3 } from 'three'
import type { SkinnedMesh } from 'three'
import { Panels } from '../vehicles/coachwork'

// The source has wrist bones but no finger joints. A relative corrective shape
// rolls the fingertips into the palm and keeps the original mesh at weight zero.
export function handGrip(mesh:SkinnedMesh) {
  const geo=mesh.geometry,p=geo.attributes.position!
  const delta=new Float32Array(3*p.count)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),d=Math.abs(x)-.765
    if(d<=0 || p.getZ(i)>-.008)continue
    const t=Math.min(3.05,d/.04)
    const radius=.04+p.getY(i)-1.422
    delta[3*i]=Math.sign(x)*(radius*Math.sin(t)-d)
    delta[3*i+1]=radius*(Math.cos(t)-1)
  }
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=[new Float32BufferAttribute(delta,3)]
  mesh.updateMorphTargets()
  return (value:number)=>{mesh.morphTargetInfluences![0]=value}
}

// Sample the sole at toe, arch and heel rather than skinning all 7521 vertices.
export function soleHeight(mesh:SkinnedMesh) {
  const p=mesh.geometry.attributes.position!
  const points=new Map<number,number>()
  for(let i=0;i<p.count;i++){
    if(p.getY(i)>.04)continue
    const key=(p.getX(i)>0?100:0)+Math.floor(p.getZ(i)*20)
    const last=points.get(key)
    if(last===undefined||p.getY(i)<p.getY(last))points.set(key,i)
  }
  const vertex=new Vector3()
  return ()=>{
    let lowest=Infinity
    for(const i of points.values())lowest=Math.min(lowest,mesh.getVertexPosition(i,vertex).y)
    return Number.isFinite(lowest)?lowest:0
  }
}

// Keep both equipped silhouettes anchored at the same grip.
export function createJimWeapon(){
  function build(long:boolean){
    const p=new Panels(),steel=0x303943,nickel=0x8e9da5,wood=0x70462f,light=0x76d9e3
    p.bar(0,-.02,0,.052,.128,.06,steel)
    p.bar(0,.057,.046,.069,.075,.188,steel)
    p.bar(0,.087,.04,.055,.025,.173,nickel)
    p.bar(0,.006,.064,.032,.013,.075,steel)
    p.bar(0,.023,.094,.032,.04,.011,steel)
    p.bar(0,.11,-.019,.028,.023,.024,light)
    for(const s of [-1,1]){
      p.bar(.029*s,-.024,0,.012,.092,.044,wood)
      p.bar(.036*s,.064,.061,.009,.014,.083,light)
      for(let i=0;i<4;i++)p.bar(s*.036,.059,-.026+i*.01,.008,.034,.005,nickel)
    }
    if(long){
      p.bar(0,.032,-.17,.077,.1,.288,wood)
      p.bar(0,.029,-.318,.083,.116,.028,steel)
      p.bar(0,.072,.31,.052,.048,.425,steel)
      p.bar(0,.027,.288,.042,.04,.34,nickel)
      p.bar(0,.018,.215,.08,.064,.16,wood)
      p.bar(0,.075,.511,.062,.06,.029,nickel)
      p.bar(0,.112,.49,.013,.03,.021,light)
    }else p.bar(0,.068,.151,.042,.043,.03,nickel)
    return p.build()
  }
  const pulse=build(false),scatter=build(true)
  const material=new MeshLambertMaterial({vertexColors:true,side:DoubleSide})
  const gun=new Mesh(pulse,material)
  return {gun,equip(long:boolean){gun.geometry=long?scatter:pulse},
    dispose(){pulse.dispose();scatter.dispose();material.dispose()}}
}
