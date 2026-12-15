import { expect, test } from 'vitest'
import { conditionMax, fuelCapacity, fuelCost, fuelQuote, rangeMetres, roadsideFuel } from '../../src/economy/market'
import type { MarketAction } from '../../src/economy/market'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import type { Campaign } from '../../src/missions/campaign'
import { TrainingCar } from '../../src/vehicles/training-car'

const trade = (state: Campaign, action: MarketAction) => applyCampaign(state, { type: 'market', action })

test('compra, vende, controla estoque e impede lucro em recompra e venda', () => {
  let state = newCampaign(10)
  state = trade(state, { kind: 'buy', good: 'ration' })
  expect(state.wallet).toBe(48500)
  expect(state.economy.bag.ration).toBe(1)
  expect(state.economy.stock.ration).toBe(7)
  state = trade(state, { kind: 'sell', good: 'ration' })
  expect(state.wallet).toBe(49300)
  expect(state.economy.bag.ration).toBe(0)
  expect(trade(state, { kind: 'sell', good: 'ration' })).toBe(state)
  for (let n = 0; n < 8; n += 1) state = trade(state, { kind: 'buy', good: 'ration' })
  expect(state.economy.stock.ration).toBe(0)
  expect(trade(state, { kind: 'buy', good: 'ration' })).toBe(state)
  state = applyCampaign(state, { type: 'fixed-settle', species: 'fantasma' })
  expect(state.economy.stock.ration).toBe(8)
  expect(state.wallet).toBe(72300)
})

test('saldo zero e tanque seco nunca encerram a campanha', () => {
  let state = newCampaign(9)
  for (let i = 0; i < 6; i += 1) {
    state = trade(state, { kind: 'buy', good: 'ration' })
    state = trade(state, { kind: 'buy', good: 'medkit' })
  }
  for (let i = 0; i < 4; i += 1) state = trade(state, { kind: 'buy', good: 'tools' })
  expect(state.wallet).toBe(0)
  expect(trade(state, { kind: 'buy', good: 'ration' })).toBe(state)
  expect(trade(state, { kind: 'rest' })).toBe(state)
  state = trade(state, { kind: 'road', distance: 2_250_000, wear: conditionMax })
  expect(trade(state, { kind: 'fuel' })).toBe(state)
  expect(trade(state, { kind: 'repair' })).toBe(state)
  expect(state.economy.fuel).toBe(0)
  state = trade(state, { kind: 'aid' })
  expect(state.wallet).toBe(0)
  expect(state.economy.fuel).toBe(roadsideFuel)
  expect(trade(state, { kind: 'aid' })).toBe(state)
  expect(decodeCampaign(encodeCampaign(state))).toEqual(state)
})

test('abastecimento, reparo e estadia debitam valores exatos e suprimentos são consumidos', () => {
  let state = newCampaign(4)
  state = trade(state, { kind: 'road', distance: 20000, wear: 5000 })
  state = trade(state, { kind: 'buy', good: 'tools' })
  state = trade(state, { kind: 'use', good: 'tools' })
  expect(state.economy.condition).toBe(8000)
  expect(state.economy.bag.tools).toBe(0)
  state = trade(state, { kind: 'fuel' })
  state = trade(state, { kind: 'repair' })
  state = trade(state, { kind: 'rest' })
  expect(state.economy.fuel).toBe(fuelCapacity)
  expect(state.economy.condition).toBe(conditionMax)
  expect(state.wallet).toBe(31000)
  expect(trade(state, { kind: 'fuel' })).toBe(state)
  expect(trade(state, { kind: 'repair' })).toBe(state)
})

test('migra o save CP08 preservando a seed e os créditos e recusa edição ou saldos incoerentes', () => {
  const paid = applyCampaign(newCampaign(44), { type: 'fixed-settle', species: 'fantasma' })
  const { relations: _relations, ...previous } = paid
  const { economy: _economy, progression: _progression, ...payload } = previous
  const canonical = JSON.stringify(payload)
  let accumulator = 2166136261
  for (let i = 0; i < canonical.length; i += 1) accumulator = Math.imul(accumulator ^ canonical.charCodeAt(i), 16777619)
  const legacy = {
    schemaVersion: 1, gameVersion: '0.7.0', timestamp: 1, slotId: 'blackwood', payload,
    integrityHash: (accumulator >>> 0).toString(16),
  }
  expect(decodeCampaign(legacy)).toEqual(previous)
  expect(decodeCampaign({ ...legacy, payload: { ...payload, wallet: 50000 } })).toBeUndefined()
  expect(decodeCampaign(encodeCampaign({ ...paid, economy: { ...paid.economy, fuel: -1 } }))).toBeUndefined()
  expect(decodeCampaign(encodeCampaign({ ...paid, economy: { ...paid.economy, spent: 1 } }))).toBeUndefined()
})

test('a oficina usa desgaste de impacto físico, sem penalizar uma fronteira ainda carregando', () => {
  const car = new TrainingCar({ x: -0.5, z: 0, yaw: 0 }, {
    bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
    obstacles: [{ minX: -5, maxX: 5, minZ: -12, maxZ: -10 }],
  })
  expect(car.board('jim', { x: 1.3, z: 0 })).toBe('driver')
  car.speed = 8
  expect(car.step('jim', 1, 0, 1 / 30, () => true)).toBe(0)
  let impact = 0
  for (let i = 0; i < 100; i += 1) impact = Math.max(impact, car.step('jim', 1, 0, 1 / 30, () => false))
  expect(impact).toBeGreaterThan(2.5)
})

test('o sedã gasta 20% menos por percurso, preserva preços, tanque e desgaste', () => {
  let state = newCampaign(67)
  expect(rangeMetres(state.economy.fuel)).toBe(2250)
  expect(rangeMetres(roadsideFuel)).toBe(375)
  expect(fuelCost(0)).toBe(0)
  for (const distance of [250, 1000, 33_000, 150_000, 1_800_000]) {
    expect(fuelCost(distance)).toBe(distance * .8)
  }
  state = trade(state, { kind: 'road', distance: 1_800_000, wear: 216 })
  expect(state.economy.condition).toBe(conditionMax - 216)
  expect(state.economy.fuel).toBe(360_000)
  expect(rangeMetres(state.economy.fuel)).toBe(450)
  expect(fuelQuote(state.economy.fuel)).toEqual({ amount: 450_000, cost: 1125 })
  const loaded = decodeCampaign(encodeCampaign(state))!
  expect(trade(loaded, { kind: 'road', distance: 450_000, wear: 0 }).economy.fuel).toBe(0)
})
