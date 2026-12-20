import type { Object3D, PerspectiveCamera, Scene } from 'three'
import type { Point } from '../world/training-ground'
import type { SceneResources } from '../world/scene-resources'
import type { TrainingCar } from '../vehicles/training-car'
import type { createCampaignMode } from './campaign-mode'
import { cue } from '../audio/effects'
import { transmit } from '../ui/dispatch'
import { goodIds, goods, bagLimit } from '../economy/market'
import { createRescueView } from '../world/region/rescue-view'
import { badge, cargoLimit, complete, emptyCargo, examined, imprint, present, rescueGoal,
  rescueStop, rescueTitle, sites, totalCargo } from '../missions/road-rescue'
import type { RescueAction, Site } from '../missions/road-rescue'

interface Field {
  position():Point
  usable():boolean
  outside():boolean
  ready(z:number):boolean
  follow():void
  focus():void
  flush():Promise<boolean>
}

export function createRescueMode(scene:Scene, rear:Object3D, resources:SceneResources, car:TrainingCar,
  campaign:ReturnType<typeof createCampaignMode>, field:Field, signal:AbortSignal) {
  let view:ReturnType<typeof createRescueView> | undefined
  const trunk=document.querySelector<HTMLButtonElement>('#trunk-open')!
  const approach=document.querySelector<HTMLButtonElement>('#rescue-action')!
  const dialog=document.querySelector<HTMLDialogElement>('#rescue-dialog')!
  const heading=dialog.querySelector('h2')!
  const label=dialog.querySelector('small')!
  const body=dialog.querySelector<HTMLElement>('#rescue-body')!
  const status=dialog.querySelector<HTMLElement>('[role=status]')!
  const close=dialog.querySelector('button')!
  let busy=false
  let site:Site|undefined
  let alerted=false
  const atCar=()=>car.stopped && car.withinReach(field.position()) && field.ready(car.pose.z)
  function nearby() {
    const {rescue,seed}=campaign.state
    if (!rescue || complete(rescue)) return
    const p=field.position()
    for (const i of [0,1] as const) {
      const point=sites[i]
      if (present(rescue,seed,i) && Math.hypot(p.x-point.x,p.z-point.z)<=2.8 && field.ready(point.z)) return i
    }
  }
  function element(tag:string,text:string,style='') {
    const el=document.createElement(tag)
    el.textContent=text
    if (style) el.className=style
    return el
  }
  function button(title:string,command:()=>void,disabled=false) {
    const b=document.createElement('button')
    b.type='button'
    b.textContent=title
    b.disabled=busy||disabled
    b.onclick=command
    return b
  }
  function exit() {
    if (busy) return
    if (site===undefined) cue('carDoor')
    dialog.close()
    field.focus()
  }
  function render() {
    const {economy,seed,rescue}=campaign.state
    body.replaceChildren()
    if (site===undefined) {
      const cargo=campaign.state.cargo??emptyCargo
      const count=totalCargo(cargo)
      label.textContent='SEDÃ  •  ESTOQUE COMPARTILHADO'
      heading.textContent='Porta-malas'
      const meter=element('div','','cargo-meter')
      meter.setAttribute('aria-hidden','true')
      for (let i=0;i<cargoLimit;i++) meter.append(element('i','',i<count?'filled':''))
      body.append(element('p',count+' de '+cargoLimit+' espaços ocupados','cargo-total'),meter)
      for (const good of goodIds) {
        const row=element('div','','cargo-item')
        const info=element('div','')
        const name=goods[good].name
        info.append(element('strong',name),element('span','Equipe '+economy.bag[good]+'   ·   Sedã '+cargo[good]))
        row.append(info)
        for (const direction of ['store','take'] as const) {
          const store=direction==='store'
          const disabled=store ? !economy.bag[good] || count>=cargoLimit : !cargo[good] || economy.bag[good]>=bagLimit
          const control=button(store?'Guardar':'Retirar',()=>void submit({type:'cargo',good,direction}),disabled)
          control.dataset.transfer=direction+'-'+good
          control.setAttribute('aria-label',control.textContent+' '+name)
          row.append(control)
        }
        body.append(row)
      }
      const note=element('section','','kit-note')
      note.append(element('small','PLANTÃO  /  BLACKWOOD'),element('h3',rescueTitle))
      if (!rescue) {
        note.append(element('p','“Aqui é Vera. Caí na curva entre o poste da Vigília e o motel. Tem alguém repetindo o que eu digo. Até a minha respiração.”'),
          element('p','A maleta de resgate traz uma impressão da pulseira de Vera. Leve-a até o acostamento.'),
          button('Levar maleta e marcar no GPS',()=>void submit({type:'rescue',kind:'pack'})))
      } else {
        note.append(element('p',rescueGoal(rescue)))
        if (!complete(rescue)) note.append(button('Seguir para a curva',()=>{field.follow();exit()}))
      }
      body.append(note)
      return
    }
    if (!rescue) return
    const here=site
    const gone=!present(rescue,seed,here)
    label.textContent='CURVA DOS PINHEIROS  /  '+sites[here].name.toUpperCase()
    heading.textContent=complete(rescue)?'Vera está a salvo':gone?'Só restou a voz':'Vera Lins'
    if (gone) {
      body.append(element('p',complete(rescue)?'“Minha irmã disse que me viu na estrada ontem. Mas ontem eu nem tinha saído de casa.”':
        'A mão atravessa a maleta. A figura se desfaz e uma segunda voz pede ajuda alguns metros adiante.'),
        element('p',rescueGoal(rescue)))
      return
    }
    body.append(element('p',here===0?'“Desligue a lanterna. Quando a luz bate nela, ela aprende mais uma palavra.”':
      '“Não olhe para a luz dela. Ela já sabe meu nome. Olhe para o meu pulso.”'))
    const comparison=element('section','','kit-note')
    comparison.append(element('small','IMPRESSÃO NA CERA DA MALETA'),element('b',imprint(seed),'wax-id'),
      element('p','O metal deixou os números na ordem inversa. Leia a impressão da direita para a esquerda.'))
    for (const i of [0,1] as const) {
      comparison.append(element('div',sites[i].name+'  ·  '+(examined(rescue,i)?badge(seed,i):'— — —'),'bracelet'))
    }
    body.append(comparison,element('p',rescueGoal(rescue)))
    if (!examined(rescue,here)) body.append(button('Examinar pulseira',()=>void submit({
      type:'rescue',kind:'inspect',site:here,position:{...field.position()},
    })))
    else if (rescue==='compared'||rescue==='exposed') body.append(button('Entregar a maleta aqui',()=>void submit({
      type:'rescue',kind:'help',site:here,position:{...field.position()},
    })))
  }
  async function submit(command:RescueAction) {
    if (busy || !dialog.open || (site===undefined ? !atCar() : site!==nearby())) return
    busy=true
    close.disabled=true
    status.textContent='Registrando…'
    for (const control of body.querySelectorAll('button')) control.disabled=true
    const before=campaign.state.relations?.regions.blackwood??0
    try {
      const result=await field.flush() && !signal.aborted ? await campaign.execute(command) : 'failed'
      if (signal.aborted) return
      if (result!=='applied') { status.textContent='Não foi possível registrar a ação. Tente novamente.'; return }
      if (command.type==='cargo') {
        cue('drawer')
        status.textContent=goods[command.good].name+(command.direction==='store'?' no porta-malas.':' com a equipe.')
      } else if (command.kind==='pack') {
        field.follow()
        cue('gps')
        status.textContent='Maleta recolhida. A curva está marcada no GPS.'
      } else if (command.kind==='inspect') {
        cue('record')
        status.textContent='Pulseira registrada no diário.'
      } else if (complete(campaign.state.rescue)) {
        field.follow()
        cue('success')
        status.textContent='Confiança de Blackwood +'+((campaign.state.relations?.regions.blackwood??0)-before)
      } else {
        cue('emf')
        status.textContent='A maleta ainda está com você.'
      }
    } finally {
      busy=false
      close.disabled=false
      if (!signal.aborted) {
        render()
        const repeat=command.type==='cargo' && body.querySelector<HTMLButtonElement>(
          'button[data-transfer="'+command.direction+'-'+command.good+'"]:enabled')
        if (dialog.open) (repeat||close).focus({preventScroll:true})
      }
    }
  }
  function open(point?:Site) {
    if (dialog.open || !campaign.ready || !field.usable() || (point===undefined ? !atCar() : nearby()!==point)) return
    site=point
    field.focus()
    dialog.dataset.mode=point===undefined?'trunk':'road'
    status.textContent=''
    render()
    dialog.showModal()
    cue(point===undefined?'drawer':'voice')
  }
  trunk.addEventListener('click',()=>open(),{signal})
  approach.addEventListener('click',()=>{const i=nearby(); if (i!==undefined) open(i)},{signal})
  close.addEventListener('click',exit,{signal})
  dialog.addEventListener('cancel',e=>{e.preventDefault();exit()},{signal})
  signal.addEventListener('abort',()=>{
    dialog.close()
    trunk.hidden=approach.hidden=true
    body.replaceChildren()
    view?.dispose()
  },{once:true})
  return {
    open:()=>open(),
    frame(camera:PerspectiveCamera,z:number,reduced:boolean,time:number) {
      const {rescue}=campaign.state
      const near=!!rescue && !complete(rescue) && field.outside() && Math.abs(z-rescueStop)<60 && field.ready(rescueStop)
      const open=dialog.open && site===undefined
      if (!view) {
        if (!near && !open) return false
        view=createRescueView(scene,rear,resources)
      }
      if (near && !alerted && Math.abs(z-rescueStop)<29 && !dialog.open) {
        alerted=true
        transmit('Vera','Aqui! Estou perto dos marcos… dos marcos…')
      }
      return view.frame(camera,car.pose,campaign.state,open,near,reduced,time)
    },
    update(metrics:HTMLElement) {
      const usable=campaign.ready && field.usable()
      const i=usable ? nearby() : undefined
      const showTrunk=usable && atCar()
      if (trunk.hidden===showTrunk) trunk.hidden=!showTrunk
      if (approach.hidden===(i!==undefined)) approach.hidden=i===undefined
      if (i!==undefined) {
        const name='Falar com Vera · '+sites[i].name
        if (approach.textContent!==name) approach.textContent=name
      }
      const stage=campaign.state.rescue??'none'
      if (metrics.dataset.rescue!==stage) metrics.dataset.rescue=stage
    },
  }
}
