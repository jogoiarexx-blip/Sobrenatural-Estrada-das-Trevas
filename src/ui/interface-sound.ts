import { preferences } from './preferences'

export function createInterfaceSound(signal: AbortSignal) {
  let audio: AudioContext | undefined
  let voices = 0
  function play(start = 250, end = 150, duration = .09, wave: OscillatorType = 'sine') {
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
    gain.gain.setValueAtTime(0.09 * preferences.volume / 100, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
    note.connect(gain).connect(audio.destination)
    note.start(now)
    note.stop(now + duration)
    voices++
    note.onended = () => { voices--; note.disconnect(); gain.disconnect() }
  }
  document.addEventListener('field-cue', event => {
    const cue = (event as CustomEvent<string>).detail
    if (cue === 'switch') play(780, 145, .04, 'triangle')
    if (cue === 'door') play(158, 54, .34, 'triangle')
    if (cue === 'record') play(480, 860, .18)
    if (cue === 'emf') play(1120, 670, .24, 'triangle')
  }, { signal })
  document.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('#place-action, #investigate-action, #room-light')) return
    if (event.isTrusted && event.target instanceof Element && event.target.closest('button, summary, #launcher a')) play()
  }, { signal })
  signal.addEventListener('abort', () => { if (audio) void audio.close().catch(() => undefined) }, { once: true })
}
