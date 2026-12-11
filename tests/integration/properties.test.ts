import { expect, it } from 'vitest'
import { capacity, properties, storageCount, validateEstate } from '../../src/economy/properties'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import type { Campaign } from '../../src/missions/campaign'
import { generateContract } from '../../src/missions/director'
import { parseInterior } from '../../src/world/blackwood/interior-data'
import { bunker } from '../../src/world/region/places'
import { isGroundFree } from '../../src/world/training-ground'
import plant from '../../public/assets/world/blackwood/bunker-interior.json'

function settle(state: Campaign) {
  const { id } = generateContract(state.seed, state.index)
  state = applyCampaign(state, { type: 'accept', id })
  state = applyCampaign(state, { type: 'evidence', id, sign: 0 })
  state = applyCampaign(state, { type: 'evidence', id, sign: 1 })
  return applyCampaign(state, { type: 'settle', id })
}

it('concede acesso pelo primeiro contrato ou caso fixo, uma única vez', () => {
  const action = { type: 'property', action: { kind: 'unlock', site: 'bunker' } } as const
  const start = newCampaign(1050)
  expect(applyCampaign(start, action)).toBe(start)
  for (const completed of [settle(start), applyCampaign(start, { type: 'fixed-settle', species: 'fantasma' })]) {
    const changed = applyCampaign(completed, action)
    expect(changed.estate?.bunker).toBeDefined()
    expect(changed.wallet).toBe(completed.wallet)
    expect(applyCampaign(changed, action)).toBe(changed)
  }
})

it('debita o preço de compra e preserva recibos de casos e saldo na leitura', () => {
  const buy = { type: 'property', action: { kind: 'buy', site: 'cabana' } } as const
  let state = newCampaign(1050)
  expect(applyCampaign(state, buy)).toBe(state)
  while (state.wallet < properties.cabana.price) {
    state = settle(state)
    state = applyCampaign(state, { type: 'next', id: generateContract(state.seed, state.index).id })
  }
  const bought = applyCampaign(state, buy)
  expect(bought.wallet).toBe(state.wallet - 800_000)
  expect(bought.economy.spent).toBe(state.economy.spent + 800_000)
  expect(applyCampaign(bought, buy)).toBe(bought)
  expect(decodeCampaign(encodeCampaign(bought))).toEqual(bought)
})

it('limita depósito e mochila e mantém a soma de unidades após transferência', () => {
  const initial = applyCampaign(newCampaign(7), { type: 'fixed-settle', species: 'fantasma' })
  let state = applyCampaign(initial, { type: 'property', action: { kind: 'unlock', site: 'bunker' } })
  state = { ...state, economy: { ...state.economy, bag: { ...state.economy.bag, medkit: 30 } } }
  const deposit = { type: 'property', action: { kind: 'deposit', site: 'bunker', good: 'medkit' } } as const
  const withdraw = { type: 'property', action: { ...deposit.action, kind: 'withdraw' } } as const
  expect(applyCampaign(state, withdraw)).toBe(state)
  for (let index = 0; index < 18; index += 1) state = applyCampaign(state, deposit)
  expect(storageCount(state.estate!.bunker!)).toBe(18)
  expect(applyCampaign(state, deposit)).toBe(state)
  const expanded = { type: 'property', action: { kind: 'upgrade', site: 'bunker', improvement: 'depot' } } as const
  state = applyCampaign(state, expanded)
  expect(capacity('bunker', state.estate!.bunker!)).toBe(26)
  expect(applyCampaign(state, expanded)).toBe(state)
  state = applyCampaign(applyCampaign(state, deposit), withdraw)
  expect(state.economy.bag.medkit + state.estate!.bunker!.stock.medkit).toBe(30)
  expect(decodeCampaign(encodeCampaign(state))).toEqual(state)
})

it('valida o checksum das propriedades e aceita campanhas anteriores', () => {
  const initial = newCampaign(1050)
  const prior = encodeCampaign(initial)
  expect(decodeCampaign({ ...prior, gameVersion: '0.11.0' })).toEqual(initial)
  const eligible = applyCampaign(initial, { type: 'fixed-settle', species: 'fantasma' })
  const state = applyCampaign(eligible, { type: 'property', action: { site: 'bunker', kind: 'unlock' } })
  const envelope = encodeCampaign(state)
  expect(decodeCampaign({ ...envelope, estate: {} })).toBeUndefined()
  expect(validateEstate({ invalid: {} })).toBeUndefined()
  expect(validateEstate({ cabana: { stock: { medkit: 1, ration: 0, tools: 0 }, improvements: ['workshop'] } })).toBeUndefined()
})

it('permite a entrada de três pessoas pela planta do bunker', () => {
  const room = parseInterior(plant, bunker)
  const { spawn, threshold } = room.doorways[0]!
  for (const x of [-0.9, 0, 0.9]) expect(isGroundFree({ x: spawn.x + x, z: spawn.z }, 0.4, room.ground)).toBe(true)
  expect(isGroundFree(threshold, 0.4, room.ground)).toBe(true)
})
