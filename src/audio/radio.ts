import { playRoadMusic } from './road-music'

declare const __RADIO_FILES__: string[]
const tracks = __RADIO_FILES__.map(file => {
  const [artist, ...title] = file.replace(/(?: \(Official [^)]*\))?\.[^.]+$/i,'').split(' - ')
  return {
    artist: artist === 'AC DC' ? 'AC/DC' : artist,
    title: title.join(' - ') || artist!,
    url: './Radio/' + encodeURIComponent(file),
  }
})

export function createRadio(signal:AbortSignal) {
  const panel = document.querySelector<HTMLElement>('#radio-player')!
  const media = panel.querySelector('audio')!
  const artist = panel.querySelector('small')!
  const title = panel.querySelector('strong')!
  let volume:GainNode|undefined
  let source:MediaElementAudioSourceNode | undefined
  let active = false
  let index = 0
  let request = 0
  let failures = 0
  let fallback:(() => void) | undefined
  let instrumental:(() => () => void) | undefined

  function display() {
    const track = tracks[index]
    const original = failures >= tracks.length || !track
    artist.textContent = original ? 'Rota 17 • Instrumental' : (index+1)+' / '+tracks.length+'  •  '+track.artist
    title.textContent = original ? 'Faróis na neblina' : track.title
    title.title = title.textContent
  }
  function pause() {
    if (!active) return
    active = false
    request++
    media.pause()
    fallback?.()
    fallback = undefined
    panel.dataset.state = 'paused'
  }
  function start() {
    display()
    if (!active) return
    const current = ++request
    const track = tracks[index]
    if (!track || failures >= tracks.length) {
      media.pause()
      panel.dataset.state = 'instrumental'
      fallback = instrumental?.()
      return
    }
    if (media.getAttribute('src') !== track.url || media.error) media.src = track.url
    panel.dataset.state = 'loading'
    void media.play().then(() => {
      if (request !== current) return
      panel.dataset.state = 'playing'
      failures = 0
    }, () => {
      if (request === current) advance(true)
    })
  }
  function advance(failed:boolean, direction=1) {
    request++
    media.pause()
    fallback?.()
    fallback = undefined
    failures = failed ? failures+1 : 0
    if (tracks.length) index = (index+direction+tracks.length)%tracks.length
    start()
  }
  media.addEventListener('ended',() => {
    if (active && media.ended) advance(false)
  },{signal})
  // A rejected play() handles loading errors. A stream can also fail mid-song.
  media.addEventListener('error',() => {
    if (active && media.error && panel.dataset.state==='playing') advance(true)
  },{signal})
  document.addEventListener('radio-skip',e=>advance(false,(e as CustomEvent<number>).detail),{signal})
  signal.addEventListener('abort',()=>{
    pause()
    media.removeAttribute('src')
    media.load()
    source?.disconnect()
  },{once:true})
  display()
  return {
    pause,
    level(value:number){volume?.gain.setTargetAtTime(value,volume.context.currentTime,.16)},
    get active() { return active },
    resume(ctx:AudioContext, master:GainNode, noise:AudioBuffer) {
      if (active) return
      if (!source) {
        source = ctx.createMediaElementSource(media)
        const level = volume = ctx.createGain()
        level.gain.value = .58
        source.connect(level).connect(master)
        instrumental = () => playRoadMusic(ctx,master,noise)
      }
      volume!.gain.value=.58
      active = true
      failures = 0
      start()
    },
  }
}
