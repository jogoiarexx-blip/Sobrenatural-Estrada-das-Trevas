import { atBox, ending, fieldAlly, pactTitle, partnerSpot } from '../missions/pact'
import { createPactView } from '../world/region/pact-view'
import { drawPact } from '../ui/pact-panel'
import { transmit } from '../ui/dispatch'
import { broadcastSteps, broadcastTitle } from '../missions/broadcast'
import type { Worker } from '../world/region/roster'
import type { Scene } from 'three'
import { canRecruit, chanceFor, contacts, emptyRelations, factions, factionIds, nearestContact, regions, sponsorFor } from '../network/relations'
import type { ContactId, RegionId } from '../network/relations'
import { createContactView } from '../network/contact-view'
import type { SceneResources } from '../world/scene-resources'
import type { Point } from '../world/training-ground'
import { goods } from '../economy/market'
import { earnedBunker } from '../missions/campaign'
import type { CampaignAction } from '../missions/campaign'
import { formatClock, timeScale } from '../world/environment/cycle'
import { dollars } from './campaign-mode'
import type { createCampaignMode } from './campaign-mode'

interface NetworkWorld {
  usable(): boolean
  position(): Point | undefined
  followBroadcast(): void
  followPact(): void
  host(): { id: 'helena' | 'celia' | Worker; point: Point } | undefined
  outdoorView(): Point | undefined
  minute(): number
  ready(z: number): boolean
  focus(): void
}

const signed = (amount: number) => amount > 0 ? `+${amount}` : String(amount)

