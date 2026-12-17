import type { Scene } from 'three'
import { cue } from '../audio/effects'
import { echoReading, echoCode, echoNotes, echoGoal } from '../missions/echo'
import type { EchoSite } from '../missions/echo'
import { createEchoView } from '../world/region/echo-view'
import type { SceneResources } from '../world/scene-resources'
import { clearPath } from '../world/training-ground'
import type { GroundLayout, Point } from '../world/training-ground'
import type { createCampaignMode } from './campaign-mode'

interface Field {
  point(): Point
  usable(): boolean
  outside(): boolean
  ready(z:number): boolean
  selected(): boolean
  motel(): number
  focus(): void
  follow(): void
}

export function createEchoMode(scene:Scene, assets:SceneResources, campaign:ReturnType<typeof createCampaignMode>,
  ground:GroundLayout, field:Field, signal:AbortSignal) {
  const get = <T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById('echo-'+id) as T
  const meter = get('meter'), reading = get('reading'), heading = get('heading')
  const action = get<HTMLButtonElement>('action')
  const dialog = get<HTMLDialogElement>('dialog')
  const leave = get<HTMLButtonElement>('close')
  const options = get('options'), notes = get('notes'), status = get('result')
  const replay = get<HTMLButtonElement>('replay')
  let view:ReturnType<typeof createEchoView> | undefined
  let active:EchoSite | undefined
  let level=0, nextBeep=0, nextPulse=0, busy=false
  let player:ReturnType<typeof setTimeout> | undefined
  const listeners = {signal}

  function scan() {
    if (!campaign.ready || !field.selected() || !field.usable() || !field.outside()) return
    const p = field.point()
    const trace = echoReading(p,campaign.state.echo)
    if (trace && field.ready(trace.site.z) && clearPath(p,trace.site,ground)) return trace
  }

  function play(site:EchoSite) {
    clearTimeout(player)
    if (site.id==='gallery') { cue('whisper'); return }
    const count = echoCode(campaign.state.seed)[site.id]
    let played = 0
    function beat() {
      if (signal.aborted || !dialog.open) return
      cue(site.id==='station'?'whistle':'rail')
      if (++played < count) player = setTimeout(beat,540)
    }
    beat()
  }

  async function register(site:EchoSite, position:Point, reply?:string) {
    if (busy || !dialog.open) return
    if (site.id==='gallery' && reply!==echoCode(campaign.state.seed).reply) {
      status.textContent='O eco se perdeu. Refaça a viagem de volta, começando pelo último ponto da ida.'
      cue('error')
      return
    }
    busy = leave.disabled = true
    clearTimeout(player)
    try {
      const result = await campaign.execute({type:'echo',site:site.id,position,reply})
      if (signal.aborted) return
      if (result!=='applied') {
        status.textContent='Registro não confirmado. Confira a missão em N e tente novamente.'
        return
      }
      options.replaceChildren()
      replay.hidden = true
      leave.textContent='Voltar à estrada'
      const finished = campaign.state.echo===7
      if (finished) notes.textContent=echoNotes(campaign.state).at(-1)!
      status.textContent=(finished?'Caso encerrado. ':'Sinal registrado. ')+echoGoal(campaign.state.echo)
      cue(finished?'success':'record')
      field.follow()
    } finally {
      busy = leave.disabled = false
      if (dialog.open) leave.focus()
    }
  }

  function inspect() {
    const trace = scan()
    if (!trace || trace.level!==5 || dialog.open) return false
    const site=trace.site, position={...field.point()}, state=campaign.state
    const code=echoCode(state.seed)
    get('title').textContent=site.name
    status.textContent=''
    leave.textContent='Fechar leitura'
    replay.hidden=false
    replay.onclick=()=>play(site)
    options.replaceChildren()
    notes.replaceChildren()
    const panel=get('strip')
    panel.replaceChildren()
    function line(text:string) {
      const row=document.createElement('p')
      row.textContent=text
      notes.append(row)
    }
    function button(label:string, reply?:string) {
      const b=document.createElement('button')
      b.type='button'
      b.textContent=label
      b.onclick=()=>void register(site,position,reply)
      options.append(b)
    }
    if (site.id==='gallery') {
      line('Uma silhueta de capacete espera junto aos trilhos. “Sou Elias. Me traz de volta.”')
      for (const text of echoNotes(state)) line(text)
      if (state.echo===3) {
        line('Em que ordem você devolve os dois grupos de pulsos?')
        for (const option of [code.station+'–'+code.mine,code.reply,(code.mine===3?4:3)+'–'+code.station].sort()) {
          button(option,option)
        }
      } else status.textContent=echoGoal(state.echo)
    } else {
      const stage=site.bit
      line(echoNotes({...state,echo:stage})[0]!)
      for (let i=0;i<code[site.id];i++) panel.append(document.createElement('i'))
      button('Registrar sinal')
    }
    dialog.showModal()
    play(site)
    return true
  }

  action.addEventListener('click',inspect,listeners)
  leave.addEventListener('click',()=>dialog.close(),listeners)
  dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()},listeners)
  dialog.addEventListener('close',()=>{clearTimeout(player);field.focus()},listeners)
  signal.addEventListener('abort',()=>{
    clearTimeout(player)
    dialog.close()
    meter.hidden=true
    view?.dispose()
  },{once:true})

  return {
    inspect,
    update(now:number) {
      if (!field.selected() || !field.usable()) {
        if (!meter.hidden) meter.hidden=true
        active=undefined
        return
      }
      const found=scan()
      active=found?.site
      const value=found?.level ?? field.motel()
      if (meter.hidden) meter.hidden=false
      if (level!==value || !meter.dataset.level) {
        level=value
        meter.dataset.level=String(level)
        reading.textContent=level+'/5'
        get('bars').style.setProperty('--power',(level*20)+'%')
        nextBeep=0
      }
      const direction=found ? level===5 ? 'Sinal estável' : found.direction+' · '+Math.ceil(found.range)+' m'
        : value ? 'Recepção' : 'Sem sinal'
      if (heading.textContent!==direction) heading.textContent=direction
      const canRead=!!active && level===5
      if (action.hidden===canRead) action.hidden=!canRead
      if (level && now>=nextBeep) {
        cue('meter',0,.54,.8+level*.095)
        nextBeep=now+1520-level*225
      }
      if (found && found.level>=3 && now>=nextPulse) {
        cue(active?.id==='gallery'?'whisper':'pulse',0,.42)
        nextPulse=now+10500
      }
    },
    frame(time:number,reduced:boolean) {
      if (active && level>=2) view ??= createEchoView(scene,assets)
      view?.show(active,level,time,reduced)
    },
  }
}
