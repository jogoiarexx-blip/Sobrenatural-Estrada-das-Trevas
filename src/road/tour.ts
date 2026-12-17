import type { Shot } from './route'

// Tracking shots can run indefinitely, even inside the mine tunnel.
export const tracking:Shot[]=['frente','traseira','dupla','lateral','roda','capô','painel','retrovisor']
const names:Record<Shot,string>={
  frente:'Faróis',traseira:'Traseira',dupla:'Cabine',lateral:'Lateral',roda:'Roda',capô:'Capô',
  painel:'Painel',retrovisor:'Retrovisor',aérea:'Aérea',acostamento:'Acostamento',serra:'Serra',panorama:'Panorama',
}

export function nextLens(shot:Shot,step:number) {
  const i=tracking.indexOf(shot)
  return tracking[((i<0 && step<0?0:i)+step+tracking.length)%tracking.length]!
}

export function tourControls(signal:AbortSignal,redraw:()=>void,capture:()=>Promise<void>) {
  const title=document.getElementById('launcher')!
  const panel=document.getElementById('tour')!
  const button=(id:string)=>document.getElementById('tour-'+id) as HTMLButtonElement
  const open=button('open'),hold=button('hold'),auto=button('auto'),photo=button('photo')
  const hint=document.getElementById('tour-hint')!
  const place=document.getElementById('tour-place')!,km=document.getElementById('tour-km')!
  const angle=document.getElementById('tour-shot')!
  let current:Shot='frente',manual:Shot|undefined,paused=false
  let previous:HTMLElement|null=null,timer=0
  const options={signal}
  function message(value:string){
    clearTimeout(timer)
    hint.textContent=value
    timer=window.setTimeout(()=>hint.textContent='',4200)
  }
  function select(shot?:Shot){
    manual=shot
    auto.setAttribute('aria-pressed',String(!manual))
    redraw()
  }
  open.disabled=false
  hint.textContent=''
  open.addEventListener('click',()=>{
    previous=document.activeElement as HTMLElement|null
    panel.hidden=false
    title.classList.add('touring')
    button('next').focus()
    message('← → Câmeras   ·   F Foto   ·   H Ocultar controles')
    redraw()
  },options)
  function close(){
    panel.hidden=true
    title.classList.remove('touring','uncluttered')
    clearTimeout(timer)
    paused=false
    select()
    previous?.focus({preventScroll:true})
  }
  button('close').addEventListener('click',close,options)
  button('prev').addEventListener('click',()=>select(nextLens(manual??current,-1)),options)
  button('next').addEventListener('click',()=>select(nextLens(manual??current,1)),options)
  auto.addEventListener('click',()=>select(manual?undefined:tracking.includes(current)?current:'traseira'),options)
  hold.addEventListener('click',()=>{paused=!paused;redraw()},options)
  photo.addEventListener('click',async()=>{
    if(photo.getAttribute('aria-busy')==='true') return
    photo.setAttribute('aria-busy','true')
    try {
      await capture()
      if(!panel.hidden) message('Foto em PNG enviada para download')
    } catch {
      if(!panel.hidden) message('Não foi possível salvar a foto. Tente de novo.')
    } finally { photo.removeAttribute('aria-busy') }
  },options)
  title.addEventListener('click',e=>{
    if(!panel.hidden && e.target===title) title.classList.toggle('uncluttered')
  },options)
  document.addEventListener('keydown',e=>{
    if(title.hidden || title.inert || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return
    if(panel.hidden){
      if(!e.repeat && e.code==='KeyV') open.click()
      return
    }
    if(e.key==='Tab') title.classList.remove('uncluttered')
    if(e.repeat) return
    if(e.key==='Escape'||e.code==='KeyV') close()
    if(e.code==='KeyF') photo.click()
    if(e.code==='KeyH') title.classList.toggle('uncluttered')
    if(e.code==='KeyP') hold.click()
  },options)
  signal.addEventListener('abort',()=>{
    clearTimeout(timer)
    title.classList.remove('touring','uncluttered')
    panel.hidden=true
    open.disabled=true
  },{once:true})
  function write(el:HTMLElement,value:string){
    if(el.textContent!==value) el.textContent=value
  }
  return {
    get active(){return !panel.hidden},
    get lens(){return manual},
    get paused(){return paused},
    update(shot:Shot,region:string,distance:number,still:boolean){
      current=shot
      if(panel.hidden) return
      write(place,region)
      write(km,(distance/1000).toFixed(1).replace('.',',')+' km')
      write(angle,names[shot])
      write(hold,still?'Estático':paused?'Retomar':'Pausar')
      if(hold.disabled!==still) hold.disabled=still
      if(hold.getAttribute('aria-pressed')!==String(paused)) hold.setAttribute('aria-pressed',String(paused))
    },
  }
}

// Called synchronously after rendering. The default WebGL buffer can be discarded as usual.
export async function downloadFrame(canvas:HTMLCanvasElement,shot:Shot,region:string,distance:number) {
  let target=canvas
  if(shot==='retrovisor'){
    target=document.createElement('canvas')
    target.width=canvas.width
    target.height=canvas.height
    const context=target.getContext('2d')!
    context.setTransform(-1,0,0,1,target.width,0)
    context.drawImage(canvas,0,0)
  }
  const blob=await new Promise<Blob>((resolve,reject)=>target.toBlob(data=>data?resolve(data):reject(),'image/png'))
  const link=document.createElement('a')
  link.download='Rodovia-17-'+region.replaceAll(' ','-')+'-'+Math.floor(distance)+'m-'+shot+'.png'
  link.href=URL.createObjectURL(blob)
  link.click()
  window.setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
