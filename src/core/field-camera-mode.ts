import type { PerspectiveCamera } from 'three'
import { cue } from '../audio/effects'
import type { HunterId } from '../characters/exploration'
import { expose } from '../hunts/exposure'
import { negatives } from '../hunts/field-camera'
import type { FieldTarget } from '../hunts/field-camera'
import { keepPhoto } from '../save/field-photos'
import { updateBoard } from '../ui/trace-board'
import type { Point } from '../world/training-ground'
import type { createCampaignMode } from './campaign-mode'

type CameraWorld = {
  target(): FieldTarget | undefined
  position(): Point
  actor(): HunterId
  resume(): void
}

export function fieldCamera(campaign:ReturnType<typeof createCampaignMode>,world:CameraWorld,signal:AbortSignal) {
  const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById('field-'+id) as T
  const launch=get<HTMLButtonElement>('camera')
  const dialog=get<HTMLDialogElement>('lens')
  const shutter=get<HTMLButtonElement>('shutter')
  const dial=get<HTMLInputElement>('dial')
  const focus=get('tuning')
  const print=get('negative')
  const reading=get('reading')
  const answer=get('answers')
  const feedback=get('feedback')
  const close=get<HTMLButtonElement>('leave')
  let target:FieldTarget|undefined,film:HTMLCanvasElement|undefined
  let busy=false
  const options={signal}
  function tune(){
    if(!target || !film) return
    const offset=target.focus-dial.valueAsNumber
    const sharp=offset===0
    shutter.disabled=!sharp
    print.style.filter='blur('+Math.min(12,Math.abs(offset)*4)+'px)'
    get('scale').textContent=dial.valueAsNumber.toFixed(2).replace('.',',')+' m'
    dial.setAttribute('aria-valuetext',get('scale').textContent!)
    feedback.textContent=sharp?'Foco nítido. Dispare para revelar a chapa.':
      offset>0?'Aumente a distância de foco.':'Reduza a distância de foco.'
    if(sharp) cue('switch')
  }
  function open(){
    if(dialog.open || busy) return
    const selected=world.target()
    if(!selected) return
    target=selected
    get('subject').textContent=target.site.title
    dial.value='1'
    shutter.disabled=true
    focus.hidden=false
    reading.hidden=true
    close.textContent='Guardar câmera'
    feedback.textContent='Preparando a lente…'
    dialog.showModal()
    dial.focus()
  }
  function cleanup(){
    delete dialog.dataset.exposed
    film=target=undefined
    print.replaceChildren()
    answer.replaceChildren()
  }
  async function choose(index:number){
    if(!target || !film || busy) return
    const {site,sign}=target
    const negative=negatives[site.species]
    if(negative.correct!==index){
      feedback.textContent=negative.hint+' Observe de novo.'
      cue('paper')
      return
    }
    busy=true
    close.disabled=true
    const actor=world.actor(),seed=campaign.state.seed
    const contract=site===campaign.offer.site?campaign.offer.id:undefined
    feedback.textContent='Registrando no diário…'
    try {
      const saved=await campaign.execute(contract?
        {type:'evidence',id:contract,sign:0,actor}:
        {type:'fixed-evidence',species:site.species,sign:0,actor})
      if(signal.aborted) return
      if(saved!=='applied'){
        feedback.textContent='O registro não foi confirmado. Confira o diário ou tente de novo.'
        return
      }
      const kept=keepPhoto(film,seed,site.species,contract)
      updateBoard(campaign.state,campaign.offer,true)
      answer.replaceChildren()
      close.textContent='Voltar à investigação'
      feedback.textContent=sign.text+' '+(kept?'Foto anexada ao diário.':'Pista registrada. Sem espaço para a miniatura.')
    } finally {
      busy=false
      close.disabled=false
      if(dialog.open) close.focus()
    }
  }
  launch.addEventListener('click',open,options)
  dial.addEventListener('input',tune,options)
  get('less').addEventListener('click',()=>{dial.stepDown();tune()},options)
  get('more').addEventListener('click',()=>{dial.stepUp();tune()},options)
  dial.addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();shutter.click()}
  },options)
  shutter.addEventListener('click',()=>{
    if(!target || !film || focus.hidden || target.focus!==dial.valueAsNumber) return
    const negative=negatives[target.site.species]
    cue('shutter')
    focus.hidden=true
    reading.hidden=false
    get('detail').textContent=negative.detail
    feedback.textContent='Qual conclusão a foto permite tirar?'
    for(const [i,text] of negative.answers.entries()){
      const button=document.createElement('button')
      button.type='button'
      button.textContent=text
      button.onclick=()=>void choose(i)
      answer.append(button)
    }
    answer.querySelector('button')?.focus()
  },options)
  close.addEventListener('click',()=>dialog.close(),options)
  dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()},options)
  dialog.addEventListener('close',()=>{cleanup();world.resume()},options)
  signal.addEventListener('abort',()=>{dialog.close();cleanup()},{once:true})
  return {
    open,
    update(){
      const visible=!dialog.open && !!world.target()
      if(launch.hidden===visible) launch.hidden=!visible
    },
    frame(camera:PerspectiveCamera){
      if(!target || !dialog.open) return false
      const p=world.position(),at=target.sign.at
      camera.position.set(p.x,1.58,p.z)
      camera.lookAt(at.x,.24,at.z)
      return true
    },
    exposeView(view:HTMLCanvasElement){
      if(!target || film || !dialog.open) return
      const image=document.createElement('canvas')
      image.width=800
      image.height=480
      try {
        expose(image,view,target.site.species)
        film=image
        print.replaceChildren(image)
        tune()
      } catch {
        feedback.textContent='Não foi possível revelar a imagem. Aproxime-se e use B para registrar a pista.'
      }
      dialog.dataset.exposed='true'
    },
  }
}
