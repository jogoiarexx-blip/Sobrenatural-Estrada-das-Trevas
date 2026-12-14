import { expect, test } from 'vitest'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import type { Campaign } from '../../src/missions/campaign'
import { galleryTarget } from '../../src/missions/gallery'
import { atDesk, routine } from '../../src/world/region/roster'
import { createStreetLife } from '../../src/world/region/street-life'

const base = { type: 'gallery', room: 'galeria' } as const
const cart = { ...base, position: { x: -1.6, z: 2.5 }, site: 'cart' } as const
const panel = { ...base, position: { x: 2.6, z: -1.9 }, site: 'panel' } as const
const desk = { ...base, position: { x: 0, z: -4.8 }, site: 'desk', tape: 'B' } as const

function chapter(step: number, clues: number): Campaign {
  let state = newCampaign(1050)
  for (const sign of [0, 1]) state = applyCampaign(state, { type: 'fixed-evidence', species: 'wendigo', sign })
  for (const species of ['wendigo', 'fantasma'] as const) state = applyCampaign(state, { type: 'fixed-settle', species })
  return { ...state, season: { step, clues, witness: 'guardioes' } }
}

function solve(state: Campaign, reverse = false) {
  for (const command of reverse ? [panel, cart] : [cart, panel]) {
    expect(applyCampaign(state, desk)).toBe(state)
    state = applyCampaign(state, command)
    expect(applyCampaign(state, command)).toBe(state)
    const loaded = decodeCampaign(encodeCampaign(state))
    expect(loaded).toEqual(state)
    state = loaded!
  }
  for (const tape of ['A', 'C', undefined, 'b']) expect(applyCampaign(state, { ...desk, tape })).toBe(state)
  const done = applyCampaign(state, desk)
  expect(done.gallery).toBe('resolved')
  for (const command of [cart, panel, desk]) expect(applyCampaign(done, command)).toBe(done)
  expect(decodeCampaign(encodeCampaign(done))).toEqual(done)
  return done
}

test('a gravação identifica apenas o segundo vestígio e preserva os demais registros da campanha', () => {
  for (const clues of [0, 1, 2, 3]) {
    const state = chapter(5, clues)
    expect(solve(state, !!(clues & 1))).toEqual({ ...state, gallery: 'resolved', season: { ...state.season, clues: clues | 2 } })
  }
  const early = solve({ ...chapter(4, 3), train: 'closed' })
  expect(applyCampaign(early, { type: 'story', action: { kind: 'clear', step: 4 } }).season)
    .toMatchObject({ step: 5, clues: 3 })
  expect(solve(newCampaign(1050)).season).toBeUndefined()
  expect(solve(chapter(6, 0)).season?.clues).toBe(0)
})

test('a galeria valida a sala, o lado do móvel, a sequência e a integridade do registro opcional', () => {
  const state = newCampaign(1050)
  const saved = encodeCampaign(applyCampaign(state, panel))
  for (const altered of [{ gallery: 'resolved' }, { galleryHash: undefined }, { gallery: undefined }])
    expect(decodeCampaign({ ...saved, ...altered })).toBeUndefined()
  expect(decodeCampaign(encodeCampaign(state))).toEqual(state)
  expect(galleryTarget('galeria', { x: -4.1, z: 2.5 })).toBeUndefined()
  expect(galleryTarget('galeria', { x: 4, z: -1.9 })).toBeUndefined()
  expect(galleryTarget('galeria', { x: 0, z: -7.5 })).toBeUndefined()
  for (const invalid of [{ ...cart, room: 'arquivo-mina' }, { ...panel, position: cart.position }, { ...cart, tape: 'B' }])
    expect(applyCampaign(state, invalid)).toBe(state)
})

test('Nara e Ivo revezam a mesa de escuta, saem em ronda e descansam em horários próprios', () => {
  const life = createStreetLife()
  for (const [id, before, begins, end] of [['nara', 6, 7, 16], ['ivo', 18, 19, 4]] as const) {
    const person = life.residents.find(p => p.worker === id)!
    const step = (minute: number) => life.step(.2, { x: -20, z: -1510 }, { minute, period: 'night', weather: 'clear' },
      () => true, () => false)
    step(before * 60)
    expect(person.visible).toBe(true)
    expect(person.stride).not.toBe(0)
    step(begins * 60)
    expect(person.visible).toBe(false)
    expect(atDesk('galeria', begins * 60)).toBe(id)
    expect(atDesk('galeria', end * 60 - 1)).toBe(id)
    step(end * 60)
    expect(atDesk('galeria', end * 60)).toBeUndefined()
    expect(person.visible).toBe(true)
    expect(routine(id, (end + 1) * 60)).toBe('rest')
  }
  expect(atDesk('galeria', 1440)).toBe('ivo')
})
