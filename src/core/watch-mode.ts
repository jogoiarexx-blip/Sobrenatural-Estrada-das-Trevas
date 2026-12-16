import type { Scene } from 'three'
import type { SceneResources } from '../world/scene-resources'
import type { Point } from '../world/training-ground'
import type { HunterId } from '../characters/exploration'
import type { createCampaignMode } from './campaign-mode'
import type { WatchAction } from '../missions/watchlight'
import { canUseWatch, desk, lastLetter, mast, reference, watchActions, watchGoal } from '../missions/watchlight'
import { createWatchView } from '../world/region/watch-view'
import { cue } from '../audio/effects'

const steps = {
  start:['Poste da Vigília','O vidro está quente. Sob a lente há um recibo postal e um recado de Bob. “A luz guarda as pegadas de quem passou aqui. A bobina de reposição está no armário do bunker.”','Retirar lente âmbar'],
  lens:['Armário de componentes','Na gaveta de cima, um carretel com o selo da Rodovia 17. A etiqueta traz o mesmo número do recibo postal.','Levar bobina de cobre'],
  coil:['Farol de vigília','Lente âmbar + bobina de cobre. Ajuste a onda verde até cobrir o traço pontilhado da gravação.','Montar farol'],
  built:['Poste da Vigília','O encaixe está vazio. Na madeira, uma inscrição antiga. “Nenhuma carta volta sem ter encontrado o destinatário.”','Acender o farol'],
  lit:['Correio de Blackwood','O couro está seco apesar da grama molhada. Há uma fita com o selo do bunker e uma carta para a mãe do carteiro.','Ler carta e transmitir fita'],
} as const
const receipts = {
  start:'Lente âmbar recuperada.', lens:'Bobina de cobre recuperada.', coil:'Farol montado. Experiência em fabricação registrada.',
  built:'Um rastro de luz atravessa o mato.', lit:'Fita recebida. Experiência em investigação registrada.',
}

