import type { Point } from '../world/training-ground'

export interface CreatureMotion {
  x: number
  z: number
  time: number
  phase: number
  speed: number
  heading: number
}

// Use distance actually covered rather than wall-clock time. Hidden/teleported
// creatures reset the phase; fixed-tick combat is independent of this view.
export function creatureMotion(previous: CreatureMotion | undefined, point: Point, time: number, facing: number, stride: number): CreatureMotion {
  const dt = previous ? time-previous.time : 0
  const dx = previous ? point.x-previous.x : 0
  const dz = previous ? point.z-previous.z : 0
  const length = Math.hypot(dx,dz)
  if (!previous || dt < 0 || dt > .5 || length > 12*dt+.1)
    return { x: point.x, z: point.z, time, phase: 0, speed: 0, heading: facing }
  const speed = dt > 0 ? length/dt : previous.speed
  const phase = (previous.phase + length/stride*2*Math.PI) % (2*Math.PI)
  const target = length > .002 ? Math.atan2(dx,dz) : facing
  const delta = Math.atan2(Math.sin(target-previous.heading),Math.cos(target-previous.heading))
  return { x: point.x, z: point.z, time, phase, speed, heading: previous.heading+delta*Math.min(1,dt*12) }
}
