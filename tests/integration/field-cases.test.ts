import { expect, it } from 'vitest'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import { bulletin, caseIds, cases, emptyCases, evidenceFor, inReach } from '../../src/missions/interior-cases'
import { bagLimit, fuelCapacity, fuelQuote } from '../../src/economy/market'
import { maximumMinute } from '../../src/world/environment/cycle'
import { parseInterior } from '../../src/world/blackwood/interior-data'
import { allLandmarks } from '../../src/world/region/places'
import { localPath } from '../../src/ai/local-navigation'
import motel from '../../public/assets/world/blackwood/motel-interior.json'
import posto from '../../public/assets/world/blackwood/posto-interior.json'
import cabana from '../../public/assets/world/blackwood/cabana-interior.json'
import mercado from '../../public/assets/world/blackwood/mercado-interior.json'

it('permite concluir em paralelo, preserva a história e recusa repetição, local errado e corrupção', () => {
  let state = newCampaign(1050)
  expect(decodeCampaign(encodeCampaign(state))).toEqual(state)
  for (const stage of [0,1,2]) for (const id of caseIds) {
    const item = evidenceFor(state, id)
    if (!item) continue
    const command = { type: 'read', id, stage, room: item.room, position: item } as const
    expect(applyCampaign(state, { ...command, stage: stage + 1 })).toBe(state)
    expect(applyCampaign(state, { ...command, room: 'outdoor' })).toBe(state)
    expect(applyCampaign(state, { ...command, position: { x: -12, z: 0 } })).toBe(state)
    if (stage === cases[id].steps.length - 1) {
      const full = { ...state, economy: { ...state.economy, bag: { ...state.economy.bag, [cases[id].reward]: bagLimit } } }
      expect(applyCampaign(full, command)).toBe(full)
    }
    state = applyCampaign(state, command)
    expect(state.cases?.[id]).toBe(stage + 1)
    expect(applyCampaign(state, command)).toBe(state)
    const save = encodeCampaign(state)
    expect(decodeCampaign(save)).toEqual(state)
    expect(decodeCampaign({ ...save, cases: emptyCases })).toBeUndefined()
  }
  expect(state.economy.bag).toEqual({ ration: 0, medkit: 1, tools: 1 })
  expect(state.season).toBeUndefined()
  const read = { type: 'read', id: 'bulletin', room: 'motel', position: bulletin, stage: 0 } as const
  const next = applyCampaign(state, read)
  expect(next.season?.step).toBe(1)
  expect(next.cases).toEqual({ guest: 3, parcels: 2 })
  expect(applyCampaign(next, read)).toBe(next)
  expect(decodeCampaign(encodeCampaign(next))).toEqual(next)
})

it('cada documento tem uma aproximação caminhável a partir da porta', () => {
  for (const item of [bulletin, ...cases.guest.steps, ...cases.parcels.steps]) {
    const place = allLandmarks.find(p => p.id === item.room)!
    const room = parseInterior({ motel, posto, cabana, mercado }[item.room], place)
    const reachable = Array.from({ length: 12 }, (_, n) => ({
      x: item.x + Math.sin(n * Math.PI / 6) * 1.36, z: item.z + Math.cos(n * Math.PI / 6) * 1.36,
    })).some(p => inReach(item, place.id, p) && localPath(room.doorways[0]!.spawn, p, room.ground).length > 0)
    expect(reachable, item.label).toBe(true)
  }
})

it('a diária cobra uma vez, conserva eventos e só avança se houver saldo e tempo', () => {
  const state = { ...newCampaign(17), world: { minute: 1260, roadside: 3 } }
  const sleep = { type: 'overnight', minute: 1260 } as const
  const next = applyCampaign(state, sleep)
  expect(next.world).toEqual({ minute: 1830, roadside: 3 })
  expect(next.wallet).toBe(45500)
  expect(applyCampaign(next, sleep)).toBe(next)
  expect(decodeCampaign(encodeCampaign(next))).toEqual(next)
  const poor = { ...state, wallet: 0 }
  expect(applyCampaign(poor, sleep)).toBe(poor)
  expect(applyCampaign(state, { ...sleep, minute: maximumMinute - 1 })).toBe(state)
})

it('abastece por fração sem ultrapassar a capacidade ou gastar além da carteira', () => {
  const state = newCampaign(1050)
  const command = { type: 'market', action: { kind: 'topup' } } as const
  expect(applyCampaign(state, command)).toBe(state)
  expect(fuelQuote(0)).toEqual({ amount: fuelCapacity / 4, cost: 1125 })
  const used = applyCampaign(state, { type: 'market', action: { kind: 'road', distance: 180000, wear: 0 } })
  const filled = applyCampaign(used, command)
  expect(used.economy.fuel).toBe(fuelCapacity - 144_000)
  expect(filled.wallet).toBe(49640)
  expect(filled.economy.fuel).toBe(fuelCapacity)
  expect(decodeCampaign(encodeCampaign(filled))).toEqual(filled)
  const poor = { ...used, wallet: 359 }
  expect(applyCampaign(poor, command)).toBe(poor)
})
