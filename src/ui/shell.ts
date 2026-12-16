import { activeProfile, listProfiles, newProfile, selectProfile } from '../save/profile'
import { createDispatch } from './dispatch'
import { createInterfaceSound } from './interface-sound'
import { preferences, savePreferences } from './preferences'

const element = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!

export function createShell(quality: HTMLSelectElement, signal: AbortSignal, begin: () => void, direct: boolean) {
  const launcher = element('launcher')
  const game = element('game-interface')
  const pause = element<HTMLDialogElement>('pause-dialog')
  const settings = element<HTMLDialogElement>('settings-dialog')
  const guide = element<HTMLDialogElement>('field-guide')
  const credits = element<HTMLDialogElement>('credits-dialog')
  const restore = element<HTMLDialogElement>('load-dialog')
  const list = element<HTMLSelectElement>('profile-list')
  const fresh = element<HTMLButtonElement>('new-game')
  const continueButton = element<HTMLButtonElement>('continue-game')
  const load = element<HTMLButtonElement>('load-game')
  const settingsQuality = element<HTMLSelectElement>('settings-quality')
  const volume = element<HTMLInputElement>('settings-volume')
  const sensitivity = element<HTMLInputElement>('settings-sensitivity')
  const invertY = element<HTMLInputElement>('settings-invert-y')
  const invert = element<HTMLInputElement>('settings-invert')
  const reduced = element<HTMLInputElement>('settings-motion')
  const fullscreenStatus = element('fullscreen-status')
  let playing = false
  let started = false
  let onModeChange: (() => void) | undefined
  const listeners = { signal }
  const focusGame = () => document.querySelector<HTMLElement>('#viewport canvas')?.focus({ preventScroll: true })
  const update = () => {
    continueButton.disabled = !started
    load.disabled = !started && listProfiles().length === 0
  }

  function rememberEntry(value: boolean) {
    const url = new URL(location.href)
    if (value) url.searchParams.set('jogar', '1')
    else url.searchParams.delete('jogar')
    history.replaceState(null, '', url)
  }

  function launch() {
    if (playing) return
    playing = true
    rememberEntry(true)
    launcher.hidden = true
    game.hidden = false
    if (started) { onModeChange?.(); focusGame() }
    else {
      started = true
      begin()
    }
  }

  function choose(id: string) {
    if (started && id === activeProfile()) {
      launch()
      return
    }
    if (!selectProfile(id)) return
    if (started) { rememberEntry(true); location.reload() }
    else launch()
  }

  function show(dialog: HTMLDialogElement) {
    if (!dialog.open) dialog.showModal()
  }

  const bind = (id: string, action: () => void) => element(id).addEventListener('click', action, listeners)

  fresh.addEventListener('click', () => {
    newProfile()
    if (started) { rememberEntry(true); location.reload() }
    else launch()
  }, listeners)
  continueButton.addEventListener('click', launch, listeners)
  const dates = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
  load.addEventListener('click', () => {
    list.replaceChildren(new Option('Campanha original (Blackwood)', ''))
    for (const profile of listProfiles()) list.add(new Option(`Campanha · ${dates.format(profile.created)}`, profile.id))
    list.value = activeProfile()
    show(restore)
  }, listeners)
  bind('load-confirm', () => { restore.close(); choose(list.value) })
  bind('launcher-guide', () => show(guide))
  bind('launcher-settings', () => show(settings))
  bind('pause-settings', () => show(settings))
  bind('launcher-credits', () => show(credits))
  bind('pause-resume', () => pause.close())
  bind('pause-title-menu', () => {
    playing = false
    rememberEntry(false)
    game.hidden = true
    pause.close()
    launcher.hidden = false
    onModeChange?.()
    update()
    continueButton.focus()
  })
  pause.addEventListener('close', () => { if (playing) focusGame() }, listeners)
  for (const dialog of [settings, credits, restore, guide]) dialog.querySelector<HTMLButtonElement>('[data-close]')!.addEventListener('click', () => dialog.close(), listeners)

  quality.value = preferences.quality
  settingsQuality.value = preferences.quality
  volume.value = String(preferences.volume)
  sensitivity.value = String(preferences.sensitivity)
  invertY.checked = preferences.invertY
  invert.checked = preferences.invert
  reduced.checked = preferences.reduced
  savePreferences()
  quality.addEventListener('change', () => {
    preferences.quality = quality.value === 'medium' || quality.value === 'high' || quality.value === 'ultra' ? quality.value : 'low'
    settingsQuality.value = preferences.quality
    savePreferences()
  }, listeners)
  settingsQuality.addEventListener('change', () => {
    quality.value = settingsQuality.value
    quality.dispatchEvent(new Event('change'))
  }, listeners)
  const setRange = (input: HTMLInputElement, kind: 'volume' | 'sensitivity') => {
    input.nextElementSibling!.textContent = `${input.value}%`
    input.addEventListener('input', () => {
      preferences[kind] = Number(input.value)
      if (kind === 'volume') document.dispatchEvent(new Event('volume-change'))
      input.nextElementSibling!.textContent = `${input.value}%`
      savePreferences()
    }, listeners)
  }
  const voices = element<HTMLInputElement>('settings-voices')
  voices.checked = preferences.voices
  voices.addEventListener('change', () => {
    preferences.voices = voices.checked
    savePreferences()
    document.dispatchEvent(new Event('volume-change'))
  }, listeners)
  setRange(volume, 'volume')
  setRange(sensitivity, 'sensitivity')
  invertY.addEventListener('change', () => { preferences.invertY = invertY.checked; savePreferences() }, listeners)
  invert.addEventListener('change', () => { preferences.invert = invert.checked; savePreferences() }, listeners)
  reduced.addEventListener('change', () => { preferences.reduced = reduced.checked; savePreferences() }, listeners)
  bind('settings-fullscreen', () => {
    const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()
    if (change) void change.catch(() => { fullscreenStatus.textContent = 'Tela cheia indisponível neste navegador.' })
    else fullscreenStatus.textContent = 'Tela cheia indisponível neste navegador.'
  })
  document.addEventListener('fullscreenchange', () => {
    element('settings-fullscreen').textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Ativar tela cheia'
  }, listeners)
  createInterfaceSound(signal)
  createDispatch(signal)
  update()
  void globalThis.indexedDB?.databases?.().then(databases => {
    if (signal.aborted || started) return
    const existing = databases.some(db => db.name === 'sobrenatural-campanha' || db.name === `sobrenatural-campanha:${activeProfile()}`)
    continueButton.disabled = !existing && listProfiles().length === 0
    load.disabled = continueButton.disabled
  }).catch(() => { if (!signal.aborted) continueButton.disabled = false })
  if (direct) launch()
  else fresh.focus({ preventScroll: true })
  return {
    togglePause() { if (pause.open) pause.close(); else if (playing) show(pause) },
    canPlay() { return playing && !pause.open && !settings.open },
    get visible() { return playing },
    get paused() { return pause.open },
    onPauseChange(callback: () => void) {
      onModeChange = callback
      const observer = new MutationObserver(callback)
      observer.observe(pause, { attributes: true, attributeFilter: ['open'] })
      signal.addEventListener('abort', () => observer.disconnect(), { once: true })
    },
  }
}
