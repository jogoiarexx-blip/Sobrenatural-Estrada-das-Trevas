import { databaseFor } from './profile'
import type { SpeciesId } from '../investigation/case-file'
import { negatives } from '../hunts/field-camera'

// One small print per fixed hunt plus the current contract. Never overwrite a campaign envelope.
function slot(seed:number,species:SpeciesId,contract?:string) {
  return {key:databaseFor('sobrenatural-chapa-'+(contract?'contrato':species)),id:seed+'/'+(contract??species)}
}

export function keepPhoto(image:HTMLCanvasElement,seed:number,species:SpeciesId,contract?:string) {
  try {
    const {key,id}=slot(seed,species,contract)
    const copy=document.createElement('canvas')
    copy.width=360
    copy.height=216
    copy.getContext('2d')!.drawImage(image,0,0,360,216)
    const src=copy.toDataURL('image/jpeg',.76)
    if(src.length>85000 || !src.startsWith('data:image/jpeg;base64,')) return false
    localStorage.setItem(key,JSON.stringify({id,src}))
    return true
  } catch { return false }
}

export function showPhoto(parent:HTMLElement,seed:number,species:SpeciesId,contract?:string) {
  try {
    const {key,id}=slot(seed,species,contract)
    const raw=localStorage.getItem(key)
    if(!raw || raw.length>86000) return
    const data=JSON.parse(raw)
    if(data?.id!==id || typeof data.src!=='string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(data.src)) return
    const figure=document.createElement('figure')
    figure.className='field-print'
    const photo=new Image()
    photo.alt=negatives[species].detail
    photo.loading='lazy'
    photo.src=data.src
    const caption=document.createElement('figcaption')
    caption.textContent=negatives[species].answers[negatives[species].correct]
    figure.append(photo,caption)
    parent.prepend(figure)
  } catch { /* Optional album. The original written trace remains available. */ }
}
