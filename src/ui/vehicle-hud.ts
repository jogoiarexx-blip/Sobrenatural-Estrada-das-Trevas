import { conditionMax, fuelPercent, onReserve, rangeMetres } from '../economy/market'
import { createSpeedometer } from './speedometer'
import { hunters } from '../characters/exploration'
import { seatOrder, seats } from '../vehicles/training-car'
import type { SeatId, TrainingCar } from '../vehicles/training-car'
import type { TrainingRoute } from '../vehicles/training-route'
import type { RegionalGps } from '../world/region/gps'
import { roadNodes } from '../world/region/roads'

export function createVehicleHud() {
  const hud = document.querySelector<HTMLElement>('#drive-hud')!
  const interact = document.querySelector<HTMLButtonElement>('#vehicle-action')!
  const swap = document.querySelector<HTMLButtonElement>('#driver-action')!
  const status = document.querySelector<HTMLElement>('#vehicle-status')!
  const speed = createSpeedometer()
  const percentage = document.querySelector<HTMLElement>('#fuel-pct')!
  const range = document.querySelector<HTMLElement>('#drive-range')!
  const metres = document.querySelector<HTMLElement>('#drive-metres')!
  const health = document.querySelector<HTMLElement>('#drive-health')!
  const warning = document.querySelector<HTMLElement>('#drive-warning')!
  const occupancy = document.querySelector<HTMLElement>('#vehicle-occupancy')!
  const nav = document.querySelector<HTMLElement>('#route-text')!
  const arrow = document.querySelector<HTMLElement>('#route-arrow')!
  const fuelBar = document.querySelector<HTMLMeterElement>('#drive-fuel')!
  const fuelLabel = document.querySelector<HTMLElement>('#drive-fuel-label')!
  const write = (node: HTMLElement, text: string) => {
    if (node.textContent !== text) node.textContent = text
  }
  interact.hidden = false

  return {
    interact,
    swap,
    message(text: string) {
      status.textContent = text
      status.hidden = false
    },
    clearMessage() {
      status.hidden = true
      status.textContent = ''
    },
    update(car: TrainingCar, route: TrainingRoute, seat: SeatId | undefined, nearby: boolean, suspended: boolean, gps?: RegionalGps, fuel?: number, condition?: number) {
      write(interact, seat ? 'Sair do carro' : 'Entrar no carro')
      interact.disabled = suspended || (!seat && !nearby)
      interact.title = seat || nearby ? '' : 'Aproxime-se do carro para entrar'
      swap.hidden = !seat || seat === 'driver' || !!car.occupant('driver') || !car.stopped
      swap.disabled = suspended
      if (hud.hidden === !!seat) hud.hidden = !seat
      if (!seat) return
      speed(car.speed)
      if (range.hidden !== (fuel === undefined)) range.hidden = fuel === undefined
      if (fuelLabel.hidden !== (fuel === undefined)) fuelLabel.hidden = fuel === undefined
      if (fuel !== undefined && condition !== undefined) {
        const level = fuelPercent(fuel)
        if (fuelBar.value !== level) fuelBar.value = level
        write(percentage, level + '%')
        write(metres, Math.floor(rangeMetres(fuel)) + ' m')
        write(health, 'Condição ' + (condition > 0 ? Math.max(1, Math.floor(condition * 100 / conditionMax)) : 0) + '%')
        const reserve = onReserve(fuel)
        if (hud.hasAttribute('data-reserve') !== reserve) hud.toggleAttribute('data-reserve', reserve)
        const alert = fuel === 0 ? 'Sem gasolina · L para pedir socorro' : reserve ? 'Reserva · M para localizar o posto' : ''
        if (warning.hidden === !!alert) warning.hidden = !alert
        write(warning, alert)
      }
      write(occupancy, seatOrder.flatMap(id => {
        const hunter = car.occupant(id)
        return hunter ? [`${seats[id].name} · ${hunters[hunter].name}`] : []
      }).join(' | '))
      const cue = gps?.destination ? gps.guidance(car.pose) : route.guidance(car.pose)
      arrow.hidden = !cue
      if (cue) {
        write(nav, `${cue.instruction} · ${cue.name} a ${cue.distance} m`)
        arrow.style.transform = `rotate(${cue.relative}rad)`
      } else {
        write(nav, gps?.destination ? `Chegada a ${roadNodes[gps.destination].name}` : 'Percurso concluído')
      }
    },
  }
}
