import {
  AdditiveBlending, BoxGeometry, CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry,
  Sprite, SpriteMaterial, DoubleSide,
} from 'three'
import { createCarView } from '../vehicles/car-view'
import { createHunterViews } from '../characters/hunter-view'
import { createRiders } from '../vehicles/riders'
import { TrainingCar } from '../vehicles/training-car'
import { road } from './route'

function radial(size:number) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')!
  const glow=ctx.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2)
  for (const [stop,a] of [[0,1],[.15,.7],[.49,.18],[1,0]] as const) glow.addColorStop(stop,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=glow
  ctx.fillRect(0,0,size,size)
  return new CanvasTexture(canvas)
}

export function motor() {
  const box=new BoxGeometry()
  const car=createCarView(box)
  car.root.levels[1]!.distance=57
  car.root.levels[2]!.distance=104
  const hunters=createHunterViews()
  const riders=createRiders(car.seated,hunters.views)
  const partners=new TrainingCar(),bob=new TrainingCar()
  partners.board('jim',partners.pose)
  partners.board('sam',partners.pose)
  bob.board('bob',bob.pose)
  const root=new Group()
  root.add(car.root)
  const map=radial(128)
  const head=new SpriteMaterial({map,color:0xffd596,transparent:true,depthWrite:false,blending:AdditiveBlending})
  const tail=head.clone()
  tail.color.setHex(0xff2509)
  const lights:Sprite[]=[]
  for (const sign of [-1,1]) for (const back of [false,true]) {
    const glint=new Sprite(back?tail:head)
    glint.position.set(.7*sign,.745,back?2.31:-2.29)
    glint.scale.set(back ? .94 : 1.29,back ? .46 : 1.05,1)
    lights.push(glint)
    car.root.add(glint)
  }
  // Bob's oxblood touring sedan has a luggage rack and a strapped utility case.
  const trim=new MeshLambertMaterial({color:0xb1b4be})
  const luggage=new MeshLambertMaterial({color:0x393b2e})
  const rack=new Group()
  car.root.add(rack)
  function bar(x:number,y:number,z:number,w:number,h:number,d:number,cloth=false){
    const obj=new Mesh(box,cloth?luggage:trim)
    obj.position.set(x,y,z)
    obj.scale.set(w,h,d)
    rack.add(obj)
  }
  bar(.095,1.649,.13,.92,.25,.87,true)
  for(const sign of [-1,1]){
    bar(.59*sign,1.497,.08,.045,.087,1.13)
    bar(0,1.53,.075+.43*sign,1.27,.04,.05)
    bar(.1+sign*.27,1.658,.13,.04,.255,.914)
  }
  const plane=new PlaneGeometry()
  const shade=new MeshBasicMaterial({map,color:0x020406,side:DoubleSide,transparent:true,depthWrite:false})
  const shadow=new Mesh(plane,shade)
  shadow.rotation.x=-Math.PI/2
  shadow.scale.set(3.95,7.8,1)
  shadow.position.y=.012
  root.add(shadow)
  const base=new Color(1,1,1),maroon=new Color(4,.47,.41)
  return {
    root,
    move(s:number,elapsed:number,distance:number,speed:number,solo:boolean,inside:boolean,night:number,quality:number) {
      const p=road(s)
      root.position.set(p.x+1.94,p.y,-s)
      root.rotation.set(p.grade,p.yaw,0,'YXZ')
      const steer=Math.max(-1,Math.min(1,p.bend*113))
      car.root.position.y=-.063+.006*Math.sin(s*1.09)+.004*Math.sin(s*.67)
      car.root.rotation.z=steer*.022
      car.root.rotation.x=.0023*Math.sin(s*.49)
      car.enamel.color.copy(solo?maroon:base)
      rack.visible=solo
      car.drive(distance,steer,false)
      car.brakes.color.setScalar(.87+night*.7)
      car.lights.color.setScalar(1.1+night*.9)
      head.opacity=.47+night*.46
      tail.opacity=.45+night*.4
      car.inside(inside)
      car.interior.instruments.update(inside,speed,.72,2)
      riders.update(solo?bob:partners,car.interior.steering)
      for (const r of riders.seats) {
        if(!r.root.visible) continue
        const t=elapsed+(r.id==='sam'?1.24:0)
        const breath=.004*Math.sin(t*2.2)
        const glance=Math.max(0,Math.cos(t*.65))**8
        r.body.position.y=breath
        r.head.position.y=1.224+breath+(r.id==='sam' ? .011:r.id==='bob'?-.012:0)
        r.head.rotation.y=Math.PI+.042*Math.sin(t*1.3)+(r.id==='sam' ? .46 : solo ? .08:-.16)*glance
        r.head.rotation.x=.027*Math.cos(t*1.8)
        r.glance(r.head.rotation.y-Math.PI,r.head.rotation.x)
      }
      shade.opacity=.92
      const size=[32,64,128,256][quality]!
      if((shade.map!.image as HTMLCanvasElement).width!==size){
        if(shade.map!==map) shade.map!.dispose()
        shade.map=size===128?map:radial(size)
      }
    },
    dispose(){
      root.removeFromParent()
      lights.forEach(m=>m.removeFromParent())
      if(shade.map!==map) shade.map!.dispose()
      for(const m of [map,plane,shade,trim,luggage,head,tail,riders,hunters,car,box]) m.dispose()
    },
  }
}
