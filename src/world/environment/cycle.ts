export const minutesPerDay = 1440
export const startMinute = 17 * 60 + 20
export const timeScale = 1.2
export const maximumMinute = 100_000_000

export type Period = 'dawn' | 'day' | 'dusk' | 'night'
export type Weather = 'clear' | 'fog' | 'rain' | 'storm'
export type ClimateZone = 'woodland' | 'farms' | 'falls'

export const periodLabels: Record<Period, string> = {
  dawn: 'Amanhecer', day: 'Dia', dusk: 'Entardecer', night: 'Noite',
}
export const weatherLabels: Record<Weather, string> = {
  clear: 'Céu limpo', fog: 'Neblina', rain: 'Chuva', storm: 'Tempestade',
}

const conditions = {
  clear: { mist: 0, rain: 0, wet: 0 },
  fog: { mist: 0.95, rain: 0, wet: 0.12 },
  rain: { mist: 0.32, rain: 0.7, wet: 0.64 },
  storm: { mist: 0.7, rain: 1, wet: 1 },
} as const

export function climateZone(z: number): ClimateZone {
  return z > -705 ? 'woodland' : z > -1140 ? 'farms' : 'falls'
}

export function dailyMinute(minute: number): number {
  return minute % minutesPerDay
}

export function periodAt(minute: number): Period {
  const time = dailyMinute(minute)
  return time < 330 || time >= 1200 ? 'night' : time < 420 ? 'dawn' : time < 1080 ? 'day' : 'dusk'
}

export function nextVisitTime(minute: number, target: 'morning' | 'evening'): number {
  const hour = target === 'morning' ? 390 : 1170
  const offset = (hour - dailyMinute(Math.floor(minute)) + minutesPerDay) % minutesPerDay
  return Math.min(maximumMinute, Math.floor(minute) + (offset || minutesPerDay))
}

// Uma amostra por janela regional. O stream de contratos usa outro domínio de seeds.
export function weatherAt(seed: number, minute: number, zone: ClimateZone): Weather {
  if (minute < 1080) return 'clear'
  const window = Math.floor(minute / 180)
  const bias = zone === 'woodland' ? 1337 : zone === 'farms' ? 9389 : 19913
  let key = seed ^ Math.imul(window + bias, 0x9e3779b1)
  key = Math.imul(key ^ (key >>> 16), 0x21f0aaad)
  key = Math.imul(key ^ (key >>> 15), 0x735a2d97)
  const roll = ((key ^ (key >>> 15)) >>> 0) / 0x1_0000_0000
  const fog = zone === 'farms' ? 0.31 : 0.17
  if (roll < fog) return 'fog'
  if (roll < fog + 0.28) return 'rain'
  return roll > 0.88 ? 'storm' : 'clear'
}

export class EnvironmentCycle {
  minute = startMinute
  elapsed = 0
  mist = 0
  wetness = 0
  precipitation = 0
  weather: Weather = 'clear'
  private window = -1
  private seed = NaN
  private zone?: ClimateZone

  get period() { return periodAt(this.minute) }
  get visibility() {
    const darkness = this.period === 'night' ? 0.15 : this.period === 'dusk' || this.period === 'dawn' ? 0.07 : 0
    return Math.max(0.55, 1 - this.mist * 0.34 - darkness)
  }
  get grip() { return 1 - this.wetness * 0.22 }

  step(dt: number, seed: number, z: number, saved = startMinute): void {
    this.elapsed += dt
    this.minute = Math.min(maximumMinute, Math.max(this.minute, saved) + timeScale * dt)
    this.updateWeather(seed, z)
    const target = conditions[this.weather]
    const mix = Math.min(1, dt * 0.68)
    this.mist += (target.mist - this.mist) * mix
    this.wetness += (target.wet - this.wetness) * mix
    this.precipitation += (target.rain - this.precipitation) * mix
  }

  private updateWeather(seed: number, z: number) {
    const zone = climateZone(z)
    const window = Math.floor(this.minute / 180)
    if (window === this.window && zone === this.zone && seed === this.seed) return
    this.seed = seed
    this.zone = zone
    this.window = window
    this.weather = weatherAt(seed, this.minute, zone)
  }
}

export function formatClock(minute: number): string {
  const time = Math.floor(dailyMinute(minute))
  return `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(time % 60).padStart(2, '0')}`
}
