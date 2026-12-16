import { describe, expect, it } from 'vitest'
import { bagLimit, goodIds } from '../../src/economy/market'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import type { Campaign } from '../../src/missions/campaign'
import { badge, cargoLimit, emptyCargo, imprint, present, realSite, sites, totalCargo,
  validCargo, validRescue } from '../../src/missions/road-rescue'
import type { Site } from '../../src/missions/road-rescue'
import { emptyRelations } from '../../src/network/relations'

const pack={type:'rescue',kind:'pack'} as const
const visit=(state:Campaign,kind:'inspect'|'help',site:Site)=>
  applyCampaign(state,{type:'rescue',kind,site,position:sites[site]})
const reload=(state:Campaign)=>decodeCampaign(JSON.parse(JSON.stringify(encodeCampaign(state))))!

describe('Porta-malas do sedã',()=>{
  it.each(goodIds)('preserva o saldo e o total de %s entre retiradas e depósitos',good=>{
    const buy=applyCampaign(newCampaign(1050),{type:'market',action:{kind:'buy',good}})
    const store={type:'cargo',good,direction:'store'} as const
    const take={type:'cargo',good,direction:'take'} as const
    expect(applyCampaign(buy,take)).toBe(buy)
    const saved=reload(applyCampaign(buy,store))
    expect(saved.cargo).toEqual({...emptyCargo,[good]:1})
    expect(saved.economy.bag[good]).toBe(0)
    expect(applyCampaign(saved,store)).toBe(saved)
    expect(applyCampaign(saved,{type:'market',action:{kind:'sell',good}})).toBe(saved)
    const returned=reload(applyCampaign(saved,take))
    expect(returned.economy).toEqual(buy.economy)
    expect(returned.wallet).toBe(buy.wallet)
    expect(returned.cargo).toEqual(emptyCargo)
    expect(applyCampaign(returned,take)).toBe(returned)
  })
  it('impõe o limite comum e o limite individual da mochila sem bloquear a missão',()=>{
    const start=newCampaign(0)
    start.economy.bag.tools=bagLimit
    start.cargo={ration:5,medkit:6,tools:1}
    expect(totalCargo(start.cargo)).toBe(cargoLimit)
    for(const direction of ['store','take'] as const) {
      expect(applyCampaign(start,{type:'cargo',good:'tools',direction})).toBe(start)
    }
    expect(applyCampaign(start,pack).cargo).toEqual(start.cargo)
    expect(applyCampaign(start,pack).rescue).toBe('packed')
  })
  it('aceita o save anterior e recusa alterações, campos incompletos e quantidades inválidas',()=>{
    const old=newCampaign(0)
    expect(reload(old)).toEqual(old)
    const saved=encodeCampaign({...old,cargo:emptyCargo,rescue:'yellow'})
    for(const cargo of [null,{},[0,0,0],{...emptyCargo,other:1},...[-1,1.5,13,NaN].map(tools=>({...emptyCargo,tools}))]) {
      expect(validCargo(cargo)).toBe(false)
    }
    expect(validRescue('constructor')).toBe(false)
    for(const edit of [{cargo:{...emptyCargo,ration:1}},{rescue:'saved'},{cargoHash:undefined},{rescue:undefined}]) {
      expect(decodeCampaign({...saved,...edit})).toBeUndefined()
    }
  })
})
describe('Ecos no acostamento',()=>{
  it('oferece uma única pulseira que corresponde à impressão espelhada',()=>{
    for (const seed of [...Array.from({length:1000},(_,i)=>i),1050,1051,0xffffffff]) {
      const solution=imprint(seed).split('').reverse().join('')
      expect(badge(seed,realSite(seed))).toBe(solution)
      expect(badge(seed,0)).not.toBe(badge(seed,1))
    }
  })
  it('exige a maleta, a presença no local e duas leituras distintas',()=>{
    const start=newCampaign(1)
    expect(visit(start,'inspect',0)).toBe(start)
    const packed=applyCampaign(start,pack)
    expect(applyCampaign(packed,pack)).toBe(packed)
    for(const x of [0,NaN,Infinity]) {
      expect(applyCampaign(packed,{type:'rescue',kind:'inspect',site:1,position:{x,z:sites[1].z}})).toBe(packed)
    }
    const one=reload(visit(packed,'inspect',1))
    expect(one.rescue).toBe('blue')
    expect(visit(one,'inspect',1)).toBe(one)
    expect(visit(one,'help',1)).toBe(one)
  })
  it.each([1050,1051])('mantém as duas saídas e só concede confiança uma vez • %i',seed=>{
    const first=realSite(seed)
    const echo=first===0 ? 1 : 0
    const packed=applyCampaign(newCampaign(seed),pack)
    const read=reload(visit(packed,'inspect',first))
    const both=reload(visit(read,'inspect',echo))
    expect(both.rescue).toBe('compared')
    const wrong=reload(visit(both,'help',echo))
    expect(wrong.rescue).toBe('exposed')
    expect(wrong.relations).toBeUndefined()
    expect(present(wrong.rescue,seed,echo)).toBe(false)
    expect(visit(wrong,'help',echo)).toBe(wrong)
    for (const state of [both,wrong]) {
      const done=reload(visit(state,'help',first))
      expect(done.rescue).toBe(state===both?'saved':'delayed')
      expect(done.relations?.regions.blackwood).toBe(state===both?4:2)
      expect(done.wallet).toBe(packed.wallet)
      expect(done.economy).toEqual(packed.economy)
      expect(visit(done,'help',first)).toBe(done)
      expect(applyCampaign(done,pack)).toBe(done)
      expect(present(done.rescue,seed,first)).toBe(false)
    }
    const high={...both,relations:{...emptyRelations,regions:{blackwood:99,raven:5}}}
    expect(visit(high,'help',first).relations?.regions).toEqual({blackwood:100,raven:5})
  })
})
