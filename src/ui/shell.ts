import { navigation } from '../road/controller'
import { roadPlayer } from '../road/player'
import { activeProfile, listProfiles, newProfile, selectProfile } from '../save/profile'
import { createDispatch } from './dispatch'
import { createInterfaceSound } from './interface-sound'
import { preferences, savePreferences } from './preferences'

const element = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!

export function createShell(quality: HTMLSelectElement, signal: AbortSignal, begin: () => Promise<void>, direct: boolean) {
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
  let transitioning=false
  let resumeTravel=false
  let archive:Awaited<ReturnType<typeof import('../road/archive').archive>>|undefined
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

  async function launch(immediate=false,restore=false) {
    if (playing || transitioning) return
    transitioning=true
    resumeTravel=restore
    rememberEntry(true)
    launcher.inert=true
    if(!immediate) launcher.classList.add('depart')
    game.inert=true
    game.hidden=false
    playing=true
    const transition=immediate?Promise.resolve():movie.leave()
    if(started) onModeChange?.()
    const ready=started?Promise.resolve():begin()
    // Observe both promises immediately so a fast asset failure cannot become
    // an unhandled rejection during the departure animation.
    try {
      await Promise.all([transition, ready])
      started=true
    } catch {
      started=false
      playing=false
    } finally {
      movie.stop()
      launcher.hidden=true
      transitioning=false
      game.inert=false
      onModeChange?.()
      if (started) focusGame()
      else document.querySelector<HTMLButtonElement>('#scene-recovery button')?.focus()
    }
  }

  async function changeProfile(restore:boolean){
    transitioning=true
    launcher.inert=true
    launcher.classList.add('depart')
    await movie.leave()
    movie.stop()
    rememberEntry(true)
    if(restore) history.replaceState({resumeTravel:true},'',location.href)
    location.reload()
  }

  function choose(id: string) {
    if (started && id === activeProfile()) {
      launch()
      return
    }
    if (!selectProfile(id)) return
    if (started) void changeProfile(true)
    else void launch(false,true)
  }

  function show(dialog: HTMLDialogElement) {
    if (!dialog.open) dialog.showModal()
  }

  const bind = (id: string, action: () => void) => element(id).addEventListener('click', action, listeners)

  fresh.addEventListener('click', () => {
    if (transitioning || playing) return
    newProfile()
    if (started) void changeProfile(false)
    else void launch()
  }, listeners)
  continueButton.addEventListener('click', () => void launch(false,true), listeners)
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
  function showTitle() {
    playing = false
    rememberEntry(false)
    game.hidden = true
    pause.close()
    launcher.classList.remove('depart')
    launcher.inert=false
    launcher.hidden = false
    void refreshTitle()
    onModeChange?.()
    update()
    if (started) continueButton.focus()
    else fresh.focus()
  }
  bind('pause-title-menu', showTitle)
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
  const setRange = (input: HTMLInputElement, kind: 'volume' | 'sensitivity' | 'aimSpeed') => {
    input.setAttribute('aria-valuetext', input.value + '%')
    input.nextElementSibling!.textContent = `${input.value}%`
    input.addEventListener('input', () => {
      preferences[kind] = Number(input.value)
      if (kind === 'volume') document.dispatchEvent(new Event('volume-change'))
      input.setAttribute('aria-valuetext', input.value + '%')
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
  const aimSpeed = element<HTMLInputElement>('settings-aim-speed')
  aimSpeed.value = String(preferences.aimSpeed)
  setRange(aimSpeed, 'aimSpeed')
  for (const [id, key] of [['settings-clear-sight', 'clearSight'], ['settings-captions', 'largeCaptions']] as const) {
    const input = element<HTMLInputElement>(id)
    input.checked = preferences[key]
    input.addEventListener('change', () => { preferences[key] = input.checked; savePreferences() }, listeners)
  }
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
  const movie=roadPlayer(signal,createInterfaceSound(signal))
  createDispatch(signal)
  navigation(launcher,signal)
  const book=element<HTMLDialogElement>('road-book')
  const pages=element('book-pages')
  const fps=element<HTMLSelectElement>('menu-fps')
  const fixed=element<HTMLInputElement>('static-road')
  fps.value=String(preferences.menuFps)
  fixed.checked=preferences.staticRoad
  const redraw=()=>{
    preferences.menuFps=Number(fps.value)
    preferences.staticRoad=fixed.checked
    savePreferences()
    movie.restart()
  }
  for(const option of [fps,fixed,reduced,settingsQuality]) option.addEventListener('change',redraw,listeners)
  book.querySelector('button')!.addEventListener('click',()=>book.close(),listeners)
  function readBook(beasts:boolean){
    element('book-title').textContent=beasts?'Bestiário':'Diário do caçador'
    if(archive) archive.book(beasts)
    else pages.textContent='Lendo os registros…'
    show(book)
  }
  bind('title-journal',()=>readBook(false))
  bind('title-beasts',()=>readBook(true))
  bind('title-extras',()=>{
    element('book-title').textContent='Extras'
    pages.replaceChildren()
    for(const [text,run] of [
      ['Guia de campo',()=>show(guide)],
      ['Próxima faixa da Rota 17',()=>element('road-skip').click()],
      ['Área de treino',()=>location.assign('?modo=treino')],
      ['Cena técnica',()=>location.assign('?modo=cp00')],
    ] as const){
      const button=document.createElement('button')
      button.textContent=text
      button.onclick=()=>{book.close();run()}
      pages.append(button)
    }
    show(book)
  })
  let generation=0
  async function refreshTitle(){
    const ticket=++generation
    update()
    archive=undefined
    try {
      const data=await (await import('../road/archive')).archive()
      if(playing || ticket!==generation || signal.aborted) return
      archive=data
      data.show()
      if(book.open && element('book-title').textContent!=='Extras') data.book(element('book-title').textContent==='Bestiário')
      continueButton.disabled=!started && !data.exists
      load.disabled=continueButton.disabled && !listProfiles().length
      if(!continueButton.disabled && document.activeElement===fresh) continueButton.focus()
    } catch {
      element('last-run').textContent='Não foi possível consultar o salvamento local.'
      continueButton.disabled=load.disabled=false
    }
    if(!playing && ticket===generation && !signal.aborted) void movie.open(archive?.chapter??1)
  }
  if(direct) {
    const resume=history.state?.resumeTravel===true
    if(resume) history.replaceState(null,'',location.href)
    void launch(true,resume)
  } else {
    fresh.focus({preventScroll:true})
    void refreshTitle()
  }
  return {
    retry() { if (!started) void launch(true,resumeTravel) },
    showTitle,
    get resumeTravel(){return resumeTravel},
    togglePause() { if(transitioning) return; if (pause.open) pause.close(); else if (playing) show(pause) },
    canPlay() { return playing && !transitioning && !pause.open && !settings.open },
    get visible() { return playing },
    get paused() { return pause.open },
    onPauseChange(callback: () => void, sceneSignal = signal) {
      onModeChange = callback
      const observer = new MutationObserver(callback)
      observer.observe(pause, { attributes: true, attributeFilter: ['open'] })
      sceneSignal.addEventListener('abort', () => {
        observer.disconnect()
        if (onModeChange === callback) onModeChange = undefined
      }, { once: true })
    },
  }
}
