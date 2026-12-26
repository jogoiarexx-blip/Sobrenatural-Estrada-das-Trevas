import { expect, it } from 'vitest'
import { Arsenal } from '../../src/combat/arsenal'
import { Encounter } from '../../src/combat/encounter'
import { Maneuvers } from '../../src/combat/maneuvers'
import { targetAhead } from '../../src/combat/targeting'
import { trainingGround } from '../../src/world/training-ground'

it('consome um pulso por ação, respeita a cadência e completa a recarga por tempo', () => {
  const kit = new Arsenal()
  expect(kit.fire('jim')).toBe('fired')
  expect(kit.fire('jim')).toBe('busy')
  expect(kit.state('jim').loads.pulse).toEqual({ rounds: 7, reserve: 24 })
  expect(kit.beginReload('jim')).toBe(true)
  kit.update(0.5)
  expect(kit.state('jim').loads.pulse).toEqual({ rounds: 7, reserve: 24 })
  kit.update(1)
  expect(kit.state('jim').loads.pulse).toEqual({ rounds: 8, reserve: 23 })
  expect(kit.state('sam').loads.pulse).toEqual({ rounds: 8, reserve: 24 })
})

it('preserva estoques por arma e caçador e impede munição negativa', () => {
  const kit = new Arsenal()
  kit.equip('bob', 'scatter')
  for (let i = 0; i < 4; i += 1) {
    expect(kit.fire('bob')).toBe('fired')
    kit.update(0.65)
  }
  expect(kit.fire('bob')).toBe('empty')
  expect(kit.beginReload('bob')).toBe(true)
  kit.equip('bob', 'pulse')
  kit.update(2)
  expect(kit.state('bob').loads.scatter).toEqual({ rounds: 0, reserve: 12 })
  expect(kit.state('bob').loads.pulse).toEqual({ rounds: 8, reserve: 24 })
})

it('seleciona o alvo mais próximo, respeita alcance e bloqueia pulsos atrás da cobertura', () => {
  const origin = { x: 0, z: 0 }
  const near = { x: 0, z: -4, radius: 0.7, hp: 72 }
  const far = { x: 0, z: -10, radius: 0.8, hp: 96 }
  const wall = { minX: -2, maxX: 2, minZ: -7, maxZ: -5 }
  expect(targetAhead(origin, 0, [far, near], [], 20)).toBe(near)
  expect(targetAhead(origin, 0, [far], [wall], 20)).toBeUndefined()
  expect(targetAhead(origin, 0, [near], [], 2)).toBeUndefined()
  expect(targetAhead(origin, Math.PI, [near], [], 20)).toBeUndefined()
})

it('consome fôlego por esquiva e limita ações consecutivas', () => {
  const skills = new Maneuvers()
  expect(skills.dodge('jim', { x: 1, z: 0 })).toBe(true)
  expect(skills.state('jim').energy).toBe(72)
  expect(skills.dodge('jim', { x: 0, z: 1 })).toBe(false)
  expect(skills.melee('jim')).toBe(false)
  skills.update(0.61)
  expect(skills.state('jim').dodge).toBe(0)
  expect(skills.melee('jim')).toBe(true)
  expect(skills.state('sam').energy).toBe(100)
})

it('o eco sinaliza o ataque e só causa dano se o caçador ficar por perto', () => {
  const fight = new Encounter({ ...trainingGround, obstacles: [] })
  fight.start()
  const echo = fight.targets[0]!
  let damage = 0
  const hit = (amount: number) => { damage += amount }
  fight.step(1 / 30, { x: echo.x, z: echo.z + 1 }, hit)
  expect(echo.phase).toBe('warning')
  expect(damage).toBe(0)
  fight.step(0.65, { x: echo.x, z: echo.z + 5 }, hit)
  expect(damage).toBe(0)
  fight.step(0.8, { x: echo.x, z: echo.z + 1 }, hit)
  fight.step(0.65, { x: echo.x, z: echo.z + 1 }, hit)
  expect(damage).toBe(18)
})

it('encerra a rodada com ambos os ecos dissipados', () => {
  const fight = new Encounter(trainingGround)
  fight.start()
  fight.hit(fight.targets[0]!, 100)
  expect(fight.phase).toBe('active')
  fight.hit(fight.targets[1]!, 100)
  expect(fight.phase).toBe('cleared')
  expect(fight.targets.every(echo => echo.hp === 0)).toBe(true)
})

it('restringe a assistência à lateral e verifica a cobertura na direção corrigida', () => {
  const origin = { x: 0, z: 0 }
  const target = { x: 0, z: -5, radius: .7, hp: 50 }
  const wall = { minX: -1, maxX: 1, minZ: -4.25, maxZ: -4.2 }
  expect(targetAhead(origin, 0, [target], [wall], 10, .24)).toBeUndefined()
  expect(targetAhead(origin, 0, [target], [], 4.2, .24)).toBeUndefined()
  target.x = .8
  expect(targetAhead(origin, 0, [target], [], 10, .24)).toBe(target)
  expect(targetAhead(origin, 0, [target], [{ ...wall, minX: .5 }], 10, .24)).toBeUndefined()
})
