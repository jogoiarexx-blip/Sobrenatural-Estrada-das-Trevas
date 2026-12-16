import { expect, it } from 'vitest'
import { applyCampaign, decodeCampaign, earnedBunker, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import { boxes, ending, envelopes, fieldAlly, pactReward, recipients, seals, validPact } from '../../src/missions/pact'
import type { Recipient } from '../../src/missions/pact'
import { contacts, contactIds, chanceFor, emptyRelations, factions } from '../../src/network/relations'
import type { ContactId } from '../../src/network/relations'
import { startMinute } from '../../src/world/environment/cycle'

const trusted = (contact: ContactId) => applyCampaign(newCampaign(1050),
  {type:'network',action:{kind:'trust',contact,stance:'protect'}})
const assign = (ally: ContactId) => ({type:'pact',kind:'assign',ally,position:contacts[ally].point} as const)
const stamp = {type:'pact',kind:'stamp',position:boxes.mailWest} as const
const compare = (slot:number) => ({type:'pact',kind:'compare',position:boxes.mailEast,slot} as const)
const settle = (recipient:Recipient) => ({type:'pact',kind:'settle',position:boxes.mailEast,recipient} as const)

it('gera só uma solução e duas cópias plausíveis para cada parceiro', () => {
  for (const id of contactIds) for (let seed=1; seed<=1000; seed++) {
    const {letters,stamp,slot} = envelopes(seed,id)
    const byStamp = letters.filter(l=>l.number===stamp)
    const byMark = letters.filter(l=>l.mark===seals[id].mark)
    expect(byStamp.length).toBe(2)
    expect(byMark.length).toBe(2)
    expect(byStamp.filter(l=>byMark.includes(l))).toEqual([letters[slot]])
  }
})

it('exige contato, confiança, proximidade e ordem das pistas e preserva saves anteriores', () => {
  const old = newCampaign(1050)
  expect(decodeCampaign(encodeCampaign(old))).toEqual(old)
  expect(applyCampaign(old,assign('mara'))).toBe(old)
  const before = trusted('mara')
  expect(applyCampaign(before,{...assign('mara'),position:boxes.mailWest})).toBe(before)
  const a = applyCampaign(before,assign('mara'))
  expect(applyCampaign(a,assign('mara'))).toBe(a)
  expect(applyCampaign(a,{...stamp,position:boxes.mailEast})).toBe(a)
  expect(applyCampaign(a,{...stamp,position:{x:NaN,z:-24}})).toBe(a)
  const b = applyCampaign(a,stamp)
  expect(applyCampaign(b,settle('ordem'))).toBe(b)
  const {slot} = envelopes(b.seed,'mara')
  expect(applyCampaign(b,compare((slot+1)%3))).toBe(b)
  expect(applyCampaign(b,{...compare(slot),position:boxes.mailWest})).toBe(b)
  const raw = encodeCampaign(b)
  expect(decodeCampaign(raw)).toEqual(b)
  expect(decodeCampaign({...raw,pact:{ally:'mara',step:'verified'}})).toBeUndefined()
  expect(decodeCampaign({...raw,pactHash:undefined})).toBeUndefined()
  expect(validPact(b.pact,emptyRelations)).toBe(false)
  expect(validPact({ally:'mara',step:'constructor'},b.relations)).toBe(false)
})

for (const recipient of Object.keys(recipients) as Recipient[]) {
  it('aplica uma vez o destino ' + recipient + ' e libera só quem ajudou', () => {
    const id = recipients[recipient].contact
    const ally = contactIds.find(i=>i!==id)!
    const start = applyCampaign(trusted(ally),{type:'network',action:{kind:'trust',contact:id,stance:'share'}})
    const a = applyCampaign(start,assign(ally))
    const b = applyCampaign(a,stamp)
    const c = applyCampaign(b,compare(envelopes(a.seed,ally).slot))
    const d = applyCampaign(c,settle(recipient))
    expect(ending(d.pact)).toEqual(recipients[recipient])
    expect(fieldAlly(d.pact)).toBeUndefined()
    expect(chanceFor(d.relations!,id)).toBe(chanceFor(start.relations!,id)+5)
    expect(d.relations!.factions[factions[recipient].rival]).toBe((start.relations!.factions[factions[recipient].rival]??0)-6)
    expect(applyCampaign(d,settle('veu'))).toBe(d)
    expect(applyCampaign(d,assign(id))).toBe(d)
    expect(decodeCampaign(encodeCampaign(d))).toEqual(d)
    expect(earnedBunker(d)).toBe(false)
    expect(d.wallet).toBe(start.wallet)
    expect(applyCampaign(d,{type:'network',action:{kind:'recruit',contact:id}})).toBe(d)
    const team = applyCampaign(d,{type:'network',action:{kind:'recruit',contact:ally}})
    expect(team.relations?.recruits).toEqual([ally])
  })
}

it('exclui serviço duplo nos dois sentidos e respeita os limites da reputação', () => {
  const state = applyCampaign(trusted('otto'),{type:'fixed-settle',species:'fantasma'})
  const team = applyCampaign(state,{type:'network',action:{kind:'recruit',contact:'otto'}})
  const action = {type:'network',action:{kind:'deploy',contact:'otto',minute:startMinute}} as const
  const work = applyCampaign(team,action)
  expect(work.relations?.active?.hunter).toBe('otto')
  expect(applyCampaign(work,assign('otto'))).toBe(work)
  const pact = applyCampaign(team,{...assign('otto'),position:contacts.mara.point})
  expect(fieldAlly(pact.pact)).toBe('otto')
  expect(applyCampaign(pact,action)).toBe(pact)
  expect(validPact(pact.pact,work.relations)).toBe(false)
  const r = pactReward({...emptyRelations,regions:{raven:94},factions:{guardioes:99,culto:-99}},'guardioes')
  expect(r.regions.raven).toBe(100)
  expect(r.factions).toEqual({guardioes:100,culto:-100})
})
