import type { Quality } from '../performance/budgets'

const key = 'sobrenatural-preferencias'
const defaults = { quality: 'low' as Quality, staticRoad:false, menuFps:30, volume: 45, voices: false, sensitivity: 100, aimSpeed: 100, clearSight: false, largeCaptions: false, invert: false, invertY: false, reduced: false }
function load() {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '{}')
    return {
      staticRoad:value.staticRoad===true,menuFps:value.menuFps===60 || value.menuFps===24?value.menuFps:30,
      quality: value.quality === 'medium' || value.quality === 'high' || value.quality === 'ultra' ? value.quality as Quality : defaults.quality,
      voices: value.voices === true,
      volume: typeof value.volume === 'number' && value.volume >= 0 && value.volume <= 100 ? value.volume : defaults.volume,
      clearSight: value.clearSight === true,
      largeCaptions: value.largeCaptions === true,
      aimSpeed: typeof value.aimSpeed === 'number' && value.aimSpeed >= 25 && value.aimSpeed <= 125 ? value.aimSpeed : defaults.aimSpeed,
      sensitivity: typeof value.sensitivity === 'number' && value.sensitivity >= 50 && value.sensitivity <= 175 ? value.sensitivity : defaults.sensitivity,
      invert: value.invert === true, invertY: value.invertY === true, reduced: value.reduced === true,
    }
  } catch { return { ...defaults } }
}

export const preferences = load()
export const cameraSensitivity = (vertical = false) => (preferences.sensitivity / 100) * ((vertical ? preferences.invertY : preferences.invert) ? -1 : 1)
export function savePreferences() {
  try { localStorage.setItem(key, JSON.stringify(preferences)) } catch { /* Preferências válidas na sessão atual. */ }
  document.documentElement.classList.toggle('clear-sight', preferences.clearSight)
  document.documentElement.classList.toggle('large-captions', preferences.largeCaptions)
  document.documentElement.classList.toggle('reduce-interface-motion', preferences.reduced)
}
