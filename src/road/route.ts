export const span = 48
export const radius = 5
export const regions = [
  'Pinheiros', 'Serra', 'Blackwood', 'Posto Pinheiro', 'Campos', 'Plantações', 'Motel Alvorada',
  'Lago', 'Estrada deserta', 'Bosque de névoa', 'Fazenda', 'Cemitério', 'Raven Falls', 'Fundição', 'Mina',
]
export function regionAt(index:number,chapter:number) {
  const total=chapter>=5?15:chapter>=4?12:10
  return ((Math.floor((index+2)/5)%total)+total)%total
}
// Integral of smooth bends. Both sides of a recycled seam sample the same world coordinates.
export function road(s:number) {
  const a=s/73, b=s/39
  const x=18*Math.sin(a)+4*Math.sin(b)
  const y=3.8*Math.sin(s/91)+.86*Math.sin(s/36)
  const dx=18/73*Math.cos(a)+4/39*Math.cos(b)
  const dy=3.8/91*Math.cos(s/91)+.86/36*Math.cos(s/36)
  return {x,y,yaw:-Math.atan(dx),grade:Math.atan2(dy,Math.hypot(1,dx)),
    bend:-18/(73*73)*Math.sin(a)-4/(39*39)*Math.sin(b),length:Math.hypot(1,dx,dy)}
}
export const shots=['frente','traseira','dupla','lateral','roda','aérea','capô','acostamento','painel','serra','retrovisor','panorama'] as const
export type Shot=typeof shots[number]
export function shotAt(index:number,chapter:number) {
  const active=shots[index%shots.length]!
  const solo=chapter>=3 && (index%12===3 || index%12===4)
  return {active,solo,duration:10+((index*7+5)%11)}
}
export function climate(time:number) {
  const phase=(time/44)%6
  const smooth=(x:number)=>Math.min(1,Math.max(0,x))
  const wave=(n:number)=>smooth(1.25-Math.abs(phase-n))
  return {
    night:smooth((1-Math.cos(Math.PI*phase/3))* .59),
    gold:Math.max(wave(0),wave(6),wave(4.5)),
    cloud:wave(5.34),
    rain:wave(1.86), storm:wave(2.06)**4,
    mist:wave(3.58)*.65,
  }
}
