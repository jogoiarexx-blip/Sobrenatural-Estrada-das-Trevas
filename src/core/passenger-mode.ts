import { places } from '../vehicles/cabin'
import type { SeatId } from '../vehicles/training-car'
import { ending } from '../missions/pact'
import { InstancedMesh, Color, MeshBasicMaterial, Object3D } from 'three'
import type { Scene } from 'three'
import { cue } from '../audio/effects'
import { transmit } from '../ui/dispatch'
import { goal, firstCall, lastCall, stations, waiting, drop, nearStop, nextPassage } from '../missions/passenger'
import type { Station, Passage } from '../missions/passenger'
import type { SceneResources } from '../world/scene-resources'
import type { TrainingCar } from '../vehicles/training-car'
import type { createCampaignMode } from './campaign-mode'
import { cityAt, cityNames } from '../world/region/places'
import { weatherLabels, formatClock } from '../world/environment/cycle'
import type { EnvironmentCycle } from '../world/environment/cycle'

const passengerOrder = ['rearRight','rearLeft','front','driver'] as const
const labels = {
  waiting:'Atender Lídia', aboard:'Dar carona a Lídia', air:'Transmitir pela Aurora', home:'Chamar só a irmã',
}

function apparition(scene:Scene, back:Object3D, assets:SceneResources) {
  const material = new MeshBasicMaterial({transparent:true,opacity:.73,depthWrite:false})
  const shape = new InstancedMesh(assets.box,material,24)
  const pivot = new Object3D()
  const tint = new Color()
  let occupied: SeatId | undefined
  let pose:'waiting'|'aboard'|undefined
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,roll=0) {
    pivot.position.set(x,y,z)
    pivot.scale.set(w,h,d)
    pivot.rotation.z=roll
    pivot.updateMatrix()
    shape.setMatrixAt(shape.count,pivot.matrix)
    shape.setColorAt(shape.count++,tint.setHex(color))
  }
  shape.visible=false
  return {
    show(next:typeof pose, seat:SeatId) {
      if (pose===next && occupied===seat) return
      occupied=seat
      pose=next
      shape.visible=!!next
      if (!next) { shape.removeFromParent(); return }
      const sitting = next==='aboard'
      material.depthWrite=sitting
      const sea=0x72b2b6, cream=0xffebc3, hair=0x263843
      shape.count=0
      box(0,sitting?1.245:1.19,0,.42,sitting ? .41 : .49,.25,sea)
      box(0,sitting ? .971 : .89,0,.49,sitting ? .214 : .25,.275,0x528a95)
      box(0,1.55,0,.28,.31,.26,cream)
      box(0,1.72,0,.32,.1,.3,hair)
      box(0,1.52,-.12,.34,.36,.1,hair)
      box(0,1.405,.045,.44,.085,.29,0xfbb456)
      box(.12,1.23,.15,.08,.32,.05,0xe6993c,-.09)
      for (const side of [-1,1]) {
        box(.08*side,1.56,.135,.046,.024,.02,hair)
        box(.15*side,1.55,0,.042,.32,.25,hair)
        if (sitting) {
          box(.285*side,1.191,.04,.115,.397,.18,sea,side*.12)
          box(.279*side,1.048,.178,.109,.126,.279,sea)
          box(.257*side,1.046,.358,.106,.1,.129,cream)
          box(.15*side,.92,.182,.204,.165,.484,0x354e56)
          box(.15*side,.748,.411,.155,.3,.16,0x354e56)
          box(.15*side,.574,.495,.19,.138,.286,hair)
          continue
        }
        const wave = side<0
        box(.285*side,wave?1.48:1.15,0,.11,.5,.18,sea,wave ? .46 : .12*side)
        box((wave ? .42 : .31)*side,wave?1.74:.87,0,.106,.13,.14,cream)
        box(.13*side,.43,0,.145,.74,.155,0x354e56)
        box(.13*side,.085,.04,.17,.15,.25,hair)
      }
      if (!sitting) {
        box(0,.69,0,.56,.28,.36,0x4d828a)
        box(.39,.8,0,.09,.15,.15,0x653f25)
        box(.39,.58,0,.21,.36,.55,0xd73a24)
        box(.39,.58,.08,.22,.365,.035,0xfbb456)
      }
      const place = places[seat]
      shape.scale.setScalar(sitting ? .79 : 1)
      shape.position.set(sitting ? place.x : 8.7, sitting ? place.eye-1.55*.79 : .08, sitting ? place.z : waiting.z)
      shape.rotation.y=sitting?Math.PI:-.95
      shape.instanceMatrix.needsUpdate=true
      shape.instanceColor!.needsUpdate=true
      shape.computeBoundingSphere()
      const parent = sitting ? back : scene
      parent.add(shape)
    },
    dispose() { shape.removeFromParent(); shape.dispose(); material.dispose() },
  }
}

