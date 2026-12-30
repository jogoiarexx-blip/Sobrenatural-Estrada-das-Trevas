import { localIds, locals, squareRoutine } from './square'
import type { Local } from './square'
import { routine, staff, workerIds } from './roster'
import type { Worker } from './roster'
import { districtPlaces } from './places'
import { placeSedan } from './traffic-ground'
import { rectangle } from '../blackwood/layout'
import type { Point, Rectangle } from '../training-ground'
import type { EnvironmentCycle } from '../environment/cycle'

export interface StreetThreat extends Point { hp?: number; behavior?: string; radius?: number }

const paints = [0x984739, 0x486978, 0xc79d58, 0x537a67, 0xc6bba6, 0x464b65]
const bodies = ['sedan','wagon','coupe'] as const
export type StreetBody = typeof bodies[number]
export const parked = districtPlaces.flatMap(({ lot }, i) => [3.5, 9.5].map((offset, j) => ({
  x: lot.minX + 3, z: lot.minZ + offset, color: paints[i * 2 + j]!, body:bodies[(i*2+j)%3]!,
})))

const walks = [...districtPlaces.map(p => ({ stop:p.id, x: p.doors[0]!.outside.x + 2, z: p.bounds.maxZ + 1.6 })),
  { stop:'motel', x: 21, z: -123 }, { stop:'posto', x: -36, z: -253 }]

