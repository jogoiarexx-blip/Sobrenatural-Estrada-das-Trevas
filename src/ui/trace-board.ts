import { showPhoto } from '../save/field-photos'
import { huntSites } from '../hunts/catalog'
import type { HuntSite } from '../hunts/catalog'
import { traces, traceRecord } from '../hunts/traces'
import { bestiary } from '../investigation/case-file'
import type { Campaign } from '../missions/campaign'
import type { Contract } from '../missions/director'
import { hasProof } from '../missions/director'

export function writeTraces(parent: HTMLElement, site: HuntSite, mask: number) {
  const notes = traceRecord(site, mask)
  if (!notes.length) return
  const list = document.createElement('div')
  list.className = 'trace-record'
  for (const line of notes) {
    const row = document.createElement('p')
    const title = document.createElement('strong')
    title.textContent = line.label
    row.append(title, line.text)
    list.append(row)
  }
  parent.append(list)
}

export function updateBoard(state: Campaign, offer: Contract, refresh=false) {
  const evidence = document.querySelector<HTMLElement>('#contract-traces')!
  const key = offer.id + '/' + state.phase + '/' + state.evidence
  if (refresh || evidence.dataset.record !== key) {
    evidence.dataset.record = key
    evidence.replaceChildren()
    if (state.phase !== 'offered') writeTraces(evidence, offer.site, state.evidence)
    if (state.evidence & 1) showPhoto(evidence,state.seed,offer.anchor,offer.id)
  }
  for (const site of huntSites) {
    const box = document.querySelector<HTMLElement>('[data-traces="'+site.species+'"]')
    if (!box) continue
    const mask = state.fixedEvidence[site.species] ?? 0
    if (!refresh && box.dataset.mask === String(mask)) continue
    box.dataset.mask = String(mask)
    box.replaceChildren()
    writeTraces(box, site, mask)
    if (mask & 1) showPhoto(box,state.seed,site.species)
  }
}

export function contractSummary(state: Campaign, offer: Contract) {
  const mask = state.evidence
  if (state.phase === 'settled') return 'Concluído. Recompensa registrada.'
  if (state.phase === 'offered') return 'Relato sem confirmação. Compare o rastro principal com uma segunda fonte.'
  if (hasProof(mask)) return 'Identificado · ' + bestiary[offer.anchor].name + '. Siga ao ponto de encontro.'
  const primary = traces[offer.site.signs![0].kind].name
  const extra = traces[offer.site.signs![1].kind].name
  return 'Aceito · ' + (!(mask & 1) ? 'Rastro principal — ' + primary + '. ' : '') +
    (!(mask & 6) ? 'Confirmação — ' + extra + ' ou ' + offer.event.title + '.' : 'A segunda fonte já foi verificada.')
}
