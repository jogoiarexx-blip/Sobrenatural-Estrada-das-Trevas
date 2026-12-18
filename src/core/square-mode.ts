import type {Scene,BoxGeometry} from 'three'
import { cue } from '../audio/effects'
import { broadcastCode,frequencyClue,haunting,inReach,squareGoal } from '../missions/frequency'
import { dailyMinute,formatClock,maximumMinute,periodAt } from '../world/environment/cycle'
import { onDuty,squareSites } from '../world/region/square'
import type { SquareSite } from '../world/region/square'
import { createOperator } from '../world/region/square-view'
import type { Point } from '../world/training-ground'
import type { createCampaignMode } from './campaign-mode'

type Field={
  position():Point;minute():number;usable():boolean;outside():boolean;ready(z:number):boolean
  focus():void;finish():void
}

export function createSquareMode(scene:Scene,box:BoxGeometry,campaign:ReturnType<typeof createCampaignMode>,field:Field,signal:AbortSignal) {
  const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById('square-'+id) as T
  const dialog=get<HTMLDialogElement>('dialog'),action=get<HTMLButtonElement>('action')
  const header=get('title'),stamp=get('stamp'),story=get('story'),clues=get('clues'),result=get('result')
  const buttons=get('options'),back=get<HTMLButtonElement>('back'),face=get('face')
  const dial=get<HTMLInputElement>('dial'),display=get('display')
  let ghost:ReturnType<typeof createOperator>|undefined
  let busy=false,audible=false
  let record:HTMLButtonElement|undefined
  const minute=()=>Math.floor(field.minute())
  const sites=Object.keys(squareSites) as SquareSite[]
  function current() {
    if (!campaign.ready||!field.usable()) return
    const p=field.position()
    if (Math.abs(p.z+1405)>9) return
    return sites.find(id=>inReach(id,p)&&field.ready(squareSites[id].z))
  }
  function close(){
    if(busy) return
    dialog.close()
    field.focus()
  }
  function tuning(){
    display.textContent=dial.value+' kHz'
    dial.setAttribute('aria-valuetext',display.textContent)
    result.textContent=''
    cue('switch')
  }
  const listeners={signal}
  dial.addEventListener('input',tuning,listeners)
  function turn(sign:number) {
    if (busy) return
    if (sign>0) dial.stepUp()
    else dial.stepDown()
    tuning()
  }
  get('lower').addEventListener('click',()=>turn(-1),listeners)
  get('higher').addEventListener('click',()=>turn(1),listeners)
  back.addEventListener('click',close,listeners)
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()},listeners)
  signal.addEventListener('abort',()=>{ghost?.dispose();dialog.close();action.hidden=true;buttons.replaceChildren()},{once:true})
  function add(label:string,run:()=>void){
    const button=document.createElement('button')
    button.type='button'
    button.textContent=label
    button.onclick=()=>{if(!busy)run()}
    buttons.append(button)
    return button
  }
  async function submit(site:SquareSite,waitUntil?:number) {
    if (busy||!dialog.open) return
    const now=minute(),position={...field.position()}
    if (!inReach(site,position)) return
    if (!waitUntil&&site==='receiver'&&dial.valueAsNumber!==broadcastCode(campaign.state.seed).target){
      cue('error')
      result.textContent='Só estática. Aplique a correção de Davi à leitura de Lara.'
      dial.focus()
      return
    }
    busy=back.disabled=dial.disabled=true
    try {
      const status=waitUntil ? await campaign.execute({type:'world-time',minute:waitUntil}) :
        await campaign.execute({type:'frequency',site,position,minute:now,dial:dial.valueAsNumber})
      if (signal.aborted) return
      if(status!=='applied'){result.textContent='Não foi possível confirmar. Confira a missão em N e tente de novo.';return}
      if(waitUntil) {
        cue('nightBird')
        dialog.close()
        field.focus()
        return
      }
      if (site==='receiver') {
        buttons.replaceChildren()
        face.hidden=true
        field.finish()
        cue('success')
        story.textContent='Silas · “Dois capacetes no elevador. Os dois aqui em cima. Pode encerrar o turno.”'
        result.textContent='A voz da praça · Caso encerrado. O operador deixou o rádio em silêncio.'
      } else {
        record?.remove()
        cue('record')
        result.textContent='Pista salva em N. '+squareGoal(campaign.state)
      }
    } finally {
      busy=back.disabled=dial.disabled=false
      if(dialog.open)back.focus()
    }
  }
  function open(){
    const site=current()
    if (!site||busy||dialog.open) return
    const state=campaign.state,now=minute(),stage=state.frequency??0
    const rescued=state.shaft==='safe'
    const night=haunting(state,now)
    field.focus()
    header.textContent=squareSites[site].name
    stamp.textContent='RAVEN FALLS   /   '+formatClock(now)
    dialog.dataset.site=site
    face.hidden=true
    buttons.replaceChildren()
    record=undefined
    clues.replaceChildren()
    result.textContent=''
    const note=(text:string)=>{
      const p=document.createElement('p')
      p.textContent=text
      clues.append(p)
    }
    if(site==='receiver') {
      stamp.textContent+='   /   AM'
      story.textContent=stage===7?'Silas encerrou o turno. A agulha está parada em '+broadcastCode(state.seed).target+' kHz.':
        night?'Uma voz atravessa o chiado. “Poço Nove, respondam. Quantos conseguiram subir?”':
        'A placa indica que a chamada noturna vai das 20h às 05h30.'
      if(stage&1) note(frequencyClue(state.seed,'cafe'))
      if(stage&2) note(frequencyClue(state.seed,'farol'))
      if (night&&stage===3) {
        face.hidden=false
        dial.value='690'
        tuning()
        add('Transmitir resposta',()=>void submit(site))
      } else if(stage!==7) note(squareGoal(state))
      if(night)cue('whisper')
    } else {
      const cafe=site==='cafe',open=onDuty(site,now)
      stamp.textContent+='   /   '+(open?'ABERTO':'PLANTÃO ENCERRADO')
      story.textContent=cafe?
        'Bia Ramos · 06h às 21h. '+(open?'“Sente um pouco. O próximo turno chega logo.”':'O banco da varanda fica disponível à noite.'):
        'Otávio Vale · 16h às 02h. '+(open?'“Esse aparelho só recebe a frequência da mina depois das oito da noite.”':'O caderno de manutenção fica no balcão.')
      if (stage===7) story.textContent=cafe?'Bia Ramos · “Hoje até o último café saiu quente.”':'Otávio Vale · “Gravei a despedida do Silas. Quer ouvir como a linha ficou?”'
      if (!rescued) note(cafe?'Há duas canecas intocadas. Os donos ainda estão no Poço Nove.':'Otávio procura notícias da equipe presa no Poço Nove.')
      else if(stage===7) note(cafe?'As duas canecas estão vazias. Um bilhete diz “Obrigado por trazer nossos amigos de volta”.':'A última chamada de Silas foi entregue às famílias.')
      else {
        note(frequencyClue(state.seed,site))
        if (!(stage&(cafe?1:2))) record=add(cafe?'Guardar recibo de Lara':'Copiar anotação de Davi',()=>void submit(site))
        else note('Já registrado em N.')
      }
      if (cafe) {
        const target=periodAt(now)==='night'?390:1230
        const next=now+((target-dailyMinute(now)+1440)%1440||1440)
        if(next<=maximumMinute)add('Esperar até '+formatClock(next),()=>void submit('cafe',next))
      } else add('Ouvir a faixa AM',()=>{
        cue(night?'whisper':'tuning')
        result.textContent=night?'“Poço Nove, respondam…” O som vem do receptor na praça.':'O rádio capta apenas o ruído da linha.'
      })
    }
    dialog.showModal()
  }
  action.addEventListener('click',open,listeners)
  return {
    update(metrics:HTMLElement) {
      const site=current()
      if (action.hidden===!!site)action.hidden=!site
      if(site&&action.textContent!==squareSites[site].name) action.textContent=squareSites[site].name
      const stage=String(campaign.state.frequency??0)
      if(metrics.dataset.frequency!==stage)metrics.dataset.frequency=stage
    },
    frame(t:number,reduced:boolean){
      const p=field.position()
      const q=squareSites.receiver
      const visible=field.outside()&&Math.abs(p.z-q.z)<36&&Math.abs(p.x-q.x)<36&&
        campaign.ready&&haunting(campaign.state,minute())&&field.ready(q.z)
      if(!visible){
        if(ghost){ghost.dispose();ghost=undefined}
        audible=false
        return
      }
      ghost??=createOperator(scene,box)
      ghost.update(t,reduced)
      const d=Math.hypot(p.x-q.x,p.z-q.z)
      if (d<8&&!audible){cue('whisper');audible=true}
      if (d>12) audible=false
    },
  }
}
