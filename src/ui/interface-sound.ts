import { createRadio } from '../audio/radio'
import { effects, layers } from '../audio/effects'
import type { Cue } from '../audio/effects'
import { preferences } from './preferences'

export function createInterfaceSound(signal: AbortSignal) {
  const options = { signal }
  let audio: AudioContext | undefined
  let master: GainNode
  let noise: AudioBuffer
  const radio = createRadio(signal)
  let engine: OscillatorNode | undefined
  let rumble: GainNode
  let ambient: GainNode | undefined
  let rain: AudioBufferSourceNode | undefined
  let air:AudioBufferSourceNode|undefined
  let wind:GainNode|undefined
  let exterior:BiquadFilterNode|undefined
  let gear=0
  let voices = 0
  let timer = 0
  let alternate = false
  const last = new Map<Cue,number>()
  const suspended = () => document.hidden || document.querySelector('#pause-dialog[open], #settings-dialog[open]') !== null
  function unlock() {
    if (!preferences.volume || typeof AudioContext !== 'function' || signal.aborted) return
    try {
      if (!audio) {
        const ctx = new AudioContext()
        master = ctx.createGain()
        master.gain.value = preferences.volume / 100
        master.connect(ctx.destination)
        noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
        const data = noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        audio = ctx
      }
      if (audio.state === 'suspended') void audio.resume().catch(() => undefined)
    } catch { /* Audio is optional on restricted browsers. */ }
  }
  document.addEventListener('pointerdown', unlock, { ...options, capture:true })
  document.addEventListener('keydown', unlock, { ...options, capture:true })
  function play(name: Cue, pan=0, volume=1, rate=1) {
    if (!preferences.volume || document.hidden || !Object.hasOwn(effects,name)) return
    const ctx = audio
    if (!ctx || ctx.state === 'closed') return
    const now = ctx.currentTime
    const parts = layers(name)
    if (voices + parts.length > 20 || now - (last.get(name) ?? -1) < .055) return
    last.set(name,now)
    const output = ctx.createStereoPanner()
    output.pan.value = Math.max(-1,Math.min(1,pan))
    output.connect(master)
    let remaining = parts.length
    for (const [wave,from,to,duration,level,delay=0,attack=.006] of parts) {
      const time = now + delay
      const env = ctx.createGain()
      env.gain.setValueAtTime(.0001,time)
      env.gain.linearRampToValueAtTime(Math.max(.0001,level*volume),time+attack)
      env.gain.exponentialRampToValueAtTime(.0001,time+duration)
      env.connect(output)
      let source: AudioScheduledSourceNode
      let filter: BiquadFilterNode | undefined
      if (wave === 'grain') {
        const grain = ctx.createBufferSource()
        grain.buffer = noise
        filter = ctx.createBiquadFilter()
        filter.type = 'bandpass'
        filter.frequency.setValueAtTime(from*rate,time)
        filter.frequency.exponentialRampToValueAtTime(to*rate,time+duration)
        grain.connect(filter).connect(env)
        source = grain
      } else {
        const note = ctx.createOscillator()
        note.type = wave
        note.frequency.setValueAtTime(from*rate,time)
        note.frequency.exponentialRampToValueAtTime(to*rate,time+duration*.72)
        note.connect(env)
        source = note
      }
      voices++
      source.onended = () => {
        voices--
        source.disconnect()
        filter?.disconnect()
        env.disconnect()
        if (--remaining === 0) output.disconnect()
      }
      source.start(time)
      source.stop(time+duration+.01)
    }
  }

  function tune(rock:boolean) {
    if (rock && audio && preferences.volume && !suspended()) radio.resume(audio,master,noise)
    else radio.pause()
  }
  document.addEventListener('radio-change',e=>tune((e as CustomEvent<boolean>).detail),options)
  function silence() {
    radio.pause()
    air?.stop()
    air?.disconnect()
    wind?.disconnect()
    exterior?.disconnect()
    air=wind=exterior=undefined
    gear=0
    window.clearTimeout(timer)
    if (engine) { engine.stop(); engine.disconnect(); rumble.disconnect(); engine = undefined }
    if (rain) { rain.stop(); rain.disconnect(); ambient?.disconnect(); rain = ambient = undefined }
    if (audio) master.gain.setTargetAtTime(suspended() ? 0 : preferences.volume/100,audio.currentTime,.015)
  }
  // Two continuous beds, independent of frame rate. A watchdog stops a stalled scene.
  document.addEventListener('soundscape', e => {
    const ctx = audio
    if (!ctx || !preferences.volume || suspended()) return
    const {speed, weather, rock} = (e as CustomEvent<{speed?:number; weather?:string; rock?:boolean}>).detail
    tune(!!rock)
    if (speed !== undefined && !engine) {
      engine = ctx.createOscillator()
      const harmonics = new Float32Array([0,.74,.28,.12,.19,.06,.033])
      engine.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(harmonics.length),harmonics))
      rumble = ctx.createGain()
      rumble.gain.value = .001
      engine.connect(rumble).connect(master)
      engine.start()
    }
    if (engine) {
      if (speed === undefined) { engine.stop(); engine.disconnect(); rumble.disconnect(); engine = undefined }
      else {
        engine.frequency.setTargetAtTime(39+Math.abs(speed)*4.1,ctx.currentTime,.075)
        rumble.gain.setTargetAtTime(.065+Math.abs(speed)*.003,ctx.currentTime,.08)
      }
    }
    const wet = weather === 'storm' || weather === 'rain'
    if (wet && !rain) {
      rain = ctx.createBufferSource()
      rain.buffer = noise
      rain.loop = true
      ambient = ctx.createGain()
      ambient.gain.value = 0
      rain.connect(ambient).connect(master)
      rain.start()
    }
    if (ambient) ambient.gain.setTargetAtTime(!wet ? 0 : weather === 'storm' ? .038 : .019,ctx.currentTime,.24)
    if (rain && !wet && ambient && ambient.gain.value < .0001) {
      rain.stop(); rain.disconnect(); ambient.disconnect(); rain = ambient = undefined
    }
    window.clearTimeout(timer)
    if (rain || engine || radio.active) timer = window.setTimeout(silence,750)
  }, options)
  document.addEventListener('sound-effect', e => {
    const {name,pan,volume,rate} = (e as CustomEvent).detail
    play(name,pan,volume,rate)
  }, options)
  document.addEventListener('field-cue', e => play((e as CustomEvent).detail), options)
  document.addEventListener('footstep', e => {
    const {surface,quiet} = (e as CustomEvent).detail
    alternate = !alternate
    play(surface,alternate ? -.09 : .09,quiet ? .21 : .68,alternate ? .96 : 1.04)
  },options)
  document.addEventListener('click', event => {
    if (!event.isTrusted || !(event.target instanceof Element)) return
    if (event.target.closest('#driving-interactions,.bell-keys,#vehicle-action,#investigate-action,#team-menu button')) return
    if (event.target.closest('button,summary,#launcher a')) play('click')
  },options)
  const mute = () => { silence(); if (audio && document.hidden) void audio.suspend().catch(()=>undefined) }
  document.addEventListener('visibilitychange',()=>{ mute(); if (audio && !document.hidden) unlock() },options)
  document.addEventListener('volume-change',silence,options)
  window.addEventListener('blur',silence,options)
  const observer = new MutationObserver(mute)
  for (const dialog of document.querySelectorAll('#pause-dialog,#settings-dialog,#launcher')) {
    observer.observe(dialog,{attributes:true,attributeFilter:['hidden','open']})
  }
  signal.addEventListener('abort', () => {
    observer.disconnect()
    silence()
    if (audio) void audio.close().catch(() => undefined)
  }, { once: true })

  return {
    start:unlock,stop:silence,
    mix(speed:number,wet:number,inside:boolean){
      const ctx=audio
      if(!ctx || suspended() || !preferences.volume || ctx.state!=='running') return
      const next=speed>19?4:speed>14?3:2
      if(gear && next!==gear) play('switch',0,.48)
      gear=next
      document.dispatchEvent(new CustomEvent('soundscape',{detail:{
        speed:speed*2.5/gear,weather:wet>.6?'storm':wet>.09?'rain':'clear',rock:true,
      }}))
      if(!air){
        air=ctx.createBufferSource()
        air.buffer=noise
        air.loop=true
        wind=ctx.createGain()
        wind.gain.value=0
        exterior=ctx.createBiquadFilter()
        exterior.type='lowpass'
        air.connect(exterior).connect(wind).connect(master)
        air.start()
      }
      exterior!.frequency.setTargetAtTime(inside?450:950+speed*67,ctx.currentTime,.14)
      wind!.gain.setTargetAtTime((inside ? .008:.024)*speed/17,ctx.currentTime,.18)
      if(ambient) ambient.gain.setTargetAtTime(wet*(inside ? .012:.046),ctx.currentTime,.2)
      if(engine) rumble.gain.setTargetAtTime((inside ? .135:.082)*speed/17,ctx.currentTime,.13)
      radio.level(inside ? .68:.48)
    },
  }
}
