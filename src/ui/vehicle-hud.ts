import { fuelCapacity } from '../economy/market'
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
  const speed = document.querySelector<HTMLElement>('#vehicle-speed')!
  const occupancy = document.querySelector<HTMLElement>('#vehicle-occupancy')!
  const nav = document.querySelector<HTMLElement>('#route-text')!
  const arrow = document.querySelector<HTMLElement>('#route-arrow')!
  const fuelBar = document.querySelector<HTMLMeterElement>('#drive-fuel')!
  const fuelLabel = document.querySelector<HTMLElement>('#drive-fuel-label')!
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
    update(car: TrainingCar, route: TrainingRoute, seat: SeatId | undefined, nearby: boolean, suspended: boolean, gps?: RegionalGps, fuel?: number) {
      interact.textContent = seat ? 'Sair do carro' : 'Entrar no carro'
      interact.disabled = suspended || (!seat && !nearby)
      interact.title = seat || nearby ? '' : 'Aproxime-se do carro para entrar'
      swap.hidden = !seat || seat === 'driver' || !!car.occupant('driver') || !car.stopped
      swap.disabled = suspended
      hud.hidden = !seat
      fuelLabel.hidden = fuel === undefined
      if (fuel !== undefined) {
        const percentage = Math.round(fuel / fuelCapacity * 100)
        fuelBar.value = percentage
        fuelBar.title = `${percentage}%`
      }
      if (!seat) return
      speed.textContent = `${Math.round(Math.abs(car.speed) * 3.6)} km/h${car.speed < -0.35 ? ' · Ré' : ''}`
      occupancy.textContent = seatOrder.flatMap(id => {
        const hunter = car.occupant(id)
        return hunter ? [`${seats[id].name} · ${hunters[hunter].name}`] : []
      }).join(' | ')
      const cue = gps?.destination ? gps.guidance(car.pose) : route.guidance(car.pose)
      arrow.hidden = !cue
      if (cue) {
        nav.textContent = `${cue.instruction} · ${cue.name} a ${cue.distance} m`
        arrow.style.transform = `rotate(${cue.relative}rad)`
      } else {
        nav.textContent = gps?.destination ? `Chegada a ${roadNodes[gps.destination].name}` : 'Percurso concluído'
      }
    },
  }
}
