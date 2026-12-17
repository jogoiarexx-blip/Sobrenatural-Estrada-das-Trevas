import { landing, lift, near, shaftRoom } from '../../mine/shaft'
import { distance } from '../../ai/local-navigation'
import { hunterIds, hunterRadius } from '../../characters/exploration'
import type { Exploration, HunterId } from '../../characters/exploration'
import { isGroundFree } from '../training-ground'
import type { Point } from '../training-ground'
import type { createInteriorAccess } from './interior-access'
import { nearestDoor } from './layout'
import type { Door, Landmark } from './layout'

type Access = ReturnType<typeof createInteriorAccess>

export function createRoomParty(access: Access, exploration: Exploration, outsideFree: (point: Point, id: HunterId) => boolean, places?: readonly Landmark[]) {
  const members = new Set<HunterId>()
  let portal: Door | undefined

  function insideSpot(id: HunterId, spawn: Point): Point | undefined {
    const ground = access.room?.ground
    if (!ground) return
    return [0, 0.9, -0.9, 1.8, -1.8].map(x => ({ x: spawn.x + x, z: spawn.z }))
      .find(point => isGroundFree(point, hunterRadius, ground) &&
        hunterIds.every(other => other === id || !members.has(other) ||
          distance(exploration.states[other].position, point) >= hunterRadius * 2))
  }

  function goInside(id: HunterId, door: Door): boolean {
    const doorway = access.room?.doorways.find(entry => entry.door.id === door.id)
    const point = doorway && insideSpot(id, doorway.spawn)
    if (!point) return false
    members.add(id)
    exploration.place(id, point, door.rear ? 0 : Math.PI)
    return true
  }

  function goOutside(id: HunterId, door: Door): boolean {
    const candidates = [door.outside, ...[-1.0, 1.0, -2.0, 2.0, -3.0, 3.0].map(offset => ({
      x: door.outside.x + offset, z: door.outside.z + (door.rear ? -0.9 : 0.9),
    }))]
    const point = candidates.find(candidate => outsideFree(candidate, id))
    if (!point) return false
    members.delete(id)
    exploration.place(id, point, door.rear ? Math.PI : 0)
    if (!members.size) {
      access.leave()
      portal = undefined
    }
    return true
  }

  return {
    get portal() { return portal },
    ride(down:boolean) {
      const id=exploration.activeId
      if (!members.has(id) || !near(exploration.hunter.position,down?lift:landing,2.15) ||
          !access.changeFloor(down)) return false
      const z=down?landing.z:-35.05
      let offset=1
      for (const member of members) {
        exploration.place(member,{x:member===id?0:offset,z},Math.PI)
        if (member!==id) offset=-offset
      }
      exploration.yaw=0
      return true
    },
    inside(id: HunterId) { return members.has(id) },
    roomFor(id: HunterId) { return members.has(id) ? access.room : undefined },
    sameSpace(a: HunterId, b: HunterId) { return members.has(a) === members.has(b) },
    async use(id: HunterId): Promise<boolean> {
      const position = exploration.states[id].position
      if (members.has(id)) {
        if (access.room===shaftRoom) return false
        const exit = access.exitNear(position)
        if (!exit) return false
        portal = exit.door
        const success = goOutside(id, exit.door)
        if (!success) access.message('A saída está bloqueada.')
        else access.message('')
        return success
      }
      const near = nearestDoor(position, places)
      if (!near) return false
      if (access.room && access.entrance?.place.id !== near.place.id) {
        access.message('Reagrupe a equipe antes de abrir outro interior.')
        return false
      }
      if (!access.room && !await access.enter(near)) return false
      portal = near.door
      const success = goInside(id, near.door)
      if (success) access.message(`${near.place.name} · Interior`)
      else access.message('A entrada está ocupada. Libere a passagem.')
      return success
    },
    crossing(id: HunterId): Point | undefined {
      if (!portal || !access.room) return
      const start = exploration.states[id].position
      if (members.has(id)) {
        const doorway = access.room.doorways.find(entry => entry.door.id === portal?.id)
        if (!doorway) return
        if (distance(start, doorway.threshold) <= 1.45 && goOutside(id, doorway.door)) return
        return doorway.threshold
      }
      if (distance(start, portal.outside) <= 1.65 && goInside(id, portal)) return
      return portal.outside
    },
  }
}
