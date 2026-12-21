import type { BoxGeometry, Scene, Texture } from 'three'
import { cue } from '../audio/effects'
import type { Exploration } from '../characters/exploration'
import { drained, fighting, impactRadius, lift, miners, near, objective, shaftRoom, shaftTarget, shaftTitle, Undertow, wet } from '../mine/shaft'
import type { ShaftAction } from '../mine/shaft'
import { createLift, createShaftView } from '../mine/shaft-view'
import type { Interior } from '../world/blackwood/interior-data'
import type { createCampaignMode } from './campaign-mode'

export function createShaftMode(scene:Scene,box:BoxGeometry,atlas:Texture|undefined,
  campaign:ReturnType<typeof createCampaignMode>,exploration:Exploration,ride:(down:boolean)=>boolean,
  say:(text:string)=>void,finish:()=>void,signal:AbortSignal) {
  let view:ReturnType<typeof createShaftView>|undefined
  let cage:ReturnType<typeof createLift>|undefined
  let boss=new Undertow(),time=0,busy=false
  const travel=[12.2,12.2]
  const here=()=>exploration.hunter.position
  const stage=()=>campaign.state.shaft
  function release(){
    view?.dispose()
    cage?.dispose()
    cage=view=undefined
  }
  signal.addEventListener('abort',release,{once:true})
  function transfer(down:boolean) {
    if (!ride(down)) return
    boss=new Undertow()
    time=0
    travel.fill(12.2)
    const viewport=document.getElementById('viewport')
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      viewport?.animate([{opacity:.12,transform:'translateY('+(down?'-':'')+'10px)'},{opacity:1,transform:'translateY(0)'}],{duration:580,easing:'ease-out'})
    cue('winch')
    say(down?'Nível inferior · A água reduz seu passo.':stage()==='safe'?'Lara e Davi estão a salvo.':'Progresso salvo. Volte pelo elevador.')
  }
  async function save(event:ShaftAction['event']) {
    if (busy) return
    busy=true
    try {
      const result=await campaign.execute({type:'shaft',room:'galeria',position:{...here()},event}, true)
      if (signal.aborted) return
      if (result!=='applied') {say('Não foi possível registrar a ação. Tente de novo.');return}
      if (event==='escape') {
        transfer(false)
        finish()
        cue('success')
      } else if (typeof event==='string') {
        const i=event==='lara'?0:1
        travel[i]=.01
        cue('breaker')
        say(i===0?'Lara · “As correntes prendem aquela coisa aqui.”':'Davi · “Bata no ferro e saia antes da onda!”')
      } else {
        cue(drained(stage())?'success':'chain')
        say(drained(stage())?'O Afogado afundou. A água escoou.':'Uma corrente se rompeu. Cuidado com o próximo golpe!')
      }
    } finally {busy=false}
  }
  function target() {
    if (campaign.state.circuit!==7) return
    if (here().z> -47) return near(here(),lift,2.15)?{id:'down',label:'Descer ao Poço Nove'} as const:undefined
    const action=shaftTarget(here(),stage())
    if (action?.id==='strike'&&(boss.attack||boss.recovery>0)) return
    return action
  }
  return {
    get busy(){return busy},
    target,
    async use() {
      const t=target()
      if (busy||!t) return
      if (t.id==='down') transfer(true)
      else if (t.id==='up') {
        if (stage()==='drained') await save('escape')
        else transfer(false)
      } else if (t.id==='strike') {
        if (boss.strike(here(),stage())) cue('chain')
      } else await save(t.id)
    },
    step(dt:number,room?:Interior) {
      if (room!==shaftRoom) return
      time+=dt
      for (let i=0;i<miners.length;i++) travel[i]=Math.min(12.2,travel[i]!+dt*3.4)
      if (busy) return
      const event=boss.step(dt,here(),stage())
      if (!event) return
      if (event==='warning') {cue('heartbeat');return}
      cue('surge')
      if (event==='hurt') {
        const loss=Math.min(18,Math.max(0,exploration.hunter.hp-1))
        exploration.damage(exploration.activeId,loss)
        say('Onda · −'+loss+' PV. Saia do círculo vermelho e tente de novo.')
      } else if (event!=='miss') void save(event)
    },
    frame(room:Interior|undefined,z:number,reduced:boolean) {
      if (room===shaftRoom) {
        view??=createShaftView(scene,box,atlas)
        view.render(stage(),boss,time,travel,reduced)
      } else if (view) {view.dispose();view=undefined}
      const show=room?.id==='galeria' && room!==shaftRoom && campaign.state.circuit===7 && z< -20
      if (show) cage??=createLift(scene,box)
      else if (cage) {cage.dispose();cage=undefined}
    },
    describe(metrics:HTMLElement,message:string) {
      const p=here(),s=stage(),lower=p.z< -47
      const attack=lower?boss.attack:undefined
      const danger=!!attack&&near(p,attack.target,impactRadius)
      metrics.dataset.floor=lower?'shaft':'gallery'
      metrics.dataset.shaft=s??'start'
      metrics.dataset.wave=attack?danger?'danger':'clear':boss.recovery>0?'rest':'idle'
      metrics.dataset.wet=String(lower&&wet(p,s))
      if (!lower) return {
        title:s==='safe'?'Poço Nove · Concluída':'Energia restaurada · Poço Nove',
        text:message||(s==='safe'?'Lara e Davi estão a salvo.':'O elevador fica no centro da passagem do fundo.'),
        danger:false,
      }
      const title=fighting(s)?'O Afogado · '+(s==='pair'?'2 correntes':'1 corrente'):shaftTitle+' · '+(drained(s)?'Drenado':s?'1/2 a salvo':'0/2 a salvo')
      const warning=attack?(danger?'Saia do círculo! ':'Fique fora do círculo · ')+attack.remaining.toFixed(1)+' s':undefined
      const advice=boss.recovery>0?'Aguarde a onda passar.':objective(s)
      return {title,text:warning||message||advice,danger}
    },
  }
}
