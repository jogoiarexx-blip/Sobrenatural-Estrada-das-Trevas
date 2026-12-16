import { hunters, hunterIds } from '../characters/exploration'
import type { Exploration, HunterId } from '../characters/exploration'
import { hunterPortrait } from './hunter-portrait'
import { cityNames, cityAt } from '../world/region/places'
import { crewName, storyCrew } from '../missions/crews'
import type { Crew } from '../missions/crews'
import type { TrainingCar } from '../vehicles/training-car'

export function createCrewPicker(party:Exploration, car:TrainingCar, signal:AbortSignal, world:{
  select(id:HunterId):void
  canSelect(id:HunterId):boolean
  crew():Crew
  brief():{chapter:number;title:string} | undefined
  focus():void
  usable():boolean
}) {
  const dialog = document.querySelector<HTMLDialogElement>('#switch-dialog')!
  const menu = document.querySelector<HTMLDetailsElement>('#team-menu')!
  const cards = document.querySelector('#crew-cards')!
  const info = document.querySelector('#crew-brief')!
  function close() {
    dialog.close()
    world.focus()
  }
  function choose(id:HunterId) {
    close()
    world.select(id)
  }
  function open() {
    if (!world.usable()) return
    menu.open = false
    cards.replaceChildren()
    const scene = world.brief()
    const group = world.crew()
    for (const [index,id] of hunterIds.entries()) {
      const state = party.states[id]
      const place = cityAt(car.seatOf(id) ? car.pose.z : state.position.z)
      const card = document.createElement('button')
      card.type = 'button'
      card.dataset.id = id
      card.disabled = !world.canSelect(id)
      card.setAttribute('aria-pressed',String(id===party.activeId))
      card.setAttribute('aria-keyshortcuts', String(index+1))
      const name = document.createElement('strong')
      name.textContent = (index+1)+'  '+hunters[id].name
      const groupLabel = document.createElement('small')
      groupLabel.textContent = group === 'trio' ? 'Trio' : id==='bob'?'Solo':'Dupla'
      const health = document.createElement('span')
      health.textContent = (place ? cityNames[place] : 'Rodovia 17') + ' · ' + state.hp + ' PV'
      const role = document.createElement('span')
      role.textContent = id === 'sam' ? 'Localiza vestígios' : id === 'bob' ? 'Decifra transmissões' : 'Protege o parceiro'
      card.append(groupLabel,hunterPortrait(id),name,health,role)
      card.onclick = () => choose(id)
      cards.append(card)
    }
    const blocked = cards.querySelector('button:disabled')
    info.textContent = blocked ? 'Para mudar de grupo, desembarque, reúna os feridos e saia para uma área segura.'
      : scene ? 'Capítulo '+scene.chapter+' · '+scene.title+' — '+crewName[storyCrew(scene.chapter)] : 'Estrada livre · contratos e investigações'
    dialog.showModal()
  }
  document.querySelector('#switch-crew')!.addEventListener('click',open,{signal})
  dialog.querySelector('[data-return]')!.addEventListener('click',close,{signal})
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()},{signal})
  dialog.addEventListener('keydown',e=>{
    if (e.repeat) return
    if (e.code === 'KeyO') {e.preventDefault();close();return}
    const id = hunterIds[['Digit1','Digit2','Digit3'].indexOf(e.code)]
    if (id && world.canSelect(id)) {e.preventDefault();choose(id)}
  },{signal})
  signal.addEventListener('abort',()=>{dialog.close(); cards.replaceChildren()},{once:true})
  return open
}