export function createNetworkMode(scene: Scene, resources: SceneResources, campaign: ReturnType<typeof createCampaignMode>,
  world: NetworkWorld, signal: AbortSignal) {
  const dialog = document.querySelector<HTMLDialogElement>('#network-dialog')!
  const open = document.querySelector<HTMLButtonElement>('#network-open')!
  const close = document.querySelector<HTMLButtonElement>('#network-close')!
  const interact = document.querySelector<HTMLButtonElement>('#contact-action')!
  const content = document.querySelector<HTMLElement>('#network-content')!
  const status = document.querySelector<HTMLElement>('#network-status')!
  const view = createContactView(scene, resources)
  let props: ReturnType<typeof createPactView> | undefined
  let guest: ReturnType<typeof createContactView> | undefined
  let retry = false
  let contact: ContactId | undefined
  let busy = false
  let rendered: typeof campaign.state | undefined

  function awayContact() {
    const run = campaign.state.relations?.active
    return run && world.minute() < run.until ? run.hunter : undefined
  }

  function nearby() {
    const point = world.position()
    const id = point && nearestContact(point, 2.8)
    return id && id !== fieldAlly(campaign.state.pact) && id !== awayContact() && world.ready(contacts[id].point.z) ? id : undefined
  }

  function nearBox() {
    return atBox(campaign.state.pact, world.position()) && world.ready(partnerSpot.z)
  }

  function paragraph(parent: HTMLElement, label: string) {
    const node = document.createElement('p')
    node.textContent = label
    parent.append(node)
  }

  function button(parent: HTMLElement, label: string, enabled: boolean, action: CampaignAction) {
    const node = document.createElement('button')
    node.type = 'button'
    node.textContent = label
    node.disabled = busy || !enabled
    node.onclick = () => void execute(action)
    parent.append(node)
  }

  function section(label: string) {
    const group = document.createElement('section')
    const heading = document.createElement('h3')
    heading.textContent = label
    group.append(heading)
    content.append(group)
    return group
  }

  function render() {
    const state = campaign.state
    const relations = state.relations ?? emptyRelations
    const minute = Math.floor(world.minute())
    rendered = state
    content.replaceChildren()
    close.disabled = busy
    const partner = fieldAlly(state.pact)
    if (contact && contact !== awayContact() && contact !== partner) {
      const local = section(contacts[contact].name)
      const { faction, region, report } = contacts[contact]
      paragraph(local, `${factions[faction].name} · ${regions[region]}`)
      paragraph(local, report)
      if (state.epitaph && contact === 'ines') {
        const point = world.position()
        if (state.valeLetter === 3) {
          paragraph(local, 'Inês — Reconheci a letra. Vou levar a foto ao cartório. Ninguém mais vai chamar Elias de fugitivo. Obrigada por trazer a verdade.')
        } else if (state.valeLetter === 2 && point) {
          paragraph(local, 'Inês — A gaveta 17? O arquivo jurou que estava vazia.')
          button(local, 'Mostrar a carta de Elias a Inês', true,
            { type: 'vale-letter', stage: 2, room: 'outdoor', point: { ...point } })
        } else {
          paragraph(local, state.valeLetter
            ? 'Inês — A gaveta 17 fica na primeira mesa à direita do arquivo. A faixa azul ainda deve estar lá.'
            : 'Inês — Elias riscava recados na parede ao lado da cama. Procure a primeira cela à direita de quem entra na prisão.')
        }
      }
      if (contact === 'mara' && state.epitaph && state.valeLetter !== 3) {
        paragraph(local, 'Mara — Inês Vale procurou uma carta de Elias por anos. Ela trabalha perto do bar de Silent Creek.')
      }
      const outcome = ending(state.pact)
      if (outcome?.contact === contact) {
        const thanks = {
          mara: 'Fui pela trilha que você publicou. Na volta, tinha duas crianças segurando minha mão.',
          ines: 'Queimei a tira com os nomes. Pela primeira vez em anos, dormiram com as janelas abertas.',
          otto: 'Minha irmã leu o último nome. Quando o sino parou, deu para ouvir os pássaros.',
        }
        paragraph(local, thanks[contact])
      }
      if (contact === 'ines' && state.negatives) {
        const { custody } = state.negatives
        const line = custody === 'veil' ? 'Ampliei a segunda torre. No relógio, duas e dezessete. A mesma hora da estação de Raven Falls.'
          : custody === 'parish' ? 'O arquivo ficou fechado, como Elias pediu. Ontem ele me telefonou. Reconheci a voz dele.'
          : state.negatives.mask & 1 ? 'Vire a chapa do vidro no álbum. A letra do sacristão é inconfundível.'
          : 'Falta a janela do Foto Íris. Elias escrevia no vidro com a ponta do dedo.'
        paragraph(local, 'Inês — ' + line)
      }
      if (!relations.trusted[contact]) {
        paragraph(local, `Compartilhar aproxima a facção (+10) e desagrada ${factions[factions[faction].rival].name} (−5). Proteger a fonte dá mais confiança local (+9).`)
        button(local, 'Compartilhar o relato', true, { type: 'network', action: { kind: 'trust', contact, stance: 'share' } })
        button(local, 'Proteger a fonte', true, { type: 'network', action: { kind: 'trust', contact, stance: 'protect' } })
      } else {
        paragraph(local, relations.trusted[contact] === 'protect' ? 'A identidade da fonte ficou em sigilo.' : 'O relato foi entregue à facção.')
        if (!relations.recruits.includes(contact)) {
          const eligible = earnedBunker(state) || (!!outcome && state.pact?.ally === contact)
          if (!eligible) paragraph(local, 'Conclua um caso para recrutar este contato.')
          else if ((relations.factions[faction] ?? 0) < 0) paragraph(local, 'Recupere a confiança da facção para recrutar este contato.')
          button(local, `Recrutar ${contacts[contact].name}`, canRecruit(relations, contact, eligible),
            { type: 'network', action: { kind: 'recruit', contact } })
        }
      }
    }
    drawPact(section(pactTitle), state, world.position(), contact, button, retry)
    if (contact === 'mara' && contact !== awayContact() && contact !== partner) {
      const task = section(broadcastTitle)
      task.className = 'broadcast-card'
      const point = world.position()
      if (!state.broadcast && point) {
        paragraph(task, 'Mara • Ouvi Raul Leal apresentar o programa da madrugada. Fui ao enterro dele há três anos.')
        const question = document.createElement('details')
        const prompt = document.createElement('summary')
        prompt.textContent = 'Tem certeza de que era ele?'
        question.append(prompt)
        paragraph(question, 'Ele dedicou uma canção à filha, Helena. Chamou ela de Estrelinha. Só quem cresceu aqui conhece esse apelido. Tente a velha mesa da Aurora, em 91,7 FM.')
        task.append(question)
        button(task, 'Investigar a transmissão', true,
          { type: 'broadcast', step: 'accept', room: 'outdoor', position: { ...point }, minute })
      } else if (state.broadcast) {
        paragraph(task, state.broadcast === 'private' ? 'Mara • Helena voltou a dormir. Eu também vou guardar esse segredo.'
          : state.broadcast === 'archive' ? 'Mara • A Ordem encontrou a mesma sirene em mais duas fitas. Vamos avisar os moradores.'
          : broadcastSteps[state.broadcast].goal)
      }
    }
    const missions = section('Contratos')
    if (state.phase === 'offered') {
      const sponsor = sponsorFor(state.seed, state.index)
      const faction = factions[sponsor]
      const eligible = (relations.factions[sponsor] ?? 0) > -25
      paragraph(missions, `${campaign.offer.site.title} · ${dollars(campaign.offer.payout)}`)
      paragraph(missions, eligible ? `Ao concluir, ${faction.name} ganha +15 de relação e ${factions[faction.rival].name} perde 9.`
        : `${faction.name} recusou o apoio. Conclua o contrato independente pelo Diário para recuperar 4 pontos de relação.`)
      button(missions, `Aceitar com apoio de ${faction.name}`, eligible, { type: 'sponsored', id: campaign.offer.id })
    } else if (state.phase === 'accepted') {
      paragraph(missions, relations.patron ? `Patrocínio atual · ${factions[relations.patron].name}` : 'Contrato independente em campo.')
    } else {
      paragraph(missions, 'Busque o próximo contrato no Diário.')
    }

    const operations = section('Operações')
    const run = relations.active
    if (run) {
      const task = contacts[run.hunter]
      paragraph(operations, `${task.name} · ${task.task} · ${run.chance}% de chance`)
      if (minute < run.until) {
        const seconds = Math.ceil((run.until - minute) / timeScale)
        paragraph(operations, `Retorno às ${formatClock(run.until)}. Avance cerca de ${seconds} s fora do menu.`)
      }
      button(operations, 'Receber relatório da operação', minute >= run.until,
        { type: 'network', action: { kind: 'collect', id: run.id, minute } })
    } else {
      if (relations.last) {
        const task = contacts[relations.last.hunter]
        paragraph(operations, relations.last.success
          ? `${task.name} trouxe ${task.units} × ${goods[task.good].name}.`
          : `${task.name} voltou sem suprimentos. A reputação local caiu 2 pontos.`)
      }
      if (!relations.recruits.length) paragraph(operations, 'Converse com os contatos em campo para formar a rede.')
      if (minute < relations.cooldown) paragraph(operations, `Próximo envio às ${formatClock(relations.cooldown)}.`)
      for (const id of relations.recruits) {
        const task = contacts[id]
        paragraph(operations, `${task.name} · ${dollars(task.price)} · ${chanceFor(relations, id)}% · até ${task.units} × ${goods[task.good].name}`)
        if (id === partner) paragraph(operations, 'Em campo no caso ' + pactTitle + '.')
        button(operations, `Enviar para ${task.task.toLowerCase()}`, id !== partner && state.wallet >= task.price && minute >= relations.cooldown,
          { type: 'network', action: { kind: 'deploy', contact: id, minute } })
      }
    }

    const rep = document.createElement('details')
    const summary = document.createElement('summary')
    summary.textContent = 'Reputação e relações'
    rep.append(summary)
    for (const [id, name] of Object.entries(regions)) paragraph(rep, `${name} · ${signed(relations.regions[id as RegionId] ?? 0)}`)
    for (const id of factionIds) paragraph(rep, `${factions[id].name} · ${signed(relations.factions[id] ?? 0)}`)
    content.append(rep)
  }

  async function execute(action: CampaignAction) {
    if (!dialog.open || busy) return
    if (action.type === 'vale-letter' && (contact !== 'ines' || nearby() !== 'ines')) return
    busy = true
    render()
    try {
      const result = await campaign.execute(action)
      if (!signal.aborted && action.type === 'pact') {
        retry = result === 'ignored' && action.kind === 'compare'
        if (result === 'applied') {
          contact = undefined
          world.followPact()
        }
      }
      if (!signal.aborted && action.type === 'broadcast' && result === 'applied') world.followBroadcast()
      if (!signal.aborted) status.textContent = result === 'applied' ? 'Gravado no save da campanha.'
        : action.type === 'pact' && retry ? 'Confira as duas pistas e tente outra vez.' : result === 'ignored' ? 'A ação ficou indisponível. Confira a missão, o estoque ou o saldo.' : 'Falha ao gravar. Tente novamente.'
    } finally {
      busy = false
      if (!signal.aborted) {
        render()
        if (action.type === 'pact') {
          dialog.scrollTop = 0
          content.querySelector<HTMLButtonElement>('.pact-card button:enabled')?.focus({preventScroll:true})
        }
      }
    }
  }

  function show(useContact = false) {
    if (dialog.open || !campaign.ready || !world.usable()) return
    contact = useContact ? nearby() : undefined
    if (useContact && !contact && !nearBox()) return
    retry = false
    world.focus()
    status.textContent = ''
    render()
    dialog.showModal()
    dialog.scrollTop = 0
    if (contact) transmit(contacts[contact].name,contacts[contact].report)
  }

  function hide() {
    if (busy) return
    dialog.close()
    world.focus()
  }

  open.hidden = false
  open.addEventListener('click', () => show(), { signal })
  interact.addEventListener('click', () => show(true), { signal })
  close.addEventListener('click', hide, { signal })
  dialog.addEventListener('cancel', event => { event.preventDefault(); hide() }, { signal })

  return {
    open() { show(!!nearby()) },
    speaker(point: Point) {
      const partner = fieldAlly(campaign.state.pact)
      if (partner && Math.hypot(point.x-partnerSpot.x, point.z-partnerSpot.z) <= 6) return partnerSpot
      const id = nearestContact(point, 6)
      if (id === partner) return
      return id && id !== awayContact() ? contacts[id].point : undefined
    },
    update() {
      const outdoor = world.outdoorView()
      const pact = campaign.state.pact
      const partner = fieldAlly(pact)
      const moved = partner && outdoor && nearestContact(outdoor, 32) === partner
      view.update(moved ? undefined : outdoor, awayContact(), world.ready, world.host(), world.usable())
      if (partner && outdoor && Math.abs(outdoor.z - partnerSpot.z) < 36 &&
          Math.abs(outdoor.x) < 36 && world.ready(partnerSpot.z)) {
        props ??= createPactView(scene, resources)
        props.update(pact?.step !== 'assigned')
        guest ??= createContactView(scene, resources)
        guest.update(outdoor, undefined, world.ready, undefined, world.usable(), { id:partner, point:partnerSpot })
      } else if (props) {
        props.dispose()
        props = undefined
        guest?.dispose()
        guest = undefined
      }
      const local = nearby()
      const post = nearBox()
      interact.hidden = !local && !post
      if (local || post) {
        const label = local ? `Conversar com ${contacts[local].name}` :
          pact?.step === 'assigned' ? 'Examinar malote oeste' : 'Conferir cartas com ' + contacts[partner!].name
        if (interact.textContent !== label) interact.textContent = label
      }
      const disabled = !dialog.open && (!campaign.ready || !world.usable())
      open.disabled = disabled
      interact.disabled = disabled
      if (dialog.open && !busy && rendered !== campaign.state) render()
    },
    dispose() {
      props?.dispose()
      guest?.dispose()
      view.dispose()
      dialog.close()
      open.hidden = true
      interact.hidden = true
    },
  }
}
