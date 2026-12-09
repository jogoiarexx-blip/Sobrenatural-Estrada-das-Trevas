import { describe, expect, it, vi } from 'vitest'
import { huntSites } from '../../src/hunts/catalog'
import { HuntEncounter } from '../../src/hunts/encounter'
import type { SpeciesId } from '../../src/investigation/case-file'

const ground = { bounds: { minX: -61, maxX: 61, minZ: -582, maxZ: 26 }, obstacles: [] }
const tick = 1 / 30

function start(species: SpeciesId) {
  return new HuntEncounter(huntSites.find(site => site.species === species)!, ground)
}

function play(encounter: HuntEncounter, seconds: number, point = encounter.site.start) {
  const damage = vi.fn()
  for (let frame = 0; frame < Math.ceil(seconds * 30); frame += 1) encounter.step(tick, point, damage)
  return damage
}

describe('caçadas fixas de Blackwood', () => {
  it('o fantasma exige vínculo, contenção e purificação', () => {
    const hunt = start('fantasma')
    const echo = hunt.targets[0]!
    expect(hunt.hit(echo, 'scatter', 900)).toBe(false)
    expect(echo.behavior).toBe('hidden')
    expect(hunt.visibleTargets()).toHaveLength(0)
    hunt.counter(hunt.site.start)
    expect(hunt.containment).toBe(0)
    hunt.counter(hunt.site.device)
    expect(hunt.action(hunt.site.device)).toBe('Purificar vínculo')
    play(hunt, 5.1)
    expect(hunt.action(hunt.site.device)).toBe('Conter manifestação')
    hunt.counter(hunt.site.device)
    hunt.counter(hunt.site.device)
    expect(hunt.phase).toBe('cleared')
    expect(echo.hp).toBe(echo.maxHp)
  })

  it('dois vampiros recuam, regeneram no ninho e só podem ser derrotados após neutralizá-lo', () => {
    const hunt = start('vampiro')
    const [first, second] = hunt.targets
    const vampire = first!
    Object.assign(vampire, hunt.site.device)
    hunt.hit(vampire, 'scatter', 3000)
    expect(vampire.hp).toBe(12)
    expect(vampire.behavior).toBe('retreat')
    play(hunt, 1, hunt.site.start)
    expect(vampire.hp).toBeGreaterThan(12)
    hunt.counter(hunt.site.device)
    hunt.hit(vampire, 'pulse', 24)
    const weakDamage = vampire.hp
    hunt.hit(vampire, 'scatter', 48)
    expect(weakDamage - vampire.hp).toBeGreaterThan(24)
    hunt.hit(vampire, 'scatter', 500)
    expect(hunt.phase).toBe('active')
    hunt.hit(second!, 'scatter', 500)
    expect(hunt.phase).toBe('cleared')
  })

  it('o lobisomem precisa se transformar e só recebe dano da escopeta com prata fictícia', () => {
    const hunt = start('lobisomem')
    const wolf = hunt.targets[0]!
    hunt.counter(hunt.site.device)
    expect(hunt.hit(wolf, 'scatter', 48)).toBe(false)
    play(hunt, 4.1)
    expect(hunt.transformed).toBe(true)
    expect(hunt.hit(wolf, 'pulse', 48)).toBe(false)
    expect(hunt.hit(wolf, 'melee', 48)).toBe(false)
    for (let shot = 0; shot < 4; shot += 1) hunt.hit(wolf, 'scatter', 48)
    expect(hunt.phase).toBe('cleared')
  })

  it('ferir o hospedeiro invalida a caçada e ativar seu selo protege o NPC', () => {
    const failed = start('demonio')
    failed.hit(failed.targets[0]!, 'scatter', 100)
    expect(failed.phase).toBe('failed')
    expect(failed.action(failed.site.device)).toBeUndefined()

    const hunt = start('demonio')
    hunt.counter(hunt.site.device)
    hunt.hit(hunt.targets[0]!, 'scatter', 100)
    expect(hunt.targets[0]!.hp).toBe(100)
    hunt.counter(hunt.site.device)
    play(hunt, 0.2, { x: hunt.site.device.x, z: hunt.site.device.z + 6 })
    expect(hunt.channel).toBe(0)
    expect(hunt.phase).toBe('active')
    hunt.counter(hunt.site.device)
    play(hunt, 2.8, hunt.site.device)
    expect(hunt.phase).toBe('cleared')
    expect(hunt.message).toContain('Hospedeiro resgatado')
  })

  it('o Wendigo exige resgate e uma janela de exposição renovável', () => {
    const hunt = start('wendigo')
    const wendigo = hunt.targets[0]!
    expect(hunt.hit(wendigo, 'scatter', 1000)).toBe(false)
    hunt.counter(hunt.site.device)
    expect(hunt.containment).toBe(0)
    hunt.counter(hunt.site.victim!)
    expect(hunt.rescued).toBe(true)
    hunt.counter(hunt.site.device)
    expect(hunt.hit(wendigo, 'scatter', 48)).toBe(true)
    play(hunt, 13.1)
    expect(hunt.hit(wendigo, 'scatter', 1000)).toBe(false)
    hunt.counter(hunt.site.device)
    expect(hunt.hit(wendigo, 'scatter', 1000)).toBe(true)
    expect(hunt.phase).toBe('cleared')
  })

  it('o Wendigo sinaliza a emboscada e recua depois do ataque', () => {
    const hunt = start('wendigo')
    const enemy = hunt.targets[0]!
    const point = { x: enemy.x, z: enemy.z + 1.9 }
    expect(play(hunt, 0.1, point)).not.toHaveBeenCalled()
    expect(enemy.behavior).toBe('warning')
    expect(play(hunt, 0.8, point)).toHaveBeenCalledOnce()
    expect(enemy.behavior).toBe('retreat')
  })

  it('paredes bloqueiam ataque e percepção sem deslocar a criatura pelo obstáculo', () => {
    const site = huntSites.find(item => item.species === 'demonio')!
    const hunt = new HuntEncounter(site, { ...ground, obstacles: [{ minX: 21, maxX: 21.3, minZ: -277, maxZ: -266 }] })
    const target = hunt.targets[0]!
    expect(play(hunt, 3.0, site.start)).not.toHaveBeenCalled()
    expect(target.behavior).toBe('watch')
  })
})
