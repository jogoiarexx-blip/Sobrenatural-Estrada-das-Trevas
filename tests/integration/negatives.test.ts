import { expect, test } from 'vitest'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import type { Campaign } from '../../src/missions/campaign'
import { found, negativeGoal, validNegatives } from '../../src/missions/negatives'
import { emptyRelations } from '../../src/network/relations'

const camera = { type: 'negatives', room: 'iris', position: { x: 0, z: 3.3 }, kind: 'expose' } as const
const glass = { ...camera, subject: 'window', focus: 5 } as const
const bell = { ...camera, subject: 'bell', focus: 4 } as const
const dummy = { ...camera, subject: 'bust', focus: 7 } as const
const book = { type: 'negatives', room: 'igreja', position: { x: 3.35, z: -4.65 }, kind: 'deliver', recipient: 'parish' } as const

function chapter(step: number, clues: number): Campaign {
  let state = newCampaign(1050)
  for (const sign of [0, 1]) state = applyCampaign(state, { type: 'fixed-evidence', species: 'wendigo', sign })
  for (const species of ['wendigo', 'fantasma'] as const) state = applyCampaign(state, { type: 'fixed-settle', species })
  return { ...state, season: { step, clues, witness: 'guardioes' } }
}

function load(state: Campaign) {
  const next = decodeCampaign(JSON.parse(JSON.stringify(encodeCampaign(state))))
  expect(next).toEqual(state)
  return next!
}

test('o foco e o local são obrigatórios, e a foto falsa não identifica vestígios', () => {
  const state = chapter(6, 0)
  for (const invalid of [book, { ...glass, room: 'igreja' }, { ...glass, position: { x: 0, z: 1.2 } },
    { ...bell, position: { x: 0, z: 4.5 } }, ...[4.5, 5.5, -5, NaN].map(focus => ({ ...glass, focus }))])
    expect(applyCampaign(state, invalid)).toBe(state)
  const falseLead = load(applyCampaign(state, dummy))
  expect(found(falseLead.negatives)).toBe(0)
  expect(falseLead.season).toEqual(state.season)
  expect(applyCampaign(falseLead, dummy)).toBe(falseLead)
  const partial = applyCampaign(falseLead, bell)
  expect(negativeGoal(partial.negatives).destination).toBe('iris')
  expect(applyCampaign(partial, book)).toBe(partial)
})

test('as duas fotos se combinam com os vestígios do pátio em qualquer ordem e não pulam o confronto', () => {
  for (const clues of [0, 1, 2, 3]) {
    const state = chapter(6, clues)
    for (const first of [bell, glass]) {
      const partial = load(applyCampaign(state, first))
      expect(partial.season?.clues).toBe(clues | (first === glass ? 1 : 2))
      const pair = load(applyCampaign(partial, first === glass ? bell : glass))
      expect(pair.season).toEqual({ ...state.season, clues: 3 })
      expect(negativeGoal(pair.negatives).destination).toBe('church')
      expect(applyCampaign(pair, first)).toBe(pair)
      expect(applyCampaign(pair, { type: 'story', action: { kind: 'clear', step: 6 } }).season?.step).toBe(7)
    }
  }
})

test('a investigação antecipada fornece pistas só ao chegar à igreja, sem resolver a mina', () => {
  const early = load(applyCampaign(applyCampaign(newCampaign(1050), bell), glass))
  expect(early.season).toBeUndefined()
  const mine = { ...chapter(5, 0), negatives: early.negatives }
  const clear = { type: 'story', action: { kind: 'clear', step: 5 } } as const
  expect(applyCampaign(mine, clear)).toBe(mine)
  const done = load(applyCampaign({ ...mine, season: { ...mine.season!, clues: 3 } }, book))
  expect(applyCampaign(done, clear).season).toMatchObject({ step: 6, clues: 3 })
  expect(applyCampaign(chapter(4, 0), bell).season?.clues).toBe(0)
})

test('só a entrega no livro concede reputação, respeita o teto e preserva as escolhas da história', () => {
  const late = chapter(8, 1)
  late.season!.map = 'ordem'
  const pair = applyCampaign(applyCampaign(late, glass), bell)
  expect(applyCampaign(pair, { ...book, room: 'iris' })).toBe(pair)
  expect(applyCampaign(pair, { ...book, position: { x: 0, z: -4.65 } })).toBe(pair)
  for (const amount of [0, 98]) {
    const base = { ...pair, relations: { ...emptyRelations, factions: { veu: amount }, regions: { silent: amount } } }
    for (const recipient of ['veil', 'parish'] as const) {
      const done = load(applyCampaign(base, { ...book, recipient }))
      expect(done.season).toEqual(late.season)
      expect(done.negatives).toEqual({ mask: 5, custody: recipient })
      expect(negativeGoal(done.negatives).destination).toBeUndefined()
      expect(done.relations?.regions.silent).toBe(recipient === 'parish' ? Math.min(100, amount + 4) : amount)
      expect(done.relations?.factions.veu).toBe(recipient === 'veil' ? Math.min(100, amount + 4) : amount)
      for (const repeat of [book, { ...book, recipient: 'veil' } as const, dummy]) expect(applyCampaign(done, repeat)).toBe(done)
    }
  }
})

test('aceita campanhas antigas e rejeita álbuns inconsistentes ou adulterados', () => {
  const state = load(chapter(6, 1))
  expect(encodeCampaign(state)).not.toHaveProperty('negatives')
  const saved = encodeCampaign(applyCampaign(state, glass))
  for (const diff of [{ negatives: { mask: 7 } }, { negatives: undefined }, { negativesHash: undefined }])
    expect(decodeCampaign({ ...saved, ...diff })).toBeUndefined()
  for (const invalid of [null, {}, { mask: 0 }, { mask: 1.5 }, { mask: 8 }, { mask: 3, custody: 'parish' }, { mask: 7, custody: 'ordem' }])
    expect(validNegatives(invalid)).toBe(false)
})
