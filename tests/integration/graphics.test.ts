import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { applyCampaign, newCampaign, encodeCampaign, decodeCampaign } from '../../src/missions/campaign'
import { sightRange, sectorDetail } from '../../src/world/environment/visibility'
import { relays, relayInRange } from '../../src/world/environment/relays'
import { createRegionalLayout } from '../../src/world/region/layout'
import { isGroundFree } from '../../src/world/training-ground'
import { bagLimit } from '../../src/economy/market'

it('preserva o dia, transição contínua e área útil em todas as qualidades', () => {
  for (const quality of ['low', 'medium', 'high'] as const) {
    expect(sightRange(720, 0, quality)).toEqual({ near: 100, far: 430, night: 0 })
    expect(sightRange(1439, 0, quality)).toEqual(sightRange(0, 0, quality))
    for (let minute = 0; minute < 1440; minute++) {
      const range = sightRange(minute, .95, quality)
      expect(range.near).toBeGreaterThan(16)
      expect(range.far).toBeGreaterThan(95)
      expect(Math.abs(range.far - sightRange(minute + 1, .95, quality).far)).toBeLessThan(2)
    }
  }
  expect(sightRange(1210, 0, 'low').far).toBe(150)
  expect(sightRange(1210, 0, 'high').far).toBe(220)
})

it('aplica histerese ao LOD e mantém o setor contíguo nas bordas', () => {
  expect(sectorDetail(115, 150, false, false).close).toBe(false)
  expect(sectorDetail(115, 150, false, true).close).toBe(true)
  expect(sectorDetail(175, 150, false, false).distant).toBe(false)
  expect(sectorDetail(175, 150, true, false).distant).toBe(true)
  expect(sectorDetail(64, 99, true, false)).toEqual({ visible: true, distant: false, close: true })
  expect(sectorDetail(384, 150, true, false).visible).toBe(false)
  expect(sectorDetail(384, 430, true, false).visible).toBe(true)
})

it('mantém acesso a todas as torres e protege a pista por horário, sequência e recibo', () => {
  const world = JSON.parse(readFileSync('public/assets/world/blackwood/region.json', 'utf8'))
  const { ground } = createRegionalLayout(world.sectors)
  let state = newCampaign(1050)
  expect(applyCampaign(state, { type: 'relay', stage: 0, minute: 1100 })).toBe(state)
  expect(applyCampaign(state, { type: 'relay', stage: 1, minute: 1230 })).toBe(state)
  for (const [stage, tower] of relays.entries()) {
    expect(isGroundFree(tower, .36, ground)).toBe(false)
    const player = { x: -4, z: tower.z }
    expect(isGroundFree(player, .36, ground)).toBe(true)
    expect(relayInRange(player, stage, 7)).toBe(true)
    expect(relayInRange({ x: 4, z: tower.z }, stage, 7)).toBe(false)
    const action = { type: 'relay', stage, minute: 1250 + stage } as const
    if (stage === 2) {
      const full = { ...state, economy: { ...state.economy, bag: { ...state.economy.bag, tools: bagLimit } } }
      expect(applyCampaign(full, action)).toBe(full)
    }
    state = decodeCampaign(encodeCampaign(applyCampaign(state, action)))!
    expect(state.relay).toBe(stage + 1)
    expect(applyCampaign(state, action)).toBe(state)
  }
  expect(state.economy.bag.tools).toBe(1)
  expect(decodeCampaign({ ...encodeCampaign(state), relay: 1 })).toBeUndefined()
})
