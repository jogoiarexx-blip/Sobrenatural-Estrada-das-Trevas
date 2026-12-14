import { Companions } from '../ai/companions'
import type { Intent, Order } from '../ai/companions'
import { distance } from '../ai/local-navigation'
import { Recovery, recoveryReach } from '../ai/recovery'
import { hunterIds, hunterRadius, hunters } from '../characters/exploration'
import type { Exploration, HunterId } from '../characters/exploration'
import { createTeamHud } from '../ui/team-hud'
import { carHalfLength, carHalfWidth, distanceToCar, pointFromCar } from '../vehicles/car-footprint'
import { seatOrder, seats } from '../vehicles/training-car'
import type { SeatId, TrainingCar } from '../vehicles/training-car'
import type { createRoomParty } from '../world/blackwood/room-party'
import { isGroundFree } from '../world/training-ground'
import type { GroundLayout, Point } from '../world/training-ground'

interface TeamWorld {
  ground: GroundLayout
  rooms: ReturnType<typeof createRoomParty>
  ready(z: number): boolean
  outsideFree(point: Point, id: HunterId): boolean
  seatsChanged(): void
  canPlay(): boolean
  safe(): boolean
  focus(): void
}

export function createTeamMode(exploration: Exploration, car: TrainingCar, world: TeamWorld, signal: AbortSignal) {
  const companions = new Companions(exploration)
  const recovery = new Recovery()
  const reservations = new Map<HunterId, SeatId>()
  const reserve = new Set<HunterId>()
  const hud = createTeamHud(exploration, signal, issue, form)
  let visibility = 1
  let pickup = 0
  let crewExit = false
  const requestedExit = new Set<HunterId>()

  function formationBlock() {
    if (!world.safe() || !car.stopped) return 'Estacione e termine o confronto para mudar a formação.'
    if (hunterIds.some(id => world.rooms.inside(id))) return 'Reúna a equipe do lado de fora para mudar a formação.'
    if (hunterIds.some(id => exploration.states[id].hp <= 0)) return 'Socorra a equipe antes de mudar a formação.'
    return ''
  }

  function form(size: number, partner?: HunterId) {
    if (!world.canPlay() || formationBlock()) return
    hud.message('')
    const others = hunterIds.filter(id => id !== exploration.activeId)
    const second = partner && others.includes(partner) ? partner : others[0]
    for (const id of others) {
      if (size === 3 || (size === 2 && id === second)) issue(id, 'regroup')
      else {
        issue(id, 'hold')
        reserve.add(id)
      }
    }
  }

  function issue(id: HunterId, order: Order) {
    if (!world.canPlay() || exploration.states[id].hp <= 0) return
    if (reserve.has(id)) {
      if (!world.safe() || !car.stopped || order === 'hold') return
      if (world.rooms.inside(exploration.activeId)) {
        hud.message('Saia do interior para chamar a reserva.')
        return
      }
      const leader = exploration.hunter.position
      const origin = seated(exploration.activeId) ? car.pose : leader
      if (!seated(id) && distance(exploration.states[id].position, origin) > 44) {
        // Recall beyond the active streaming area, on free ground behind the camera.
        const yaw = seated(exploration.activeId) ? car.pose.yaw : exploration.yaw
        const point = [0, .45, -.45, .9, -.9, 1.4, -1.4].map(offset => ({
          x: origin.x + Math.sin(yaw + offset) * 10, z: origin.z + Math.cos(yaw + offset) * 10,
        })).find(candidate => world.outsideFree(candidate, id))
        if (!point) {
          hud.message('Sem espaço para o reencontro. Tente em área aberta.')
          return
        }
        exploration.place(id, point, yaw + Math.PI)
      }
      reserve.delete(id)
    }
    companions.setOrder(id, order)
    if (order !== 'vehicle') reservations.delete(id)
    if (order === 'hold' && recovery.working === id) recovery.cancel()
    if ((order === 'follow' || order === 'regroup') && seated(id) && !seated(exploration.activeId)) {
      requestedExit.add(id)
    } else {
      requestedExit.delete(id)
    }
    world.focus()
  }

  function seated(id: HunterId) { return !!car.seatOf(id) }
  function canReach(rescuer: HunterId, target: HunterId) {
    return !seated(rescuer) && !seated(target) && world.rooms.sameSpace(rescuer, target) &&
      distance(exploration.states[rescuer].position, exploration.states[target].position) <= recoveryReach
  }

  function downedNear(id: HunterId) {
    return hunterIds.find(other => other !== id && exploration.states[other].hp === 0 && canReach(id, other))
  }

  function drillTarget() {
    const selected = hud.selectedTarget()
    const { activeId, hunter } = exploration
    if (seated(activeId) || world.rooms.inside(activeId) || distance(hunter.position, { x: 0, z: 8 }) > 12 ||
        hunterIds.some(id => exploration.states[id].hp <= 0)) return
    return hunterIds.find(id => !reserve.has(id) && (!selected || selected === id) && id !== activeId &&
      !seated(id) && !world.rooms.inside(id) && distance(hunter.position, exploration.states[id].position) <= 5)
  }

  function rescue() {
    if (!world.canPlay()) return
    const id = downedNear(exploration.activeId)
    if (!id) return
    recovery.start(exploration.activeId, id)
    hud.message(`Socorrendo ${hunters[id].name}…`)
    world.focus()
  }

  hud.drill.addEventListener('click', () => {
    if (!world.canPlay()) return
    const id = drillTarget()
    if (!id) return
    exploration.damage(id, 100)
    companions.invalidate(id)
    hud.message(`${hunters[id].name} precisa de socorro. Use R perto do caçador.`)
    hud.close()
    world.focus()
  }, { signal })
  hud.rescue.addEventListener('click', rescue, { signal })

  function parkedBox() {
    const { x, z, yaw } = car.pose
    const sine = Math.abs(Math.sin(yaw))
    const cosine = Math.abs(Math.cos(yaw))
    const width = carHalfWidth * cosine + carHalfLength * sine
    const length = carHalfWidth * sine + carHalfLength * cosine
    return { minX: x - width, maxX: x + width, minZ: z - length, maxZ: z + length }
  }

  function destination(id: HunterId, point: Point, speed: number, reach: number, activity: string): Intent {
    const inside = world.rooms.inside(id)
    const ground = world.rooms.roomFor(id)?.ground ?? world.ground
    return {
      point, ground, speed, reach, activity,
      parkedCar: inside ? undefined : parkedBox(),
      blocked(candidate) {
        if (!inside && (distanceToCar(car.pose, candidate) < hunterRadius || !world.ready(candidate.z))) return true
        const position = exploration.states[id].position
        return hunterIds.some(other => {
          if (other === id || seated(other) || !world.rooms.sameSpace(id, other)) return false
          const otherPosition = exploration.states[other].position
          const next = distance(otherPosition, candidate)
          return next < 0.61 && next < distance(otherPosition, position) - 0.00001
        })
      },
    }
  }

  function boardIntent(id: HunterId): Intent | undefined {
    const reserved = reservations.get(id)
    const seat = reserved && !car.occupant(reserved) ? reserved : seatOrder.find(candidate =>
      candidate !== 'driver' && !car.occupant(candidate) && ![...reservations].some(([other, value]) => other !== id && value === candidate))
    if (!seat) return
    reservations.set(id, seat)
    const place = exploration.states[id].position
    const sign = Math.sign(seats[seat].x)
    const box = parkedBox()
    const candidates = [sign, -sign].flatMap(side => [1.05, 1.43].map(gap =>
      pointFromCar(car.pose, { x: side * (carHalfWidth + gap), z: seats[seat].z })))
    const approach = candidates.find(point => isGroundFree(point, hunterRadius + 0.16, world.ground) &&
      isGroundFree(point, hunterRadius + 0.16, { bounds: world.ground.bounds, obstacles: [box] }))
      ?? candidates.find(point => isGroundFree(point, hunterRadius, world.ground))
    if (!approach) return
    if (car.stopped && distance(place, approach) <= 1.05 && car.board(id, place, seat)) {
      reservations.delete(id)
      companions.invalidate(id)
      world.seatsChanged()
      return
    }
    return destination(id, approach, 7.0, 0.2, car.stopped ? 'Embarcando' : 'A caminho do carro')
  }

  function intentFor(id: HunterId, order: Order): Intent | undefined {
    const leader = exploration.activeId
    if (recovery.working === id) return
    if (order === 'hold') return
    if (seated(id)) {
      if (!seated(leader) && order !== 'vehicle' && car.stopped && (crewExit || requestedExit.has(id))) {
        const point = car.leave(id, candidate => world.outsideFree(candidate, id))
        if (point) {
          exploration.place(id, point, car.pose.yaw + Math.PI)
          requestedExit.delete(id)
          companions.invalidate(id)
          world.seatsChanged()
        }
      }
      return
    }

    // Um companheiro busca a vítima, o outro mantém sua ordem atual.
    const casualty = hunterIds.find(other => exploration.states[other].hp === 0 && !seated(other))
    const responder = casualty && hunterIds.find(other => other !== leader && other !== casualty &&
      exploration.states[other].hp > 0 && !seated(other) && companions.order(other) !== 'hold')
    if (casualty && responder === id && !recovery.working && world.rooms.sameSpace(id, casualty)) {
      if (canReach(id, casualty)) {
        recovery.start(id, casualty)
        hud.message(`${hunters[id].name} está socorrendo ${hunters[casualty].name}.`)
        return
      }
      const target = exploration.states[casualty].position
      const source = exploration.states[id].position
      const angle = Math.atan2(source.z - target.z, source.x - target.x)
      const indoor = world.rooms.inside(id)
      const ground = world.rooms.roomFor(id)?.ground ?? world.ground
      const box = parkedBox()
      const approach = [0, 0.95, -0.95, 1.9, -1.9, Math.PI].map(offset => ({
        x: target.x + Math.cos(angle + offset) * 1.24,
        z: target.z + Math.sin(angle + offset) * 1.24,
      })).find(point => isGroundFree(point, 0.49, ground) &&
        (indoor || isGroundFree(point, 0.49, { bounds: ground.bounds, obstacles: [box] })) &&
        hunterIds.every(other => other === id || seated(other) || !world.rooms.sameSpace(id, other) ||
          distance(exploration.states[other].position, point) >= 0.83))
      return approach ? destination(id, approach, 6.2, 0.25, 'A caminho do ferido') : undefined
    }

    const wantsCar = seated(leader) || order === 'vehicle'
    const shouldBeInside = !wantsCar && world.rooms.inside(leader)
    if (world.rooms.inside(id) !== shouldBeInside) {
      const point = world.rooms.crossing(id)
      return point ? destination(id, point, 6.2, 0.22, 'Atravessando porta') : undefined
    }
    if (wantsCar) return boardIntent(id)

    const { position, facing } = exploration.hunter
    const member = hunterIds.filter(other => other !== leader).indexOf(id)
    const side = member ? 1 : -1
    const spread = 0.58 + visibility * 0.42
    const offX = side * 1.54 * spread
    const offZ = (-1.8 - member * 0.55) * spread
    const candidates = [
      { x: position.x + offX * Math.cos(facing) + offZ * Math.sin(facing),
        z: position.z - offX * Math.sin(facing) + offZ * Math.cos(facing) },
      { x: position.x + side * 1.5, z: position.z },
      { x: position.x, z: position.z + side * 1.55 },
      { x: position.x - side * 1.2, z: position.z + side * 0.8 },
    ]
    const ground = world.rooms.roomFor(id)?.ground ?? world.ground
    const goal = candidates.find(point => isGroundFree(point, hunterRadius + 0.14, ground) &&
      (shouldBeInside || distanceToCar(car.pose, point) > 0.85) &&
      hunterIds.every(other => other === id || seated(other) || !world.rooms.sameSpace(id, other) ||
        distance(exploration.states[other].position, point) > 0.73))
    if (!goal) return
    if (order === 'regroup' && distance(goal, exploration.states[id].position) < 1.1) companions.setOrder(id, 'follow')
    return destination(id, goal, order === 'regroup' ? 7.6 : 6.8, 0.67, order === 'regroup' ? 'Reagrupando' : visibility < 0.72 ? 'Seguindo de perto' : 'Seguindo')
  }

  return {
    rescue,
    form,
    isReserve: (id: HunterId) => reserve.has(id),
    switching(from: HunterId, to: HunterId) {
      if (recovery.working === from || recovery.working === to) recovery.cancel()
      reservations.delete(to)
      companions.invalidate(from)
      companions.invalidate(to)
    },
    boarding(driver: boolean) {
      crewExit = false
      requestedExit.clear()
      if (driver) pickup = 4.2
    },
    disembarking() { crewExit = true },
    waitingForPickup(): boolean {
      if (pickup <= 0 || !car.stopped || car.occupant('driver') !== exploration.activeId) return false
      const pending = hunterIds.some(id => id !== exploration.activeId && !seated(id) &&
        exploration.states[id].hp > 0 && companions.order(id) !== 'hold' &&
        !world.rooms.inside(id) && distance(exploration.states[id].position, car.pose) <= 14)
      if (!pending) pickup = 0
      return pending
    },
    step(dt: number, sight = 1) {
      visibility = sight
      pickup = Math.max(0, pickup - dt)
      const result = recovery.step(exploration, dt, canReach)
      if (result) {
        companions.invalidate(result)
        hud.message(`${hunters[result].name} resgatado. 35 PV.`)
      }
      companions.step(dt, intentFor, seated)
    },
    playerRecovering() { return recovery.working === exploration.activeId },
    update() {
      hud.update(id => reserve.has(id) ? 'Reserva' : companions.activity(id), world.canPlay() && !!drillTarget(),
        world.canPlay() && !!downedNear(exploration.activeId), reserve, formationBlock())
    },
  }
}
