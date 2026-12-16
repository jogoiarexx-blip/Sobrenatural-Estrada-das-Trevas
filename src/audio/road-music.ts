// Original eight-bar blues-rock phrase. Schedule ahead on the audio clock,
// independent of the simulation frame rate and without a streaming service.
const roots = [40,40,45,40,47,45,40,47]
const riffs = [
  [12,15,17,19,22,19,17,15], [12,12,15,17,19,17,15,10],
  [19,17,15,12,10,12,15,17], [12,15,17,18,19,22,19,12],
]
export function playRoadMusic(ctx:AudioContext, master:GainNode, noise:AudioBuffer) {
  const bus = ctx.createGain()
  bus.gain.value = .42
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 2900
  bus.connect(filter).connect(master)
  const guitar = ctx.createPeriodicWave(new Float32Array(9),
    new Float32Array([0,1,.18,.33,.09,.14,.07,.06,.05]))
  let cursor = 0
  let time = ctx.currentTime+.03
  const tick = 60/108/2
  function sound(t:number, hz:number, duration:number, level:number, kind:'guitar'|'bass'|'kick'|'hat'|'snare') {
    const env = ctx.createGain()
    env.connect(bus)
    env.gain.setValueAtTime(.0001,t)
    env.gain.linearRampToValueAtTime(level,t+.005)
    env.gain.exponentialRampToValueAtTime(.0001,t+duration)
    let voice:AudioScheduledSourceNode
    if (kind==='hat' || kind==='snare') {
      const sample = ctx.createBufferSource()
      sample.buffer = noise
      const band = ctx.createBiquadFilter()
      band.type = 'highpass'
      band.frequency.value = hz
      sample.connect(band).connect(env)
      voice = sample
    } else {
      const osc = ctx.createOscillator()
      if (kind==='guitar') osc.setPeriodicWave(guitar)
      else osc.type = kind==='kick'?'sine':'triangle'
      osc.frequency.setValueAtTime(hz,t)
      if (kind==='kick') osc.frequency.exponentialRampToValueAtTime(45,t+.115)
      osc.connect(env)
      voice = osc
    }
    voice.start(t)
    voice.stop(t+duration)
  }
  function fill() {
    if (time<ctx.currentTime) time=ctx.currentTime+.02
    while (time<ctx.currentTime+.48) {
      const beat = cursor%8
      const bar = Math.floor(cursor/8)%8
      const root = 440*2**((roots[bar]!-69)/12)
      const riff = riffs[bar%4]![beat]!
      sound(time,5200,.07,.05,'hat')
      if (beat===0 || beat===4 || beat===5) sound(time,143,.22,.22,'kick')
      if (beat%4===2) sound(time,850,.19,.13,'snare')
      if (beat%2===0) {
        sound(time,root*(beat===6?1.5:1),.46,.19,'bass')
        sound(time,root*3,.24,.042,'guitar')
      }
      if (beat!==3 || bar%2) sound(time,root*2**(riff/12),beat===2?.49:.29,.102,'guitar')
      cursor++
      time+=tick
    }
  }
  fill()
  const id = window.setInterval(fill,120)
  return () => {
    window.clearInterval(id)
    bus.gain.setTargetAtTime(0,ctx.currentTime,.012)
    window.setTimeout(()=>{bus.disconnect();filter.disconnect()},100)
  }
}
