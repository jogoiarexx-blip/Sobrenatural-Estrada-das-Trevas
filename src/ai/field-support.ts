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
  return hunt.visibleTargets().filter(target => {
    const length = distance(member, target)
    return target.hp > 24 && length >= 3 && length <= range && !hunt.guarding(target) &&
      clearPath(member, target, hunt.ground) && !allies.some(ally => {
        const dx = target.x - member.x, dz = target.z - member.z
        const along = ((ally.x - member.x) * dx + (ally.z - member.z) * dz) / length
        const side = Math.abs((ally.x - member.x) * dz - (ally.z - member.z) * dx) / length
        return along >= 0 && along <= length && side < .85
      })
  }).sort((a, b) => distance(member, a) - distance(member, b))[0]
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
