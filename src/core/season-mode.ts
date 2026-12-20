import { frequencyClue, frequencyTitle, squareGoal } from '../missions/frequency'
import { objective as shaftGoal, shaftTitle } from '../mine/shaft'
import { goal as depthGoal, title as depthTitle } from '../mine/depths'
import { echoGoal, echoNotes, echoRoute, echoTitle } from '../missions/echo'
import { writeTraces } from '../ui/trace-board'
import { pactGoal, pactTarget, pactTitle } from '../missions/pact'
import { contacts } from '../network/relations'
import { lastLetter, watchGoal, watchDestination, watchTitle } from '../missions/watchlight'
import { eventAvailable, rewardBit } from '../world/environment/road-events'
import type { Weather } from '../world/environment/cycle'
import { periodAt } from '../world/environment/cycle'
import { badge, complete, examined, imprint, rescueGoal, rescueTitle, sites } from '../missions/road-rescue'
import { destination, firstCall, lastCall, goal as passengerGoal, passengerTitle } from '../missions/passenger'
import { cue } from '../audio/effects'
import { crewName, storyCrew, signalSteps, signalEnding, signalTitle, transcript as signalNote } from '../missions/crews'
import type { Crew } from '../missions/crews'
import { createAlbum } from '../ui/iris-album'
import { negativeGoal, negativeTitle, outcome, found } from '../missions/negatives'
import { galleryGoals, galleryHas, galleryNotes, galleryTitle } from '../missions/gallery'
import { trainNotes, trainSteps, trainTitle } from '../missions/last-train'
import { broadcastSteps, broadcastTitle, transcript } from '../missions/broadcast'
import { caseIds, cases, emptyCases, evidenceFor } from '../missions/interior-cases'
import type { CaseId, Reading } from '../missions/interior-cases'
import { goods } from '../economy/market'
import { relays } from '../world/environment/relays'
import { barClue, inscription, moonGoal, moonTitle, notebook, sealed } from '../missions/moon'
import { ending, opening, scenes } from '../missions/season'
import { distance } from '../hunts/catalog'
import type { Point } from '../world/training-ground'
import type { Destination } from '../world/region/roads'
import type { createCampaignMode } from './campaign-mode'

