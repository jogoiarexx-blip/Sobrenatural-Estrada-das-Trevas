import {
  CanvasTexture, PlaneGeometry, SRGBColorSpace, BoxGeometry, BufferGeometry, Color, ConeGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, Object3D,
} from 'three'
import type { Material, Scene } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { seededRandom } from '../data/random'
import { road, span, radius, regionAt, regions } from './route'
import { asphalt } from './asphalt'

function fir() {
  const layers=[new BoxGeometry(.033,.44,.033).translate(0,.22,0),
    ...[0,1,2].map(i=>new ConeGeometry(.21-.038*i,.52-i*.033,7).translate(0,.46+.155*i,0))]
  for(const [i,layer] of layers.entries()){
    const values=new Float32Array(layer.attributes.position!.count*3)
    const color=new Color([0x604935,0x718681,0xa1b3aa,0xd2dbbe][i])
    for(let j=0;j<values.length;j+=3) color.toArray(values,j)
    layer.setAttribute('color',new Float32BufferAttribute(values,3))
  }
  const model=mergeGeometries(layers)!
  layers.forEach(g=>g.dispose())
  return model
}

const steps=16
function ribbon(w:number) {
  const geo=new BufferGeometry()
  const coords=new Float32Array((steps+1)*2*3),uv:number[]=[],idx:number[]=[]
  for(let i=0;i<=steps;i++){
    uv.push(0,i/steps,1,i/steps)
    const n=i*2
    if (i) idx.push(n-2,n-1,n,n,n-1,n+1)
  }
  const vertices=new Float32BufferAttribute(coords,3)
  geo.setAttribute('position',vertices)
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  return {geo,place(index:number,h:number) {
    for(let i=0;i<=steps;i++) {
      const s=span*(index+i/steps), p=road(s)
      for (const side of [0,1]) vertices.setXYZ(i*2+side,p.x+(side?1:-1)*w,p.y+h,-s)
    }
    vertices.needsUpdate=true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
  }}
}

