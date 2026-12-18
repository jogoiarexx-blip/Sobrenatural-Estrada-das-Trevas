import { expect, test } from 'vitest'
import { BoxGeometry, Scene } from 'three'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import type { Campaign } from '../../src/missions/campaign'
import { broadcastCode, haunting, squareGoal, squareLine } from '../../src/missions/frequency'
import { isGroundFree } from '../../src/world/training-ground'
import { createRegionalLayout } from '../../src/world/region/layout'
import { localIds, onDuty, squareRoutine } from '../../src/world/region/square'
import { createOperator, squareFloor } from '../../src/world/region/square-view'
import { createStreetLife } from '../../src/world/region/street-life'
import manifest from '../../public/assets/world/blackwood/region.json'

const initial:Campaign={...newCampaign(1050),circuit:7,shaft:'safe'}
const cafe={type:'frequency',site:'cafe',minute:1100,position:{x:-22.6,z:-1406.9}} as const
const radio={...cafe,site:'farol',position:{x:-15.4,z:-1406.9}} as const
const call={...cafe,site:'receiver',minute:1200,position:{x:-19,z:-1400},dial:710} as const

test('o sinal depende do resgate, das duas pistas, da distância, da hora e da frequência',()=>{
  const before=newCampaign(1050)
  expect(applyCampaign(before,cafe)).toBe(before)
  expect(haunting(before,1200)).toBe(false)
  expect(decodeCampaign(encodeCampaign({...before,frequency:1}))).toBeUndefined()
  expect(decodeCampaign(encodeCampaign(initial))).toEqual(initial)
  expect(applyCampaign(initial,{...cafe,position:{x:-22.6,z:-1409}})).toBe(initial)
  const note=applyCampaign(initial,radio)
  expect(note.frequency).toBe(2)
  expect(squareGoal(note)).toContain('recibo')
  expect(applyCampaign(note,call)).toBe(note)
  expect(applyCampaign(note,radio)).toBe(note)
  const both=applyCampaign(note,cafe)
  expect(both.frequency).toBe(3)
  expect(decodeCampaign({...encodeCampaign(both),frequency:7})).toBeUndefined()
  for(const invalid of [{dial:720},{minute:1199},{minute:1770},{minute:0},{position:cafe.position}]){
    expect(applyCampaign(both,{...call,...invalid})).toBe(both)
  }
  for(const minute of [1200,1440,1769]){
    const end=applyCampaign(both,{...call,minute})
    expect(end.frequency).toBe(7)
    expect(haunting(end,minute)).toBe(false)
    expect(applyCampaign(end,call)).toBe(end)
    expect(squareLine('bia',end,minute)).not.toBe(squareLine('bia',initial,minute))
  }
})

test('todas as combinações cabem no dial e sobrevivem ao save nas duas ordens',()=>{
  for(let seed=1;seed<=24;seed++){
    const {base,offset,target}=broadcastCode(seed)
    expect(target).toBe(base+offset)
    expect(target%10).toBe(0)
    expect(target).toBeGreaterThan(690)
    expect(target).toBeLessThanOrEqual(800)
    for(const order of [[radio,cafe],[cafe,radio]]){
      let s:Campaign={...initial,seed}
      for(const action of [...order,{...call,dial:target}]){
        const next=applyCampaign(s,action)
        expect(next).not.toBe(s)
        s=decodeCampaign(encodeCampaign(next))!
        expect(s).toEqual(next)
      }
      expect(s.frequency).toBe(7)
      expect(s.wallet).toBe(initial.wallet)
      expect(s.progression).toEqual(initial.progression)
    }
  }
})

test('plantões cruzam meia-noite, sobreviventes se abrigam e os percursos estão livres',()=>{
  expect(onDuty('farol',1440)).toBe(true)
  expect(onDuty('farol',1560)).toBe(false)
  expect(onDuty('cafe',360)).toBe(true)
  expect(onDuty('cafe',1260)).toBe(false)
  expect(squareRoutine('lara',800,true,true)?.activity).toBe('Mesa da janela')
  const {ground}=createRegionalLayout(manifest.sectors)
  for(const local of localIds)for(let minute=0;minute<1440;minute++){
    const p=squareRoutine(local,minute,true,false)
    if(p&&!isGroundFree(p,.35,ground))throw Error(local+' bloqueado às '+minute)
  }
  const life=createStreetLife()
  const count=(rescued:boolean,ready=true,z=-1403)=>{
    life.step(.1,{x:-19,z},{minute:1240,period:'night',weather:'clear'},()=>ready,()=>false,undefined,rescued)
    return life.residents.filter(p=>p.local&&p.visible).length
  }
  expect(count(false)).toBe(2)
  expect(count(true)).toBe(4)
  expect(count(true,false)).toBe(0)
  expect(count(true,true,0)).toBe(0)
})

test('a aparição respeita movimento reduzido e preserva a geometria compartilhada',()=>{
  const scene=new Scene(),box=new BoxGeometry()
  let disposed=false
  box.addEventListener('dispose',()=>{disposed=true})
  const operator=createOperator(scene,box)
  operator.update(0,true)
  const height=scene.children[0]!.position.y
  operator.update(1,true)
  expect(scene.children[0]!.position.y).toBe(height)
  operator.update(1,false)
  expect(scene.children[0]!.position.y).not.toBe(height)
  operator.dispose()
  expect(scene.children).toHaveLength(0)
  expect(disposed).toBe(false)
  box.dispose()
})

test('o piso e as juntas da praça ficam no mesmo lote plano e no setor correto',()=>{
  const parts=squareFloor(-1408)
  expect(parts).toHaveLength(14)
  const slab=parts.at(-1)!
  expect(slab.at).toEqual([-19,.076,5.5])
  expect(slab.scale).toEqual([17,14,1])
  for(const p of parts){
    expect(p.flat).toBe(true)
    expect(p.at[1]).toBeGreaterThanOrEqual(slab.at[1])
    expect(Math.abs(p.at[0]-slab.at[0])+p.scale[0]/2).toBeLessThanOrEqual(slab.scale[0]/2)
    expect(Math.abs(p.at[2]-slab.at[2])+p.scale[1]/2).toBeLessThanOrEqual(slab.scale[1]/2)
  }
})
