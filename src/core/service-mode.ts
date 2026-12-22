import { serviceBays } from '../world/region/highlands'
import { hunterIds } from '../characters/exploration'
import type { Exploration, HunterId } from '../characters/exploration'
import { applyMarket, conditionMax, fuelCapacity, fuelCost, fuelPercent, fuelQuote, onReserve, rangeMetres, goodIds, goods, servicePrices } from '../economy/market'
import type { Economy, MarketAction } from '../economy/market'
import type { TrainingCar } from '../vehicles/training-car'
import { stations, allLandmarks, cityAt, cityNames } from '../world/region/places'
import type { Landmark } from '../world/blackwood/layout'
import { dollars } from './campaign-mode'
import type { createCampaignMode } from './campaign-mode'

const posto = allLandmarks.find(place => place.id === 'posto')!
const ravenWorkshop = allLandmarks.find(place => place.id === 'oficina-raven')!
const railGarage = allLandmarks.find(place => place.id === 'garagem')!
const shops = [...stations.map(shop => shop.id), posto.id, 'bar', ravenWorkshop.id, 'mercado', railGarage.id]
const shelters = ['motel', 'bar', 'refugio-raven', 'pousada']
const placeName = (id: Room) => allLandmarks.find(place => place.id === id)?.name
const percent = (value: number, maximum: number) => value > 0 ? Math.max(1, Math.floor(100 * value / maximum)) : 0

type Room = Landmark['id'] | undefined
interface ServicesWorld {
  room(id: HunterId): Room
  minute(): number
  canOpen(): boolean
  wait(when: 'morning' | 'evening'): Promise<boolean>
  reset(): void
}

