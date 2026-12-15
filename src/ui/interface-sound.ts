import { preferences } from './preferences'

export function createInterfaceSound(signal: AbortSignal) {
  let audio: AudioContext | undefined
  let voices = 0
  function play(start = 250, end = 150, duration = .09, wave: OscillatorType = 'sine', level = .09) {
    if (voices >= 4) return
    if (!preferences.volume || typeof AudioContext !== 'function') return
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume().catch(() => undefined)
    const now = audio.currentTime
    const note = audio.createOscillator()
    const gain = audio.createGain()
    note.type = wave
    note.frequency.setValueAtTime(start, now)
    note.frequency.exponentialRampToValueAtTime(end, now + duration * .65)
    gain.gain.setValueAtTime(level * preferences.volume / 100, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
    note.connect(gain).connect(audio.destination)
    note.start(now)
    note.stop(now + duration)
    voices++
    note.onended = () => { voices--; note.disconnect(); gain.disconnect() }
  }
  let alternate = false
  document.addEventListener('footstep', event => {
    const { surface, quiet } = (event as CustomEvent<{ surface: string; quiet: boolean }>).detail
    alternate = !alternate
    const pitch = surface === 'floor' ? 174 : surface === 'road' ? 125 : 83
    play(pitch + (alternate ? 9 : 0), 42, surface === 'floor' ? .14 : .085, 'triangle', quiet ? .011 : .041)
  }, { signal })
  document.addEventListener('engine-speed', event => {
    const speed = (event as CustomEvent<number>).detail
    const pitch = 43 + Math.min(96, speed * 3.3)
    play(pitch, pitch * .96, .26, 'triangle', .029)
  }, { signal })
  document.addEventListener('field-cue', event => {
    const cue = (event as CustomEvent<string>).detail
    if (cue === 'Grave' || cue === 'Médio' || cue === 'Agudo') {
      const hz = cue === 'Grave' ? 294 : cue === 'Médio' ? 370 : 554
      play(hz, hz, .66, 'sine', .13)
    }
    if (cue === 'shutter') {
      play(1250, 110, .064, 'triangle', .19)
      play(430, 64, .12, 'square', .036)
    }
    if (cue === 'rail') play(167, 51, .14, 'triangle', .18)
    if (cue === 'water') {
      play(620, 1280, .15, 'sine', .035)
      play(440, 990, .32, 'sine', .024)
    }
    if (cue === 'switch') play(780, 145, .04, 'triangle')
    if (cue === 'door') play(158, 54, .34, 'triangle')
    if (cue === 'record') play(480, 860, .18)
    if (cue === 'emf') play(1120, 670, .24, 'triangle')
  }, { signal })
  document.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('.bell-keys, #place-action, #investigate-action, #room-light, #drawer-action, #tap-action')) return
    if (event.isTrusted && event.target instanceof Element && event.target.closest('button, summary, #launcher a')) play()
  }, { signal })
  signal.addEventListener('abort', () => { if (audio) void audio.close().catch(() => undefined) }, { once: true })
}
