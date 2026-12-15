import { stoppedSpeed } from '../vehicles/training-car'

// Sweep a long pointer over a shallow arc. Only the tip shows through the slot.
const sweep = 56
const top = 120
export const dialAngle = (kmh: number) => Math.min(Math.abs(kmh), top) * sweep / top - sweep / 2
export const dialSpeed = (speed: number) => Math.round(Math.abs(speed) * 3.6)
export const driveGear = (speed: number) => Math.abs(speed) <= stoppedSpeed ? 'P' : speed < 0 ? 'R' : 'D'

export function createSpeedometer() {
  const tickGroup = document.querySelector<SVGGElement>('#speed-ticks')!
  const needle = document.querySelector<SVGGElement>('#speed-needle')!
  const speed = document.querySelector<HTMLElement>('#vehicle-speed')!
  const gear = document.querySelector<HTMLElement>('#gear')!
  const ns = 'http://www.w3.org/2000/svg'
  tickGroup.replaceChildren()
  for (let value = 0; value <= top; value += 2) {
    const angle = dialAngle(value)
    const major = value % 10 === 0
    const group = document.createElementNS(ns, 'g')
    group.setAttribute('transform', 'rotate(' + angle + ' 210 405)')
    const tick = document.createElementNS(ns, 'path')
    tick.setAttribute('d', major ? 'M210 39v16' : 'M210 40v7')
    tick.setAttribute('stroke-width', major ? '2.6' : '1.4')
    tick.setAttribute('stroke', major ? '#ffefc2' : '#81bda9')
    group.append(tick)
    if (major) {
      const label = document.createElementNS(ns, 'text')
      label.setAttribute('x', '210')
      label.setAttribute('y', '32')
      label.setAttribute('transform', 'rotate(' + -angle + ' 210 25)')
      label.textContent = String(value)
      group.append(label)
    }
    tickGroup.append(group)
  }
  let last = NaN
  return (velocity: number) => {
    if (velocity === last) return
    last = velocity
    const kmh = dialSpeed(velocity)
    const current = driveGear(velocity)
    const readout = kmh + ' km/h'
    if (speed.textContent !== readout) speed.textContent = readout
    if (gear.dataset.gear !== current) {
      gear.textContent = current
      gear.dataset.gear = current
      gear.setAttribute('aria-label', current === 'R' ? 'Ré' : current === 'P' ? 'Parado' : 'À frente')
    }
    needle.style.transform = 'rotate(' + dialAngle(velocity * 3.6).toFixed(2) + 'deg)'
  }
}
