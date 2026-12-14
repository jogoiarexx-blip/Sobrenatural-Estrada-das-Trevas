import { expect, test } from 'vitest'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import type { Campaign } from '../../src/missions/campaign'
import { trainTarget, validTrain } from '../../src/missions/last-train'
import { emptyRelations } from '../../src/network/relations'
import { atDesk, routine } from '../../src/world/region/roster'
import { createStreetLife } from '../../src/world/region/street-life'

const ticket = { type: 'train', room: 'estacao', position: { x: 0, z: -2 }, stage: 'ticket' } as const
const card = { type: 'train', room: 'arquivo-mina', position: { x: -3.7, z: -1 }, stage: 'card', file: '31' } as const
const tape = { type: 'train', room: 'arquivo-mina', position: { x: .5, z: -1.6 }, stage: 'closed' } as const
function chapter(step: number, clues: number): Campaign {
  let state = newCampaign(1050)
  for (const sign of [0, 1]) state = applyCampaign(state, { type: 'fixed-evidence', species: 'wendigo', sign })
  for (const species of ['wendigo', 'fantasma'] as const) state = applyCampaign(state, { type: 'fixed-settle', species })
  return { ...state, season: { step, clues, witness: 'guardioes' }, cases: { guest: 1, parcels: 0 } }
}
function solve(start: Campaign) {
  let state = start
  for (const command of [ticket, card, tape]) {
    const next = applyCampaign(state, command)
    expect(next.train).toBe(command.stage)
    expect(applyCampaign(next, command)).toBe(next)
    state = decodeCampaign(encodeCampaign(next))!
    expect(state).toEqual(next)
  }
  expect(state.cases).toEqual(start.cases)
  expect(state.wallet).toBe(start.wallet)
  expect(state.progression).toEqual(start.progression)
  return state
}

test('o bilhete aceita apenas a ficha do mesmo carro e horário, no móvel correto', () => {
  const start = newCampaign(1050)
  for (const invalid of [card, tape, { ...ticket, room: 'igreja' }, { ...ticket, position: { x: 0, z: -4 } }])
    expect(applyCampaign(start, invalid)).toBe(start)
  const got = applyCampaign(start, ticket)
  for (const file of ['14', '17', '', '031']) expect(applyCampaign(got, { ...card, file })).toBe(got)
  expect(trainTarget('arquivo-mina', { x: -5.9, z: -.9 })).toBeUndefined()
  expect(trainTarget('arquivo-mina', { x: 0, z: -4.5 })).toBeUndefined()
  expect(trainTarget('arquivo-mina', { x: 0, z: 1 })).toBeUndefined()
  expect(applyCampaign(got, tape)).toBe(got)
  expect(applyCampaign(got, { ...card, position: tape.position })).toBe(got)
})

test('Sangue na Mina • preserva os vestígios já obtidos, reputação única e resgate', () => {
  for (const clues of [0, 1, 2, 3]) {
    const state = solve(chapter(5, clues))
    expect(state.relations?.regions.raven).toBe(6)
    expect(state.season).toEqual({ step: 5, clues: clues | 1, witness: 'guardioes' })
    expect(applyCampaign(state, ticket)).toBe(state)
    expect(applyCampaign(state, card)).toBe(state)
    expect(applyCampaign(state, tape)).toBe(state)
  }
  const early = solve({ ...chapter(4, 3), relations: { ...emptyRelations, regions: { raven: 99 } } })
  expect(early.relations?.regions.raven).toBe(100)
  expect(early.season?.clues).toBe(3)
  const later = applyCampaign(early, { type: 'story', action: { kind: 'clear', step: 4 } })
  expect(later.season).toMatchObject({ step: 5, clues: 1 })
  expect(solve(newCampaign(1050)).season).toBeUndefined()
  expect(solve(chapter(6, 0)).season).toMatchObject({ step: 6, clues: 0 })
})

test('campanha antiga abre sem o caso, registros parciais e corrompidos são rejeitados', () => {
  const state = chapter(5, 0)
  expect(decodeCampaign(encodeCampaign(state))).toEqual(state)
  const saved = encodeCampaign(applyCampaign(state, ticket))
  expect(validTrain('constructor')).toBe(false)
  for (const changed of [{ train: 'closed' }, { train: undefined }, { trainHash: undefined }, { train: 1 }])
    expect(decodeCampaign({ ...saved, ...changed })).toBeUndefined()
})

test('dois plantões atravessam a meia-noite sem duplicar quem está em ronda', () => {
  expect([299,300,359,360,1259,1260,1320].map(m => routine('lia', m)))
    .toEqual(['rest','round','round','desk','desk','round','rest'])
  expect([1019,1020,1080,1439,1440,1799,1800,1860].map(m => routine('bento', m)))
    .toEqual(['rest','round','desk','desk','desk','desk','round','rest'])
  const life = createStreetLife()
  const advance = (minute: number, z = -1460, ready = true) =>
    life.step(.25, { x: -22, z }, { minute, period: 'dawn', weather: 'clear' }, () => ready, () => false)
  for (const [name, room, time] of [['lia', 'estacao', 300], ['bento', 'arquivo-mina', 1020]] as const) {
    const worker = life.residents.find(p => p.worker === name)!
    advance(time, 0)
    expect(worker.visible).toBe(false)
    advance(time, -1460, false)
    expect(worker.visible).toBe(false)
    const before = worker.x
    advance(time)
    expect(worker.visible).toBe(true)
    expect(worker.x).toBeGreaterThan(before)
    expect(worker.stride).not.toBe(0)
    expect(atDesk(room, time)).toBeUndefined()
    advance(time + 60)
    expect(worker.visible).toBe(false)
    expect(atDesk(room, time + 60)).toBe(name)
  }
})
