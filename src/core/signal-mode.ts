import { squareLine } from '../missions/frequency'
import type { Campaign } from '../missions/campaign'
import { locals } from '../world/region/square'
import type { Local } from '../world/region/square'
import { Color, InstancedMesh, Object3D } from 'three'
import type { Scene } from 'three'
import type { HunterId } from '../characters/exploration'
import { cue } from '../audio/effects'
import { transmit } from '../ui/dispatch'
import { distance } from '../ai/local-navigation'
import { receivers, signalAnswer, signalBlock, signalEnding, signalSteps, signalTitle, transcript } from '../missions/crews'
import type { SignalAction } from '../missions/crews'
import type { SceneResources } from '../world/scene-resources'
import { cityAt } from '../world/region/places'
import { staff } from '../world/region/roster'
import type { Worker } from '../world/region/roster'
import type { Destination } from '../world/region/roads'
import { roadNodes } from '../world/region/roads'
import type { Point } from '../world/training-ground'
import type { createTeamMode } from './team-mode'
import type { createCampaignMode } from './campaign-mode'

type Resident = Point & {local?:Local;activity?:string;stop:string;worker?:Worker;visible:boolean;late:boolean}
interface Field {
  minute():number
  team:ReturnType<typeof createTeamMode>
  residents:Resident[]
  position():Point
  active():HunterId
  ready(z:number):boolean
  outside():boolean
  usable():boolean
  focus():void
  follow():void
  route(destination:Destination):void
}

function payphone(scene:Scene, resources:SceneResources, origin:Point) {
  const model = new InstancedMesh(resources.box,resources.stripe,20)
  const pivot = new Object3D()
  const color = new Color()
  model.count = 0
  function part(x:number,y:number,z:number,w:number,h:number,d:number,paint:number) {
    pivot.position.set(x,y,z)
    pivot.scale.set(w,h,d)
    pivot.updateMatrix()
    model.setMatrixAt(model.count,pivot.matrix)
    model.setColorAt(model.count++,color.setHex(paint))
  }
  part(0,.45,0,.17,.86,.18,0x303537)
  part(0,.10,0,.49,.10,.43,0x535653)
  part(0,1.29,0,.65,1.08,.42,0xb64a25)
  part(0,1.32,.21,.52,.85,.04,0x242f35)
  part(0,1.90,0,.81,.12,.69,0x363d3b)
  part(0,1.69,.24,.42,.055,.03,0xffce75)
  part(-.15,1.33,.29,.064,.42,.10,0x090f12)
  for (const y of [1.13,1.53]) part(-.15,y,.32,.13,.10,.12,0x13191d)
  for (const x of [.02,.10,.18]) for (const y of [1.15,1.25,1.35,1.45]) part(x,y,.256,.052,.061,.028,0xc3b89e)
  model.position.set(origin.x,0,origin.z)
  model.visible = false
  scene.add(model)
  return model
}

