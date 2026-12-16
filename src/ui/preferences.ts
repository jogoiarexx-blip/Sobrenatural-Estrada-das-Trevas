import type { Quality } from '../performance/budgets'

const key = 'sobrenatural-preferencias'
const defaults = { quality: 'low' as Quality, volume: 45, voices: false, sensitivity: 100, invert: false, invertY: false, reduced: false }
function load() {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '{}')
    return {
      quality: value.quality === 'medium' || value.quality === 'high' || value.quality === 'ultra' ? value.quality as Quality : defaults.quality,
      voices: value.voices === true,
      volume: typeof value.volume === 'number' && value.volume >= 0 && value.volume <= 100 ? value.volume : defaults.volume,
      sensitivity: typeof value.sensitivity === 'number' && value.sensitivity >= 50 && value.sensitivity <= 175 ? value.sensitivity : defaults.sensitivity,
      invert: value.invert === true, invertY: value.invertY === true, reduced: value.reduced === true,
    }
  } catch { return { ...defaults } }
}

export const preferences = load()
export const cameraSensitivity = (vertical = false) => (preferences.sensitivity / 100) * ((vertical ? preferences.invertY : preferences.invert) ? -1 : 1)
export function savePreferences() {
  try { localStorage.setItem(key, JSON.stringify(preferences)) } catch { /* Preferências válidas na sessão atual. */ }
  document.documentElement.classList.toggle('reduce-interface-motion', preferences.reduced)
}
