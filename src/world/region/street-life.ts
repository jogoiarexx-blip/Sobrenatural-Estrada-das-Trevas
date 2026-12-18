import { localIds, locals, squareRoutine } from './square'
import type { Local } from './square'
import { routine, staff, workerIds } from './roster'
import type { Worker } from './roster'
import { districtPlaces } from './places'
import { placeSedan } from './traffic-ground'
import { rectangle } from '../blackwood/layout'
import type { Point, Rectangle } from '../training-ground'
import type { EnvironmentCycle } from '../environment/cycle'

const paints = [0x984739, 0x486978, 0xc79d58, 0x537a67, 0xc6bba6, 0x464b65]
export const parked = districtPlaces.flatMap(({ lot }, i) => [3.5, 9.5].map((offset, j) => ({
  x: lot.minX + 3, z: lot.minZ + offset, color: paints[i * 2 + j]!,
})))

const walks = [...districtPlaces.map(p => ({ stop:p.id, x: p.doors[0]!.outside.x + 2, z: p.bounds.maxZ + 1.6 })),
  { stop:'motel', x: 21, z: -123 }, { stop:'posto', x: -36, z: -253 }]

export function createStreetLife() {
  const residents = walks.flatMap(({x,z,stop}, i) => [0,1].map(j => ({
    stop, x: x + j * 6, z: z + j * 2, start: x, phase: j * 6, direction: 1,
    local:undefined as Local|undefined, activity:'', worker: undefined as Worker | undefined, stride: 0, color: paints[(i + j * 3) % paints.length]!, late: !j, visible: false,
  })))
  for (const worker of workerIds) {
    const { walkX: x, walkZ: z, tint: color } = staff[worker]
    residents.push({ local:undefined,activity:'',stop:staff[worker].room, x, z, start: x, phase: 0, direction: 1, stride: 0, worker, color, late: true, visible: false })
  }
  for (const local of localIds) residents.push({
    stop:'square',local,activity:'',worker:undefined,x:-24,z:-1405,start:-24,phase:0,direction:1,
    stride:0,color:locals[local].tint,late:true,visible:false,
  })
  // The seam lies beyond both playable ends of the road.
  const traffic = Array.from({length: 9}, (_, i) => ({
    x: -2.45, z: -45 - i * 200, speed: 10, braking: false, bounds: placeSedan(rectangle(0,0,0,0), -2.45, -45 - i * 200),
    color: paints[i % paints.length]!, visible: false,
  }))
  return { residents, traffic,
    step(dt: number, focus: Point, sky: Pick<EnvironmentCycle, 'period' | 'weather'> & { minute?: number },
      ready: (z: number) => boolean, blocked: (x: number, z: number) => boolean, occupied?: (box: Rectangle) => boolean, rescued=false) {
      const quiet = sky.period === 'night' || sky.weather === 'storm'
      for (const person of residents) {
        if (person.local) {
          const next=Math.abs(focus.z+1403)<57 && Math.abs(focus.x+19)<57 &&
            squareRoutine(person.local,sky.minute??0,rescued,sky.weather==='storm')
          if (!next || !ready(next.z)) {
            person.visible=false
            continue
          }
          if (occupied?.(rectangle(next.x,next.z,.52,.52))) {
            // Pause beside a parked car or hunter instead of walking through it.
            person.visible=person.visible && person.activity===next.activity &&
              !occupied(rectangle(person.x,person.z,.52,.52))
            person.stride=0
            continue
          }
          person.visible=true
          Object.assign(person,next)
          continue
        }
        person.visible = Math.abs(person.z - focus.z) < 62 && Math.abs(person.x - focus.x) < 62 && ready(person.z) &&
          (person.worker ? routine(person.worker, sky.minute ?? 0) === 'round' : person.late || !quiet)
        if (!person.visible) continue
        const previous = person.x
        const speed = person.worker ? staff[person.worker].speed : person.late ? 1.1 : 1.38
        const pause = person.worker === 'ivo' ? 4.5 : person.worker === 'nara' ? 1.5 : 3
        const phase = (person.phase + dt * speed) % (18 + 2 * pause)
        const x = person.start + Math.min(9, phase, 18 + pause - phase)
        const next = Math.max(person.start, x)
        if (!blocked(next, person.z)) {
          person.phase = phase
          person.x = next
          person.direction = phase < 9 + pause ? 1 : -1
        }
        person.stride = person.x === previous ? 0 : Math.sin(phase * 5)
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
