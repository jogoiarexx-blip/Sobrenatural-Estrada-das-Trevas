import type { Page } from '@playwright/test'
import { bunker } from '../../src/world/region/places'
import { roadNodes } from '../../src/world/region/roads'
import { walkTo } from './walk'

// Restore a valid roadside save for tests focused on the interior. The watch
// case separately covers the full outward and return trip on the shoulder.
export async function nearBunker(page:Page,seed=1050,samHp=100) {
  await page.evaluate(({seed,z,samHp})=>{
    const members=['jim','sam','bob'].map((id,i)=>({id,x:-5-i*1.2,z,hp:id==='sam'?samHp:100,facing:0}))
    localStorage.setItem('sobrenatural-rota',JSON.stringify({seed,updated:Date.now(),seconds:10,
      position:{actor:'jim',yaw:0,members,crew:'partners',car:{x:-17,z:z-4.6,yaw:Math.PI/2}}}))
  },{seed,samHp,z:roadNodes.bunker.z+2})
  await page.addInitScript(()=>history.replaceState({resumeTravel:true},''))
}

export async function approachBunker(page:Page) {
  const door=bunker.doors[0]!.outside
  // The parked sedan occupies the north shoulder. Align at walking pace
  // on the south half of the 7.4 m road, allowing for delayed key release.
  await walkTo(page,'z',roadNodes.bunker.z + 1.5)
  // Use the midpoint on the dirt road so each timed leg has a bounded length.
  // The full round-trip watch test still walks all the way from Blackwood.
  if (Number(await page.locator('#metrics').getAttribute('data-x')) > -23)
    await walkTo(page,'x',-23,true)
  await walkTo(page,'z',roadNodes.bunker.z)
  await walkTo(page,'x',door.x+4,true)
  await walkTo(page,'x',door.x)
  await walkTo(page,'z',door.z)
}

Na primeira execução do PR, a caminhada noturna parou em (−14,51, −427,31) ao lado do carro em (−17, −428,60). O teste agora se alinha caminhando pela metade sul do ramal e volta ao centro após passar o carro. Mantém o ponto de partida, o carro, as colisões, o limite de tempo por trecho e as verificações da central.
