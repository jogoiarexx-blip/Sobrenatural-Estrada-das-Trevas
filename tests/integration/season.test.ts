import { generateContract } from '../../src/missions/director'
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { applyCampaign, encodeCampaign, decodeCampaign, newCampaign } from '../../src/missions/campaign'
import { ending, scenes } from '../../src/missions/season'
import type { StoryAction } from '../../src/missions/season'
import { HuntEncounter } from '../../src/hunts/encounter'
import { isGroundFree } from '../../src/world/training-ground'
import { createRegionalLayout } from '../../src/world/region/layout'

const world = JSON.parse(readFileSync('public/assets/world/blackwood/region.json', 'utf8'))
const { ground } = createRegionalLayout(world.sectors)

test('T26 • locais livres no mapa da campanha', () => {
  for (const { at, hunt } of scenes) {
    const points = hunt ? [hunt.device, hunt.start, hunt.victim, ...hunt.spawns, ...hunt.signs!.map(sign => sign?.at)] : [at]
    for (const point of points) if (point) expect.soft(isGroundFree(point, 0.45, ground), JSON.stringify(point)).toBe(true)
  }
})

test('T26 • três finais, saves antigos, contratos simultâneos e recibos únicos', () => {
  const endings = new Set<string>()
  for (const witness of ['ordem','guardioes']) for (const map of ['ordem','veu']) {
    let state = newCampaign(1050)
    for (const sign of [0,1]) state = applyCampaign(state, { type: 'fixed-evidence', species: 'wendigo', sign })
    for (const species of ['wendigo','fantasma'] as const) state = applyCampaign(state, { type: 'fixed-settle', species })
    const legacy = encodeCampaign(state)
    state = decodeCampaign({ ...legacy, gameVersion: '0.13.0' })!
    expect(state.season).toBeUndefined()
    const wallet = state.wallet
    const id = generateContract(state.seed, state.index).id
    state = applyCampaign(state, { type: 'accept', id })
    function send(action: StoryAction) {
      const next = applyCampaign(state, { type: 'story', action })
      expect(next).not.toBe(state)
      expect(applyCampaign(next, { type: 'story', action })).toBe(next)
      const encoded = encodeCampaign(next)
      expect(decodeCampaign({ ...encoded, seasonHash: 'invalid' })).toBeUndefined()
      state = decodeCampaign(encoded)!
      expect(state).toEqual(next)
    }
    for (const [step, scene] of scenes.entries()) {
      if (scene.hunt) {
        expect(applyCampaign(state, { type: 'story', action: { kind: 'clear', step } })).toBe(state)
        for (const sign of [0,1]) send({ kind: 'sign', step, sign })
        send({ kind: 'clear', step, activity: { lead: 'jim', uses: {} } })
      } else send({ kind: 'report', step, position: scene.at, choice: step === 2 ? witness : map })
    }
    expect(state.wallet).toBe(wallet)
    expect(state.phase).toBe('accepted')
    expect(applyCampaign(state, { type: 'evidence', id, sign: 0 }).evidence).toBe(1)
    expect(state.season?.step).toBe(scenes.length)
    endings.add(ending(state.season!))
  }
  expect(endings.size).toBe(3)
})

test('Wendigo Branco exige resgate e duas janelas mesmo sob dano máximo', () => {
  const site = scenes.at(-1)!.hunt!
  const fight = new HuntEncounter(site, ground)
  const target = fight.targets[0]!
  const strike = () => fight.hit(target, 'scatter', 1000)
  expect(strike()).toBe(false)
  fight.counter(site.victim!)
  fight.counter(site.device)
  strike()
  expect(target.hp).toBe(target.maxHp / 2)
  expect(strike()).toBe(false)
  fight.counter(site.device)
  strike()
  expect(fight.phase).toBe('cleared')
})

test('o resgate na mina precede a neutralização do ninho', () => {
  const site = scenes[5]!.hunt!
  const fight = new HuntEncounter(site, ground)
  fight.counter(site.device)
  expect(fight.prepared).toBe(false)
  fight.counter(site.victim!)
  expect(fight.rescued).toBe(true)
  fight.counter(site.device)
  expect(fight.prepared).toBe(true)
  for (const enemy of fight.targets) fight.hit(enemy, 'scatter', 1000)
  expect(fight.phase).toBe('cleared')
})
