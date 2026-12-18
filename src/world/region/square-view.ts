import {Color,InstancedMesh,MeshBasicMaterial,Object3D} from 'three'
import type {BoxGeometry,Scene} from 'three'
import { arcade,counters,squareSites } from './square'

type Box={at:readonly [number,number,number];scale:readonly [number,number,number];color?:number;flat?:boolean}

// The square is flush with the footpath. Render the grout first so the
// continuous slab underneath uses the same depth test and repeating grain.
export function squareFloor(center:number) {
  const z=arcade.bounds.maxZ+7-center
  const parts:Box[]=[]
  for(let i=-3;i<=3;i++) parts.push({at:[-19+i*2,.08,z],scale:[.048,14,1],flat:true,color:0x786659})
  for(let i=-5;i<=5;i+=2) parts.push({at:[-19,.08,z+i],scale:[17,.045,1],flat:true,color:0x786659})
  parts.push({at:[-19,.076,z],scale:[17,14,1],flat:true,color:0xf9e6cc})
  return parts
}

// Sector-local geometry. Reuse the trim, wall, lamp and window batches.
export function furnishSquare(center:number,body:Box[],trim:Box[],glass:Box[],lights:Box[],pools:Box[]) {
  const front=arcade.bounds.maxZ-center
  function add(batch:Box[],x:number,y:number,z:number,w:number,h:number,d:number,color:number) {
    batch.push({at:[x,y,z],scale:[w,h,d],color})
  }
  const gold=0xffca74,cream=0xf6dfb1,steel=0x36444d,wood=0x825037
  for(const key of counters) {
    const x=squareSites[key].x
    const cafe=key==='cafe',paint=cafe?0xb4472f:0x237379
    add(body,x,1.42,front+.13,6.62,2.75,.26,paint)
    add(glass,x,1.76,front+.285,5.74,1.54,.07,cafe?0xffdb8e:0x8ce5f4)
    add(body,x,.53,front+.54,5.65,1.02,1.02,wood)
    add(trim,x,1.04,front+.57,5.78,.14,1.13,cream)
    for(let i=-2;i<=2;i++) {
      add(trim,x+i*1.09,.55,front+1.065,1.02,.68,.06,paint)
      add(trim,x+i*1.09,1.81,front+.37,.06,1.46,.07,steel)
    }
    for (let i=-4;i<=4;i++) {
      add(trim,x+i*.736,2.74,front+.83,.735,.15,1.72,i%2?cream:paint)
      add(trim,x+i*.736,2.59,front+1.65,.735,.26,.08,i%2?cream:paint)
    }
    for(const d of [-1,1]) {
      add(trim,x+d*3.08,1.48,front+.23,.25,2.74,.36,steel)
      add(lights,x+d*3.08,2.27,front+.47,.19,.36,.17,gold)
      add(lights,x+d*2.96,3.4,front+.28,.11,.86,.14,cafe?gold:0x78faff)
    }
    pools.push({at:[x,.105,front+2.4],scale:[8,7,1],flat:true})
    if(cafe) {
      for(const dx of [-1.94,-1.55,-1.16]) {
        add(trim,x+dx,1.23,front+.78,.2,.24,.2,cream)
        add(trim,x+dx,1.37,front+.78,.24,.04,.24,wood)
      }
      add(trim,x+.75,1.37,front+.71,.9,.51,.52,steel)
      add(lights,x+.75,1.45,front+.98,.49,.13,.04,gold)
    } else {
      add(trim,x,1.41,front+.62,1.92,.58,.56,steel)
      for(let i=-3;i<=3;i++) add(lights,x+i*.19,1.4,front+.93,.08,.12+.26*Math.abs(Math.sin(i*2)),.04,0x9cffdd)
      add(trim,x+2.4,6,front,.075,4,.075,steel)
      for(let i=0;i<3;i++) add(trim,x+2.4,6.8+.44*i,front,2.7-i*.58,.065,.08,steel)
      add(lights,x+2.4,8.1,front,.2,.18,.18,0xff5041)
    }
  }
  const {x,z:worldZ}=squareSites.receiver,z=worldZ-center
  add(body,x,.49,z,1.2,.94,.7,steel)
  add(trim,x,1.18,z,1.45,.72,.81,wood)
  add(trim,x,1.18,z+.42,1.28,.59,.025,steel)
  add(lights,x,1.31,z+.44,1,.135,.027,gold)
  for(let i=-2;i<=2;i++) add(trim,x+.115*i,1.07,z+.45,.055,.19,.045,wood)
  for(const d of [-1,1]) add(trim,x+.5*d,1.05,z+.49,.18,.18,.13,cream)
  add(trim,x-.54,2.22,z,.04,1.47,.04,steel)
  add(lights,x-.54,2.97,z,.093,.095,.093,0xff5454)
}

// Silas appears only when the plaza is streamed, after the evacuation and at night.
export function createOperator(scene:Scene,box:BoxGeometry) {
  const mat=new MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.68})
  const ghost=new InstancedMesh(box,mat,36)
  const piece=new Object3D(),color=new Color()
  ghost.count=0
  function add(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,angle=0) {
    piece.position.set(x,y,z)
    piece.scale.set(w,h,d)
    piece.rotation.z=angle
    piece.updateMatrix()
    ghost.setMatrixAt(ghost.count,piece.matrix)
    ghost.setColorAt(ghost.count++,color.setHex(tint))
  }
  const coat=0x247e8a,light=0xc4fff3,shade=0x195363
  add(0,1.19,0,.52,.75,.32,coat)
  add(0,1.62,0,.19,.25,.19,shade)
  add(0,1.84,0,.34,.39,.34,0x69cabb)
  add(0,2.07,0,.42,.18,.44,shade)
  add(0,2.01,.18,.42,.05,.28,light)
  for(const side of [-1,1]){
    add(side*.088,1.87,.18,.063,.047,.04,light)
    add(side*.165,1.2,.17,.062,.73,.04,light)
    add(side*.32,1.34,0,.15,.41,.17,coat,side*.24)
    add(side*.4,1.52,.12,.143,.55,.148,shade,side*.34)
    add(side*.26,1.81,.1,.14,.27,.21,light)
    for(let i=0;i<4;i++)add(side*.134,.76-i*.16,0,.21-i*.033,.095,.26,coat)
  }
  ghost.computeBoundingSphere()
  scene.add(ghost)
  return {
    update(t:number,reduced:boolean){
      const wave=reduced?0:Math.sin(t*2.1)
      ghost.position.set(squareSites.receiver.x+1.38,.17+wave*.09,squareSites.receiver.z-.65)
      mat.opacity=.66+.12*wave
    },
    dispose(){ghost.removeFromParent();ghost.dispose();mat.dispose()},
  }
}
