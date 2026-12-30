import { expect, it } from 'vitest'
import { createStreetLife, parked } from '../../src/world/region/street-life'
import { createRegionalLayout } from '../../src/world/region/layout'
import manifest from '../../public/assets/world/blackwood/region.json'
import { isGroundFree } from '../../src/world/training-ground'

const focus = { x: 26, z: -170 }
const day = {period: 'day', weather: 'clear'} as const
const ready = () => true
const free = () => false

it('mantém seis vagas ocupadas e os trajetos de pedestres livres', () => {
  const {ground} = createRegionalLayout(manifest.sectors)
  expect(parked).toHaveLength(6)
  for (const p of parked) expect(isGroundFree(p,.4,ground)).toBe(false)
  const life = createStreetLife()
  for (const person of life.residents) {
    for (let x = person.start; x <= person.start+9; x+=.5) {
      expect(isGroundFree({x,z:person.z},.35,ground)).toBe(true)
    }
  }
})

it('suspende rotinas distantes ou descarregadas e recolhe moradores à noite', () => {
  const life = createStreetLife()
  const person = life.residents[0]!
  const start = person.x
  life.step(.1, focus, day, free, free)
  expect(person.x).toBe(start)
  life.step(.1, focus, day, ready, free)
  expect(person.x).toBeGreaterThan(start)
  const count = () => life.residents.filter(p => p.visible).length
  const busy = count()
  life.step(.1, focus, {...day, period:'night'}, ready, free)
  expect(count()).toBe(busy / 2)
  const before = person.x
  life.step(.1, {x:0,z:-1000}, day, ready, free)
  expect(person.x).toBe(before)
  expect(person.visible).toBe(false)
})

it('freia antes do grupo, espera e retoma o percurso', () => {
  const life = createStreetLife()
  const car = life.traffic[0]!
  const player = {x:car.x,z:-25}
  for (let i=0;i<120;i++) life.step(1/30, player, day, ready, (_,z) => Math.abs(z-player.z)<2.2)
  expect(car.speed).toBe(0)
  expect(car.z).toBeLessThan(player.z-3)
  life.step(1/30, player, day, ready, free)
  expect(car.speed).toBeGreaterThan(0)
})

it('moradora da praça espera e retoma o percurso sem saltar pelo bloqueio',()=>{
  const life=createStreetLife()
  const person=life.residents.find(p=>p.local==='lara')!
  const square={x:-19,z:-1403}
  const sky={...day,minute:600}
  life.step(.1,square,sky,ready,free,undefined,true)
  expect(person.visible).toBe(true)
  const x=person.x
  for(let i=0;i<30;i++) life.step(1/30,square,{...sky,minute:601+i/30},ready,free,()=>true,true)
  expect(person.x).toBe(x)
  expect(person.stride).toBe(0)
  life.step(.1,square,{...sky,minute:605},ready,free,undefined,true)
  expect(Math.abs(person.x-x)).toBeGreaterThan(0)
  expect(Math.abs(person.x-x)).toBeLessThanOrEqual(.165001)
})

it('pedestre inverte a direção pelo deslocamento real e não desliza durante a pausa',()=>{
  const life=createStreetLife()
  const person=life.residents[0]!
  let reversed=false
  let paused=false
  for(let i=0;i<750;i++){
    const x=person.x
    life.step(1/30,focus,day,ready,free)
    if(person.x<x){
      expect(person.direction).toBe(-1)
      reversed=true
    } else if(person.x===x){
      expect(person.stride).toBe(0)
      paused=true
    }
  }
  expect(reversed&&paused).toBe(true)
})

it('pedestres fogem pela calçada de ameaças visíveis e retomam a rotina sem salto',()=>{
  const life=createStreetLife(),person=life.residents[0]!
  const focus={x:person.x,z:person.z}
  life.step(.1,focus,day,ready,free)
  const x=person.x
  life.step(.1,focus,day,ready,free,undefined,false,[{x:x-2,z:person.z,hp:1,behavior:'watch'}],()=>false)
  expect(person.fear).toBe(0)
  life.step(.1,focus,day,ready,free,undefined,false,[{x:x-2,z:person.z,hp:1,behavior:'hidden'}])
  expect(person.fear).toBe(0)
  const before=person.x
  life.step(.1,focus,day,ready,free,undefined,false,[{x:person.x-2,z:person.z,hp:1,behavior:'watch'}])
  expect(person.fear).toBeGreaterThan(0)
  expect(person.x-before).toBeCloseTo(.265)
  life.step(.1,focus,day,ready,()=>true,undefined,false,[{x:person.x-2,z:person.z,hp:1}])
  expect(person.stride).toBe(0)
  for(let i=0;i<90;i++){
    const x=person.x
    life.step(1/30,focus,day,ready,free)
    expect(Math.abs(person.x-x)).toBeLessThanOrEqual(.09)
  }
  expect(person.fear).toBe(0)
})

it('moradores com missão ficam disponíveis durante o susto e não atravessam carros',()=>{
  const life=createStreetLife(),person=life.residents.find(p=>p.local==='lara')!
  const square={x:-19,z:-1403}, sky={...day,minute:600}
  life.step(.1,square,sky,ready,free,undefined,true)
  const x=person.x,activity=person.activity
  life.step(.1,square,{...sky,minute:601},ready,free,undefined,true,[{x:x-1,z:person.z,hp:1}])
  expect(person.fear).toBeGreaterThan(0)
  expect(person.visible).toBe(true)
  expect(person.activity).toBe(activity)
  expect(person.x).toBe(x)
  expect(person.stride).toBe(0)
})

it('varia o passo na chuva e guarda o guarda-chuva durante a fuga',()=>{
  const life=createStreetLife(), person=life.residents[0]!
  const rain={...day,weather:'rain'} as const
  const start=person.x
  life.step(.1,focus,day,ready,free)
  const dry=person.x-start
  const before=person.x
  life.step(.1,focus,rain,ready,free)
  expect(person.x-before).toBeCloseTo(dry*1.16)
  expect(person.umbrella).toBe(true)
  expect(life.residents.filter(p=>p.worker||p.local).every(p=>!p.umbrella)).toBe(true)
  life.step(.1,focus,rain,ready,free,undefined,false,[{x:person.x-2,z:person.z}])
  expect(person.fear).toBeGreaterThan(0)
  expect(person.umbrella).toBe(false)
  for(let i=0;i<85;i++) life.step(1/30,focus,rain,ready,free)
  expect(person.umbrella).toBe(true)
  life.step(.1,focus,day,ready,free)
  expect(person.umbrella).toBe(false)
})

it('mantém três carrocerias e quatro estilos civis estáveis ao reconstruir a rua',()=>{
  const life=createStreetLife()
  expect(new Set(life.traffic.map(c=>c.body)).size).toBe(3)
  expect(new Set(parked.map(c=>c.body)).size).toBe(3)
  const styles=life.residents.filter(p=>!p.worker&&!p.local).map(p=>p.style)
  expect(new Set(styles).size).toBe(4)
  expect(createStreetLife().residents.slice(0,styles.length).map(p=>p.style)).toEqual(styles)
})
