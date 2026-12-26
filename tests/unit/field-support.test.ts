import { describe, expect, it } from 'vitest'
import { canRecord, coverPosition, coverTarget, coverWeapon, investigationSign } from '../../src/ai/field-support'
import { huntSites } from '../../src/hunts/catalog'
import { HuntEncounter } from '../../src/hunts/encounter'
import { isOrder } from '../../src/ai/companions'
const ground = { bounds: { minX: -61, maxX: 61, minZ: -582, maxZ: 26 }, obstacles: [] }
const site = huntSites[1]!

describe('ordens táticas', () => {
  it('reconhece as duas novas ordens, sem liberar comandos inválidos', () => {
    expect(isOrder('investigate')).toBe(true)
    expect(isOrder('cover')).toBe(true)
    expect(isOrder('unknown')).toBe(false)
  })
  it('escolhe vestígio próximo não registrado e considera prova alternativa', () => {
    expect(investigationSign(site, 0, site.start, site.signs![0].at)).toBe(0)
    expect(investigationSign(site, 1, site.start, site.start)).toBe(1)
    expect(investigationSign(site, 5, site.start, site.start)).toBeUndefined()
    expect(investigationSign(site, 0, {x:0,z:0}, site.start)).toBeUndefined()
    expect(investigationSign(site, 0, site.start, {x:0,z:0})).toBeUndefined()
  })
  it('só registra próximo e sem obstáculos', () => {
    const point = { x: 0, z: -1 }
    expect(canRecord(point, {x:0,z:0}, ground)).toBe(true)
    expect(canRecord(point, {x:0,z:3}, ground)).toBe(false)
    expect(canRecord(point, {x:0,z:0}, {...ground, obstacles:[{minX:-1,maxX:1,minZ:-.6,maxZ:-.4}]})).toBe(false)
  })
  it('não ataca hospedeiro, fantasma ou criatura antes de sua preparação', () => {
    for (const entry of huntSites) expect(coverWeapon(new HuntEncounter(entry, ground))).toBeUndefined()
    const vampire = new HuntEncounter(site, ground)
    vampire.counter(site.device)
    expect(coverWeapon(vampire)).toBe('pulse')
    const wolf = new HuntEncounter(huntSites[2]!, ground)
    wolf.prepared = true
    expect(coverWeapon(wolf)).toBeUndefined()
    wolf.transformed = true
    expect(coverWeapon(wolf)).toBe('scatter')
    const wendigo = new HuntEncounter(huntSites[4]!, ground)
    wendigo.rescued = true
    expect(coverWeapon(wendigo)).toBeUndefined()
    wendigo.containment = 3
    expect(coverWeapon(wendigo)).toBe('pulse')
  })
  it('procura uma posição lateral com linha de visão, sem abandonar o líder', () => {
    const hunt = new HuntEncounter(site, ground)
    hunt.prepared = true
    const leader = site.start
    const member = {x:leader.x,z:leader.z+1}
    const point = coverPosition(hunt, leader, member, [leader], 14)
    expect(point).toBeDefined()
    expect(Math.hypot(point!.x-leader.x,point!.z-leader.z)).toBeCloseTo(4.5)
    expect(coverTarget(hunt, point!, [leader], 14)).toBeDefined()
  })
  it('não escolhe alvo oculto, com pouca vida, próximo demais ou com aliado na linha', () => {
    const hunt = new HuntEncounter(site, ground)
    hunt.prepared = true
    const [target, other] = hunt.targets
    other!.hp = 0
    const point = {x:target!.x, z:target!.z+5}
    expect(coverTarget(hunt, point, [], 14)).toBe(target)
    expect(coverTarget(hunt, point, [{x:point.x,z:point.z-2}], 14)).toBeUndefined()
    expect(coverTarget(hunt, point, [], 4)).toBeUndefined()
    target!.behavior = 'hidden'
    expect(coverTarget(hunt, point, [], 14)).toBeUndefined()
    target!.behavior = 'watch'
    target!.hp = 24
    expect(coverTarget(hunt, point, [], 14)).toBeUndefined()
  })
})

it('prioriza a interrupção apenas com tiro livre e respeita o intervalo de recuperação', () => {
  const hunt = new HuntEncounter(site, ground)
  hunt.prepared = true
  const near = hunt.targets[0]!, far = hunt.targets[1]!
  const member = { x: 0, z: 0 }
  Object.assign(near, { x: 4, z: 0 })
  Object.assign(far, { x: 0, z: -7, behavior: 'warning', time: .45 })
  expect(coverTarget(hunt, member, [], 14)).toBe(far)
  expect(coverTarget(hunt, member, [{ x: 0, z: -3 }], 14)).toBe(near)
  far.time = .1
  expect(coverTarget(hunt, member, [], 14)).toBe(near)
  far.time = .45
  expect(hunt.supportHit(far, 'pulse', 8)).toBe(true)
  expect(far.behavior).toBe('recover')
  far.behavior = 'warning'
  expect(coverTarget(hunt, member, [], 14)).toBe(near)
})
