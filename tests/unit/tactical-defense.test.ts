import { describe, expect, it, vi } from 'vitest'
import { canGuard, dangerMargin, evadePoint, guardPoint, segmentDistance } from '../../src/ai/tactical-defense'
import { HuntEncounter } from '../../src/hunts/encounter'
import { huntSites } from '../../src/hunts/catalog'
import { Maneuvers } from '../../src/combat/maneuvers'
import { isOrder, Companions } from '../../src/ai/companions'
import { Exploration } from '../../src/characters/exploration'
const ground = { bounds: { minX:-100,maxX:100,minZ:-600,maxZ:30 }, obstacles: [] }
const find = (species: string) => huntSites.find(s=>s.species===species)!
const make = (species:string) => new HuntEncounter(find(species),ground)

describe('defesa tática',()=>{
  it('reconhece proteção e diferencia energia de guarda/esquiva',()=>{
    expect(isOrder('protect')).toBe(true)
    const m=new Maneuvers()
    expect(m.guard('sam')).toBe(true)
    expect(m.state('sam').energy).toBe(80)
    expect(m.guard('sam')).toBe(false)
    expect(m.dodge('sam',{x:1,z:0})).toBe(false)
    m.update(.6)
    expect(m.dodge('sam',{x:1,z:0})).toBe(true)
    expect(m.guard('sam')).toBe(false)
  })
  it('sai do círculo de maldição sem atravessar terreno bloqueado',()=>{
    const hunt=make('demonio'), target=hunt.targets[0]!
    target.behavior='warning'; target.time=.7
    Object.assign(target.aim,hunt.site.start)
    const member={...target.aim}
    const goal=evadePoint(hunt,member,member,()=>true)!
    expect(dangerMargin(hunt,goal)).toBeGreaterThan(0)
    expect(evadePoint(hunt,member,member,()=>false)).toBeUndefined()
    target.behavior='watch'
    expect(evadePoint(hunt,member,member,()=>true)).toBeUndefined()
  })
  it('reconhece toda a faixa da investida e seleciona esquiva lateral',()=>{
    const hunt=make('lobisomem'), target=hunt.targets[0]!
    hunt.transformed=true
    target.behavior='warning'
    const member={...hunt.site.start}
    Object.assign(target,{x:member.x-6,z:member.z})
    Object.assign(target.aim,{x:member.x+6,z:member.z})
    expect(segmentDistance(member,target,target.aim)).toBe(0)
    expect(dangerMargin(hunt,member)).toBeLessThan(0)
    const goal=evadePoint(hunt,member,member,()=>true)!
    expect(dangerMargin(hunt,goal)).toBeGreaterThan(0)
  })
  it('mantém a proteção próxima e não protege contra maldição nem através de parede',()=>{
    const hunt=make('vampiro'), leader=hunt.site.start
    const p=guardPoint(hunt,leader,leader,()=>true)!
    expect(canGuard(hunt,leader,p)).toBe(true)
    expect(canGuard(hunt,leader,{x:leader.x+6,z:leader.z})).toBe(false)
    expect(canGuard(make('demonio'),leader,p)).toBe(false)
    const blocked=new HuntEncounter(hunt.site,{...ground,obstacles:[{minX:leader.x+.4,maxX:leader.x+.6,minZ:leader.z-2,maxZ:leader.z+2}]})
    expect(canGuard(blocked,leader,{x:leader.x+1,z:leader.z})).toBe(false)
  })
  it('a esquiva direta respeita a colisão e não teleporta',()=>{
    const e=new Exploration(), c=new Companions(e)
    e.place('sam',{x:0,z:0},0)
    c.step(.1, id=>id==='sam'?{point:{x:2,z:0},speed:8,reach:.04,activity:'Esquivando',direct:true,ground,blocked:p=>p.x>.4}:undefined,()=>false)
    expect(e.states.sam.position.x).toBe(0)
    c.step(.1, id=>id==='sam'?{point:{x:2,z:0},speed:8,reach:.04,activity:'Esquivando',direct:true,ground}:undefined,()=>false)
    expect(e.states.sam.position.x).toBeCloseTo(.8)
  })
  it('envia o impacto de área mesmo quando o jogador está fora',()=>{
    const hunt=make('demonio'), target=hunt.targets[0]!
    target.behavior='warning'; target.time=.01
    Object.assign(target.aim,hunt.site.start)
    const damage=vi.fn(), impact=vi.fn(()=>true)
    hunt.step(.02,{x:hunt.site.start.x+5,z:hunt.site.start.z},damage,undefined,1,false,false,0,impact)
    expect(damage).not.toHaveBeenCalled()
    expect(impact).toHaveBeenCalledWith(target,target.aim,1.9,15)
  })
  it('a investida para ao colidir com o aliado mesmo sem atingir o líder',()=>{
    const hunt=make('lobisomem'), target=hunt.targets[0]!
    hunt.transformed=true
    target.behavior='rush'; target.time=1
    Object.assign(target.aim,{x:target.x+8,z:target.z})
    const damage=vi.fn(), impact=vi.fn(()=>true)
    hunt.step(.04,{x:target.x,z:target.z+8},damage,undefined,1,false,false,0,impact)
    expect(impact).toHaveBeenCalledOnce()
    expect(damage).not.toHaveBeenCalled()
    expect(target.behavior).toBe('recover')
  })
  it('apoio interrompe um ataque por vez e não ignora preparação ou fase do chefe',()=>{
    const hunt=make('vampiro'), target=hunt.targets[0]!
    hunt.prepared=true
    target.behavior='warning'; target.time=.5
    expect(hunt.supportHit(target,'pulse',8)).toBe(true)
    expect(target.behavior).toBe('recover')
    target.behavior='warning'; target.time=.5
    hunt.supportHit(target,'pulse',8)
    expect(target.behavior).toBe('warning')
    hunt.elapsed+=6.1
    hunt.supportHit(target,'pulse',8)
    expect(target.behavior).toBe('recover')
    const wolf=make('lobisomem')
    expect(wolf.supportHit(wolf.targets[0]!,'pulse',8)).toBe(false)
    const boss=new HuntEncounter({...find('wendigo'),boss:true},ground)
    boss.rescued=true; boss.containment=10
    const enemy=boss.targets[0]!
    enemy.behavior='warning'; enemy.time=.5
    expect(boss.supportHit(enemy,'pulse',8)).toBe(true)
    expect(enemy.behavior).toBe('warning')
  })
})
