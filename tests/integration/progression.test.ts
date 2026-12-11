import { expect, test } from 'vitest'
import { Arsenal, weapons } from '../../src/combat/arsenal'
import { HuntEncounter } from '../../src/hunts/encounter'
import { huntSites } from '../../src/hunts/catalog'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import type { Campaign, CampaignAction } from '../../src/missions/campaign'
import { generateContract } from '../../src/missions/director'
import { combatBenefits, levelOf, perkPoints, skillOf, steeringFactor } from '../../src/progression/progression'
import { TrainingCar } from '../../src/vehicles/training-car'

const apply = (seed: Campaign, ...actions: CampaignAction[]) => actions.reduce(applyCampaign, seed)
const bounds = { minX: -80, maxX: 80, minZ: -600, maxZ: 30 }
const ground = { bounds, obstacles: [] }

test('cruza GPS e pistas inéditas com autoria individual e recusa farm por repetição', () => {
  const start = newCampaign(100)
  const mark = { type: 'milestones', events: [
    { type: 'route', index: 0, hunter: 'jim' },
    { type: 'route', index: 0, hunter: 'sam' },
    { type: 'journal', index: 2, hunter: 'sam' },
  ] } as const
  const state = applyCampaign(start, mark)
  expect(state.progression.hunters.jim.xp).toBe(28)
  expect(state.progression.hunters.sam.xp).toBe(16)
  expect(state.progression.hunters.bob.xp).toBe(0)
  expect(skillOf(state.progression.hunters.jim, 'drive')).toBeGreaterThanOrEqual(skillOf(start.progression.hunters.jim, 'drive'))
  expect(applyCampaign(state, mark)).toBe(state)
  expect(applyCampaign(state, { type: 'milestones', events: [{ type: 'route', index: 3, hunter: 'jim' }] })).toBe(state)
})

test('recompensa e domínio de uma caçada entram juntos no save e preservam crédito por contribuição', () => {
  const fresh = newCampaign(14)
  const offer = generateContract(fresh.seed, fresh.index)
  const work = apply(fresh, { type: 'accept', id: offer.id },
    { type: 'evidence', id: offer.id, sign: 0, actor: 'sam' }, { type: 'evidence', id: offer.id, sign: 2, actor: 'sam' })
  const arrival = { type: 'travel', id: offer.id, actor: 'jim' } as const
  const arrived = applyCampaign(work, arrival)
  expect(arrived.progression.hunters.jim.xp).toBe(24)
  expect(applyCampaign(arrived, arrival)).toBe(arrived)
  const payout = { type: 'settle', id: offer.id, activity: { lead: 'jim', uses: { jim: { pulse: 120 }, bob: { occult: 1 } } } } as const
  const settled = applyCampaign(arrived, payout)
  const { jim, sam, bob } = settled.progression.hunters
  expect(settled.wallet).toBe(50000 + offer.payout)
  expect(settled.progression.salvage).toBe(2)
  expect(jim.xp).toBe(200)
  expect(jim.mastery[offer.anchor]).toBe(10)
  expect(levelOf(jim)).toBe(2)
  expect(bob.xp).toBe(111)
  expect(bob.mastery[offer.anchor]).toBe(7)
  expect(sam.xp).toBe(32)
  expect(sam.mastery[offer.anchor]).toBe(0)
  const restored = decodeCampaign(encodeCampaign(settled))!
  expect(restored).toEqual(settled)
  expect(applyCampaign(restored, payout)).toBe(restored)
})

test('perks exigem pontos e nível e a redistribuição devolve o ponto', () => {
  const unlock = { type: 'workshop', action: { kind: 'perk', hunter: 'jim', perk: 'reload' } } as const
  const initial = newCampaign(91)
  expect(applyCampaign(initial, unlock)).toBe(initial)
  const earned = applyCampaign(initial, { type: 'fixed-settle', species: 'fantasma', activity: { lead: 'jim', uses: { jim: { occult: 2 } } } })
  const trained = applyCampaign(earned, unlock)
  const hunter = trained.progression.hunters.jim
  expect(hunter.perks).toEqual(['reload'])
  expect(perkPoints(hunter)).toBe(0)
  const arsenal = new Arsenal()
  arsenal.fire('jim')
  arsenal.update(0.3)
  expect(arsenal.beginReload('jim', combatBenefits(trained.progression, 'jim', 'fantasma').reload)).toBe(true)
  expect(arsenal.state('jim').reloadLength).toBeLessThan(weapons.pulse.reload)
  expect(applyCampaign(trained, unlock)).toBe(trained)
  const reset = applyCampaign(trained, { type: 'workshop', action: { kind: 'reset', hunter: 'jim' } })
  expect(reset.wallet).toBe(trained.wallet - 4000)
  expect(reset.progression.hunters.jim.perks).toEqual([])
  expect(perkPoints(reset.progression.hunters.jim)).toBe(1)
})

