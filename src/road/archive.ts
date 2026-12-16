import { databaseFor } from '../save/profile'
import { readSummary } from '../save/road-snapshot'
import { decodeCampaign } from '../missions/campaign'
import { scenes } from '../missions/season'
import { crewName } from '../missions/crews'
import { decodeJournal } from '../investigation/journal'
import { bestiary, clues, speciesIds } from '../investigation/case-file'
import { cityAt, cityNames } from '../world/region/places'
import { generateContract } from '../missions/director'
import { traceRecord } from '../hunts/traces'
import { huntSites } from '../hunts/catalog'

// Read existing envelopes without initializing a profile, migrating it or rewriting the backup.
async function read<T>(name:string,table:string,keys:string[],decode:(raw:unknown)=>T|undefined) {
  if(!globalThis.indexedDB) return
  return new Promise<T|undefined>(resolve=>{
    const request=indexedDB.open(databaseFor(name))
    request.onupgradeneeded=()=>request.transaction!.abort()
    request.onerror=request.onblocked=()=>resolve(undefined)
    request.onsuccess=()=>{
      const db=request.result
      try {
        if(!db.objectStoreNames.contains(table)) return resolve(undefined)
        const tx=db.transaction(table,'readonly')
        const data=keys.map(key=>tx.objectStore(table).get(key))
        tx.oncomplete=()=>resolve(data.map(r=>decode(r.result)).find(v=>v!==undefined))
        tx.onabort=()=>resolve(undefined)
      } finally { db.close() }
    }
  })
}

export async function archive(){
  const [state,journal]=await Promise.all([
    read('sobrenatural-campanha','campanha',['principal','anterior','reserva-propriedade'],decodeCampaign),
    read('sobrenatural-estradas-das-trevas','investigation',['quarto-12','quarto-12-backup'],decodeJournal),
  ])
  const step=state?.season?.step??0
  const chapter=scenes[step]?.chapter??7
  const meta=state && readSummary(state.seed)
  const position=meta?.position
  const actor=position?.members.find(m=>m.id===position.actor)
  const z=actor?.seat?position?.car.z:actor?.z
  const city=z===undefined?undefined:cityAt(z)
  const card=document.getElementById('last-run')!
  const pages=document.getElementById('book-pages')!
  function add(parent:HTMLElement,tag:string,value:string) {
    const element=document.createElement(tag)
    element.textContent=value
    parent.append(element)
    return element
  }
  function show(){
    card.replaceChildren()
    if(!state) {
      add(card,'small','PRIMEIRA VIAGEM')
      add(card,'strong','Blackwood')
      add(card,'div','Comece uma nova campanha.')
      return
    }
    add(card,'small','TEMPORADA 01   /   EPISÓDIO '+String(chapter).padStart(2,'0'))
    add(card,'strong',scenes[step]?.title??'Temporada concluída')
    if(position) add(card,'div',(position.crew==='trio'?'Jim, Sam e Bob':crewName[position.crew])+' · '+(city?cityNames[city]:'Rodovia 17'))
    const meter=document.createElement('meter')
    meter.max=scenes.length
    meter.value=step
    meter.setAttribute('aria-label','Progresso da temporada')
    card.append(meter)
    const time=meta?' · '+Math.floor(meta.seconds/3600)+'h '+Math.floor(meta.seconds%3600/60)+'min':''
    add(card,'div',Math.round(step/scenes.length*100)+'% da história'+time)
    add(card,'div',meta?new Date(meta.updated).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'Registro anterior sem data e tempo de jogo')
  }
  function book(beasts:boolean) {
    pages.replaceChildren()
    function article(title:string,body:string){
      const block=add(pages,'article','')
      add(block,'h3',title)
      add(block,'p',body)
    }
    if(beasts){
      for(const id of speciesIds){
        if(!state?.fixedEvidence[id] && !state?.fixedPaid.includes(id) && journal?.confirmed!==id) continue
        const entry=bestiary[id]
        article(entry.name,entry.signs+' '+entry.response)
      }
      if(!pages.childElementCount) article('Nenhum registro confirmado','Investigue um vestígio em uma caçada ou confirme uma hipótese no diário para conhecer a espécie.')
    } else {
      if(!state) article('Diário em branco','Comece a campanha para registrar pistas e acompanhar seus casos.')
      else {
        const current=scenes[step]
        article(current?.title??'Fim da temporada',current?.goal??'Todos os episódios foram concluídos.')
        if(state.phase==='accepted'){
          const {site}=generateContract(state.seed,state.index)
          article(site.title,site.location)
        }
        for(const site of huntSites) if(state.fixedEvidence[site.species]){
          article(site.title,traceRecord(site,state.fixedEvidence[site.species]!).map(item=>item.label+' — '+item.text).join(' '))
        }
      }
      for(const clue of clues) if(journal?.collected.includes(clue.id)) article(clue.name,clue.text)
    }
  }
  return {show,book,chapter,exists:!!state}
}
