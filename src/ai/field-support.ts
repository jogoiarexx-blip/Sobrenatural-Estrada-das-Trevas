import type { HuntSite } from '../hunts/catalog'
import type { Creature, HuntEncounter } from '../hunts/encounter'
import type { GroundLayout, Point } from '../world/training-ground'
import { clearPath, isGroundFree } from '../world/training-ground'
import { distance } from './local-navigation'
import type { WeaponId } from '../combat/arsenal'

// Only physical evidence; alternate witness events remain in the player's hands.
export function investigationSign(site: HuntSite, mask: number, leader: Point, member: Point) {
  return [0, 1].filter(sign => {
    const entry = site.signs?.[sign]
    return entry && !(mask & (sign === 0 ? 1 : 6)) &&
      distance(leader, entry.at) <= 12 && distance(member, entry.at) <= 16
  }).sort((a, b) => distance(member, site.signs![a]!.at) - distance(member, site.signs![b]!.at))[0]
}

export function coverWeapon(hunt: HuntEncounter): WeaponId | undefined {
  if (hunt.phase !== 'active') return
  if (hunt.site.species === 'vampiro' && hunt.prepared && (!hunt.site.victim || hunt.rescued)) return 'pulse'
  if (hunt.site.species === 'lobisomem' && hunt.prepared && hunt.transformed) return 'scatter'
  if (hunt.site.species === 'wendigo' && hunt.rescued && hunt.containment > 0) return 'pulse'
}

export function coverTarget(hunt: HuntEncounter, member: Point, allies: readonly Point[], range: number): Creature | undefined {
  let best: Creature | undefined
  let nearest = Infinity
  let interrupt = false
  for (const target of hunt.targets) {
    if (target.behavior === 'hidden' || target.hp <= 24 || hunt.guarding(target)) continue
    const length = distance(member, target)
    if (length < 3 || length > range) continue
    const urgent = hunt.canInterrupt(target)
    if (urgent === interrupt ? length >= nearest : interrupt) continue
    const dx = target.x - member.x, dz = target.z - member.z
    let blocked = false
    for (const ally of allies) {
      const x = ally.x - member.x, z = ally.z - member.z
      const along = (x * dx + z * dz) / length
      if (along >= 0 && along <= length && Math.abs(x * dz - z * dx) / length < .85) {
        blocked = true
        break
      }
    }
    if (blocked || !clearPath(member, target, hunt.ground)) continue
    best = target
    nearest = length
    interrupt = urgent
  }
  return best
}

export function canRecord(member: Point, sign: Point, ground: GroundLayout) {
  return distance(member, sign) <= 1.8 && clearPath(member, sign, ground)
}

// Find a nearby flank without chasing a creature away from the leader.
export function coverPosition(hunt: HuntEncounter, leader: Point, member: Point, allies: readonly Point[], range: number, allowed: (point: Point) => boolean = () => true) {
  const candidates = Array.from({length:8}, (_,i) => ({
    x:leader.x + Math.cos(i * Math.PI / 4) * 4.5,
    z:leader.z + Math.sin(i * Math.PI / 4) * 4.5,
  }))
  return candidates.sort((a,b) => distance(member,a)-distance(member,b)).find(point =>
    hunt.within(point) && allowed(point) && isGroundFree(point,.55,hunt.ground) &&
    allies.every(ally => distance(ally,point)>1.3) && !!coverTarget(hunt,point,allies,range))
}
