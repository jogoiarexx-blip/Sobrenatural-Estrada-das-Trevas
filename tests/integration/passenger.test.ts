import { expect, it } from 'vitest'
import { applyCampaign, newCampaign, encodeCampaign, decodeCampaign } from '../../src/missions/campaign'
import { drop, waiting, goal, nextPassage } from '../../src/missions/passenger'
import type { PassageAction } from '../../src/missions/passenger'

const initial=newCampaign(1050)
const call:PassageAction={type:'passenger',driver:true,station:3,position:{x:5.2,z:8},step:'waiting',speed:0}
const board:PassageAction={...call,step:'aboard',position:waiting}
const end:PassageAction={...call,step:'home',position:drop}

it('a linha exige motorista, sintonia e parada e preserva os perfis sem carona',()=>{
  expect(decodeCampaign(encodeCampaign(initial))).toEqual(initial)
  for (const patch of [{driver:false},{speed:-1},{speed:1},{speed:NaN},{station:2 as const}]) {
    expect(applyCampaign(initial,{...call,...patch})).toBe(initial)
  }
  expect(applyCampaign(initial,board)).toBe(initial)
  const first=applyCampaign(initial,call)
  expect(applyCampaign(first,{...board,position:drop})).toBe(first)
  expect(applyCampaign(first,end)).toBe(first)
})
it('a escolha salva a carona, tem dois finais exclusivos e não repete recompensas',()=>{
  const first=applyCampaign(initial,call)
  const second=applyCampaign(first,board)
  expect(second.passenger).toBe('aboard')
  const saved=encodeCampaign(second)
  expect(decodeCampaign(saved)).toEqual(second)
  expect(decodeCampaign({...saved,passenger:'home'})).toBeUndefined()
  expect(decodeCampaign({...saved,passengerHash:undefined})).toBeUndefined()
  expect(nextPassage('aboard',2,drop)).toBeUndefined()
  expect(applyCampaign(second,{...end,position:waiting})).toBe(second)
  const air:PassageAction={...end,step:'air',station:1}
  expect(applyCampaign(second,{...air,station:3})).toBe(second)
  for (const finish of [air,end]) {
    const final=applyCampaign(second,finish)
    expect(final.passenger).toBe(finish.step)
    expect(decodeCampaign(encodeCampaign(final))).toEqual(final)
    expect(applyCampaign(final,end)).toBe(final)
    expect(applyCampaign(final,air)).toBe(final)
    expect(final.wallet).toBe(initial.wallet)
  }
  expect(goal('air')).not.toEqual(goal('home'))
})