export function createServiceMode(
  campaign: ReturnType<typeof createCampaignMode>, car: TrainingCar, party: Exploration, world: ServicesWorld, signal: AbortSignal,
) {
  const dialog = document.querySelector<HTMLDialogElement>('#services-dialog')!
  const inventory = document.querySelector<HTMLButtonElement>('#inventory-open')!
  const local = document.querySelector<HTMLButtonElement>('#local-service')!
  const open = document.querySelector<HTMLButtonElement>('#services-open')!
  const title = document.querySelector<HTMLElement>('#services-title')!
  const close = document.querySelector<HTMLButtonElement>('#services-close')!
  const wallet = document.querySelector<HTMLElement>('#services-wallet')!
  const location = document.querySelector<HTMLElement>('#services-location')!
  const status = document.querySelector<HTMLElement>('#services-status')!
  const drive = document.querySelector<HTMLElement>('#vehicle-condition')!
  const shelf = document.querySelector<HTMLElement>('#services-goods')!
  const garage = document.querySelector<HTMLElement>('#services-garage')!
  const motel = document.querySelector<HTMLElement>('#services-motel')!
  const aid = document.querySelector<HTMLElement>('#services-aid')!
  let distance = 0
  let wear = 0
  let flushTimer = 0
  let writing: Promise<boolean> | undefined
  let applying = false
  let wasStopped = true
  let checkedIn = false

  type ServiceAction = MarketAction | { kind: 'overnight' }
  const nodes: Array<{ command: ServiceAction; node: HTMLButtonElement }> = []
  function button(command: ServiceAction, label: string) {
    const node = document.createElement('button')
    node.type = 'button'
    node.textContent = label
    node.addEventListener('click', () => void apply(command), { signal })
    nodes.push({ command, node })
    return node
  }

  const rows = goodIds.map(good => {
    const item = goods[good]
    const row = document.createElement('li')
    const title = document.createElement('strong')
    title.textContent = item.name
    const count = document.createElement('p')
    const effect = document.createElement('p')
    effect.textContent = item.effect
    const buy = button({ kind: 'buy', good }, `Comprar ${item.name}`)
    const sell = button({ kind: 'sell', good }, `Vender ${item.name}`)
    const use = button({ kind: 'use', good }, `Usar ${item.name}`)
    row.append(title, effect, count, buy, sell, use)
    return { good, row, count }
  })
  shelf.replaceChildren(...rows.map(row => row.row))
  const garageTitle = document.createElement('h3')
  garageTitle.textContent = 'Abastecimento e Oficina Pinheiro'
  const range = document.createElement('p')
  const tank = document.createElement('meter')
  tank.max = fuelCapacity
  tank.setAttribute('aria-label', 'Nível do tanque')
  const partial = button({ kind: 'topup' }, '')
  garage.replaceChildren(
    garageTitle, tank, range, partial,
    button({ kind: 'fuel' }, `Encher tanque · ${dollars(servicePrices.fuel)}`),
    button({ kind: 'repair' }, `Reparar carro · ${dollars(servicePrices.repair)}`),
  )
  const rest = button({ kind: 'rest' }, `Descansar no Motel · ${dollars(servicePrices.rest)}`)
  const waitButtons = (['morning', 'evening'] as const).map(when => {
    const node = document.createElement('button')
    node.type = 'button'
    node.textContent = when === 'morning' ? 'Aguardar até as 06h30' : 'Aguardar até as 19h30'
    node.addEventListener('click', () => void waitTime(when), { signal })
    return node
  })
  const night = button({ kind: 'overnight' }, `Passar a noite · ${dollars(servicePrices.rest)}`)
  const description = document.createElement('p')
  description.textContent = 'A diária recupera toda a vida dos hóspedes presentes e avança até 06h30. Descansar recupera vida na hora. Apenas aguardar é grátis.'
  motel.replaceChildren(description, night, rest, ...waitButtons)
  const shelter = document.createElement('button')
  shelter.type = 'button'
  shelter.textContent = 'Usar abrigo gratuito'
  shelter.addEventListener('click', () => void applyShelter(), { signal })
  const rescue = button({ kind: 'aid' }, 'Solicitar combustível de emergência')
  aid.replaceChildren(shelter, rescue)

  const pads = [...stations.map(shop => ({...shop, lot:{...shop.lot,minX:8}})), posto, ravenWorkshop, railGarage, ...serviceBays]
  const activeRoom = () => world.room(party.activeId)
  const pending = () => fuelCost(Math.floor(distance))
  const fuel = () => Math.max(0, campaign.state.economy.fuel - pending())
  const condition = () => Math.max(0, campaign.state.economy.condition - Math.floor(wear))
  const inCarReach = () => !activeRoom() && (car.seatOf(party.activeId) || car.withinReach(party.hunter.position))
  function servicePad() {
    if (!car.stopped) return
    const { x, z } = car.pose
    return pads.find(({ id, lot }) =>
      x >= lot.minX && x <= (id === 'posto' ? 6.5 : lot.maxX) && z >= lot.minZ && z <= lot.maxZ)
  }
  function atGarage() {
    const pad = servicePad()
    return pad && (activeRoom() === pad.id || inCarReach()) ? pad : undefined
  }
  function restParty() {
    const room = activeRoom()
    return room && shelters.includes(room) ? hunterIds.filter(id => world.room(id) === room) : []
  }
  function shelterParty() {
    if (activeRoom()) return restParty()
    return hunterIds.filter(id => !world.room(id) && !car.seatOf(id) &&
      Math.hypot(party.states[id].position.x, party.states[id].position.z - 8) <= 12)
  }
  function canShelter(ids: readonly HunterId[]) {
    return campaign.state.wallet < servicePrices.rest && ids.includes(party.activeId) &&
      ids.some(id => party.states[id].hp < 60)
  }

  function available(command: ServiceAction, economy: Economy) {
    const room = activeRoom()
    switch (command.kind) {
      case 'buy': case 'sell': if (!room || !shops.includes(room)) return false; break
      case 'use':
        if (command.good === 'tools' ? !car.stopped || !inCarReach() : party.hunter.hp <= 0 || party.hunter.hp >= 100) return false
        break
      case 'overnight': return !checkedIn && (room === 'motel' || room === 'pousada') && campaign.state.wallet >= servicePrices.rest
      case 'fuel': case 'topup': case 'repair': if (!atGarage()) return false; break
      case 'rest': if (!restParty().some(id => party.states[id].hp < 100)) return false; break
      case 'aid': if (!inCarReach() || !car.stopped) return false; break
      case 'road': return false
    }
    return applyMarket(economy, campaign.state.wallet, command) !== economy
  }

  function render() {
    const room = activeRoom()
    const city = cityAt(allLandmarks.find(place => place.id === room)?.bounds.minZ ?? (car.seatOf(party.activeId) ? car.pose.z : party.hunter.position.z))
    title.textContent = city ? `Serviços de ${cityNames[city]}` : 'Serviços na rodovia'
    const adjacent = !!inCarReach()
    const economy = { ...campaign.state.economy, fuel: fuel(), condition: condition() }
    wallet.textContent = `Carteira · ${dollars(campaign.state.wallet)}`
    const vehicle = `Combustível ${fuelPercent(economy.fuel)}% · Condição ${percent(economy.condition, conditionMax)}%`
    const inShop = !!room && shops.includes(room)
    const inShelter = !!room && shelters.includes(room)
    const garageSite = atGarage()
    const name = placeName(room)
    location.textContent = inShop ? `${room === 'posto' ? 'Loja do Posto Pinheiro' : name} · ${vehicle}`
      : inShelter ? `${name} · descanso da equipe presente`
        : garageSite ? `Pátio · ${garageSite.name} · ${vehicle}` : vehicle
    garageTitle.textContent = garageSite?.id === 'posto' ? 'Abastecimento e Oficina Pinheiro' : garageSite?.name ?? ''
    const quote = fuelQuote(economy.fuel)
    tank.value = economy.fuel
    range.textContent = `Autonomia de ${Math.floor(rangeMetres(economy.fuel))} m · Capacidade de ${rangeMetres(fuelCapacity)} m`
    partial.textContent = quote.amount ? `Adicionar +${Math.floor(rangeMetres(economy.fuel + quote.amount)) - Math.floor(rangeMetres(economy.fuel))} m · ${dollars(quote.cost)}` : 'Tanque cheio'
    garage.hidden = !garageSite
    night.hidden = description.hidden = room !== 'motel' && room !== 'pousada'
    motel.hidden = !inShelter
    rest.textContent = room === 'motel' ? `Descansar no Motel · ${dollars(servicePrices.rest)}`
      : `Descansar · ${dollars(servicePrices.rest)}`
    shelter.hidden = !canShelter(shelterParty())
    rescue.hidden = !adjacent || economy.fuel !== 0
    aid.hidden = rescue.hidden && shelter.hidden
    for (const { good, count } of rows) {
      const item = goods[good]
      count.textContent = inShop
        ? `Estoque ${economy.stock[good]} · Equipe ${economy.bag[good]} · Compra ${dollars(item.buy)} · Venda ${dollars(item.sell)}`
        : `Equipe ${economy.bag[good]}`
    }
    for (const { command, node } of nodes) {
      if (command.kind === 'buy' || command.kind === 'sell') node.hidden = !inShop
      node.disabled = applying || !campaign.ready || !available(command, economy)
    }
    close.disabled = applying
    shelter.disabled = applying
    for (const node of waitButtons) node.disabled = applying || !campaign.ready
  }

  async function waitTime(when: 'morning' | 'evening') {
    const room = activeRoom()
    if (!dialog.open || applying || !campaign.ready || !room || !shelters.includes(room)) return
    applying = true
    render()
    try {
      const changed = await flush() && !signal.aborted && await world.wait(when)
      if (!signal.aborted) status.textContent = changed ? 'Horário atualizado. A equipe pode retomar a viagem.' : 'Horário indisponível. Tente novamente.'
    } finally {
      applying = false
      if (!signal.aborted) render()
    }
  }

  async function apply(command: ServiceAction) {
    if (!dialog.open || applying || !campaign.ready) return
    applying = true
    status.textContent = 'Registrando…'
    render()
    try {
      if (!await flush() || signal.aborted) {
        status.textContent = 'Falha ao registrar a viagem. Tente novamente.'
        return
      }
      if (!available(command, campaign.state.economy)) {
        status.textContent = 'Serviço indisponível para o saldo, o estoque ou o estado atual.'
        return
      }
      const result = await campaign.execute(command.kind === 'overnight'
        ? { type: 'overnight', minute: world.minute() }
        : { type: 'market', action: command, actor: party.activeId })
      if (signal.aborted) return
      if (result !== 'applied') {
        status.textContent = result === 'ignored' ? 'O saldo ou serviço mudou. Confira os valores.' : 'Falha ao salvar. Tente novamente.'
        return
      }
      if (command.kind === 'overnight') checkedIn = true
      if (command.kind === 'rest' || command.kind === 'overnight') {
        for (const id of restParty()) party.states[id].hp = 100
      } else if (command.kind === 'use' && command.good !== 'tools') {
        const points = command.good === 'medkit' ? 45 : 15
        party.hunter.hp = Math.min(100, party.hunter.hp + points)
      }
      status.textContent = command.kind === 'overnight' ? '06h30 · Amanheceu. Hóspedes recuperados, 100 PV.'
        : command.kind === 'topup' || command.kind === 'fuel' ? `Abastecido · ${Math.floor(rangeMetres(fuel()))} m de autonomia.`
        : command.kind === 'aid' ? 'Combustível de emergência entregue. A viagem pode continuar.' : 'Operação concluída.'
    } finally {
      applying = false
      if (!signal.aborted) render()
    }
  }

  function applyShelter() {
    const ids = shelterParty()
    if (!dialog.open || applying || !campaign.ready || !canShelter(ids)) return
    for (const id of ids) party.states[id].hp = Math.max(party.states[id].hp, 60)
    status.textContent = 'Abrigo gratuito. A equipe presente recuperou até 60 PV.'
    render()
  }

  function flush(): Promise<boolean> {
    if (writing) return writing
    const travelled = Math.floor(distance)
    const damage = Math.floor(wear)
    const spent = fuelCost(travelled)
    if (!spent && !damage) return Promise.resolve(true)
    if (!campaign.ready || campaign.busy || signal.aborted) return Promise.resolve(false)
    writing = campaign.execute({ type: 'market', action: { kind: 'road', distance: travelled, wear: damage } }).then(result => {
      if (result !== 'failed') {
        // Carry sub-unit distance into the next transaction, even when a write is pending.
        distance = Math.max(0, distance - rangeMetres(spent) * 1000)
        wear = Math.max(0, wear - damage)
      }
      return result !== 'failed'
    }).finally(() => { writing = undefined })
    return writing
  }

  function show() {
    if (!world.canOpen() || dialog.open || !campaign.ready) return
    world.reset()
    status.textContent = ''
    checkedIn = false
    render()
    dialog.showModal()
  }
  function hide() {
    if (applying) return
    dialog.close()
    world.reset()
  }
  open.hidden = false
  inventory.hidden = false
  function openInventory() {
    show()
    if (dialog.open) document.querySelector<HTMLElement>('#inventory-heading')?.focus()
  }
  inventory.addEventListener('click', openInventory, { signal })
  local.addEventListener('click', show, { signal })
  open.addEventListener('click', show, { signal })
  close.addEventListener('click', hide, { signal })
  dialog.addEventListener('cancel', event => {
    event.preventDefault()
    hide()
  }, { signal })

  return {
    open: show,
    openInventory,
    flush,
    canWorkshop: () => activeRoom() === 'posto' && servicePad()?.id === 'posto',
    get fuel() { return fuel() },
    get condition() { return condition() },
    get speedFactor() { return Math.min(1, 0.55 + condition() / 15000) },
    track(metres: number, impact: number, elapsed: number) {
      if (metres || impact) {
        distance += metres * 1000
        wear += metres * 0.12 + Math.round(impact * 28)
      }
      flushTimer = car.stopped && !wasStopped ? 0 : Math.max(0, flushTimer - elapsed)
      wasStopped = car.stopped
      if (flushTimer <= 0 && (pending() || wear >= 1)) {
        flushTimer = car.stopped ? 0.4 : 4
        void flush()
      }
    },
    update(metrics: HTMLElement) {
      inventory.disabled = open.disabled = dialog.open ? false : !world.canOpen() || !campaign.ready
      const room = activeRoom()
      const service = room === 'motel' || room === 'pousada' ? 'Hospedagem'
        : atGarage() ? 'Abastecer e reparar' : room && shops.includes(room) ? 'Negociar' : ''
      local.hidden = !service || open.disabled || dialog.open
      if (service && local.textContent !== service) local.textContent = service
      drive.hidden = false
      const gauge = `Combustível ${fuelPercent(fuel())}% · Condição ${percent(condition(), conditionMax)}%${fuel() === 0 ? ' · Peça socorro em Serviços' : ''}`
      const readout = gauge + (fuel() > 0 ? ` · ${Math.floor(rangeMetres(fuel()))} m${onReserve(fuel()) ? ' · Reserva! M → Posto' : ''}` : '')
      if (drive.textContent !== readout) drive.textContent = readout
      const exact = String(fuel())
      if (metrics.dataset.fuel !== exact) metrics.dataset.fuel = exact
      const hull = String(condition())
      if (metrics.dataset.condition !== hull) metrics.dataset.condition = hull
    },
    dispose() {
      dialog.close()
      local.hidden = open.hidden = true
      drive.hidden = true
    },
  }
}