export function createStreetLife() {
  const residents = walks.flatMap(({x,z,stop}, i) => [0,1].map(j => ({
    style:(i*2+j)%4, umbrella:false, stop, x: x + j * 6, z: z + j * 2, start: x, phase: j * 6, direction: 1,
    local:undefined as Local|undefined, activity:'', worker: undefined as Worker | undefined, stride: 0, gait: 0, fear: 0, escape: 1, color: paints[(i + j * 3) % paints.length]!, late: !j, visible: false,
  })))
  for (const worker of workerIds) {
    const { walkX: x, walkZ: z, tint: color } = staff[worker]
    residents.push({ style:-1,umbrella:false,local:undefined,activity:'',stop:staff[worker].room, x, z, start: x, phase: 0, direction: 1, stride: 0, gait: 0, fear: 0, escape: 1, worker, color, late: true, visible: false })
  }
  for (const local of localIds) residents.push({
    style:-1,umbrella:false,stop:'square',local,activity:'',worker:undefined,x:-24,z:-1405,start:-24,phase:0,direction:1,
    stride:0,gait:0,fear:0,escape:1,color:locals[local].tint,late:true,visible:false,
  })
  // The seam lies beyond both playable ends of the road.
  const traffic = Array.from({length: 9}, (_, i) => ({
    body:bodies[i%3]!, x: -2.45, z: -45 - i * 200, speed: 10, braking: false, bounds: placeSedan(rectangle(0,0,0,0), -2.45, -45 - i * 200),
    color: paints[i % paints.length]!, visible: false,
  }))
  function walk(person: typeof residents[number], x: number, z: number) {
    if (Math.abs(x-person.x) < 1e-10) x = person.x
    const dx = x-person.x
    const length = Math.hypot(dx,z-person.z)
    person.x=x
    person.z=z
    if (length > .0001) {
      if (Math.abs(dx) > .0001) person.direction = Math.sign(dx)
      person.gait = (person.gait+length*5)%(2*Math.PI)
      person.stride = Math.sin(person.gait)
    } else person.stride=0
  }
  return { residents, traffic,
    step(dt: number, focus: Point, sky: Pick<EnvironmentCycle, 'period' | 'weather'> & { minute?: number },
      ready: (z: number) => boolean, blocked: (x: number, z: number) => boolean, occupied?: (box: Rectangle) => boolean, rescued=false, threats?: readonly StreetThreat[],
      canSee?: (from: Point, to: Point) => boolean, movingCar?: StreetThreat) {
      const quiet = sky.period === 'night' || sky.weather === 'storm'
      const raining = sky.weather === 'rain' || sky.weather === 'storm'
      for (const person of residents) {
        person.fear = Math.max(0,person.fear-dt)
        if (person.visible && (threats?.length || movingCar)) {
          // Nearby visible threats only; do not react through buildings, to
          // hidden manifestations, or to a defeated creature.
          let nearest: StreetThreat | undefined, range=Infinity
          function consider(threat: StreetThreat) {
            if (threat.hp !== undefined && threat.hp<=0 || threat.behavior==='hidden') return
            const gap=Math.hypot(person.x-threat.x,person.z-threat.z)
            if (gap < (threat.radius??12) && gap<range && (!canSee || canSee(person,threat))) {
              nearest=threat; range=gap
            }
          }
          if (threats) for (const threat of threats) consider(threat)
          if (movingCar) consider(movingCar)
          if (nearest) {
            person.fear=2.6
            if (Math.abs(person.x-nearest.x)>.15) person.escape=Math.sign(person.x-nearest.x)
          }
        }
        person.umbrella = person.style >= 0 && raining && person.fear === 0
        if (person.local) {
          const next=Math.abs(focus.z+1403)<72 && Math.abs(focus.x+19)<72 &&
            squareRoutine(person.local,sky.minute??0,rescued,sky.weather==='storm')
          if (!next || !ready(next.z)) {
            person.visible=false
            continue
          }
          const taken=(x:number,z:number)=>!!occupied?.(rectangle(x,z,.52,.52))
          if (!person.visible || person.activity!==next.activity) {
            // A new shift or a streamed-in resident can start at its timetable position.
            person.visible=!taken(next.x,next.z)
            if (person.visible) Object.assign(person,next,{stride:0,gait:0})
            continue
          }
          // Catch up with the clock after yielding without teleporting through the obstruction.
          // Named residents stay accessible for dialogue and mission steps.
          if (person.fear>0) { person.stride=0; continue }
          const dx=next.x-person.x, dz=next.z-person.z
          const gap=Math.hypot(dx,dz)
          const ratio=Math.min(1,dt*1.65/(gap||1))
          const x=person.x+dx*ratio, z=person.z+dz*ratio
          if (taken(x,z)) {
            person.stride=0
            continue
          }
          walk(person,x,z)
          if (gap<.001) person.direction=next.direction
          continue
        }
        person.visible = Math.abs(person.z - focus.z) < 76 && Math.abs(person.x - focus.x) < 76 && ready(person.z) &&
          (person.worker ? routine(person.worker, sky.minute ?? 0) === 'round' : person.late || !quiet)
        if (!person.visible) continue
        const speed = person.worker ? staff[person.worker].speed : (person.late ? 1.1 : 1.38) * (person.umbrella ? 1.16 : 1)
        const pause = person.worker === 'ivo' ? 4.5 : person.worker === 'nara' ? 1.5 : person.worker ? 3 : 2 + person.style * .5
        if(person.fear>0) {
          // Run along the prevalidated pavement, never invent a path through a building.
          const next=Math.max(person.start,Math.min(person.start+9,person.x+person.escape*dt*2.65))
          if (!blocked(next,person.z) && !occupied?.(rectangle(next,person.z,.52,.52))) {
            walk(person,next,person.z)
            const offset=person.x-person.start
            person.phase=person.escape>0?offset:18+pause-offset
          } else person.stride=0
          continue
        }
        const phase = (person.phase + dt * speed) % (18 + 2 * pause)
        const x = person.start + Math.min(9, phase, 18 + pause - phase)
        const next = Math.max(person.start, x)
        if (!blocked(next, person.z)) {
          person.phase = phase
          walk(person,next,person.z)
        } else person.stride=0
      }
      for (let i = 0; i < traffic.length; i++) {
        const car = traffic[i]!
        const ahead = traffic[(i + traffic.length - 1) % traffic.length]!
        const gap = (ahead.z - car.z + 1800) % 1800
        const near = Math.abs(car.z - focus.z) < (quiet ? 66 : 94)
        const stop = gap < 13 || (near && (blocked(car.x, car.z + 4) || blocked(car.x, car.z + 8)))
        car.speed = stop ? Math.max(0, car.speed - 16 * dt) : Math.min(quiet ? 7 : 10, car.speed + 3 * dt)
        // The lookahead can miss a player entering from the side. Check the
        // actual footprint even when a distant teammate is outside the LOD.
        const next = car.z + car.speed * dt
        const contact = occupied?.(placeSedan(car.bounds, car.x, next))
        car.braking = stop || !!contact
        if (contact) car.speed = 0
        car.z += car.speed * dt
        if (car.z > 135) car.z -= 1800
        placeSedan(car.bounds, car.x, car.z)
        car.visible = near && ready(car.z)
      }
    },
  }
}