test('crafting, arma e direção consomem insumos e persistem os efeitos', () => {
  const project = (project: 'medkit' | 'pulse' | 'grip') => ({ type: 'workshop', action: { kind: 'work', hunter: 'bob', project } }) as const
  const start = newCampaign(9)
  expect(applyCampaign(start, project('medkit'))).toBe(start)
  const earned = apply(start, { type: 'fixed-settle', species: 'fantasma', activity: { lead: 'bob', uses: {} } },
    { type: 'market', action: { kind: 'buy', good: 'tools' } }, { type: 'market', action: { kind: 'buy', good: 'tools' } })
  const after = apply(earned, project('medkit'), project('pulse'), project('grip'))
  expect(after.progression.salvage).toBe(0)
  expect(after.economy.bag.medkit).toBe(1)
  expect(after.economy.bag.tools).toBe(0)
  expect(after.wallet).toBe(53000)
  expect(after.progression.hunters.bob.upgrades.pulse).toBe(1)
  expect(combatBenefits(after.progression, 'bob', 'vampiro').pulse).toBe(1.1)
  expect(steeringFactor(after.progression, 'jim')).toBeCloseTo(1.06)
  const cars = [new TrainingCar(), new TrainingCar()]
  cars.forEach((car, i) => {
    car.board('jim', { x: 3.5, z: 8 })
    car.speed = 9
    car.step('jim', 1, 1, 1 / 30, () => false, 1, i ? steeringFactor(after.progression, 'jim') : 1)
  })
  expect(Math.abs(cars[1]!.pose.yaw)).toBeGreaterThan(Math.abs(cars[0]!.pose.yaw))
  expect(cars[1]!.speed).toBe(cars[0]!.speed)
  expect(decodeCampaign(encodeCampaign(after))).toEqual(after)
})

test('um veterano resolve um combate equivalente em menos acertos preservando as etapas da caça', () => {
  const baseline = newCampaign(1).progression
  const veteran = newCampaign(1).progression
  veteran.hunters.jim.mastery.vampiro = 100
  veteran.hunters.jim.upgrades.scatter = 2
  const shots = (state: typeof baseline) => {
    const site = huntSites.find(candidate => candidate.species === 'vampiro')!
    const hunt = new HuntEncounter(site, ground)
    const damage = weapons.scatter.damage * combatBenefits(state, 'jim', 'vampiro').scatter
    for (let i = 0; i < 8; i += 1) hunt.hit(hunt.targets[0]!, 'scatter', damage)
    expect(hunt.targets[0]!.hp).toBeGreaterThan(0)
    hunt.counter(site.device)
    const enemy = hunt.targets[1]!
    let count = 0
    while (enemy.hp > 0) { hunt.hit(enemy, 'scatter', damage); count += 1 }
    return count
  }
  expect(shots(baseline)).toBe(4)
  expect(shots(veteran)).toBe(3)
})

test('migra a carteira CP09 sem conceder XP retroativo e valida o novo registro', () => {
  const accumulated = apply(newCampaign(28), { type: 'fixed-settle', species: 'fantasma' },
    { type: 'market', action: { kind: 'buy', good: 'medkit' } })
  const { relations: _relations, ...previous } = accumulated
  const { progression: _progression, ...payload } = previous
  let hash = 2166136261
  for (const char of JSON.stringify(payload)) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  const legacy = { schemaVersion: 2, gameVersion: '0.8.0', slotId: 'blackwood', payload, integrityHash: (hash >>> 0).toString(16) }
  expect(decodeCampaign(legacy)).toEqual(previous)
  expect(decodeCampaign({ ...legacy, payload: { ...payload, wallet: 90000 } })).toBeUndefined()
  accumulated.progression.hunters.jim.mastery.wendigo = 101
  expect(decodeCampaign(encodeCampaign(accumulated))).toBeUndefined()
})
