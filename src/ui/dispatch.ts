import { cue } from '../audio/effects'
import { preferences } from './preferences'

export function transmit(speaker:string, text:string, sound=true) {
  if (sound) cue('voice')
  document.dispatchEvent(new CustomEvent('dispatch-line',{detail:{speaker,text}}))
}

export function createDispatch(signal:AbortSignal) {
  const banner = document.querySelector<HTMLElement>('#radio-line')!
  const label = banner.querySelector('strong')!
  const subtitle = banner.querySelector('span')!
  const status = document.querySelector<HTMLElement>('#voice-support')!
  const history = document.querySelector<HTMLOListElement>('#radio-log ol')!
  const empty = document.querySelector<HTMLElement>('#radio-log p')!
  const synth = window.speechSynthesis
  const local = () => synth?.getVoices().filter(v=>v.localService && /^pt(?:-|_|$)/i.test(v.lang)) ?? []
  let timer = 0
  let speaking = false
  function stop() {
    if (speaking) synth.cancel()
    speaking = false
  }
  function update() {
    status.textContent = local().length ? 'Voz do dispositivo. As legendas permanecem ativas.'
      : 'Nenhuma voz local em português detectada. As falas aparecem em texto.'
  }
  update()
  synth?.addEventListener('voiceschanged',update,{signal})
  document.addEventListener('volume-change',stop,{signal})
  document.addEventListener('visibilitychange',stop,{signal})
  window.addEventListener('blur',stop,{signal})
  const paused = new MutationObserver(()=>{
    if (document.querySelector('#pause-dialog[open],#settings-dialog[open],#launcher:not([hidden])')) stop()
  })
  for (const panel of document.querySelectorAll('#pause-dialog,#settings-dialog,#launcher')) {
    paused.observe(panel,{attributes:true,attributeFilter:['open','hidden']})
  }
  document.addEventListener('dispatch-line', e => {
    const {speaker,text} = (e as CustomEvent<{speaker:string;text:string}>).detail
    // Keep dialogue received behind menus available without polling the HUD.
    const entry = document.createElement('li')
    const name = document.createElement('strong')
    name.textContent = speaker
    entry.append(name, document.createTextNode(text))
    history.prepend(entry)
    if (history.childElementCount > 12) history.lastElementChild!.remove()
    empty.hidden = true
    window.clearTimeout(timer)
    banner.hidden = !!document.querySelector('dialog[open]')
    label.textContent = speaker
    subtitle.textContent = text
    timer = window.setTimeout(()=>{ banner.hidden=true },Math.min(9000,3200+text.length*33) * (preferences.largeCaptions ? 2 : 1))
    stop()
    if (!preferences.voices || !preferences.volume || document.hidden) return
    const choices = local()
    const index = speaker.startsWith('Sam') ? 1 : speaker.startsWith('Bob') ? 2 : 0
    const voice = choices[index] ?? choices[0]
    if (!voice || !window.SpeechSynthesisUtterance) return
    const line = new SpeechSynthesisUtterance(text)
    line.voice = voice
    line.lang = voice.lang
    line.pitch = speaker === 'Bob' ? .8 : speaker === 'Sam' ? 1.08 : .95
    line.volume = preferences.volume/100
    line.rate = .98
    speaking = true
    synth.speak(line)
  },{signal})
  signal.addEventListener('abort',()=>{ paused.disconnect(); stop(); window.clearTimeout(timer); banner.hidden=true },{once:true})
}
