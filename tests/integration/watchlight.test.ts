import { expect,it } from 'vitest'
import manifest from '../../public/assets/world/blackwood/region.json'
import { catalog } from '../fixtures/manifests'
import { parseManifests } from '../../src/data/manifests'
import { createRegionalLayout } from '../../src/world/region/layout'
import { isGroundFree } from '../../src/world/training-ground'
import { roadNodes } from '../../src/world/region/roads'
import { roadEvents } from '../../src/world/environment/road-events'
import { applyCampaign, newCampaign, encodeCampaign, decodeCampaign } from '../../src/missions/campaign'
import type { Campaign } from '../../src/missions/campaign'
import { desk,locker,mailbag,mast,reference,watchDestination } from '../../src/missions/watchlight'
import type { WatchAction } from '../../src/missions/watchlight'

function reload(state:Campaign) {
  const saved=decodeCampaign(JSON.parse(JSON.stringify(encodeCampaign(state))))
  expect(saved).toEqual(state)
  return saved!
}
const lens:WatchAction={type:'watch',step:'start',actor:'jim',position:mast,room:undefined}
const collect:WatchAction={...lens,step:'lens',position:locker,room:'bunker'}
const mount:WatchAction={...lens,step:'built'}
const unlock=(state:Campaign)=>applyCampaign(applyCampaign(state,{type:'fixed-settle',species:'fantasma'}),
  {type:'property',action:{kind:'unlock',site:'bunker'}})

it('conserva a lente antes do primeiro caso e exige o bunker e o armário para pegar a bobina',()=>{
  const start=reload(newCampaign(1050))
  expect(applyCampaign(start,{...lens,room:'bunker'})).toBe(start)
  const held=reload(applyCampaign(start,lens))
  expect(held.watch).toBe('lens')
  expect(applyCampaign(held,collect)).toBe(held)
  const base=unlock(held)
  for(const edit of [{room:'posto'},{position:desk},{position:{x:NaN,z:0}},{room:undefined}]) {
    expect(applyCampaign(base,{...collect,...edit})).toBe(base)
  }
  expect(applyCampaign(base,collect).watch).toBe('coil')
})
it.each([1050,1051])('salva cada etapa, respeita a calibração e premia apenas uma vez • %i',seed=>{
  const base=unlock(newCampaign(seed))
  const parts=reload(applyCampaign(applyCampaign(base,lens),collect))
  const settings=reference(seed)
  const make:WatchAction={...collect,actor:'bob',step:'coil',position:desk,settings}
  for (const edit of [undefined,{...settings,pulses:0},{...settings,height:settings.height+1}]) {
    expect(applyCampaign(parts,{...make,settings:edit})).toBe(parts)
  }
  expect(applyCampaign(parts,mount)).toBe(parts)
  expect(watchDestination(parts.watch)).toBe('bunker')
  const built=reload(applyCampaign(parts,make))
  expect(built.watch).toBe('built')
  expect(built.progression.hunters.bob.xp).toBe(base.progression.hunters.bob.xp+24)
  expect(applyCampaign(built,make)).toBe(built)
  const lit=reload(applyCampaign(built,mount))
  expect(lit.watch).toBe('lit')
  expect(watchDestination(lit.watch)).toBe('watch')
  const read:WatchAction={...lens,step:'lit',position:mailbag(seed),actor:'sam'}
  expect(applyCampaign(lit,{...read,position:mailbag(seed+1)})).toBe(lit)
  const done=reload(applyCampaign(lit,read))
  expect(done.watch).toBe('delivered')
  expect(done.progression.hunters.sam.xp).toBe(base.progression.hunters.sam.xp+16)
  expect(watchDestination(done.watch)).toBeUndefined()
  expect(applyCampaign(done,read)).toBe(done)
  expect(applyCampaign(done,lens)).toBe(done)
  expect(done.wallet).toBe(base.wallet)
  expect(done.economy).toEqual(base.economy)
  expect(done.estate).toEqual(base.estate)
})
it('rejeita etapas adulteradas, sem hash ou sem a propriedade',()=>{
  const held=applyCampaign(newCampaign(8),lens)
  const save=encodeCampaign(held)
  for (const change of [{watch:'fake'},{watch:undefined},{watchHash:undefined},{watch:'lit'}]) {
    expect(decodeCampaign({...save,...change})).toBeUndefined()
  }
  expect(decodeCampaign(encodeCampaign({...held,watch:'delivered'}))).toBeUndefined()
  expect(decodeCampaign({...encodeCampaign(unlock(held)),watchHash:123})).toBeUndefined()
})
it('mantém o poste sólido e os dois caminhos livres e marca as reservas corretas',()=>{
  const {sectors}=parseManifests(catalog,manifest)
  const {ground}=createRegionalLayout(sectors)
  expect(isGroundFree(mast,.36,ground)).toBe(false)
  for(const seed of [0,1]) {
    const end=mailbag(seed)
    for(let i=2;i<=24;i++){
      const t=i/24
      expect(isGroundFree({x:mast.x+(end.x-mast.x)*t,z:mast.z+(end.z-mast.z)*t},.36,ground)).toBe(true)
    }
  }
  expect(roadNodes.overlook.z).toBe(roadEvents.cache.position.z)
  expect(roadNodes.ascent.z).toBe(roadEvents.beacon.position.z)
})
