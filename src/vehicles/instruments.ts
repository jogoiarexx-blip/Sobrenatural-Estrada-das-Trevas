import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { dialSpeed } from '../ui/speedometer'

// The scale is painted once. Only the three pointers move while driving.
export function createInstruments(root:Group) {
  const cluster = new Group()
  cluster.position.set(-.21,.838,-.786)
  cluster.visible = false
  root.add(cluster)
  const plane = new PlaneGeometry(1,1)
  const red = new MeshBasicMaterial({color:0xff6335})
  const face = new MeshBasicMaterial({color:0x112328})
  const panel = new Mesh(plane,face)
  panel.scale.set(.918,.16,1)
  const pointers = [0,1,2].map(()=>{
    const needle = new Mesh(plane,red)
    needle.scale.set(.004,.044,1)
    return needle
  })
  cluster.add(panel,...pointers)
  const x = (u:number) => (u-512)*.918/1024
  const y = (v:number) => (90-v)*.16/180
  function bake() {
    const surface = document.createElement('canvas')
    surface.width=1024
    surface.height=180
    const c = surface.getContext('2d')!
    c.fillStyle='#251d1a'
    c.fillRect(0,0,1024,180)
    const cream = '#ffebbd'
    const mint = '#9be8ce'
    c.textAlign='center'
    function dial(left:number, top:number, w:number, h:number) {
      c.fillStyle='#99a19b'
      c.fillRect(left,top,w,h)
      c.fillStyle='#0a1e20'
      c.fillRect(left+4,top+4,w-8,h-8)
      c.fillStyle=mint
    }
    dial(6,6,606,168)
    c.font='bold 26px sans-serif'
    for (let i=0;i<=24;i++) {
      const u=40+i*22.4
      const v=31+(u-309)**2*.00034
      c.fillStyle=i>20?'#ff9454':cream
      c.fillRect(u-1.5,v,3,i%2 ? 9:17)
      if (i%2===0) c.fillText(String(i*5),u,v+42)
    }
    c.fillStyle=mint
    c.font='bold 18px monospace'
    c.fillText('K M / H',309,110)
    c.font='italic bold 21px Georgia'
    c.fillText('V8   •   67',309,149)
    dial(623,9,126,162)
    c.font='bold 21px monospace'
    c.fillText('E     F',686,44)
    c.fillText('FUEL',686,143)
    for (let i=0;i<5;i++) c.fillRect(637+i*23,60,4,15)
    dial(762,18,255,88)
    c.fillStyle=cream
    c.font='bold 17px monospace'
    c.fillText('FM   91   98   108',890,54)
    for(let i=0;i<=30;i++) c.fillRect(784+7*i,69,2,i%5 ? 8:16)
    face.map=new CanvasTexture(surface)
    face.map.colorSpace=SRGBColorSpace
    face.color.setHex(0xffffff)
    face.needsUpdate=true
  }
  return {
    update(enabled:boolean, speed:number, fuel:number, station:number) {
      cluster.visible=enabled
      if (!enabled) return
      if (!face.map) bake()
      const u=40+Math.min(120,dialSpeed(speed))*4.48
      pointers[0]!.position.set(x(u),y(93+(u-309)**2*.00034),.002)
      pointers[1]!.position.set(x(639+94*fuel),y(88),.002)
      pointers[2]!.position.set(x([784,845,900,962][station] ?? 784),y(62),.002)
    },
    dispose() {
      face.map?.dispose()
      plane.dispose()
      red.dispose()
      face.dispose()
    },
  }
}