const leads = {
  mercado: [
    ['Celso','A casa da família Leal ainda tem uma fita. Fale com Mara antes de bater à porta.','leal'],
    ['Raquel','Se o motor falhar, tente a garagem de Raven Falls. Fica no pátio do trem.','garagem'],
  ],
  posto: [
    ['Isa','O hóspede mandou uma encomenda para a cabana. Confira a segunda via aqui na loja.','cabana'],
    ['Dênis','Ouvi alguém chamar Bob no telefone do acostamento. Comece pelo lado leste, perto do sedã.','east'],
  ],
  motel: [
    ['Vera','Uma menina deixou uma ficha no Motel Alvorada. Procurem o balcão.','motel'],
    ['Eli','Mara ouviu uma voz antiga na rádio. Ela fica a oeste da rodovia.','mara'],
  ],
  pousada: [
    ['Noel','As imagens do sino estão no Foto Íris. Virem as chapas depois de revelar.','iris'],
    ['Rosa','Célia conhece a família da fazenda. Se ela já saiu, leia o recado no bar.','bar'],
  ],
  garagem: [
    ['Luzia','A técnica deixou uma gravação na galeria. Comece pelo vagonete.','gallery'],
    ['Tomás','Guarde o bilhete da estação. O arquivo da mina ainda tem a lista daquele turno.','station'],
  ],
} as const
function lead(person:Resident,state:Campaign,minute:number):{name:string;story:string;destination:Destination} {
  if (person.local) return {
    name:locals[person.local].name,story:person.activity+' · '+squareLine(person.local,state,minute),
    destination:state.shaft==='safe'?'square':'gallery',
  }
  if (!person.worker) {
    const place = person.stop === 'mercado' || person.stop === 'posto' || person.stop === 'pousada' || person.stop === 'garagem'
      ? person.stop : 'motel'
    const [name,story,destination] = leads[place][person.late?0:1]
    return {name,story,destination}
  }
  const worker = staff[person.worker]
  const clue = {
    lia:'Leia o carro e a hora no bilhete da estação. Bento tem a folha de ponto.',
    bento:'O carimbo de entrada identifica o turno. Confira a hora da viagem no bilhete.',
    nara:'Escute a fita até o último apito. O painel mostra se a nota sobe ou desce.',
    ivo:'Conte as marcas no vagonete. Você vai ouvir o mesmo número de batidas na fita.',
  }[person.worker]
  const place = person.worker === 'lia' ? 'station' : person.worker === 'bento' ? 'mine' : 'gallery'
  return { name:worker.name, story:clue+' Meu plantão é das '+worker.hours+'. Deixei uma cópia no balcão.',destination:place } as const
}

