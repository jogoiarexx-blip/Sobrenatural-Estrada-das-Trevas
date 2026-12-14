import type { Quality } from '../../performance/budgets'
import { dailyMinute } from './cycle'

const nightRange = { low: 150, medium: 184, high: 220, ultra: 265 }
const smooth = (x: number) => x * x * (3 - 2 * x)

export function sightRange(minute: number, mist: number, quality: Quality) {
  const time = dailyMinute(minute)
  const night = smooth(Math.max(0, Math.min(1, (420 - time) / 90)) +
    Math.max(0, Math.min(1, (time - 1080) / 120)))
  const dayFar = 430 - mist * 272
  const far = dayFar + (nightRange[quality] - mist * 54 - dayFar) * night
  const near = (100 - mist * 76) * (1 - night) + (32 - mist * 14) * night
  return { near, far, night }
}

// Distance to the sector centre includes half a tile and a margin for overhanging props.
export function sectorDetail(distance: number, far: number, wasDistant: boolean, wasClose: boolean) {
  const cutoff = Math.min(242, 64 + far * 0.8)
  return {
    visible: distance <= far * 1.6 + 88,
    distant: distance > cutoff - (wasDistant ? 16 : 0),
    close: distance < (wasClose ? 125 : 111),
  }
}