export function landscape(scene:Scene) {
  const asphaltView=asphalt()
  const board=document.createElement('canvas')
  board.width=512
  board.height=128*regions.length
  const ink=board.getContext('2d')!
  ink.textAlign='center'
  for(const [i,label] of regions.entries()){
    const y=i*128
    const neon=i===3||i===6
    ink.fillStyle=neon?'#431c21':'#14413b'
    ink.fillRect(0,y,512,128)
    ink.lineWidth=5
    ink.strokeStyle=neon?'#ff7055':'#ece4bb'
    ink.strokeRect(6,y+6,500,116)
    ink.fillStyle='#fff3c4'
    ink.font='bold 24px monospace'
    ink.fillText(neon?'★  24 H  ★':'↑    R O T A   1 7',256,y+40)
    ink.font='bold 55px sans-serif'
    ink.fillText(label.toUpperCase(),256,y+98,470)
  }
  const lettering=new CanvasTexture(board)
  lettering.colorSpace=SRGBColorSpace
  const signFace=new MeshBasicMaterial({map:lettering})
  const plates=regions.map((_,i)=>{
    const geometry=new PlaneGeometry(3.15,.8)
    const uv=geometry.getAttribute('uv')
    for(let k=0;k<4;k++) uv.setY(k,1-(i+1-uv.getY(k))/regions.length)
    return geometry
  })
  const proxy=new ConeGeometry(.2,1,6).translate(0,.5,0)
  const cube=new BoxGeometry(),pine=fir(),peak=new ConeGeometry(.5,1,7)
  const wood=new MeshLambertMaterial({vertexColors:true})
  const matte=new MeshLambertMaterial()
  const turf=new MeshLambertMaterial({side:DoubleSide})
  const light=new MeshBasicMaterial()
  const pose=new Object3D(),paint=new Color()
  function segment(){
    const root=new Group()
    scene.add(root)
    function batch(model:BufferGeometry,material:Material,count:number) {
      const mesh=new InstancedMesh(model,material,count)
      mesh.instanceMatrix.setUsage(DynamicDrawUsage)
      mesh.count=0
      root.add(mesh)
      return mesh
    }
    const firs=batch(pine,wood,120), objects=batch(cube,matte,290), windows=batch(cube,light,92)
    const hills=batch(peak,matte,16)
    const street=ribbon(4.35),field=ribbon(70)
    const ground=new Mesh(field.geo,turf as Material)
    const lane=new Mesh(street.geo,asphaltView.surface)
    root.add(lane,ground)
    const front=new Mesh(plates[0]!,signFace),back=new Mesh(plates[0]!,signFace)
    root.add(front,back)
    const batches=[firs,objects,windows,hills]
    let current=Infinity,area=-1
    function fill(index:number,chapter:number) {
      const next=regionAt(index,chapter)
      if (current===index && next===area) return
      area=next
      current=index
      for (const m of batches) m.count=0
      const rand=seededRandom(Math.imul(index+324,53621))
      front.visible=back.visible=false
      const water=area===7, tunnel=area===14 && index%5===0
      const town=[2,3,6,10,12,13,14].includes(area)
      street.place(index,0)
      field.place(index,water?-2.5:-.056)
      const start=index*span
      // Keep the bridge abutments closed at both ends of the water crossing.
      if(water) for(const end of [0,1]){
        const s=start+end*span
        if(regionAt(index+(end?1:-1),chapter)===7) continue
        add(objects,s,0,-1.4,140,2.68,.2,0x384036,0)
      }
      lane.material=asphaltView.surface
      function add(m:InstancedMesh,s:number,x:number,y:number,w:number,h:number,d:number,c:number,yaw=0,roll=0) {
        if(m.count>=m.instanceMatrix.count) return
        const p=road(s)
        pose.position.set(p.x+x,p.y+y,-s)
        pose.rotation.set(yaw===0?0:p.grade,yaw,roll,'YXZ')
        pose.scale.set(w,h,d)
        pose.updateMatrix()
        m.setMatrixAt(m.count,pose.matrix)
        m.setColorAt(m.count++,paint.setHex(c))
      }
      const box=(s:number,x:number,y:number,w:number,h:number,d:number,c:number,angle=0)=>
        add(objects,s,x,y,w,h,d,c,angle)
      const lit=(s:number,x:number,y:number,w:number,h:number,d:number,c=0xffc272)=>
        add(windows,s,x,y,w,h,d,c)
      for(const sign of [-1,1]){
        for(let j=0;j<8;j++) {
          const s=start+j*6+3
          const yaw=road(s).yaw
          box(s,sign*4.93,-.105,1.25,.198,6.52,water?0x30333b:0x56504a,yaw)
          if (water||area===1||area===14){
            box(s,sign*4.66,.6,.14,.22,6.54,0x9a9d9a,yaw)
            box(s,sign*4.66,.26,.14,.89,.15,0x666765)
            if(water) box(s,sign*3.8,-1.5,1.3,3,1.3,0x353b40)
          } else if(area===4||area===5||area===10||area===11){
            box(s,sign*6,.49,.18,1.25,.18,0x614b38)
            for(const y of [.44,.92]) box(s,sign*6,y,.09,.1,6.5,0x937455,yaw)
          } else if(j%3===0){
            box(s,sign*5,.34,.115,.75,.12,0x999585)
            lit(s,sign*5,.61,.125,.11,.132)
          }
          if (area===5) for(let row=0;row<9;row++) box(s,sign*(8+row*1.6),.52,.93,1.2,6.5,rand()>.5?0xb08c40:0x8e773f,yaw)
        }
        if (tunnel){
          box(start+24,sign*5.85,3.3,1.1,7,49,0x434045,road(start+24).yaw)
          for(let j=0;j<6;j++) lit(start+j*8+4,sign*4.8,4.8,.38,.1,2)
        }
        const dense=area===0||area===9||area===1
        const count=water?6:dense?57:area===8?3:town?13:19
        for(let j=0;j<count;j++) {
          const s=start+rand()*span
          const h=(dense?5:3)+rand()*(dense?11:9)
          const x=(water?31:town?22:area===5?24:9)+rand()*(dense?38:36)
          add(firs,s,sign*x,-.52,h*(.69+rand()*.56),h,h,rand()>.5?0x365149:0x263a39,rand()*6)
        }
        if (area===1||area>=12||area===9||area===7) for(let i=0;i<4;i++){
          const h=10+rand()*32
          add(hills,start+rand()*span,sign*(40+rand()*18),h*.41,40,h,35,rand()>.5?0x465059:0x414c52)
        }
        if(area===11) for(let i=0;i<20;i++){
          const s=start+rand()*span,x=sign*(8+rand()*15)
          box(s,x,.46,.19,1.15,.26,0x777c7d)
          box(s,x,.71,.14,.13,.79,0x858589)
        }
      }
      if (tunnel) box(start+24,0,6.5,13,1.3,49,0x363939,road(start+24).yaw)
      if(area===2 || area===4) box(start+12,0,-.025,48,.044,6,0x373941)
      if (area===8) for(let i=0;i<10;i++) add(hills,start+rand()*span,(i%2?1:-1)*(9+rand()*28),.8,5,3,6,0x936347)
      if (town) {
        for(let i=0;i<(area===2||area===12?4:2);i++) {
          const side=i%2?-1:1,s=start+6+12*i,x=side*15
          const h=area===6?3.6:area>=12?6+rand()*6:3.2+rand()*3
          const color=[0x863e2e,0x676261,0x5b5049,0x415765][(i+Math.abs(index))%4]!
          box(s,x,h/2-.12,9,h,11,color)
          box(s,x,h,9.6,.36,11.5,0x302d31)
          box(s,x-4.72*side,h-.5,.52,.21,11,0xb28250)
          box(s,x-4.52*side,1.06,.19,2.29,1.3,0x211e22)
          for(let j=-2;j<=2;j++) if(j) {
            box(s+j*2, x-side*4.51,1.78,.14,1.59,1.51,0x21242a)
            if(rand()>.25) lit(s+j*2,x-side*4.6,1.78,.1,1.32,1.25,rand()>.5?0xe39552:0xffd695)
          }
          if(area===3||area===6) {
            box(s,x-side*6,3,4,.27,10,0xb14f39)
            lit(s,x-side*8,3,.09,.16,10,area===6?0xff5250:0xffda89)
            for(const z of [-4,4]) box(s+z,x-side*7,1.45,.25,3,.26,0xc2bca7)
          }
          if(area===10) for(const z of [-2,2]) box(s+z,x-4.7*side,1.8,.1,.4,2.1,0x806248)
          if(area>=13) for(let j=0;j<3;j++){
            box(s+j*2,x+side*3,8,1.43,18,1.43,0x564644)
            lit(s+j*2,x+side*3,17,.66,.3,.66,0xff5138)
          }
        }
      }
      // Road signs, utility poles, crossarms, lines and illuminated outriggers.
      if(!water && !tunnel) {
        const s=start+24
        box(s,5.8,4,.18,8.2,.19,0x443730)
        box(s,5.8,7.4,2.2,.13,.16,0x47372d)
        box(s,5.04,5.9,1.7,.09,.1,0x575756)
        lit(s,4.37,5.81,.66,.14,.29,0xffdc93)
        for(const x of [5.1,6.5]) for(const j of [0,1,2,3]){
          const t=start+j*12+6
          box(t,x,7.5,.035,.037,12.85,0x272931,road(t).yaw)
        }
        if(index%2===0 || area===3 || area===6){
          const base=road(s+8)
          front.visible=back.visible=true
          front.geometry=back.geometry=plates[area]!
          front.position.set(base.x-6.17,base.y+2.31,-s-7.91)
          back.position.set(base.x-6.17,base.y+2.31,-s-8.09)
          back.rotation.y=Math.PI
          box(s+8,-5.7,1,.1,2.4,.12,0x797879)
          box(s+8,-6.17,2.31,3.19,.84,.12,0x555c58)
        }
      }
      for(const m of batches) {
        m.instanceMatrix.needsUpdate=true
        if(m.instanceColor) m.instanceColor.needsUpdate=true
        m.computeBoundingSphere()
      }
    }
    return {fill,update(s:number,cut:number,blackout:number){
      const d=Math.abs((current+.5)*span-s)
      root.visible=d<cut+span
      const distant=d>cut-15
      firs.geometry=distant?proxy:pine
      firs.material=distant?matte:wood
      windows.visible=blackout===0||d>blackout
      ground.material=area===7?lake:area===8?dust:turf
    },dispose(){
      root.removeFromParent()
      batches.forEach(m=>m.dispose())
      street.geo.dispose()
      field.geo.dispose()
    }}
  }
  turf.color.setHex(0x394133)
  const lake=new MeshPhongMaterial({color:0x295068,shininess:60,side:DoubleSide})
  const dust=new MeshLambertMaterial({color:0x8b6447,side:DoubleSide})
  const pool=Array.from({length:2*radius+1},segment)
  return {
    asphaltView,light,
    update(s:number,chapter:number,cut:number,blackout:number) {
      const index=Math.floor(s/span)
      for(let i=index-radius;i<=index+radius;i++){
        const tile=pool[((i%pool.length)+pool.length)%pool.length]!
        tile.fill(i,chapter)
        tile.update(s,cut,blackout)
      }
      return regionAt(index,chapter)
    },
    dispose(){
      pool.forEach(m=>m.dispose())
      for(const g of [...plates,lettering,signFace,proxy,pine,cube,peak,wood,turf,matte,light,lake,dust]) g.dispose()
      asphaltView.dispose()
    },
  }
}
