import type { HuntEncounter, Creature } from '../hunts/encounter'
import { curseRadius, rushRadius } from '../hunts/encounter'
import { clearPath, isGroundFree } from '../world/training-ground'
import type { Point } from '../world/training-ground'
import { distance } from './local-navigation'

export function segmentDistance(point: Point, from: Point, to: Point) {
  const dx = to.x - from.x, dz = to.z - from.z
  const t = Math.max(0, Math.min(1, ((point.x-from.x)*dx+(point.z-from.z)*dz) / (dx*dx+dz*dz || 1)))
  return Math.hypot(point.x-from.x-t*dx, point.z-from.z-t*dz)
}

function threat(hunt: HuntEncounter, target: Creature, point: Point) {
  if (target.hp <= 0 || (target.behavior !== 'warning' && target.behavior !== 'rush')) return Infinity
  if (hunt.site.species === 'lobisomem' && hunt.transformed)
    return segmentDistance(point, target, target.aim) - rushRadius
  const center = hunt.site.species === 'demonio' ? target.aim : target
  const radius = hunt.site.species === 'demonio' ? curseRadius : hunt.site.species === 'fantasma' ? 3.8 : 2.65
  return distance(point, center) - radius
}

export function dangerMargin(hunt: HuntEncounter, point: Point) {
  let margin = Infinity
  for (const target of hunt.targets) margin = Math.min(margin, threat(hunt, target, point))
  return margin
}

// The roll is short, collision-checked, and improves distance from every announced hazard.
export function evadePoint(hunt: HuntEncounter, member: Point, leader: Point, free: (point: Point) => boolean) {
  const initial = dangerMargin(hunt, member)
  if (initial > .45) return
  let best: Point | undefined, score = initial + .35
  for (let i=0;i<8;i++) {
    const dx = Math.cos(i*Math.PI/4)*2.35, dz = Math.sin(i*Math.PI/4)*2.35
    const point = {x:member.x+dx,z:member.z+dz}
    const margin = dangerMargin(hunt, point)
    if (margin <= score || distance(leader,point)>7.5 || !hunt.within(point) || !clearPath(member,point,hunt.ground)) continue
    if (![.25,.5,.75,1].every(t => {
      const p = {x:member.x+dx*t,z:member.z+dz*t}
      return isGroundFree(p,.36,hunt.ground) && free(p)
    })) continue
    score = margin
    best = point
  }
  return best
}

export function guardPoint(hunt: HuntEncounter, leader: Point, member: Point, free: (point: Point) => boolean) {
  // Favor the side away from the closest creature, within reach of the leader.
  const nearest = hunt.targets.filter(t=>t.hp>0 && t.behavior!=='hidden').sort((a,b)=>distance(a,leader)-distance(b,leader))[0]
  if (!nearest) return
  const angle = Math.atan2(leader.z-nearest.z,leader.x-nearest.x)
  return [0, .8, -.8, 1.6, -1.6].map(offset=>({
    x:leader.x+Math.cos(angle+offset)*2.05,z:leader.z+Math.sin(angle+offset)*2.05,
  })).find(p=>hunt.within(p) && dangerMargin(hunt,p)>.25 && isGroundFree(p,.48,hunt.ground) && free(p) && clearPath(leader,p,hunt.ground))
    ?? (distance(member,leader)<=3 && dangerMargin(hunt,member)>.25 ? member : undefined)
}

export function canGuard(hunt: HuntEncounter, leader: Point, member: Point) {
  return ['vampiro','lobisomem','wendigo'].includes(hunt.site.species) &&
    distance(leader,member)<=3 && clearPath(leader,member,hunt.ground)
}