export function createSignalMode(scene:Scene, resources:SceneResources, campaign:ReturnType<typeof createCampaignMode>,
  signal:AbortSignal, field:Field) {
  const models = [payphone(scene,resources,receivers.east),payphone(scene,resources,receivers.west)]
  const action = document.querySelector<HTMLButtonElement>('#signal-action')!
  const talk = document.querySelector<HTMLButtonElement>('#neighbor-action')!
  const panel = document.querySelector<HTMLDialogElement>('#line-dialog')!
  const heading = document.querySelector('#line-title')!
  const content = document.querySelector('#line-content')!
  const note = document.querySelector('#line-result')!
  const back = panel.querySelector<HTMLButtonElement>('[data-return]')!
  const opts = {signal}
  let busy = false
  let rang = -1
  const stage = () => campaign.state.signalStage ?? 0
  const near = () => {
    const task = signalSteps[stage()]
    return task && distance(field.position(),receivers[task.at]) <= 2.65 && field.ready(receivers[task.at].z)
  }
  const neighbor = () => {
    let closest:Resident|undefined,range=2.7
    for(const person of field.residents) if(person.visible) {
      const gap=distance(person,field.position())
      if(gap<=range) {closest=person;range=gap}
    }
    return closest
  }
  function button(label:string,command:()=>void) {
    const node = document.createElement('button')
    node.textContent = label
    node.type = 'button'
    node.onclick = command
    content.append(node)
  }
  function open(title:string,line:string) {
    field.focus()
    content.replaceChildren()
    heading.textContent = title
    note.textContent = ''
    const body = document.createElement('p')
    body.textContent = line
    content.append(body)
    panel.showModal()
  }
  function close() {
    if (busy) return
    panel.close()
    field.focus()
  }
  back.addEventListener('click',close,opts)
  panel.addEventListener('cancel',e=>{e.preventDefault();close()},opts)

  talk.addEventListener('click',()=>{
    const person = neighbor()
    if (!field.usable() || !person) return
    const {name,story,destination} = lead(person,campaign.state,field.minute())
    open(name,story)
    transmit(name,story)
    const services = cityAt(person.z) === 'raven-falls' ? 'garagem' : cityAt(person.z) === 'silent-creek' ? 'pousada' : 'posto'
    for (const id of [destination,services] as const) button('Marcar '+roadNodes[id].name,()=>{
      close()
      field.route(id)
      cue('gps')
    })
  },opts)

  function snapshot(index:number,answer?:string):SignalAction {
    return {type:'signal',stage:index,actor:field.active(),crew:field.team.crew,members:field.team.present(),answer}
  }

  async function submit(index:number,answer?:string) {
    if (busy || index!==stage() || !panel.open || !near()) return
    const next = snapshot(index,answer)
    const block = signalBlock(next)
    if (block) { note.textContent = block; return }
    if (index===1 && answer!==signalAnswer) {
      note.textContent = 'Bob — Só chiado. O primeiro som é o mais agudo. Tente outra vez.'
      cue('error')
      return
    }
    busy = back.disabled = true
    const result = await campaign.execute(next)
    busy = back.disabled = false
    if (signal.aborted) return
    if (result !== 'applied') {note.textContent='Sem confirmação. Tente registrar de novo.';return}
    close()
    field.follow()
    if (index===2) field.team.finishJoint()
    cue(index===0?'tuning':index===1?'bob':'success')
    transmit(index===0?'Sam':index===1?'Bob':'Equipe',index===0?'Gravei a sequência. Assuma Bob com 3 e vá ao telefone oeste.':
      index===1?'É a minha voz, mas nunca liguei daqui. Reúna o trio neste telefone.':
      'Gravação identificada. A pista já vale para Sangue na Mina.',false)
  }

  action.addEventListener('click',()=>{
    if (!field.usable() || !near() || !campaign.ready) return
    const index = stage()
    const task = signalSteps[index]!
    const block = signalBlock(snapshot(index))
    const story = index === 0 ? 'Jim — O telefone está sem linha. Sam, consegue gravar o que está vindo do outro lado?' :
      index === 1 ? transcript : signalEnding
    open(signalTitle,block ? task.goal : story)
    if (block) {
      note.textContent = block
      if (field.team.crew === task.crew) button('Reagrupar aqui',()=>{close();field.team.regroup()})
      else button(task.crew==='trio'?'Reunir o trio aqui':task.crew==='bob'?'Assumir Bob':'Assumir Jim e Sam',()=>{
        close()
        field.team.form(task.crew==='trio'?3:task.crew==='bob'?1:2)
        field.follow()
      })
      return
    }
    transmit(index===0?'Jim':index===1?'Sam':'Bob',story.split(' — ').slice(1).join(' '))
    if (index<2) {
      cue('tuning')
      button('Ouvir novamente',()=>cue('tuning'))
    }
    if (index===1) {
      for (const answer of ['Médio · Agudo · Grave',signalAnswer,'Grave · Médio · Agudo']) button(answer,()=>void submit(index,answer))
    } else button(index===0?'Sam, grave o sinal':'Cruzar as três pistas',()=>void submit(index))
  },opts)

  signal.addEventListener('abort',()=>{
    for (const model of models) {model.removeFromParent();model.dispose()}
    panel.close()
    talk.hidden = action.hidden = true
    content.replaceChildren()
  },{once:true})

  return { update(metrics:HTMLElement) {
    const usable = field.usable()
    const available = field.outside()
    for (const model of models) model.visible = available && Math.abs(field.position().z-model.position.z)<62 && field.ready(model.position.z)
    const step = signalSteps[stage()]
    if (usable && campaign.ready && step && stage()<2 && rang!==stage() && step.crew===field.team.crew) {
      const phone = receivers[step.at]
      if (field.ready(phone.z) && distance(phone,field.position())<6.5) {
        rang=stage()
        cue('phone')
      }
    }
    const person = usable && neighbor()
    talk.hidden = !person
    if (person) {
      const text = 'Conversar com '+(person.local?locals[person.local].name:lead(person,campaign.state,field.minute()).name)
      if (talk.textContent!==text) talk.textContent=text
    }
    action.hidden = !usable || !campaign.ready || !near()
    if (!action.hidden) {
      const text = ['Investigar telefone leste','Sintonizar telefone oeste','Cruzar os sinais'][stage()]!
      if (action.textContent!==text) action.textContent=text
    }
    metrics.dataset.signal = String(stage())
  } }
}
