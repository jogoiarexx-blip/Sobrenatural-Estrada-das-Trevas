import { expect, it } from 'vitest'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import type { Campaign } from '../../src/missions/campaign'
import { generateContract } from '../../src/missions/director'
import { contactIds, contacts, emptyRelations, factionIds, factions, nearestContact, sponsorFor, validateRelations } from '../../src/network/relations'
import { parseManifests } from '../../src/data/manifests'
import { createRegionalLayout } from '../../src/world/region/layout'
import { isGroundFree } from '../../src/world/training-ground'
import catalog from '../../public/assets/catalog.json'
import region from '../../public/assets/world/blackwood/region.json'

const remember = { type: 'network', action: { kind: 'trust', contact: 'mara', stance: 'protect' } } as const
const recruit = { type: 'network', action: { kind: 'recruit', contact: 'mara' } } as const
const deploy = { type: 'network', action: { kind: 'deploy', contact: 'mara', minute: 1050 } } as const
const collect = { type: 'network', action: { kind: 'collect', id: 1, minute: 1070 } } as const

function dispatchable() {
  const solved = applyCampaign(newCampaign(1050), { type: 'fixed-settle', species: 'fantasma' })
  return applyCampaign(applyCampaign(solved, remember), recruit)
}

function complete(afterAccept: Campaign) {
  const id = generateContract(afterAccept.seed, afterAccept.index).id
  const start = applyCampaign(afterAccept, { type: 'evidence', id, sign: 0 })
  const proof = applyCampaign(start, { type: 'evidence', id, sign: 2 })
  return applyCampaign(proof, { type: 'settle', id })
}

it('registra a escolha do contato uma vez e exige um caso concluído para o recrutamento', () => {
  const initial = newCampaign(1050)
  const knew = applyCampaign(initial, remember)
  expect(knew.relations?.regions.blackwood).toBe(9)
  expect(knew.relations?.factions.ordem).toBe(3)
  expect(applyCampaign(knew, remember)).toBe(knew)
  expect(applyCampaign(knew, recruit)).toBe(knew)
  const shared = applyCampaign(initial, { type: 'network', action: { ...remember.action, stance: 'share' } })
  expect(shared.relations?.factions.culto).toBe(-5)
  expect(dispatchable().relations?.recruits).toEqual(['mara'])
})

it('distribui os sete patrocinadores e preserva o valor e as pistas dos contratos', () => {
  const available = new Set(Array.from({ length: 100 }, (_, i) => sponsorFor(1050, i + 1)))
  expect(available).toEqual(new Set(factionIds))
  const initial = newCampaign(1050)
  const { id } = generateContract(initial.seed, initial.index)
  const patron = sponsorFor(initial.seed, initial.index)
  const sponsored = applyCampaign(initial, { type: 'sponsored', id })
  expect(decodeCampaign(encodeCampaign(sponsored))).toEqual(sponsored)
  const result = complete(sponsored)
  const natural = complete(applyCampaign(initial, { type: 'accept', id }))
  expect(result.wallet).toBe(natural.wallet)
  expect(result.relations?.factions[patron]).toBe(15)
  expect(result.relations?.factions[factions[patron].rival]).toBe(-9)
  expect(result.relations?.patron).toBeUndefined()
  expect(applyCampaign(result, { type: 'settle', id })).toBe(result)
  const hostile = { ...initial, relations: { ...emptyRelations, factions: { [patron]: -25 } } }
  expect(applyCampaign(hostile, { type: 'sponsored', id })).toBe(hostile)
  const independent = complete(applyCampaign(hostile, { type: 'accept', id }))
  expect(independent.phase).toBe('settled')
  expect(independent.relations?.factions[patron]).toBe(-21)
})

it('mantém o patrocínio enquanto outro caso fixo é concluído', () => {
  const initial = Array.from({ length: 100 }, (_, seed) => newCampaign(seed))
    .find(state => generateContract(state.seed, state.index).anchor !== 'fantasma')!
  const active = applyCampaign(initial, { type: 'sponsored', id: generateContract(initial.seed, initial.index).id })
  const parallel = applyCampaign(active, { type: 'fixed-settle', species: 'fantasma' })
  expect(parallel.relations?.patron).toBe(active.relations?.patron)
  expect(decodeCampaign(encodeCampaign(parallel))).toEqual(parallel)
})

it('cobra uma saída, espera o retorno e entrega suprimentos e recibo uma vez', () => {
  const initial = dispatchable()
  const sent = applyCampaign(initial, deploy)
  expect(sent.wallet).toBe(initial.wallet - contacts.mara.price)
  expect(sent.relations?.active?.until).toBe(1070)
  expect(decodeCampaign(encodeCampaign(sent))).toEqual(sent)
  expect(applyCampaign(sent, deploy)).toBe(sent)
  expect(applyCampaign(sent, { type: 'network', action: { ...collect.action, minute: 1069 } })).toBe(sent)
  const result = applyCampaign(sent, collect)
  expect(result.relations?.last).toEqual({ hunter: 'mara', id: 1, success: true })
  expect(result.economy.bag.ration).toBe(2)
  expect(applyCampaign(result, collect)).toBe(result)
  expect(applyCampaign(result, { type: 'network', action: { ...deploy.action, minute: 1114 } })).toBe(result)
  expect(applyCampaign(result, { type: 'network', action: { ...deploy.action, minute: 1115 } }).relations?.active?.id).toBe(2)
  expect(decodeCampaign(encodeCampaign(result))).toEqual(result)
})

it('mantém a entrega pendente com mochila cheia e rejeita relações corrompidas', () => {
  const sent = applyCampaign(dispatchable(), deploy)
  const full = { ...sent, economy: { ...sent.economy, bag: { ...sent.economy.bag, ration: 30 } } }
  expect(applyCampaign(full, collect)).toBe(full)
  const save = encodeCampaign(sent)
  expect(decodeCampaign({ ...save, relations: emptyRelations })).toBeUndefined()
  expect(validateRelations({ ...emptyRelations, recruits: ['mara'] })).toBeUndefined()
  const legacy = encodeCampaign(newCampaign(1050))
  expect(decodeCampaign({ ...legacy, gameVersion: '0.12.0' })).toEqual(newCampaign(1050))
})

it('registra patrulha sem suprimentos quando o risco se concretiza', () => {
  const original = dispatchable()
  const outcomes = Array.from({ length: 12 }, (_, index) => {
    const initial = { ...original, seed: Math.imul(index + 1, 0x1f123bb5) >>> 0 }
    return applyCampaign(applyCampaign(initial, deploy), collect)
  })
  const failed = outcomes.find(result => result.relations?.last?.success === false)!
  expect(failed.economy.bag.ration).toBe(0)
  expect(failed.wallet).toBe(original.wallet - contacts.mara.price)
  expect(failed.relations?.regions.blackwood).toBe(11)
  expect(applyCampaign(failed, collect)).toBe(failed)
})

it('coloca contatos nas três cidades em terreno livre da rede regional', () => {
  const { sectors } = parseManifests(catalog, region)
  const layout = createRegionalLayout(sectors)
  for (const id of contactIds) {
    expect(isGroundFree(contacts[id].point, 0.35, layout.ground)).toBe(true)
    expect(nearestContact(contacts[id].point, 2.8)).toBe(id)
  }
})
