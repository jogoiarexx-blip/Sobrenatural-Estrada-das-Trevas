import type { Campaign, CampaignAction } from '../missions/campaign'
import { atBox, canAssign, ending, envelopes, pactGoal, pactReward, recipients, seals } from '../missions/pact'
import type { Recipient } from '../missions/pact'
import { canRecruit, chanceFor, contactIds, contacts, emptyRelations, factions, regions } from '../network/relations'
import type { ContactId } from '../network/relations'
import type { Point } from '../world/training-ground'

export function drawPact(panel: HTMLElement, state: Campaign, point: Point | undefined, contact: ContactId | undefined,
  button: (parent: HTMLElement, label: string, enabled: boolean, action: CampaignAction) => void, retry: boolean) {
  const r = state.relations ?? emptyRelations
  const pact = state.pact
  const position = point && { ...point }
  panel.className = 'pact-card'
  function line(text: string, tag = 'p') {
    const node = document.createElement(tag)
    node.textContent = text
    panel.append(node)
    return node
  }
  if (!pact) {
    line('Três cartas chegaram com a data de amanhã. Duas são cópias. Escolha quem vai examinar o lacre enquanto você procura o carimbo.')
    const allies = position ? contactIds.filter(id => canAssign(r, id, position)) : []
    if (!allies.length) line(!point ? 'Saia a pé para iniciar o caso.' : r.active ? 'Aguarde o relatório ou visite outro contato.' :
      contact ? 'Decida o que fazer com o relato acima para ganhar confiança.' : pactGoal())
    else if (position) for (const ally of allies)
      button(panel, 'Investigar com ' + contacts[ally].name, true, { type:'pact', kind:'assign', ally, position })
    return
  }
  const { ally, step } = pact
  const name = contacts[ally].name
  const result = ending(pact)
  line((result ? 'ENCERRADO' : 'EM CAMPO') + '   /   ' + name, 'small')
  if (result) {
    line(result.news)
    if (!r.recruits.includes(ally) && ally !== contact) {
      if (!canRecruit(r, ally, true)) line('Recupere a confiança da facção para concluir o recrutamento.')
      button(panel, 'Recrutar ' + name, canRecruit(r, ally, true), { type:'network', action:{ kind:'recruit', contact:ally } })
    }
    return
  }
  const { stamp, letters } = envelopes(state.seed, ally)
  if (step !== 'assigned') line('Carimbo nº ' + stamp + '   /   ' + name + ' — ' + seals[ally].hint, 'blockquote')
  if (!position || !atBox(pact, position)) {
    line(pactGoal(pact))
  } else if (step === 'assigned') {
    line('A tinta está fresca. No fundo da caixa há um livro de registro com uma única entrega para amanhã.')
    button(panel, 'Copiar o carimbo', true, { type:'pact', kind:'stamp', position })
  } else if (step === 'marked') {
    line(retry ? 'Cópia. Confira o número e procure o lacre de ' + seals[ally].mark.toLowerCase() + '.' :
      'Qual carta tem o carimbo e o lacre verdadeiros?').setAttribute('role', 'status')
    const row = line('', 'div')
    row.className = 'letters'
    letters.forEach(({ number, mark }, slot) => {
      button(row, mark + ' · ' + number, true, { type:'pact', kind:'compare', slot, position })
    })
  } else {
    line('“Se esta carta chegou, a trilha ainda existe. Levem as famílias antes que o sino toque.”')
    line('A tinta some na primeira leitura. Escolha um único destino permanente.')
    for (const id of Object.keys(recipients) as Recipient[]) {
      const { choice, contact: hunter } = recipients[id]
      const { region, name: agent } = contacts[hunter]
      const next = pactReward(r, id)
      const rival = factions[id].rival
      const change = (a = 0, b = 0) => (b >= a ? '+' : '') + (b - a)
      const option = line('', 'div')
      option.className = 'pact-choice'
      button(option, choice, true, { type:'pact', kind:'settle', recipient:id, position })
      const detail = line(regions[region] + ' ' + change(r.regions[region],next.regions[region]) +
        ' · ' + factions[id].name + ' ' + change(r.factions[id],next.factions[id]) +
        ' · ' + factions[rival].name + ' ' + change(r.factions[rival],next.factions[rival]) +
        ' · ' + agent + ' ' + chanceFor(r,hunter) + '% → ' + chanceFor(next,hunter) + '%', 'span')
      option.append(detail)
    }
  }
}
