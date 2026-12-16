import { describe, expect, it } from 'vitest'
import { applyCampaign, decodeCampaign, encodeCampaign, newCampaign } from '../../src/missions/campaign'
import { receivers, signalAnswer, storyCrew } from '../../src/missions/crews'
import type { SignalAction } from '../../src/missions/crews'
import { effects, layers } from '../../src/audio/effects'
import type { Cue } from '../../src/audio/effects'

const { east, west } = receivers
const record: SignalAction = { type:'signal', stage:0, actor:'sam', crew:'partners', members:{ jim:east, sam:east } }
const decode: SignalAction = { type:'signal', stage:1, actor:'bob', crew:'bob', members:{ bob:west }, answer:signalAnswer }
const resolve: SignalAction = { type:'signal', stage:2, actor:'jim', crew:'trio', members:{ jim:west, sam:west, bob:west } }

describe('Sinal de retorno', () => {
  it('reserva os capítulos 3 e 5 para Bob e reúne os três no final', () => {
    expect([1,2,3,4,5,6,7].map(storyCrew)).toEqual(['partners','partners','bob','partners','bob','partners','trio'])
  })
  it('confere etapa, presença física, autoria, isolamento e sequência antes de gravar', () => {
    const base = newCampaign(1050)
    for (const attempt of [decode,resolve,{...record,members:{sam:east}},{...record,members:{jim:west,sam:east}},
      {...record,members:{sam:east,jim:east,bob:west}}]) expect(applyCampaign(base,attempt)).toBe(base)
    const first = applyCampaign(base,record)
    expect(first.signalStage).toBe(1)
    expect(applyCampaign(first,{...decode,actor:'jim'})).toBe(first)
    expect(applyCampaign(first,{...decode,answer:'Médio · Agudo · Grave'})).toBe(first)
    const second = applyCampaign(first,decode)
    expect(second.signalStage).toBe(2)
    expect(applyCampaign(second,{...resolve,members:{jim:west,bob:west}})).toBe(second)
    const ending = applyCampaign({...second,season:{step:5,clues:1}},resolve)
    expect(ending.signalStage).toBe(3)
    expect(ending.season?.clues).toBe(3)
    expect(applyCampaign(ending,resolve)).toBe(ending)
  })
  it('preserva saves antigos e valida o selo do progresso a cada etapa', () => {
    let state = newCampaign(1050)
    expect(decodeCampaign(encodeCampaign(state))).toEqual(state)
    for (const step of [record,decode,resolve]) {
      state = applyCampaign(state,step)
      const save = encodeCampaign(state)
      expect(decodeCampaign(save)).toEqual(state)
      expect(decodeCampaign({...save,signalStage:step.stage})).toBeUndefined()
      expect(decodeCampaign({...save,signalHash:'inválido'})).toBeUndefined()
    }
  })
})
it('cada ação usa uma assinatura distinta e envelopes de áudio válidos',()=>{
  const names = Object.keys(effects) as Cue[]
  expect(new Set(names.map(key=>JSON.stringify(layers(key)))).size).toBe(names.length)
  for (const key of names) for (const [,from,to,duration,level,offset=0,attack=.006] of layers(key)) {
    expect(Math.min(from,to,level,duration-attack)).toBeGreaterThan(0)
    expect(level).toBeLessThanOrEqual(1)
    expect(offset).toBeGreaterThanOrEqual(0)
    expect(duration).toBeLessThan(2)
  }
  expect(effects.tuning.slice(1).map(layer=>layer[1])).toEqual([effects.Agudo[0][1],effects.Grave[0][1],effects.Médio[0][1]])
})
