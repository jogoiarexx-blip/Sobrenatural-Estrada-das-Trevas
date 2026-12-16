import { cue } from '../audio/effects'

export function navigation(title:HTMLElement,signal:AbortSignal) {
  let previous='',repeat=0
  const items=()=>{
    const panel=document.querySelector('#road-book[open],#field-guide[open],#settings-dialog[open],#load-dialog[open],#credits-dialog[open]')
    return [...(panel??title).querySelectorAll<HTMLElement>('button:enabled,summary,a,input,select')]
      .filter(el=>el.getClientRects().length>0)
  }
  function cycle(direction:number){
    const options=items()
    const current=options.indexOf(document.activeElement as HTMLElement)
    if(options.length) options[(current+direction+options.length)%options.length]!.focus()
  }
  title.addEventListener('focusin',()=>cue('click'),{signal})
  title.addEventListener('pointerover',e=>{
    if(e.target instanceof HTMLButtonElement && e.target.closest('nav') && !e.target.disabled) e.target.focus({preventScroll:true})
  },{signal})
  document.addEventListener('keydown',e=>{
    if(title.hidden || title.inert || document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey) return
    if(e.code==='KeyG') document.getElementById('launcher-guide')?.click()
    if(['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault()
      cycle(e.key==='ArrowDown'||e.key==='ArrowRight'?1:-1)
    }
  },{signal})
  const scan=window.setInterval(()=>{
    if(title.hidden || title.inert || document.hidden || !navigator.getGamepads) return
    const pad=navigator.getGamepads().find(p=>p?.connected)
    if(!pad) return
    const press=(i:number)=>pad.buttons[i]?.pressed
    const axis=pad.axes[1]??0
    const action=press(0)?'ok':press(1)?'back':press(12)||axis<-.6?'up':press(13)||axis>.6?'down':
      press(14)?'left':press(15)?'right':''
    if(action && (action!==previous || (!['ok','back'].includes(action) && performance.now()>repeat))){
      repeat=performance.now()+(action===previous?160:380)
      const focused=document.activeElement
      if(action==='back') document.querySelector<HTMLDialogElement>('dialog[open]')?.close()
      else if(action==='ok' && focused instanceof HTMLElement) focused.click()
      else if(action==='up'||action==='down') cycle(action==='up'?-1:1)
      else if(['left','right'].includes(action)){
        const delta=action==='left'?-1:1
        if(focused instanceof HTMLSelectElement){
          focused.selectedIndex=Math.max(0,Math.min(focused.length-1,focused.selectedIndex+delta))
          focused.dispatchEvent(new Event('change'))
        } else if(focused instanceof HTMLInputElement && focused.type==='range'){
          focused.stepUp(delta)
          focused.dispatchEvent(new Event('input'))
        } else cycle(delta)
      }
    }
    previous=action
  },65)
  signal.addEventListener('abort',()=>clearInterval(scan),{once:true})
}
