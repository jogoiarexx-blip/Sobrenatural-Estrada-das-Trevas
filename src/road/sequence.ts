import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { createHorizon } from '../world/environment/horizon'
import { createRain } from '../world/environment/weather-view'
import { preferences } from '../ui/preferences'
import { cue } from '../audio/effects'
import { downloadFrame, tourControls } from './tour'
import { director } from './director'
import { climate, regionAt, regions, shotAt, span } from './route'
import { landscape } from './scenery'
import { motor } from './motor'
import { omens } from './omens'

export function sequence(screen:HTMLElement,chapter:number,onAir:(speed:number,rain:number,inside:boolean)=>void) {
  const renderer=new WebGLRenderer({antialias:preferences.quality!=='low',powerPreference:'low-power'})
  const canvas=renderer.domElement
  screen.replaceChildren(canvas)
  const scene=new Scene(),camera=new PerspectiveCamera(40,1,.026,275)
  const fog=new Fog(0xc99573,12,178)
  scene.fog=fog
  const sky=createHorizon(fog.color,true)
  const sun=new DirectionalLight(0xffd19a,2.4)
  const fill=new HemisphereLight(0xd2e0ff,0xb8997b,1.85)
  const rain=createRain(scene)
  const route=landscape(scene), car=motor(), omen=omens()
  scene.add(sky.mesh,sun,fill,car.root,omen.root)
  const aim=director(camera)
  const sunset=new Color(0xe5a579),dark=new Color(0x2c4055),day=new Color(0x8c9da9)
  const amber=new Color(0xffc68c),blue=new Color(0x9ebeff)
  const {wet,lane,turn,beam}=route.asphaltView
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let frame=0,last=0,time=0,elapsed=0,index=0,s=3,exit=0,report=-1,nextThunder=47,bird=78
  let shot=shotAt(index,chapter)
  const plan=()=>{
    const proposed=shotAt(index,chapter)
    if(chapter<5 || !["aérea","serra","panorama"].includes(proposed.active)) return proposed
    const start=Math.floor((s-48)/span),end=Math.ceil((s+23*proposed.duration+48)/span)
    for(let i=start;i<=end;i++) if(regionAt(i,chapter)===14 && i%5===0) return {...proposed,active:"traseira" as const}
    return proposed
  }
  let quality=0,dirty=true,frames=0,disposed=false,inside=false
  let mist=0,lightning=-10
  function resize(){
    quality=['low','medium','high','ultra'].indexOf(preferences.quality)
    const w=screen.clientWidth||innerWidth,h=screen.clientHeight||innerHeight
    camera.aspect=w/h
    const scale=Math.min(devicePixelRatio,[1,1,1.3,1.6][quality]!,Math.sqrt([518400,1105920,2073600,3686400][quality]!/(w*h)))
    const width=Math.round(w*scale),height=Math.round(h*scale)
    if(canvas.width!==width || canvas.height!==height) renderer.setSize(width,height,false)
    dirty=true
  }
  const events=new AbortController()
  const options={signal:events.signal}
  let obscured=!!document.querySelector('dialog[open]')
  let wasManual=false
  let lastShot=shot.active
  let lastRegion=regions[0]!
  const tour=tourControls(events.signal,restart,()=>{
    renderer.render(scene,camera)
    return downloadFrame(canvas,lastShot,lastRegion,s)
  })
  function animate(now:number) {
    if(disposed || document.hidden) return
    const still=preferences.staticRoad || reduced.matches || preferences.reduced
    const fixed=still || tour.paused || obscured
    const rate=1000/preferences.menuFps
    if(!fixed) frame=requestAnimationFrame(animate)
    if(!dirty && (fixed || now-last<rate-.6)) return
    const dt=fixed||!last?0:Math.min(.28,(now-last)/1000)
    dirty=false
    last=now
    time+=dt
    if(!tour.lens) elapsed+=dt
    if(elapsed>=shot.duration && !exit && !tour.lens){
      elapsed=0
      index++
      shot=plan()
    }
    // Replan after a locked shot since the car may now be close to a tunnel.
    if(wasManual && !tour.lens){
      elapsed=0
      shot=plan()
    }
    wasManual=!!tour.lens
    const progress=Math.min(1,elapsed/shot.duration)
    const speed=16+4.7*Math.sin(time*.256)+2.1*Math.sin(time*.62)
    const active=tour.lens??shot.active
    const ds=active==='acostamento'?dt*68/shot.duration:speed*dt
    s+=ds
    const area=regionAt(Math.floor(s/span),chapter)
    lastShot=active
    lastRegion=regions[area]!
    const weather=climate(time)
    const {night,gold,cloud,storm}=weather
    mist+=((area===9 ? .77:weather.mist)-mist)*Math.min(1,dt*.72)
    const haze=Math.min(.94,mist+weather.rain*.54+cloud*.3)
    fog.color.copy(day).lerp(sunset,gold).lerp(dark,night)
    fog.near=3-2*haze
    fog.far=(136+quality*12)*(1-.6*haze)
    sky.update(night,haze,gold)
    sky.sun.set(-.04,.168,1).normalize()
    sky.moon.set(.45,.2,-1).normalize()
    sun.position.set(-8,6,4)
    sun.color.copy(amber).lerp(blue,night)
    sun.intensity=(2.3-night*1.38)*(1-cloud*.56)
    if(time>nextThunder){
      if(storm>.29){lightning=time;cue('thunder');nextThunder=time+16+Math.random()*16}
      else nextThunder=time+2
    }
    if(time>bird && night>.45){cue('nightBird');bird=time+24+Math.random()*35}
    const flash=time-lightning<.31?Math.sin((time-lightning)*10)*storm:0
    fill.intensity=1.76-night*.68+flash*2
    wet.value=.4+weather.rain*.6
    beam.value=.74+night*.52
    const event=omen.update(time,s,chapter,active,area)
    route.update(s,chapter,fog.far+35,event.blackout)
    route.light.color.setScalar(event.flicker ? .04:.92+night*.85)
    inside=['dupla','retrovisor','painel'].includes(active)
    car.move(s,time,ds,speed,shot.solo,inside,night,quality)
    lane.value.copy(car.root.position)
    turn.value=car.root.rotation.y
    aim(active,tour.lens ? .5 : progress,car.root,s,exit?Math.min(1,(now-exit)/760):0,tour.active)
    rain.rain.visible=weather.rain>.02
    if(rain.rain.visible){
      rain.geometry.setDrawRange(0,[172,314,566,768][quality]!)
      rain.material.uniforms.travel!.value=time*1.7
      rain.material.uniforms.strength!.value=weather.rain*(1+storm*.75)
      rain.material.uniforms.origin!.value.copy(camera.position)
    }
    const fade=exit||tour.lens||fixed?1:Math.min(1, (index?elapsed:1)*2,(shot.duration-elapsed)*2)
    const opacity=String(Math.max(0,fade))
    if(canvas.style.opacity!==opacity) canvas.style.opacity=opacity
    renderer.render(scene,camera)
    frames++
    if(time-report>.22 || fixed || active!==screen.dataset.shot || !dt){
      tour.update(active,lastRegion,s,still)
      report=time
      onAir(speed,weather.rain,inside)
      Object.assign(screen.dataset,{shot:active,area:regions[area],driver:shot.solo?'Bob':'Jim',event:event.name,
        frames:String(frames),triangles:String(renderer.info.render.triangles),calls:String(renderer.info.render.calls),
        geometry:String(renderer.info.memory.geometries),textures:String(renderer.info.memory.textures),travel:String(Math.floor(s))})
    }
  }
  function restart(){
    if(disposed) return
    cancelAnimationFrame(frame)
    last=0
    resize()
    if(!document.hidden) frame=requestAnimationFrame(animate)
  }
  // Render one clear frame behind a modal. Resume from that position on close.
  const cover=new MutationObserver(()=>{
    const covered=!!document.querySelector('dialog[open]')
    if(covered===obscured) return
    obscured=covered
    restart()
  })
  for(const dialog of document.querySelectorAll('dialog')) cover.observe(dialog,{attributeFilter:['open']})
  window.addEventListener('resize',restart,options)
  document.addEventListener('visibilitychange',restart,options)
  reduced.addEventListener('change',restart,options)
  canvas.addEventListener('webglcontextrestored',restart,options)
  restart()
  return {
    restart,leave(){exit=performance.now()},
    dispose(){
      disposed=true
      cover.disconnect()
      events.abort()
      cancelAnimationFrame(frame)
      for(const obj of [sky,omen,car,route,rain.geometry,rain.material]) obj.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
      delete screen.dataset.shot
    },
  }
}
