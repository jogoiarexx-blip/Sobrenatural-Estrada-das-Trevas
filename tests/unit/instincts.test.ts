import { expect, it, vi } from 'vitest'
import { huntSites, distance } from '../../src/hunts/catalog'
import { HuntEncounter, curseRadius } from '../../src/hunts/encounter'
import { fieldNotes, remainingSigns, traces, traceRecord } from '../../src/hunts/traces'
import type { SpeciesId } from '../../src/investigation/case-file'
import { generateContract } from '../../src/missions/director'
import { scenes } from '../../src/missions/season'
import type { Rectangle } from '../../src/world/training-ground'

function create(id: SpeciesId, obstacles: Rectangle[] = []) {
  const bounds = { minX:-100,maxX:100,minZ:-1600,maxZ:100 }
  return new HuntEncounter(huntSites.find(s => s.species === id)!, {bounds,obstacles})
}
function run(hunt: HuntEncounter, frames: number, point = hunt.site.start) {
  const damage = vi.fn()
  for (let i=0; i<frames; i++) hunt.step(1/30,point,damage)
  return damage
}

it('o fantasma anuncia o retorno e a contenção cancela a mudança de lugar', () => {
  const hunt = create('fantasma')
  const target = hunt.targets[0]!
  run(hunt,118)
  expect(target.behavior).toBe('hidden')
  expect(hunt.alert).toContain('Geada')
  const mark = {...target.aim}
  expect(distance(target,mark)).toBeGreaterThan(1)
  run(hunt,35)
  expect(distance(target,mark)).toBeLessThan(.2)
  // A telegraphed attack finishes before the next phase begins.
  for (let i=0; i<230 && target.behavior!=='hidden'; i++) run(hunt,1)
  expect(target.behavior).toBe('hidden')
  const {x,z} = target
  hunt.counter(hunt.site.device)
  run(hunt,60,hunt.site.device)
  expect(target).toMatchObject({x,z,behavior:'recover'})
  expect(hunt.alert).toBe('')
})

it('os vampiros revezam a vigia após o bote e abandonam a defesa quando o ninho cai', () => {
  const hunt = create('vampiro')
  const first = hunt.targets[0]!, second = hunt.targets[1]!
  expect(hunt.guarding(second)).toBe(true)
  run(hunt,26,{x:first.x,z:first.z+1})
  expect(first.behavior).toBe('retreat')
  expect(hunt.guarding(second)).toBe(false)
  run(hunt,88,{x:-9,z:-226})
  expect(hunt.guarding(first)).toBe(true)
  expect(distance(first,hunt.site.device)).toBeLessThan(1)
  hunt.counter(hunt.site.device)
  expect(hunt.guarding(first)).toBe(false)
})

it('a investida mantém a direção, erra quem muda de lado e acerta só uma vez', () => {
  for (const dodge of [true,false]) {
    const hunt = create('lobisomem')
    const target = hunt.targets[0]!
    hunt.elapsed = 4
    const point = {x:target.x,z:target.z+6}
    run(hunt,1,point)
    expect(hunt.alert).toContain('Investida')
    expect(target.aim).toEqual(point)
    const damage = run(hunt,48,{...point,x:point.x + (dodge ? 4 : 0)})
    expect(damage).toHaveBeenCalledTimes(dodge ? 0 : 1)
    expect(target.x).toBeCloseTo(point.x)
    expect(target.behavior).toBe('recover')
  }
})

it('a corrida respeita o bloqueio de um obstáculo móvel', () => {
  const hunt = create('lobisomem')
  hunt.elapsed = 4
  const damage = vi.fn()
  for (let i=0;i<45;i++) hunt.step(1/30, {x:11,z:-314}, damage, p=>p.z > -318)
  expect(hunt.targets[0]!.z).toBeLessThanOrEqual(-318)
  expect(hunt.targets[0]!.behavior).toBe('recover')
  expect(damage).not.toHaveBeenCalled()
})

it('o círculo do demônio fixa o local e pode ser evitado ou cancelado pelo banimento', () => {
  for (const choice of ['stay','leave','banish']) {
    const hunt = create('demonio')
    const point = {...hunt.site.device}
    run(hunt,1,point)
    expect(hunt.alert).toContain('Maldição')
    const mark = {...point}
    if (choice==='leave') point.x -= curseRadius+.1
    if (choice==='banish') {
      hunt.counter(point)
      hunt.counter(point)
      expect(hunt.alert).toBe('')
    }
    const damage = run(hunt,45,point)
    expect(hunt.targets[0]!.aim).toEqual(mark)
    expect(damage).toHaveBeenCalledTimes(choice==='stay' ? 1 : 0)
  }
})

it('o Wendigo imita a vítima, muda de flanco e perde o engano sob a luz', () => {
  const hunt = create('wendigo')
  const target = hunt.targets[0]!
  run(hunt,1)
  expect(target.behavior).toBe('echo')
  const first = target.aim.x
  run(hunt,36)
  expect(target.behavior).not.toBe('echo')
  Object.assign(target,target.spawn,{behavior:'watch',cooldown:0})
  run(hunt,1)
  expect(target.aim.x).toBeGreaterThan(first)
  hunt.counter(hunt.site.victim!)
  hunt.counter(hunt.site.device)
  expect(target.behavior).toBe('watch')
  expect(hunt.alert).toBe('')
})

it('cada contrato traz fontes distintas e exige o rastro principal em mil sementes', () => {
  const kinds = new Set<string>()
  expect(new Set(Object.values(traces).map(t=>t.sound)).size).toBe(Object.keys(traces).length)
  for (let seed=0; seed<1000; seed++) {
    const { site } = generateContract(seed,1)
    const [first, second, third] = site.signs!
    expect(new Set([first.kind,second.kind,third!.kind]).size).toBe(3)
    expect(third!.text).not.toContain(second.text)
    expect(remainingSigns(site,6)).toEqual([first])
    expect(traceRecord(site,6)).toHaveLength(2)
    for (const mask of [3,5]) {
      expect(remainingSigns(site,mask)).toHaveLength(0)
      expect(traceRecord(site,mask).at(-1)?.text).toContain(fieldNotes[site.species].deduction)
    }
    for (const sign of site.signs!) kinds.add(sign!.kind)
  }
  for (const {hunt} of scenes) if (hunt) {
    hunt.signs!.forEach(sign=>kinds.add(sign!.kind))
    expect(traceRecord(hunt,3)).toHaveLength(3)
  }
  expect([...kinds].sort()).toEqual(Object.keys(traces).sort())
})
