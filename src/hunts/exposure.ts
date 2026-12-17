import type { SpeciesId } from '../investigation/case-file'
import { seededRandom } from '../data/random'

// One exposure from the current 3D camera, with a latent image drawn on the film.
export function expose(image:HTMLCanvasElement,view:HTMLCanvasElement,species:SpeciesId) {
  const c=image.getContext('2d')!
  const scale=Math.max(800/view.width,480/view.height)
  const w=view.width*scale,h=view.height*scale
  c.save()
  c.filter='grayscale(100%) contrast(112%)'
  c.drawImage(view,(800-w)/2,(480-h)/2,w,h)
  c.filter='none'
  c.fillStyle='#081c2a77'
  c.fillRect(0,0,800,480)
  const random=seededRandom(1050)
  const ink='#ebfaff'
  c.strokeStyle=ink
  c.fillStyle=ink
  c.shadowColor='#86ffff'
  c.shadowBlur=9
  c.lineWidth=4
  c.lineCap='round'
  const path=(d:string)=>c.stroke(new Path2D(d))
  const circle=(x:number,y:number,r:number)=>{
    c.beginPath()
    c.arc(x,y,r,0,2*Math.PI)
    c.stroke()
  }
  function sole(x:number,y:number,size:number){
    c.save()
    c.translate(x,y)
    c.scale(size,size)
    c.rotate(-.35)
    path('M-16 6Q-33 -43 -7 -52Q23 -60 17 -15L13 6ZM-14 16H12V34Q0 45 -14 34ZM-13 -9L12 -19M-14 -22L10 -33')
    c.restore()
  }
  c.translate(400,240)
  if(species==='demonio'){
    for(const r of [86,115]){
      c.beginPath()
      c.arc(0,0,r,.16,Math.PI-.1)
      c.moveTo(-r, -14)
      c.arc(0,0,r,Math.PI+.12,Math.PI*2-.13)
      c.stroke()
    }
    path('M-125 0L-66 -10L-44 9L-5 -28L30 -8L86 -4L128 0M-44 9L-51 60L-68 77M30 -8L60 -46L89 -48')
    for(let j=0;j<20;j++){
      const x=(j%2?1:-1)*(135+random()*65),y=(random()-.5)*97
      c.fill(new Path2D('M'+x+' '+y+'l14 -5l-6 12Z'))
    }
  }else if(species==='lobisomem'){
    sole(-108,85,.94)
    sole(-43,25,.7)
    for(let j=0;j<2;j++){
      const x=29+j*78,y=-24-j*61
      circle(x,y,21)
      for(let i=0;i<4;i++) circle(x-36+i*16,y-24-10*Math.sin(i),5)
    }
  }else if(species==='vampiro'){
    path('M-222 41Q-162 -42 -19 7L-45 114L-187 140Z')
    for(const x of [-145,-82]){circle(x,57,12);circle(x,57,4)}
    for(let i=0;i<3;i++){
      sole(82-i*24,92-i*87,.54)
      sole(193-i*24,92-i*87,.85)
    }
  }else if(species==='wendigo'){
    for(const x of [-127,127]){
      path('M'+(x-49)+' -160q24 188 0 315 M'+(x+54)+' -160q-8 212 3 315')
      for(let i=0;i<3;i++) c.fill(new Path2D('M'+(x-50+i*24)+' 60q15 -105 58 -150Z'))
    }
  }else{
    for(let n=0;n<2;n++){
      c.save()
      c.translate(n?95:-95,0)
      c.globalAlpha=n?1:.5
      c.lineWidth=n?4:2
      for(let i=0;i<6;i++){
        path('M0 0V-90M-23 -71L0 -48L23 -71M-14 -38L0 -24L14 -38')
        c.rotate(Math.PI/3)
      }
      c.restore()
    }
  }
  c.restore()
  const edge=c.createRadialGradient(400,240,90,400,240,460)
  edge.addColorStop(0,'#0000')
  edge.addColorStop(1,'#000e')
  c.fillStyle=edge
  c.fillRect(0,0,800,480)
  c.fillStyle='#d6f8ff52'
  for(let i=0;i<4300;i++) c.fillRect(random()*800,random()*480,1.4,1.4)
}