interface Field {
  position():Point
  room():string|undefined
  usable():boolean
  actor():HunterId
  ready(z:number):boolean
  focus():void
  follow():void
  terminal():void
  setLight(color:number):void
  flush():Promise<boolean>
}
function trace(pulses:number,height:number) {
  const points=[]
  for(let i=0;i<=160;i++) points.push(3*i+','+(65-12*height*Math.sin(i*Math.PI*pulses/80)).toFixed(1))
  return points.join(' ')
}
export function createWatchMode(scene:Scene,assets:SceneResources,campaign:ReturnType<typeof createCampaignMode>,
  field:Field,signal:AbortSignal) {
  const button=document.querySelector<HTMLButtonElement>('#watch-action')!
  const dialog=document.querySelector<HTMLDialogElement>('#watch-dialog')!
  const heading=dialog.querySelector('h2')!
  const text=dialog.querySelector('p')!
  const scope=dialog.querySelector('section')!
  const pulses=dialog.querySelector<HTMLInputElement>('#watch-pulses')!
  const height=dialog.querySelector<HTMLInputElement>('#watch-height')!
  const referenceLine=scope.querySelector('#watch-reference')!
  const activeLine=scope.querySelector('#watch-trace')!
  const status=dialog.querySelector<HTMLElement>('[role=status]')!
  const confirm=dialog.querySelector<HTMLButtonElement>('#watch-confirm')!
  const close=dialog.querySelector<HTMLButtonElement>('#watch-close')!
  let view:ReturnType<typeof createWatchView>|undefined
  let pending:WatchAction|undefined
  let busy=false
  const settings=()=>({pulses:pulses.valueAsNumber,height:height.valueAsNumber})
  function tune() {
    const target=reference(campaign.state.seed)
    const current=settings()
    activeLine.setAttribute('points',trace(current.pulses,current.height))
    scope.querySelector('#watch-values')!.textContent='Pulsos '+current.pulses+' de '+target.pulses+'   ·   Ganho '+current.height+' de '+target.height
    const aligned=target.pulses===current.pulses && target.height===current.height
    confirm.disabled=busy||!aligned
    scope.classList.toggle('aligned',aligned)
    status.textContent=aligned?'Sinal alinhado. Pronto para montar.':'Use as setas ou arraste os dois ajustes.'
  }
  function nearby() {
    if (!campaign.ready || !field.usable()) return false
    const room=field.room()
    return canUseWatch(campaign.state,room,field.position()) && (!!room || field.ready(field.position().z))
  }
  function atTerminal() {
    if (!campaign.ready || campaign.state.watch==='coil' || field.room()!=='bunker' || !field.usable()) return false
    const p=field.position()
    return Math.hypot(p.x-desk.x,p.z-desk.z)<=2.65
  }
  function show() {
    if (atTerminal()) {field.terminal();return}
    const step=campaign.state.watch??'start'
    if (step==='delivered'||dialog.open||!nearby()) return
    pending={type:'watch',step,room:field.room(),position:{...field.position()},actor:field.actor()}
    const [title,description,action]=steps[step]
    heading.textContent=title
    text.textContent=description
    confirm.textContent=action
    confirm.hidden=confirm.disabled=false
    status.textContent=''
    scope.hidden=step!=='coil'
    if (!scope.hidden) {
      const mark=reference(campaign.state.seed)
      referenceLine.setAttribute('points',trace(mark.pulses,mark.height))
      pulses.value=height.value='1'
      tune()
    }
    field.focus()
    dialog.showModal()
    if (!scope.hidden) pulses.focus()
    cue(step==='coil'?'tuning':'drawer')
  }
  function hide() {
    if (busy) return
    dialog.close()
    pending=undefined
    field.focus()
  }
  async function submit() {
    const command=pending
    if (!command||busy||!dialog.open||confirm.disabled) return
    if (command.step==='coil') command.settings=settings()
    busy=close.disabled=confirm.disabled=pulses.disabled=height.disabled=true
    status.textContent='Registrando…'
    try {
      const changed=await field.flush() && !signal.aborted ? await campaign.execute(command) : 'failed'
      if (signal.aborted) return
      if (changed!=='applied') {
        status.textContent='Não foi possível registrar. Confira a etapa no diário e tente novamente.'
        confirm.disabled=false
        return
      }
      pending=undefined
      scope.hidden=confirm.hidden=true
      heading.textContent=command.step==='lit'?'A carta de amanhã':watchActions[command.step]
      text.textContent=command.step==='lit'?lastLetter:watchGoal(campaign.state)
      status.textContent=receipts[command.step]+(command.step==='lit'?' Central de escuta ativa em N → Missões paralelas.':'')
      field.follow()
      cue(command.step==='lit'?'success':command.step==='built'?'emf':command.step==='coil'?'repair':'record')
    } finally {
      busy=close.disabled=pulses.disabled=height.disabled=false
      if (dialog.open) close.focus()
    }
  }
  for (const dial of [pulses,height]) dial.addEventListener('input',()=>{
    tune()
    cue(confirm.disabled?'click':'record')
  },{signal})
  button.addEventListener('click',show,{signal})
  confirm.addEventListener('click',()=>void submit(),{signal})
  close.addEventListener('click',hide,{signal})
  dialog.addEventListener('cancel',e=>{e.preventDefault();hide()},{signal})
  signal.addEventListener('abort',()=>{dialog.close();button.hidden=true;view?.dispose()},{once:true})
  return {
    update(metrics:HTMLElement) {
      const step=campaign.state.watch??'start'
      if (metrics.dataset.watch!==step) metrics.dataset.watch=step
      field.setLight(step==='start'?0xffe38e:step==='lit'||step==='delivered'?0x6effff:0x455655)
      const label=atTerminal() ? step==='delivered'?'Consultar central de escuta':'Consultar registro do poste'
        : step!=='delivered' && nearby() ? watchActions[step] : ''
      if (button.hidden===!!label) button.hidden=!label
      if (label && button.textContent!==label) button.textContent=label
    },
    frame(z:number,time:number,reduced:boolean) {
      if (campaign.state.watch!=='lit') {
        if (view) {view.dispose();view=undefined}
        return
      }
      const near=campaign.ready && Math.abs(z-mast.z)<55 && !field.room() && field.ready(mast.z)
      if (near) view??=createWatchView(scene,assets,campaign.state.seed)
      view?.show(near,time,reduced)
    },
  }
}
