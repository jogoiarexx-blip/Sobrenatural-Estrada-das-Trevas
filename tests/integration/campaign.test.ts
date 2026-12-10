import { describe, expect, it } from 'vitest'
import manifest from '../../public/assets/world/blackwood/region.json'
import { parseManifests } from '../../src/data/manifests'
import { HuntEncounter } from '../../src/hunts/encounter'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import { fixedPayout, generateContract, hasProof } from '../../src/missions/director'
import { createBlackwoodLayout } from '../../src/world/blackwood/layout'
import { isGroundFree } from '../../src/world/training-ground'
import type { Point } from '../../src/world/training-ground'
import { catalog } from '../fixtures/manifests'

const { ground } = createBlackwoodLayout(parseManifests(catalog, manifest).sectors)

function reachableFromRoad(start: Point) {
  const limit = 34
  const startNode = { x: start.x, z: start.z }
  const index = (p: Point) => `${p.x},${p.z}`
  const visited = new Set([index(startNode)])
  const queue = [startNode]
  for (let head = 0; head < queue.length; head += 1) {
    const p = queue[head]!
    for (const [x, z] of [[p.x + 1, p.z], [p.x - 1, p.z], [p.x, p.z - 1], [p.x, p.z + 1]]) {
      const next = { x: x!, z: z! }
      const key = index(next)
      if (Math.abs(next.x - start.x) > limit || Math.abs(next.z - start.z) > limit || visited.has(key) ||
          !isGroundFree(next, 0.54, ground) || !isGroundFree({ x: (p.x + next.x) / 2, z: (p.z + next.z) / 2 }, 0.54, ground)) continue
      visited.add(key)
      queue.push(next)
    }
  }
  return (point: Point) => queue.some(node => Math.hypot(node.x - point.x, node.z - point.z) < 1.2)
}

function finish(hunt: HuntEncounter) {
  const { species, device, victim } = hunt.site
  if (victim) hunt.counter(victim)
  hunt.counter(device)
  if (species === 'fantasma' || species === 'demonio') hunt.counter(device)
  if (species === 'demonio' || species === 'lobisomem') {
    for (let frame = 0; frame < 126; frame += 1) hunt.step(1 / 30, device, () => {})
  }
  if (species === 'vampiro' || species === 'lobisomem' || species === 'wendigo') {
    for (const target of hunt.targets) for (let shot = 0; shot < 8; shot += 1) hunt.hit(target, 'scatter', 48)
  }
  return hunt.phase
}

describe('diretor de Blackwood e carteira persistente', () => {
  it('valida 1.000 seeds, cinco contratos por seed, pistas redundantes, alcance, reservas e resolução', () => {
    const observed = new Set<string>()
    const checkedGeometry = new Set<string>()
    const reachable = new Map<string, ReturnType<typeof reachableFromRoad>>()
    for (let seed = 0; seed < 1000; seed += 1) {
      let state = newCampaign(seed)
      for (let index = 1; index <= 5; index += 1) {
        const contract = generateContract(seed, index)
        const { anchor, id, site, event, payout } = contract
        observed.add(`${anchor}/${event.title}`)
        expect(generateContract(seed, index)).toEqual(contract)
        expect(payout).toBeGreaterThanOrEqual(fixedPayout[anchor] * 0.85)
        expect(payout).toBeLessThanOrEqual(fixedPayout[anchor] * 1.25)
        const points = [site.start, site.device, ...site.spawns, ...site.signs!.map(sign => sign!.at)]
        if (site.victim) points.push(site.victim)
        if (!reachable.has(anchor)) reachable.set(anchor, reachableFromRoad({ x: 3, z: site.start.z }))
        for (const point of points) {
          const key = `${anchor}/${point.x}/${point.z}`
          if (checkedGeometry.has(key)) continue
          expect(isGroundFree(point, 0.72, ground), `${id} em ${point.x},${point.z}`).toBe(true)
          expect(reachable.get(anchor)!(point), `${id} alcançável`).toBe(true)
          checkedGeometry.add(key)
        }

        state = applyCampaign(state, { type: 'accept', id })
        expect(applyCampaign(state, { type: 'fixed-evidence', species: anchor, sign: 0 })).toBe(state)
        expect(applyCampaign(state, { type: 'settle', id })).toBe(state)
        expect(hasProof(3)).toBe(true)
        expect(hasProof(5)).toBe(true)
        expect(hasProof(6)).toBe(false)
        state = applyCampaign(state, { type: 'evidence', id, sign: 0 })
        state = applyCampaign(state, { type: 'evidence', id, sign: seed % 2 ? 1 : 2 })
        expect(finish(new HuntEncounter(site, ground)), id).toBe('cleared')
        const before = state.wallet
        state = applyCampaign(state, { type: 'settle', id })
        expect(state.wallet).toBe(before + payout)
        const restored = decodeCampaign(encodeCampaign(state))!
        expect(restored).toEqual(state)
        expect(applyCampaign(restored, { type: 'settle', id })).toBe(restored)
        state = applyCampaign(restored, { type: 'next', id })
        expect(applyCampaign(state, { type: 'settle', id })).toBe(state)
      }
    }
    expect(observed.size).toBe(15)
  })

  it('valida saldo, envelope, recibos e preserva a recompensa fixa em replays', () => {
    const fresh = newCampaign(42)
    expect(fresh.wallet).toBe(50000)
    expect(applyCampaign(fresh, { type: 'fixed-settle', species: 'demonio' })).toBe(fresh)
    const paid = applyCampaign(fresh, { type: 'fixed-settle', species: 'fantasma' })
    expect(paid.wallet).toBe(85000)
    expect(applyCampaign(paid, { type: 'fixed-settle', species: 'fantasma' })).toBe(paid)
    const envelope = encodeCampaign(paid)
    expect(decodeCampaign({ ...envelope, schemaVersion: 3 })).toBeUndefined()
    expect(decodeCampaign({ ...envelope, payload: { ...paid, seed: 43 } })).toBeUndefined()
    expect(decodeCampaign(encodeCampaign({ ...paid, wallet: paid.wallet + 1 }))).toBeUndefined()
    expect(decodeCampaign(encodeCampaign({ ...paid, fixedPaid: ['fantasma', 'fantasma'] }))).toBeUndefined()
  })
})
