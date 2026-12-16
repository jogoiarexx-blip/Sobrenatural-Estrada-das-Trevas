import { CanvasTexture, Color, DoubleSide, MeshPhongMaterial, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three'
import { seededRandom } from '../data/random'

export function asphalt() {
  const random=seededRandom(8751)
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=1024
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#363940'
  ctx.fillRect(0,0,512,1024)
  for (let i=0;i<4200;i++) {
    ctx.fillStyle=random()<.5?'#090e1460':'#88878030'
    ctx.fillRect(random()*512,random()*1024,random()*2+1,random()*23+1)
  }
  for(const x of [64,174,338,448]) {
    const rub=ctx.createLinearGradient(x-37,0,x+37,0)
    rub.addColorStop(0,'#171c2000')
    rub.addColorStop(.5,'#0a10195c')
    rub.addColorStop(1,'#171c2000')
    ctx.fillStyle=rub
    ctx.fillRect(x-37,0,74,1024)
  }
  ctx.fillStyle='#d1ceba'
  for(const x of [20,484]) ctx.fillRect(x,0,8,1024)
  ctx.fillStyle='#f7b855'
  ctx.fillRect(244,0,8,1024)
  for(let i=0;i<4;i++) ctx.fillRect(260,i*256,8,166)
  for (let i=0;i<7200;i++){
    ctx.fillStyle='#151c2370'
    ctx.fillRect(random()*512,random()*1024,random()*5+1,random()*6)
  }
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.wrapT=RepeatWrapping
  map.anisotropy=4
  const surface=new MeshPhongMaterial({map,specular:new Color(0x414752),shininess:35,side:DoubleSide})
  const lane={value:new Vector3()}, wet={value:0}, beam={value:1}, turn={value:0}
  surface.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{lane,wet,beam,turn})
    shader.vertexShader='varying vec3 asphaltPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nasphaltPoint=position;')
    shader.fragmentShader='uniform vec3 lane; uniform float wet,beam,turn; varying vec3 asphaltPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 delta=asphaltPoint.xz-lane.xz;
      float d=-delta.y;
      float across=abs(delta.x+sin(turn)*d);
      float roadNoise=diffuseColor.r;
      float lamp=1.-smoothstep(.18,1.,abs(across-.69)/(.24+abs(d)*.235));
      float front=smoothstep(1.9,3.6,d)*(1.-smoothstep(4.,19.,d))*lamp;
      float back=smoothstep(2.,2.6,-d)*(1.-smoothstep(2.,7.,-d))*lamp;
      float flare=exp(-abs(across-.68)*6.)*(1.-smoothstep(2.,9.,abs(d)));
      float ripple=wet*(.26+roadNoise*7.);
      outgoingLight+=beam*(vec3(1.,.73,.38)*(front*.27+step(2.,d)*flare*ripple)+vec3(.9,.025,.006)*(back*.06+step(d,-2.)*flare*ripple*.6));
      float pool=1.-smoothstep(0.,1.,length(vec2((vMapUv.x-.92)*1.7,(fract(vMapUv.y)-.5)*3.8)));
      outgoingLight+=vec3(1.,.58,.23)*pool*(.074+ripple*.15)*beam;
      #include <opaque_fragment>`)
  }
  return {surface,wet,beam,lane,turn,dispose(){surface.dispose();map.dispose()}}
}
