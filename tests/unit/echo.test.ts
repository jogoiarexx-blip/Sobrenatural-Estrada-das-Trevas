import { expect,test } from 'vitest'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import type { Campaign } from '../../src/missions/campaign'
import { echoCode, echoNotes, echoReading, echoRoute, echoSites } from '../../src/missions/echo'
import type { EchoSite } from '../../src/missions/echo'

const [station,mine,gallery]=echoSites
const read=(s:Campaign,site:EchoSite,reply?:string)=>applyCampaign(s,{type:'echo',position:site,site:site.id,reply})

test('EMF distingue os cinco níveis e exige leitura no alcance do ponto correto',()=>{
  const s=newCampaign(1050)
  expect([0,2,3,6,11,16,17].map(d=>echoReading({x:station.x+d,z:station.z})?.level)).toEqual([5,5,4,3,2,1,undefined])
  expect(echoReading({x:station.x,z:station.z+4})?.direction).toBe('Norte')
  expect(applyCampaign(s,{type:'echo',site:'mine',position:station})).toBe(s)
  for(const x of [station.x+2.01,NaN,Infinity]) expect(applyCampaign(s,{type:'echo',site:'station',position:{x,z:station.z}})).toBe(s)
  expect(read(s,gallery,echoCode(s.seed).reply)).toBe(s)
  expect(read(s,mine,'3–1')).toBe(s)
})
test('as pistas são independentes da ordem e sobrevivem à recarga sem repetir recompensas',()=>{
  const combinations=new Set()
  for(let seed=0;seed<32;seed++){
    const initial=newCampaign(seed)
    const code=echoCode(seed)
    combinations.add(code.reply)
    expect(decodeCampaign(encodeCampaign(initial))).toEqual(initial)
    for (const [a,b] of [[mine,station],[station,mine]] as const){
      const first=read(initial,a)
      expect(read(first,a)).toBe(first)
      expect(echoRoute(first.echo)).toBe(b.id)
      expect(echoNotes(first)).toHaveLength(1)
      const both=read(decodeCampaign(encodeCampaign(first))!,b)
      expect(echoRoute(both.echo)).toBe('gallery')
      expect(read(both,gallery,code.station+'–'+code.mine)).toBe(both)
      const done=read(both,gallery,code.reply)
      expect(done).toEqual({...initial,echo:7})
      expect(read(done,gallery,code.reply)).toBe(done)
      expect(echoRoute(done.echo)).toBeUndefined()
      const save=encodeCampaign(done)
      expect(decodeCampaign(save)).toEqual(done)
      expect(decodeCampaign({...save,echo:3})).toBeUndefined()
      expect(decodeCampaign({...save,echoHash:undefined})).toBeUndefined()
    }
  }
  expect(combinations.size).toBe(4)
})
test('a chapa só identifica a folha de ponto, antes e durante Sangue na Mina',()=>{
  const s=newCampaign(1050)
  const both=read(read(s,mine),station)
  const finish=(base:Campaign)=>read(base,gallery,echoCode(s.seed).reply)
  const now=finish({...both,season:{step:5,clues:0}})
  expect(now.season?.clues).toBe(1)
  expect(applyCampaign(now,{type:'story',action:{kind:'clear',step:5}})).toBe(now)
  const later=applyCampaign({...finish(both),season:{step:4,clues:3}},{type:'story',action:{kind:'clear',step:4}})
  expect(later.season).toMatchObject({step:5,clues:1})
  expect(finish({...both,season:{step:5,clues:2}}).season?.clues).toBe(3)
})
