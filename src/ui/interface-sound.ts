import { preferences } from './preferences'

export function createInterfaceSound(signal: AbortSignal) {
  let audio: AudioContext | undefined
  function play() {
    if (!preferences.volume || typeof AudioContext !== 'function') return
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume().catch(() => undefined)
    const now = audio.currentTime
    const note = audio.createOscillator()
    const gain = audio.createGain()
    note.type = 'sine'
    note.frequency.setValueAtTime(250, now)
    note.frequency.exponentialRampToValueAtTime(150, now + 0.05)
    gain.gain.setValueAtTime(0.09 * preferences.volume / 100, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
    note.connect(gain).connect(audio.destination)
    note.start(now)
    note.stop(now + 0.09)
    note.onended = () => { note.disconnect(); gain.disconnect() }
  }
  document.addEventListener('click', event => {
    if (event.isTrusted && event.target instanceof Element && event.target.closest('button, summary, #launcher a')) play()
  }, { signal })
  signal.addEventListener('abort', () => { if (audio) void audio.close().catch(() => undefined) }, { once: true })
}
