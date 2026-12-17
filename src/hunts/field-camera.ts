import type { SpeciesId } from '../investigation/case-file'
import { clearPath } from '../world/training-ground'
import type { GroundLayout, Point } from '../world/training-ground'
import { distanceToCar } from '../vehicles/car-footprint'
import type { CarPose } from '../vehicles/car-footprint'
import { distance } from './catalog'
import type { HuntSite } from './catalog'

export const negatives = {
  fantasma: {
    detail:'Cristais de gelo desenham duas bordas. A primeira derrete enquanto a segunda cresce.',
    answers:['A geada mudou de lugar','O chão esfriou por igual'], correct:0,
    hint:'Compare a espessura dos cristais nos dois lados da chapa.',
  },
  vampiro: {
    detail:'Dois furos no tecido. Ao fundo há duas trilhas de botas, uma maior que a outra.',
    answers:['Uma pessoa voltou pelo mesmo caminho','Duas pessoas deixaram o abrigo'], correct:1,
    hint:'As solas têm tamanhos diferentes e apontam para o mesmo lado.',
  },
  lobisomem: {
    detail:'O calcanhar dá lugar a uma almofada com quatro garras. As marcas continuam alinhadas.',
    answers:['O passo mudou sem desviar','O animal cruzou o caminho de alguém'], correct:0,
    hint:'Há uma única linha contínua de marcas.',
  },
  demonio: {
    detail:'A fenda é larga no centro. Pequenos fragmentos de pedra estão fora do círculo.',
    answers:['Alguém tentou entrar','Algo rompeu o selo por dentro'], correct:1,
    hint:'Observe para onde os fragmentos foram lançados.',
  },
  wendigo: {
    detail:'Três sulcos acima da altura de uma pessoa. A mesma marca reaparece do outro lado.',
    answers:['A criatura permaneceu na mesma árvore','A criatura contornou a clareira'], correct:1,
    hint:'As duas marcas ficam em troncos diferentes.',
  },
} as const satisfies Record<SpeciesId,{detail:string;answers:readonly [string,string];correct:number;hint:string}>

export function focalDistance(range:number){
  return Math.round(range*4)/4
}

// Only the visual, primary trace qualifies. Witnesses and audio still require a visit.
export function fieldTarget(site:HuntSite,mask:number,point:Point,ground:GroundLayout,car:CarPose) {
  const sign=site.signs?.[0]
  if(!sign || mask&1) return
  const range=distance(point,sign.at)
  if(range<1 || range>8 || !clearPath(point,sign.at,ground)) return
  if(distanceToCar(car,point)<=range){
    const steps=Math.ceil(range/.1)
    const sample={...point}
    for(let i=1;i<=steps;i++){
      sample.x=point.x+(sign.at.x-point.x)*i/steps
      sample.z=point.z+(sign.at.z-point.z)*i/steps
      if(distanceToCar(car,sample)<=.05) return
    }
  }
  return {sign,focus:focalDistance(range),site}
}

export type FieldTarget=NonNullable<ReturnType<typeof fieldTarget>>