export function createSeasonMode(campaign: ReturnType<typeof createCampaignMode>, signal: AbortSignal, world: {
  minute(): number
  weather(): Weather
  usable(): boolean
  point(): Point | undefined
  route(id: Destination | undefined): void
  form(size: number): void
  crew(): Crew
  canForm(): boolean
  focus(): void
}) {
  const story = document.querySelector<HTMLButtonElement>('#story-tab')!
  const side = document.querySelector<HTMLButtonElement>('#side-tab')!
  let parallel = false
  let tracking: CaseId | 'square' | 'depths' | 'echo' | 'pact' | 'watch' | 'rescue' | 'passenger' | 'signal' | 'broadcast' | 'moon' | 'train' | 'gallery' | 'negatives' | undefined
  let moonDestination: Destination | undefined
  function followPact() {
    const target = pactTarget(campaign.state.pact)
    if (!target && tracking !== 'pact') return
    tracking = target ? 'pact' : undefined
    parallel = true
    world.route(target)
  }
  function followWatch() {
    const target=watchDestination(campaign.state.watch)
    if (!target && tracking!=='watch') return
    tracking=target?'watch':undefined
    parallel=true
    world.route(target)
  }
  function openWatch() {
    if(!campaign.ready || !world.usable()) return
    parallel=true
    open()
    const card=content.querySelector<HTMLElement>('.watch-card')
    card?.scrollIntoView({block:'center'})
    card?.querySelector('button')?.focus({preventScroll:true})
    cue('tuning')
  }
  function followRescue() {
    if (complete(campaign.state.rescue)) {
      if (tracking==='rescue') { tracking=undefined; world.route(undefined) }
      return
    }
    parallel=true
    tracking='rescue'
    world.route('curve')
  }
  function followPassenger() {
    const stop = destination(campaign.state.passenger)
    tracking = stop ? 'passenger' : undefined
    parallel = true
    world.route(stop)
  }
  function followSignal() {
    const step = signalSteps[campaign.state.signalStage ?? 0]
    tracking = step ? 'signal' : undefined
    parallel = true
    world.route(step?.at)
  }
  function followNegatives() {
    if (tracking && tracking !== 'negatives') return
    const { negatives, season } = campaign.state
    const target = negativeGoal(negatives).destination
    tracking = target ? 'negatives' : undefined
    parallel = season?.step !== 6
    world.route(target ?? (season?.step === 6 ? 'church' : undefined))
  }
  function followGallery() {
    if (tracking && tracking !== 'gallery') return
    const { gallery, season } = campaign.state
    tracking = gallery === 'resolved' ? undefined : 'gallery'
    parallel = season?.step !== 5
    world.route(tracking ? 'gallery' : season?.step === 5 ? 'mine' : undefined)
  }
  function followTrain() {
    if (tracking && tracking !== 'train') return
    const s = campaign.state
    const id = trainSteps[s.train ?? 'offered'].destination
    tracking = id ? 'train' : undefined
    parallel = s.season?.step !== 5
    world.route(id ?? (s.season?.step === 5 ? 'mine' : undefined))
  }
  function followMoon() {
    // An explicitly tracked side case keeps priority until the player switches.
    if (tracking && tracking !== 'moon') return
    parallel = false
    const s = campaign.state.season ?? opening
    moonDestination = moonGoal(s)?.destination
    tracking = moonDestination ? 'moon' : undefined
    world.route(moonDestination ?? scenes[s.step]?.gps)
  }
  function followBroadcast() {
    const next = broadcastSteps[campaign.state.broadcast ?? 'offered'].destination
    parallel = true
    if (next || tracking === 'broadcast') {
      tracking = next ? 'broadcast' : undefined
      world.route(next)
    }
  }
  story.addEventListener('click', () => { parallel = false; render() }, { signal })
  side.addEventListener('click', () => { parallel = true; render() }, { signal })
  const launch = document.querySelector<HTMLButtonElement>('#season-open')!
  const card = document.querySelector<HTMLDetailsElement>('#chapter-card')!
  const title = document.querySelector('#chapter-title')!
  const goal = document.querySelector<HTMLButtonElement>('#chapter-goal')!
  const touch = matchMedia('(any-pointer: coarse)')
  card.open = !touch.matches && window.innerWidth > 700 && window.innerHeight > 510
  card.querySelector('summary')!.addEventListener('click', event => {
    if (touch.matches) { event.preventDefault(); open() }
  }, { signal })
  const touchLabels: Record<string, string> = { F: 'Carro', N: 'Missão', G: 'Porta', E: 'Ação', B: 'Caçada (Combate)', I: 'Investigar' }
  const inputHint = (value: string) => touch.matches
    ? value.replace(/(\b(?:[Cc]om|[Uu]se|[Tt]ecla|[Pp]ressione|[Vv]olte a) | · |\()([FNGEBI])\b/g,
        (_, prefix: string, key: string) => prefix + touchLabels[key])
    : value
  goal.addEventListener('click', open, { signal })
  const dialog = document.querySelector<HTMLDialogElement>('#season-dialog')!
  const content = document.querySelector<HTMLElement>('#season-content')!
  function add<T extends keyof HTMLElementTagNameMap>(tag: T, label: string) {
    const element = document.createElement(tag)
    element.textContent = inputHint(label)
    content.append(element)
    return element
  }
  function watchCard() {
    const state=campaign.state
    const panel=add('section','')
    panel.className='watch-card'
    const done=state.watch==='delivered'
    panel.append(add('small','BUNKER   /   '+(done?'CONCLUÍDA':state.watch?'EM ANDAMENTO':'DISPONÍVEL')),
      add('h3',watchTitle),add('p',watchGoal(state)))
    if (!done) {
      if (state.watch) panel.append(add('blockquote',state.watch==='lens'?'Lente âmbar guardada.':
        state.watch==='coil'?'Lente âmbar + bobina de cobre. A montagem usa a mesa de rádio do bunker.':
        state.watch==='lit'?'Farol instalado. O rastro só aparece perto do poste.':'Farol de vigília na mochila da equipe.'))
      const mark=add('button',tracking==='watch'?'Parar de acompanhar':'Seguir a entrega no GPS')
      mark.onclick=()=>{
        if(tracking==='watch'){ tracking=undefined; world.route(undefined) }
        else followWatch()
        close()
      }
      panel.append(mark)
      return
    }
    panel.append(add('blockquote',lastLetter),add('h4','Central de escuta'),
      add('p','Pare no acostamento leste e use E perto do sinal.'))
    const receipts=state.world?.roadside??0
    for (const [id,place,label] of [['cache','overlook','Combustível'],['beacon','ascent','Kit médico']] as const) {
      if (receipts & rewardBit(id)) panel.append(add('p',label+' · já recolhido'))
      else if (!eventAvailable(id,periodAt(world.minute()),world.weather(),receipts)) panel.append(add('p',label+' · sinal disponível à noite, das 20h às 5h30.'))
      else {
        const route=add('button',label+' · Marcar no GPS')
        route.onclick=()=>{tracking=undefined; world.route(place);close()}
        panel.append(route)
      }
    }
  }
  function negativeCard() {
    const { negatives, gallery } = campaign.state
    const next = negativeGoal(negatives)
    const panel = add('section', '')
    panel.className = 'train-card iris-card'
    panel.append(add('small', 'SILENT CREEK   /   ' + (negatives?.custody ? 'CONCLUÍDO' : found(negatives) + ' DE 2 VESTÍGIOS')),
      add('h3', negativeTitle), add('p', next.goal))
    if (gallery === 'resolved') panel.append(add('blockquote',
      'Bob — Na fita da mina, o sino toca duas vezes. Olhem bem o bronze antes de acreditarem na minha voz.'))
    if (negatives) panel.append(createAlbum(negatives.mask))
    if (!next.destination) return
    const stop = tracking === 'negatives'
    const button = add('button', stop ? 'Parar de acompanhar' :
      next.destination === 'iris' ? 'Seguir para o Foto Íris no GPS' : 'Levar os negativos à igreja')
    button.onclick = () => {
      tracking = undefined
      if (stop) world.route(undefined)
      else followNegatives()
      close()
    }
    panel.append(button)
  }
  function followEcho() {
    if (tracking !== 'echo') return
    const destination = echoRoute(campaign.state.echo)
    if (!destination) tracking = undefined
    world.route(destination)
  }
  function finishDepths() {
    if (tracking!=='depths') return
    tracking=undefined
    world.route(undefined)
  }
  function finishSquare(){
    if(tracking!=='square')return
    tracking=undefined
    world.route(undefined)
  }
  function squareCard(){
    const state=campaign.state,stage=state.frequency??0
    const panel=add('section','')
    panel.className='train-card square-card'
    panel.append(add('small','RAVEN FALLS   /   '+(stage===7?'CONCLUÍDA':'PRAÇA DO TURNO')),
      add('h3',frequencyTitle),add('p',squareGoal(state)))
    if(stage&1)panel.append(add('blockquote',frequencyClue(state.seed,'cafe')))
    if(stage&2)panel.append(add('blockquote',frequencyClue(state.seed,'farol')))
    const mark=add('button',tracking==='square'?'Parar de acompanhar':'Seguir a Praça do Turno no GPS')
    mark.onclick=()=>{
      if(tracking==='square')finishSquare()
      else {tracking='square';world.route('square')}
      close()
    }
    panel.append(mark)
  }
  function depthCard() {
    const code=campaign.state.circuit??0
    const panel=add('section','')
    panel.className='train-card depth-card'
    panel.append(add('small','RAVEN FALLS   /   '+(code===7?(campaign.state.shaft==='safe'?'CONCLUÍDA':'ELEVADOR ATIVO'):'TÚNEIS DA MINA')),
      add('h3',depthTitle),add('p',depthGoal(code)))
    if (code&1) panel.append(add('blockquote','Âmbar · Elias anotou que a sombra se desfaz sob um feixe contínuo.'))
    if (code&2) panel.append(add('blockquote','Azul · A equipe desligou as bombas porque o ruído atraía o Cego.'))
    if (code===7) {
      panel.append(add('h3',shaftTitle),add('p',shaftGoal(campaign.state.shaft)))
      if (campaign.state.shaft==='safe') return
      panel.append(add('p','Pegue o elevador no centro da passagem do fundo. As marcas vermelhas avisam onde a água vai subir.'))
    } else panel.append(add('p','Use F dentro da galeria para alternar a lanterna. Segure K para se mover em silêncio no ramal azul.'))
    const mark=add('button',tracking==='depths'?'Parar de acompanhar':code===7?'Seguir o Poço Nove no GPS':'Seguir os túneis no GPS')
    mark.onclick=()=>{
      if (tracking==='depths') finishDepths()
      else {tracking='depths'; world.route('gallery')}
      close()
    }
    panel.append(mark)
  }
  function echoCard() {
    const state = campaign.state
    const panel = add('section','')
    panel.className = 'train-card echo-card'
    panel.append(add('small','RAVEN FALLS   /   '+(state.echo === 7 ? 'CONCLUÍDA' : 'DETECTOR EMF')),
      add('h3',echoTitle),add('p',echoGoal(state.echo)))
    for (const note of echoNotes(state)) panel.append(add('blockquote',note))
    if (state.echo === 7) return
    const mark = add('button',tracking === 'echo' ? 'Parar de acompanhar' : 'Seguir o EMF no GPS')
    mark.onclick = () => {
      if (tracking === 'echo') { tracking = undefined; world.route(undefined) }
      else { tracking = 'echo'; followEcho() }
      close()
    }
    panel.append(mark)
  }
  function galleryCard() {
    const stage = campaign.state.gallery
    const panel = add('section', '')
    panel.className = 'train-card'
    panel.append(add('small', 'GALERIA DO ECO   /   ' + (stage === 'resolved' ? 'CONCLUÍDA' : stage ? 'EM ANDAMENTO' : 'DISPONÍVEL')),
      add('h3', galleryTitle), add('p', galleryGoals[stage ?? 'offered']))
    if (stage) {
      const notes = add('details', '')
      notes.append(add('summary', 'Registros da galeria'))
      for (const site of ['cart', 'panel', 'desk'] as const) {
        if (galleryHas(stage, site)) notes.append(add('blockquote', galleryNotes[site]))
      }
      panel.append(notes)
    }
    if (stage === 'resolved') return
    const track = add('button', tracking === 'gallery' ? 'Parar de acompanhar' : 'Seguir para a galeria no GPS')
    track.onclick = () => {
      const stop = tracking === 'gallery'
      tracking = undefined
      if (stop) world.route(undefined)
      else followGallery()
      close()
    }
    panel.append(track)
  }
  function trainCard() {
    const stage = campaign.state.train
    const next = trainSteps[stage ?? 'offered']
    const panel = add('section', '')
    panel.className = 'train-card'
    panel.append(add('small', 'RAVEN FALLS   /   ' + (!stage ? 'DISPONÍVEL' : next.destination ? 'EM ANDAMENTO' : 'CONCLUÍDA')),
      add('h3', trainTitle), add('p', next.goal))
    if (stage) {
      const notes = add('details', '')
      notes.append(add('summary', 'Documentos do turno'), add('blockquote', trainNotes.ticket))
      if (stage !== 'ticket') notes.append(add('blockquote', trainNotes.card))
      if (stage === 'closed') notes.append(add('blockquote', trainNotes.closed))
      panel.append(notes)
    }
    if (next.destination) {
      const track = add('button', tracking === 'train' ? 'Parar de acompanhar' : 'Seguir o trem no GPS')
      track.onclick = () => {
        const stop = tracking === 'train'
        tracking = undefined
        if (stop) world.route(undefined)
        else followTrain()
        close()
      }
      panel.append(track)
    }
  }
  function render(error = '') {
    content.replaceChildren()
    const state = campaign.state
    const s = state.season ?? opening
    const scene = scenes[s.step]
    story.setAttribute('aria-pressed', String(!parallel))
    side.setAttribute('aria-pressed', String(parallel))
    content.dataset.page = parallel ? 'side' : 'story'
    if (error) add('p', error).className = 'case-receipt'
    if (parallel) {
      const radio = broadcastSteps[state.broadcast ?? 'offered']
      const entry = add('section', '')
      entry.className = 'broadcast-card'
      entry.append(add('small', !state.broadcast ? 'CASO DISPONÍVEL   /   BLACKWOOD' :
        radio.destination ? 'EM ANDAMENTO   /   BLACKWOOD' : 'CONCLUÍDA   /   BLACKWOOD'),
      add('h3', broadcastTitle), add('p', radio.goal))
      if (state.broadcast && state.broadcast !== 'accepted') {
        const tape = add('details', '')
        tape.append(add('summary', 'Transcrição da fita'), add('blockquote', transcript))
        entry.append(tape)
      }
      if (radio.destination) {
        const track = add('button', tracking === 'broadcast' ? 'Parar de acompanhar' : 'Acompanhar no GPS')
        track.onclick = () => {
          if (tracking === 'broadcast') {
            tracking = undefined
            world.route(undefined)
          } else followBroadcast()
          close()
        }
        entry.append(track)
      }
      const pact = state.pact
      const target = pactTarget(pact)
      const panel = add('section','')
      panel.className = 'pact-card'
      panel.append(add('small', 'REDE   /   ' + (pact ? contacts[pact.ally].name : 'BLACKWOOD')),
        add('h3', pactTitle), add('p', pactGoal(pact)))
      if (target) {
        const mark = add('button', tracking === 'pact' ? 'Parar de acompanhar' : 'Seguir o pacto no GPS')
        mark.onclick = () => {
          if (tracking === 'pact') { tracking = undefined; world.route(undefined) }
          else followPact()
          close()
        }
        panel.append(mark)
      }
      watchCard()
      const passenger = state.passenger
      const ride = add('section','')
      ride.className = 'passenger-card'
      const status = !passenger ? 'DISPONÍVEL' : destination(passenger) ? 'EM ANDAMENTO' : 'CONCLUÍDA'
      ride.append(add('small','RODOVIA 17   /   '+status),add('h3',passengerTitle),add('p',passengerGoal(passenger)))
      if (passenger) ride.append(add('blockquote',firstCall))
      if (passenger && passenger!=='waiting') ride.append(add('blockquote',lastCall))
      if (destination(passenger)) {
        const stop = tracking === 'passenger'
        const mark = add('button',stop?'Parar de acompanhar':'Seguir a passageira no GPS')
        mark.onclick = () => {
          close()
          if (stop) { tracking = undefined; world.route(undefined) }
          else followPassenger()
        }
        ride.append(mark)
      }
      const rescue=state.rescue
      const field=add('section','')
      field.className='rescue-card'
      field.append(add('small','BLACKWOOD   /   '+(!rescue?'DISPONÍVEL':complete(rescue)?'CONCLUÍDA':'EM ANDAMENTO')),
        add('h3',rescueTitle),add('p',rescueGoal(rescue)))
      if (rescue) {
        field.append(add('blockquote','Impressão na cera · '+imprint(state.seed)+' · Leia da direita para a esquerda.'))
        for (const i of [0,1] as const) if (examined(rescue,i)) {
          field.append(add('p',sites[i].name+' · Pulseira '+badge(state.seed,i)))
        }
        if (!complete(rescue)) {
          const follow=add('button',tracking==='rescue'?'Parar de acompanhar':'Seguir para a curva no GPS')
          follow.onclick=()=>{
            close()
            if (tracking==='rescue') { tracking=undefined; world.route(undefined) }
            else followRescue()
          }
          field.append(follow)
        }
      }
      const signalPanel = add('section','')
      signalPanel.className = 'signal-card'
      const progress = state.signalStage ?? 0
      const station = signalSteps[progress]
      signalPanel.append(add('small','BLACKWOOD   /   '+(station ? progress+' DE 3' : 'CONCLUÍDA')),
        add('h3',signalTitle),add('p',station?.goal ?? signalEnding))
      if (progress) signalPanel.append(add('blockquote',signalNote))
      if (station) {
        const follow = add('button',tracking === 'signal' ? 'Parar de acompanhar' : 'Seguir o sinal no GPS')
        follow.onclick = () => {
          close()
          if (tracking === 'signal') { tracking = undefined; world.route(undefined) }
          else followSignal()
          cue('gps')
        }
        signalPanel.append(follow)
      }
      signalPanel.append(add('p','A gravação identifica a voz na mina no capítulo 5.'))
      trainCard()
      galleryCard()
      echoCard()
      depthCard()
      squareCard()
      negativeCard()
      for (const id of caseIds) {
        const quest = cases[id]
        const progress = (state.cases ?? emptyCases)[id]
        const next = evidenceFor(state, id)
        const section = add('section', '')
        const label = add('small', (next ? 'PISTAS' : 'CONCLUÍDA') + '   /   ' + progress + ' DE ' + quest.steps.length)
        const name = add('h3', quest.title)
        const objective = add('p', next?.goal ?? 'Caso encerrado. Recompensa entregue.')
        const reward = add('p', 'Recompensa · ' + goods[quest.reward].name)
        reward.className = 'case-reward'
        section.append(label, name, objective, reward)
        if (progress) {
          const details = add('details', '')
          details.append(add('summary', 'Pistas recolhidas'))
          for (const item of quest.steps.slice(0, progress)) details.append(add('blockquote', item.note))
          section.append(details)
        }
        if (next) {
          const track = add('button', tracking === id ? 'Parar de acompanhar' : 'Acompanhar no GPS')
          track.onclick = () => {
            tracking = tracking === id ? undefined : id
            world.route(tracking ? next.room : undefined)
            close()
          }
          section.append(track)
        }
      }
      add('p', 'Use E nos documentos dourados. A história continua disponível em qualquer etapa.')
    }
    const stage = state.relay ?? 0
    const relay = relays[stage]
    const log = add('details', '')
    const summary = document.createElement('summary')
    summary.textContent = `Caso opcional • Frequência perdida (${stage}/3)`
    log.append(summary)
    const note = document.createElement('p')
    note.textContent = relay ? `Entre 20h e 5h30, pare junto à torre ${relay.area}, na margem oeste da Rodovia 17. Use H a até 7 m.` : 'Transmissão encerrada. Peças recolhidas.'
    log.append(note)
    for (const entry of relays.slice(0, stage)) {
      const line = document.createElement('p')
      line.textContent = entry.message
      log.append(line)
    }
    if (parallel) {
      add('p', 'Contratos · ' + campaign.offer.site.title + ' · ' + (state.phase === 'accepted' ? 'Em andamento' : state.phase === 'settled' ? 'Concluído' : 'Disponível') + ' · J para consultar')
      return
    }
    if (!stage) log.remove()
    if (!scene) {
      add('h3', 'Epílogo • O mapa dos selos')
      add('p', ending(s))
      if (state.negatives?.custody) add('blockquote', outcome[state.negatives.custody])
      if (s.moon === 'freed') add('blockquote', 'Adélia deixou um recado. Davi voltou a trabalhar na fazenda. Toda sexta ele leva café para Célia.')
      add('p', 'A primeira temporada terminou. A estrada continua aberta para contratos, operações e exploração.')
      return
    }
    const chapters = add('ol', '')
    chapters.setAttribute('aria-label', 'Progresso da história')
    for (let i = 1; i <= 7; i++) {
      const entry = add('li', i < scene.chapter ? '✓' : String(i).padStart(2, '0'))
      entry.title = i <= scene.chapter ? scenes.find(item => item.chapter === i)!.title : 'Capítulo bloqueado'
      if (i === scene.chapter) entry.setAttribute('aria-current', 'step')
      chapters.append(entry)
    }
    add('small', 'TEMPORADA 01   /   CASO 0' + scene.chapter + ' DE 07')
    add('h3', scene.title)
    add('blockquote', scene.line)
    const expected = storyCrew(scene.chapter)
    const matches = world.crew() === expected
    add('p', 'Na história · ' + crewName[expected] + (matches ? ' • Em campo' :
      ' • Troque de grupo a pé, fora de perigo. As pistas são compartilhadas.')).className = 'case-reward'
    if (s.step === 5 && state.signalStage === 3) add('blockquote',signalEnding)
    if (!matches && world.canForm()) {
      add('button', 'Assumir ' + crewName[expected]).onclick = () => {
        close()
        world.form(expected==='bob' ? 1 : expected==='partners' ? 2 : 3)
      }
    }
    const done = scene.fixed && state.fixedPaid.includes(scene.fixed)
    const reserved = scene.fixed && !done && state.phase === 'accepted' && campaign.offer.anchor === scene.fixed
    let objective = scene.goal
    if (s.step === 6) {
      const missing = s.clues === 1 ? 'a origem da voz' : s.clues === 2 ? 'o nome do sacristão' : 'o nome e a origem da voz'
      objective = s.clues === 3
        ? 'Os dois vestígios foram identificados. Volte ao pátio da Igreja da Colina e use B no ponto de encontro para proteger o hospedeiro.'
        : 'Descubra ' + missing + '. Procure vestígios com B no pátio da Igreja da Colina ou fotografe as pistas no Foto Íris.'
    }
    add('p', done ? 'Caçada registrada no diário. Confirme o relato para seguir.' : reserved
      ? 'O contrato ativo ocupa esta área. Conclua-o antes de voltar ao caso fixo.' : objective)
    if (s.step === 5) {
      add('p', (s.clues & 1 ? 'Folha de ponto identificada. ' : 'A lista da estação também identifica a folha de ponto. ') +
        (s.clues & 2 ? 'Gravação identificada. ' : 'A galeria guarda outra cópia da gravação. ') +
        'O resgate continua no pátio.')
      trainCard()
      galleryCard()
      echoCard()
      depthCard()
      squareCard()
    }
    if (s.step === 6) negativeCard()
    const trail = moonGoal(s)
    if (trail) {
      const panel = add('section', '')
      panel.className = 'moon-card'
      panel.append(add('small', 'CAMINHO ALTERNATIVO   /   CAP. 04'), add('h3', moonTitle), add('p', trail.goal))
      if (s.moon) {
        const notes = add('details', '')
        notes.append(add('summary', 'Rever as pistas'), add('blockquote', notebook))
        if (s.moon !== 'book') notes.append(add('blockquote', barClue(s)))
        if (sealed(s)) notes.append(add('blockquote', inscription))
        panel.append(notes)
      }
      const track = add('button', tracking === 'moon' ? 'Parar de acompanhar' : 'Seguir a investigação no GPS')
      track.onclick = () => {
        const stop = tracking === 'moon'
        tracking = undefined
        if (stop) world.route(undefined)
        else followMoon()
        close()
      }
      panel.append(track)
    }
    if (s.moon === 'freed' && s.step === 5) add('blockquote', 'Davi — O crachá era do meu pai. Guardem o número do turno. É a única coisa que lembro de ontem.')
    const position = world.point()
    const target = scene.at ?? scene.hunt?.start
    if (position && target) add('p', Math.round(distance(position, target)) + ' m até o local')
    if (scene.hunt) writeTraces(content,scene.hunt,s.clues)
    if (scene.hunt) add('p', 'Vestígios • ' + ((s.clues & 1) + (s.clues >> 1)) + ' de 2')
    if (!done && (!scene.choices || scene.fixed)) {
      if (world.canForm()) {
        const size = expected === 'bob' ? 1 : expected === 'trio' ? 3 : 2
        add('button', size === 1 ? 'Partir solo' : size === 2 ? 'Partir em dupla' : 'Partir em trio').onclick = () => {
          tracking = undefined
          close()
          world.form(size)
          world.route(scene.gps)
          cue('gps')
        }
      }
      add('button', 'Marcar no GPS').onclick = () => { tracking = undefined; world.route(scene.gps); close() }
    }
    if (matches && (done || (!scene.fixed && !scene.hunt && (!scene.at || position && distance(position, scene.at) <= 6)))) {
      if (scene.choices) add('p', 'Esta decisão é permanente e influencia o final.')
      for (const [choice, label] of scene.choices ?? [['', scene.at ? 'Recolher pista' : 'Confirmar relato'] as const]) {
        add('button', label).onclick = async () => {
          content.querySelectorAll('button').forEach(button => { button.disabled = true })
          const result = await campaign.execute({ type: 'story', action: { kind: 'report', step: s.step, position, choice } })
          if (!signal.aborted) render(result === 'failed' ? 'Não foi possível registrar. Tente novamente.' : '')
        }
      }
    }
    if (stage) content.append(log)
  }
  function report(id: Reading['id'], note: string) {
    parallel = id !== 'bulletin'
    if (tracking && tracking === id) {
      const next = evidenceFor(campaign.state, tracking)
      if (!next) tracking = undefined
      world.route(next?.room)
    }
    render(note)
    dialog.showModal()
    dialog.scrollTop = 0
  }
  function close() {
    dialog.close()
    // Restore input before another keydown can be overtaken by a queued close event.
    world.focus()
  }
  function open() {
    if (!world.usable() || !campaign.ready) return
    render()
    dialog.showModal()
  }
  launch.hidden = false
  launch.addEventListener('click', open, { signal })
  dialog.querySelector('#season-close')!.addEventListener('click', close, { signal })
  dialog.addEventListener('cancel', event => { event.preventDefault(); close() }, { signal })
  signal.addEventListener('abort', () => { dialog.close(); launch.hidden = true; content.replaceChildren() }, { once: true })
  return { open, report, finishSquare, finishDepths, followEcho, openWatch, followPact, followWatch, followRescue, followPassenger, followSignal, followBroadcast, followMoon, followTrain, followGallery, followNegatives, clearTracking() { tracking = undefined }, update() {
    const stage = campaign.state.season ?? opening
    const scene = scenes[stage.step]
    const point = world.point()
    const atClue = scene?.at && point && distance(point, scene.at) <= 6
    const report = scene?.fixed ? campaign.state.fixedPaid.includes(scene.fixed) : scene?.choices
    const text = atClue ? 'Recolher pista (N)' : report ? 'Relato (N)' : scene ? 'Temporada · ' + scene.chapter + '/7' : 'Epílogo'
    const trail = tracking === 'moon' ? moonGoal(stage) : undefined
    if (tracking === 'moon' && trail?.destination !== moonDestination) followMoon()
    const task = tracking === 'square' ? {goal:squareGoal(campaign.state)} : tracking === 'depths' ? { goal:campaign.state.circuit===7?shaftGoal(campaign.state.shaft):depthGoal(campaign.state.circuit) } : tracking === 'echo' ? { goal:echoGoal(campaign.state.echo) } : tracking === 'pact' ? {goal:pactGoal(campaign.state.pact)} : tracking === 'watch' ? {goal:watchGoal(campaign.state)} : tracking === 'rescue' ? {goal:rescueGoal(campaign.state.rescue)} : tracking === 'passenger' ? {goal: passengerGoal(campaign.state.passenger)} : tracking === 'signal' ? signalSteps[campaign.state.signalStage ?? 0] : tracking === 'negatives' ? negativeGoal(campaign.state.negatives)
      : tracking === 'gallery' ? { goal: galleryGoals[campaign.state.gallery ?? 'offered'] }
      : tracking === 'train' ? trainSteps[campaign.state.train ?? 'offered'] : tracking === 'moon' ? trail : tracking === 'broadcast' ? broadcastSteps[campaign.state.broadcast ?? 'offered']
      : tracking && evidenceFor(campaign.state, tracking)
    const name = tracking === 'square' ? frequencyTitle : tracking === 'depths' ? (campaign.state.circuit===7?shaftTitle:depthTitle) : tracking === 'echo' ? echoTitle : tracking === 'pact' ? pactTitle : tracking === 'watch' ? watchTitle : tracking === 'rescue' ? rescueTitle : tracking === 'passenger' ? passengerTitle : tracking === 'signal' ? signalTitle : tracking === 'negatives' ? negativeTitle : tracking === 'gallery' ? galleryTitle : tracking === 'train' ? trainTitle : tracking === 'moon' ? moonTitle : tracking === 'broadcast' ? broadcastTitle : tracking && task ? cases[tracking].title : scene ? scene.title : 'Epílogo'
    const hint = task ? task.goal + ' · N' : scene && world.crew() !== storyCrew(scene.chapter) ? 'História com ' + crewName[storyCrew(scene.chapter)] + ' · N' : atClue ? 'Recolher pista · N' : report ? 'Abrir relato · N' :
      stage.step === 0 ? 'Procure o boletim no Motel Alvorada · N' : 'Ver objetivo da temporada · N'
    if (title.textContent !== name) title.textContent = name
    if (goal.textContent !== inputHint(hint)) goal.textContent = inputHint(hint)
    card.hidden = !campaign.ready || !world.usable()
    if (launch.textContent !== inputHint(text)) launch.textContent = inputHint(text)
    launch.disabled = !campaign.ready || !world.usable()
  } }
}
