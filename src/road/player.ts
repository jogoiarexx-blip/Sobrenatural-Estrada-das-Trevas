import { preferences } from '../ui/preferences'
import type { sequence } from './sequence'

export function roadPlayer(signal:AbortSignal,audio:{start():void; stop():void; mix(speed:number,rain:number,inside:boolean):void}) {
  const screen=document.getElementById('road-screen')!
  const sound=document.getElementById('road-sound')!
  const skip=document.getElementById('road-skip')!
  const track=document.getElementById('road-track')!
  const panel=document.getElementById('radio-player')!
  const player=panel.querySelector('audio')!
  const isPlaying=()=>!player.paused || panel.dataset.state==='instrumental'
  let active=false,muted=false,request=0
  let view:ReturnType<typeof sequence>|undefined
  let speed=15,wet=0,inner=false
  let timer=0
  const update=(v:number,rain:number,inside:boolean)=>{speed=v;wet=rain;inner=inside}
  function pulse(){
    if(!active || document.hidden || muted) return
    audio.mix(speed,wet,inner)
  }
  function label(){
    const on=active && isPlaying() && !muted
    sound.textContent=on?'Ⅱ':'▶'
    sound.setAttribute('aria-label',on?'Silenciar menu':'Ativar som')
    sound.setAttribute('aria-pressed',String(on))
    track.textContent=on?document.querySelector('#radio-player strong')!.textContent:'Ativar som'
  }
  function wake(){
    if(!active || muted) return
    audio.start()
    pulse()
  }
  const status=new MutationObserver(label)
  status.observe(panel,{attributes:true,attributeFilter:['data-state']})
  signal.addEventListener('abort',()=>status.disconnect(),{once:true})
  for (const type of ['playing','pause','emptied']) player.addEventListener(type,label,{signal})
  sound.addEventListener('click',()=>{
    muted=isPlaying() && !muted
    if(muted) audio.stop()
    else wake()
    label()
  },{signal})
  skip.addEventListener('click',()=>{
    muted=false
    wake()
    document.dispatchEvent(new CustomEvent('radio-skip',{detail:1}))
  },{signal})
  function engage(event:Event) {
    if(event.target instanceof Element && event.target.closest('#road-sound,#road-skip')) return
    wake()
  }
  document.addEventListener('pointerdown',engage,{signal})
  document.addEventListener('keydown',engage,{signal})
  function stop(){
    request++
    active=false
    clearInterval(timer)
    audio.stop()
    view?.dispose()
    view=undefined
  }
  signal.addEventListener('abort',stop,{once:true})
  return {
    async open(chapter:number){
      const ticket=++request
      active=true
      label()
      if(navigator.userActivation?.hasBeenActive) wake()
      else audio.start()
      timer=window.setInterval(pulse,320)
      try{
        const {sequence}=await import('./sequence')
        if(ticket!==request || signal.aborted) return
        view=sequence(screen,chapter,update)
      }catch(error){
        console.warn('Abertura em modo estático.',error)
        screen.replaceChildren()
      }
    },
    restart(){view?.restart()},
    leave(){
      view?.leave()
      muted=false
      active=false
      clearInterval(timer)
      audio.stop()
      if(view && !preferences.staticRoad && !preferences.reduced && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return new Promise<void>(resolve=>setTimeout(resolve,800))
      }
      return Promise.resolve()
    },stop,
  }
}