export function createPassengerMode(scene:Scene, back:Object3D, resources:SceneResources, car:TrainingCar,
  campaign:ReturnType<typeof createCampaignMode>, cycle:EnvironmentCycle, signal:AbortSignal,
  field:{driver():boolean; seated():boolean; outside():boolean; ready(z:number):boolean; focus():void;
    follow():void; flush():Promise<boolean>}) {
  const dial = document.querySelector<HTMLButtonElement>('#car-radio')!
  const player = document.querySelector<HTMLElement>('#radio-player')!
  const value = dial.querySelector('b')!
  const title = dial.querySelector<HTMLElement>('.fm-program span')!
  const button = document.querySelector<HTMLButtonElement>('#passenger-action')!
  const passenger = apparition(scene,back,resources)
  let busy = false
  let station:Station = 0
  let lastBulletin = -1
  let pactHeard = false
  let lastHint = ''
  function bulletin() {
    const city = cityAt(car.pose.z)
    const region = city ? cityNames[city] : 'Rodovia 17'
    const stage = campaign.state.passenger
    const rescue = city==='blackwood' && campaign.state.rescue
    const pact = ending(campaign.state.pact)
    const feature = pact && pact.city === city && !pactHeard
    pactHeard = !!feature
    const news = feature ? pact.news : rescue==='saved' ? 'Vera Lins voltou para casa. A patrulha agradece o resgate na Curva dos Pinheiros.' :
      rescue==='delayed' ? 'Vera foi resgatada, mas a central ainda recebe ligações dela da Curva dos Pinheiros.' :
      rescue ? 'Duas pessoas pedem socorro na Curva dos Pinheiros. As duas se identificaram como Vera Lins.' :
      stage==='air' ? 'Novas testemunhas procuram a família de Lídia.' :
      city==='silent-creek' ? 'Sinos voltam a tocar na colina de Silent Creek.' :
      city==='raven-falls' ? 'A estação preserva a lista do último turno da mina.' :
      'Moradores relatam interferência em 107,9, perto do Motel Alvorada.'
    lastBulletin=cycle.minute
    transmit('Aurora',region+' · '+formatClock(cycle.minute)+' · '+weatherLabels[cycle.weather]+'. '+news)
  }
  function tune() {
    if (!field.seated() || busy) return
    station=((station+1)%4) as Station
    const [mhz,name]=stations[station]
    dial.dataset.station=String(station)
    dial.style.setProperty('--dial',['0%','18%','51%','98%'][station]!)
    value.textContent=mhz
    title.textContent=name
    player.hidden=station!==2
    document.dispatchEvent(new CustomEvent('radio-change',{detail:station===2}))
    cue(station?'emf':'switch')
    if (station===1) bulletin()
    if (station===2) transmit('Rota 17','Rock na estrada • Troque de faixa com [ e ].',false)
    if (station===3) {
      const stage=campaign.state.passenger
      transmit('Linha morta',stage==='aboard'?lastCall:stage?goal(stage):firstCall+' Pare e atenda com E.',false)
    }
    if (!station) transmit('FM','Rádio desligado.',false)
    field.focus()
  }
  function interaction() {
    if (!campaign.ready || !field.driver() || !car.stopped || busy || !field.ready(car.pose.z)) return
    return nextPassage(campaign.state.passenger,station,car.pose)
  }
  async function accept(step:Passage) {
    busy=true
    field.focus()
    try {
      if (!await field.flush()) {
        if (!signal.aborted) transmit('Rádio','Não foi possível salvar a viagem. Tente novamente.')
        return
      }
      if (signal.aborted || !field.driver() || !car.stopped ||
          nextPassage(campaign.state.passenger,station,car.pose)!==step) return
      const result=await campaign.execute({type:'passenger',step,station,position:{...car.pose},speed:car.speed,driver:true})
      if (signal.aborted) return
      if (result!=='applied') { transmit('Rádio','A linha caiu. Tente novamente.'); return }
      field.follow()
      cue(step==='waiting'?'gps':step==='aboard'?'carDoor':'success')
      transmit(step==='waiting'?'Lídia':step==='aboard'?'Banco traseiro':'Rodovia 17',
        step==='aboard'?lastCall:goal(step),false)
    } finally { busy=false }
  }
  function skip(direction:number) {
    if (station!==2 || !field.seated()) return
    document.dispatchEvent(new CustomEvent('radio-skip',{detail:direction}))
    field.focus()
  }
  player.querySelector('#radio-prev')!.addEventListener('click',()=>skip(-1),{signal})
  player.querySelector('#radio-next')!.addEventListener('click',()=>skip(1),{signal})
  dial.addEventListener('click',tune,{signal})
  button.addEventListener('click',()=>{const step=interaction();if(step) void accept(step)},{signal})
  signal.addEventListener('abort',()=>{ passenger.dispose(); player.hidden=button.hidden=dial.hidden=true; document.dispatchEvent(new CustomEvent('radio-change',{detail:false})) },{once:true})
  return {
    tune, skip,
    get station() { return station },
    get rock() {return station===2},
    update(metrics:HTMLElement) {
      dial.hidden=!field.seated()
      player.hidden=dial.hidden || station!==2
      const stage=campaign.state.passenger
      const next=interaction()
      button.hidden=!next
      if (next && button.textContent!==labels[next]) button.textContent=labels[next]
      const approach=stage==='waiting' && field.outside() && field.ready(waiting.z) && Math.abs(car.pose.z-waiting.z)<80
      const free = passengerOrder.find(id=>!car.occupant(id))
      const aboard = stage==='aboard' && field.outside() && free
      passenger.show(approach?'waiting':aboard?'aboard':undefined,free ?? 'rearRight')
      metrics.dataset.passengerSeat=aboard || 'none'
      metrics.dataset.passenger=stage??'none'
      if (!dial.hidden && station===1 && cycle.minute-lastBulletin>=36) bulletin()
      if (!field.driver() || (stage!=='waiting' && stage!=='aboard')) return
      const stop=stage==='waiting'?waiting:drop
      if (Math.abs(car.pose.z-stop.z)>50) {lastHint='';return}
      const key=stage+(nearStop(car.pose,stop)?'-stop':'-approach')
      if (key===lastHint || busy) return
      lastHint=key
      transmit('Lídia',stage==='waiting'?'Aqui! Pare na entrada do motel e aperte E.':
        'Pare em frente ao posto. Use C para escolher 91,7 ou 107,9 e confirme com E.')
    },
  }
}
