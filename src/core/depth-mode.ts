import { createShaftMode } from './shaft-mode'
import { shaftRoom } from '../mine/shaft'
import type { Scene, BoxGeometry, Texture } from 'three'
import { cue } from '../audio/effects'
import type { Exploration } from '../characters/exploration'
import { controlAt, gate, goal } from '../mine/depths'
import { Pursuit } from '../mine/pursuit'
import { createStalkerView } from '../mine/stalker-view'
import type { Interior } from '../world/blackwood/interior-data'
import type { createCampaignMode } from './campaign-mode'

export function createDepthMode(scene:Scene, box:BoxGeometry, campaign:ReturnType<typeof createCampaignMode>,
  exploration:Exploration, field:{room():string|undefined; usable():boolean; light():boolean; toggle():void; focus():void; finish():void},
  signal:AbortSignal,atlas:Texture|undefined,ride:(down:boolean)=>boolean) {
  const hud=document.getElementById('depth-hud')!
  const hint=document.getElementById('depth-hint')!
  const alert=document.getElementById('depth-alert')!
  const action=document.querySelector<HTMLButtonElement>('#depth-action')!
  const torch=document.querySelector<HTMLButtonElement>('#depth-light')!
  const foes=[new Pursuit('sombra'),new Pursuit('cego')]
  let view:ReturnType<typeof createStalkerView>|undefined
  let message='',remaining=0,busy=false
  function say(text:string) {message=text;remaining=3}
  const shaft=createShaftMode(scene,box,atlas,campaign,exploration,ride,say,field.finish,signal)
  function toggle() {
    if (!field.usable() || field.room()!=='galeria') return
    field.toggle()
    field.focus()
  }
  torch.addEventListener('click',toggle,{signal})
  action.addEventListener('click',async()=>{
    if (busy || !field.usable() || field.room()!=='galeria') return
    if (campaign.state.circuit===7) {
      field.focus()
      await shaft.use()
      return
    }
    const position={...exploration.hunter.position}
    const target=controlAt(position,campaign.state.circuit)
    if (!target) return
    busy=true
    field.focus()
    try {
      const result=await campaign.execute({type:'circuit',bit:target.bit,position,room:'galeria'}, true)
      if (signal.aborted) return
      if (result==='applied') {
        if (target.bit===4) {cue('success');field.finish();say('Bombas ligadas. O ruído parou.')}
        else {cue('breaker');say('Circuito ligado. '+goal(campaign.state.circuit))}
      } else say('Confira os circuitos em N ou tente novamente.')
    } finally {busy=false}
  },{signal})
  function release(){
    view?.dispose()
    view=undefined
    hud.hidden=true
  }
  signal.addEventListener('abort',release,{once:true})
  return {
    toggle,
    step(dt:number,room:Interior|undefined,pitch:number,quiet:boolean) {
      if (remaining>0) remaining-=dt
      if (room?.id!=='galeria' || !campaign.ready) return
      if (campaign.state.circuit===7) {shaft.step(dt,room);return}
      const hunter=exploration.hunter
      const beam={on:field.light(),yaw:exploration.yaw,pitch}
      for (const foe of foes) {
        const was=foe.state
        const hit=foe.step(dt,{position:hunter.position,speed:hunter.speed,quiet},beam,room.ground,campaign.state.circuit??0)
        if (hit) {
          const damage=Math.min(hit,Math.max(0,hunter.hp-1))
          exploration.damage(exploration.activeId,damage)
          say('Ataque no escuro · −'+damage+' PV. Recue até a passagem.')
          cue('impact')
        } else if (was!==foe.state) {
          if (foe.state==='warning') cue('heartbeat',foe.side*.38)
          else if (foe.state==='chasing') cue(foe.side<0?'whisper':'rattle',foe.side*.45)
          else if (foe.state==='faded') {cue('ice');say('A Sombra recuou. Você tem sete segundos.')}
        }
      }
    },
    frame(room:Interior|undefined,z:number,reduced:boolean) {
      shaft.frame(room,z,reduced)
      if (room===shaftRoom) {
        if (view) {view.dispose();view=undefined}
        return (campaign.state.shaft==='drained'||campaign.state.shaft==='safe') ? .03 : .24
      }
      if(room?.id!=='galeria') {
        if(view) release()
        return 0
      }
      const code=campaign.state.circuit??0
      view??=createStalkerView(scene,box,foes)
      view.render(code,reduced)
      return code===7?0:Math.min(1,Math.max(0,(gate+2-z)/5))
    },
    update(metrics:HTMLElement) {
      const p=exploration.hunter.position
      const inside=field.room()==='galeria'
      const code=campaign.state.circuit??0
      const visible=inside && field.usable() && p.z< -3 && (code!==7 || p.z < gate || remaining>0)
      if(hud.hidden===visible) hud.hidden=!visible
      if (!inside) return
      metrics.dataset.circuit=String(code)
      if (!visible) return
      const info=code===7?shaft.describe(metrics,remaining>0?message:''):undefined
      const target=info?shaft.target():controlAt(p,code)
      const lit=field.light()
      const foe=p.x<0?foes[0]!:foes[1]!
      const lane=p.z<gate && Math.abs(p.x)>1 && p.z>=-33
      const warning=!lane? p.z< -33?'Passagem de serviço · Cruze para o outro lado.':'Âmbar à esquerda • Azul à direita'
        :foe.state==='warning'?'Ataque iminente! Afaste-se.'
        :foe.state==='held'?'Mantenha o feixe · '+Math.floor(foe.exposure/.85*100)+'%'
        :foe.state==='faded'?'Passagem livre por alguns segundos.'
        :foe.kind==='sombra'?'Sombra · Mire a lanterna na criatura.'
        :foe.state==='chasing'?'O Cego ouviu você! Afaste-se e agache.'
        :'O Cego ouve passos. Segure K para andar agachado.'
      const text=info?.text??(remaining>0 && foe.state!=='warning'?message:warning)
      const task=info?.title??(code===3?'Chave geral · Atrás da grade':code===1?'Falta o circuito azul':code===2?'Falta o circuito âmbar':'Circuitos 0/2 · Siga os trilhos')
      if (hint.textContent!==task) hint.textContent=task
      if (alert.textContent!==text) alert.textContent=text
      hud.dataset.danger=String(info?.danger??(lane && foe.state==='warning'))
      metrics.dataset.shadow=code===7?'faded':foes[0]!.state
      metrics.dataset.listener=code===7?'faded':foes[1]!.state
      if (torch.getAttribute('aria-pressed')!==String(lit)) {
        torch.textContent=lit?'Apagar lanterna · F':'Acender lanterna · F'
        torch.setAttribute('aria-pressed',String(lit))
      }
      if (action.hidden===!!target) action.hidden=!target
      if (action.disabled!==(busy||shaft.busy)) action.disabled=busy||shaft.busy
      if (target && action.textContent!==target.label) action.textContent=target.label
    },
  }
}
