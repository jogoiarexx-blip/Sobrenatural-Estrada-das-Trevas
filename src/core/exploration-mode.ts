import { MathUtils } from 'three'
import type { PerspectiveCamera, Scene } from 'three'
import { Exploration, hunterIds, hunterRadius, hunters as roster, isHunterId } from '../characters/exploration'
import type { HunterId } from '../characters/exploration'
import { createHunterViews } from '../characters/hunter-view'
import { createExplorationInput } from '../ui/exploration-input'
import { createVehicleHud } from '../ui/vehicle-hud'
import { createCarView, createRouteMarker } from '../vehicles/car-view'
import { distanceToCar } from '../vehicles/car-footprint'
import type { CarPose } from '../vehicles/car-footprint'
import { TrainingCar, seats } from '../vehicles/training-car'
import { TrainingRoute } from '../vehicles/training-route'
import { createInteriorAccess } from '../world/blackwood/interior-access'
import { interiorOffsetX } from '../world/blackwood/interior-view'
import { blackwoodRoute, nearestDoor } from '../world/blackwood/layout'
import { isGroundFree } from '../world/training-ground'
import type { GroundLayout, Point } from '../world/training-ground'
import { createTrainingView } from '../world/training-view'
import type { SceneResources } from '../world/scene-resources'
import type { SectorStream } from '../world/sector-stream'
import type { SceneMode } from './scene-mode'

export function createExplorationMode(
  scene: Scene,
  camera: PerspectiveCamera,
  resources: SceneResources,
  canvas: HTMLCanvasElement,
  selector: HTMLSelectElement,
  metrics: HTMLElement,
  signal: AbortSignal,
  canPlay: () => boolean,
  world?: { ground: GroundLayout; stream: SectorStream },
): SceneMode {
  const exploration = new Exploration()
  const input = createExplorationInput(canvas, signal)
  const training = world ? undefined : createTrainingView(resources.box)
  const access = world ? createInteriorAccess(scene, resources.box, signal) : undefined
  const hunters = createHunterViews()
  const car = new TrainingCar(undefined, world?.ground)
  const carView = createCarView(resources.box)
  const route = new TrainingRoute(world ? blackwoodRoute : undefined)
  const marker = createRouteMarker()
  const hud = createVehicleHud()
  for (const hunter of hunters.views.values()) scene.add(hunter.root)
  if (training) scene.add(training.root)
  scene.add(carView.root, marker.root)
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let lastSnapshot = -Infinity
  let interactHeld = false
  let doorHeld = false
  let carLook = 0

  function syncSeats() {
    for (const [id, view] of hunters.views) {
      const seat = car.seatOf(id)
      view.setSeated(!!seat)
      const parent = seat ? carView.seated : scene
      if (view.root.parent !== parent) parent.add(view.root)
      if (seat) {
        view.animate(0, 1)
        view.root.position.set(seats[seat].x, 1.23 - 1.68 * view.root.scale.y, seats[seat].z)
        view.root.rotation.y = Math.PI
      }
    }
    lastSnapshot = -Infinity
  }

  function exitPositionFree(point: Point, actor: HunterId): boolean {
    return isGroundFree(point, hunterRadius, world?.ground) &&
      (!world || world.stream.isReady(point.z, hunterRadius)) && distanceToCar(car.pose, point) >= hunterRadius &&
      hunterIds.every(id => id === actor || car.seatOf(id) ||
        Math.hypot(exploration.states[id].position.x - point.x, exploration.states[id].position.z - point.z) >= 2 * hunterRadius)
  }

  function carBlocked(pose: CarPose): boolean {
    return hunterIds.some(id => !car.seatOf(id) && !(access?.room && id === exploration.activeId) && distanceToCar(pose, exploration.states[id].position) < hunterRadius)
  }

  function interact() {
    if (!canPlay() || access?.room || access?.loading) return
    const actor = exploration.activeId
    const name = roster[actor].name
    if (!car.stopped) {
      hud.message('Pare o carro para entrar ou sair.')
      return
    }
    if (car.seatOf(actor)) {
      const point = car.leave(actor, candidate => exitPositionFree(candidate, actor))
      if (!point) {
        hud.message('Sem espaço nas portas. Estacione em um local livre.')
        return
      }
      exploration.yaw = car.pose.yaw
      exploration.place(actor, point, car.pose.yaw + Math.PI)
      hud.message(`${name} saiu do carro.`)
    } else {
      const seat = car.board(actor, exploration.hunter.position)
      if (!seat) {
        hud.message('Aproxime-se do carro para entrar.')
        return
      }
      carLook = 0
      exploration.suspend()
      hud.message(`${name} entrou. ${seats[seat].name}.`)
    }
    input.reset()
    syncSeats()
    canvas.focus({ preventScroll: true })
  }

  async function useDoor() {
    if (!access || !canPlay() || access.loading || car.seatOf(exploration.activeId)) return
    const id = exploration.activeId
    const position = exploration.hunter.position
    if (access.room) {
      const exit = access.exitNear(position)
      if (!exit) return
      const { door } = exit
      const options = [door.outside, ...[-1.2, 1.2, -2.4, 2.4].map(offset => ({
        x: door.outside.x + offset, z: door.outside.z + (door.rear ? -0.8 : 0.8),
      }))]
      const outside = options.find(point => exitPositionFree(point, id))
      if (!outside) {
        access.message('A saída está bloqueada.')
        return
      }
      access.leave()
      exploration.yaw = 0
      exploration.place(id, outside, door.rear ? Math.PI : 0)
      selector.disabled = false
    } else {
      const near = nearestDoor(position)
      if (!near) return
      input.reset()
      exploration.suspend()
      hud.clearMessage()
      selector.disabled = true
      const spawn = await access.enter(near)
      if (signal.aborted) return
      if (spawn) {
        exploration.yaw = 0
        exploration.place(id, spawn, Math.PI)
      } else {
        selector.disabled = false
      }
    }
    input.reset()
    lastSnapshot = -Infinity
    canvas.focus({ preventScroll: true })
  }

  if (isHunterId(selector.value)) exploration.select(selector.value)
  const listeners = { signal }
  selector.addEventListener('change', () => {
    if (access?.room || access?.loading) {
      selector.value = exploration.activeId
      return
    }
    if (!isHunterId(selector.value)) return
    const previous = hunters.views.get(exploration.activeId)
    previous?.animate(0, 1)
    exploration.select(selector.value)
    carLook = 0
    input.reset()
    hud.clearMessage()
    lastSnapshot = -Infinity
  }, listeners)
  hud.interact.addEventListener('click', interact, listeners)
  access?.action.addEventListener('click', () => void useDoor(), listeners)
  hud.swap.addEventListener('click', () => {
    if (!canPlay() || !car.takeWheel(exploration.activeId)) return
    hud.message(`${roster[exploration.activeId].name} assumiu a direção.`)
    carLook = 0
    input.reset()
    syncSeats()
    canvas.focus({ preventScroll: true })
  }, listeners)
  canvas.addEventListener('keydown', event => {
    if (event.repeat || event.altKey || event.metaKey || event.ctrlKey) return
    if (event.code === 'KeyF') {
      event.preventDefault()
      interact()
    } else if (event.code === 'KeyG' && access) {
      event.preventDefault()
      void useDoor()
    }
  }, listeners)

  return {
    step(elapsed) {
      const motion = input.read()
      const interactNow = motion.interact && !interactHeld
      interactHeld = motion.interact
      const doorNow = motion.door && !doorHeld
      doorHeld = motion.door
      if (interactNow) interact()
      if (doorNow) void useDoor()
      if (access?.loading) return
      const id = exploration.activeId
      const seat = car.seatOf(id)
      if (seat) {
        carLook = (carLook + motion.turn * elapsed * 1.9 + motion.look) % (Math.PI * 2)
      } else {
        const room = access?.room
        exploration.step(motion, elapsed, room ? undefined : point =>
          distanceToCar(car.pose, point) < hunterRadius || (!!world && !world.stream.isReady(point.z, hunterRadius)),
        room?.ground ?? world?.ground)
        hunters.views.get(id)!.animate(exploration.hunter.speed, elapsed)
      }
      car.step(id, seat ? motion.forward : 0, seat ? motion.right : 0, elapsed, pose =>
        carBlocked(pose) || (!!world && !world.stream.isReady(pose.z, 2.6)))
      if (car.occupant('driver')) route.update(car.pose)
    },
    reset() {
      input.reset()
      exploration.suspend()
      car.sync()
      lastSnapshot = -Infinity
    },
    placeCamera(alpha) {
      const { position, previous } = exploration.hunter
      const room = access?.room
      for (const [id, hunter] of hunters.views) {
        if (car.seatOf(id)) continue
        const state = exploration.states[id]
        const blend = id === exploration.activeId ? alpha : 1
        hunter.root.position.set(
          MathUtils.lerp(state.previous.x, state.position.x, blend) + (room && id === exploration.activeId ? interiorOffsetX : 0),
          0.065,
          MathUtils.lerp(state.previous.z, state.position.z, blend),
        )
        hunter.root.rotation.y = state.facing
      }
      const px = MathUtils.lerp(car.previous.x, car.pose.x, alpha)
      const pz = MathUtils.lerp(car.previous.z, car.pose.z, alpha)
      const heading = MathUtils.lerp(car.previous.yaw, car.pose.yaw, alpha)
      carView.root.position.set(px, 0, pz)
      carView.root.rotation.y = heading
      const seat = car.seatOf(exploration.activeId)
      const x = seat ? px : MathUtils.lerp(previous.x, position.x, alpha)
      const z = seat ? pz : MathUtils.lerp(previous.z, position.z, alpha)
      const yaw = seat ? heading + carLook : exploration.yaw
      const distance = seat ? 8.4 : reducedMotion.matches ? 6.3 : 5.8
      camera.position.set(x + Math.sin(yaw) * distance, seat ? 4.4 : 3.2, z + Math.cos(yaw) * distance)
      if (room) {
        const bounds = room.ground.bounds
        camera.position.set(
          interiorOffsetX + MathUtils.clamp(x + Math.sin(yaw) * 3.3, bounds.minX + 0.35, bounds.maxX - 0.35),
          2.22,
          MathUtils.clamp(z + Math.cos(yaw) * 3.3, bounds.minZ + 0.35, bounds.maxZ - 0.35),
        )
      }
      camera.lookAt(x + (room ? interiorOffsetX : 0), seat ? 1 : 1.25, z)
      const point = route.next
      marker.root.visible = !!point
      if (point) marker.root.position.set(point.x, 0.078, point.z)

      const now = performance.now()
      if (now - lastSnapshot >= 100) {
        hud.interact.hidden = !!room || !!access?.loading
        hud.update(car, route, seat, !room && car.withinReach(position), !canPlay())
        access?.update(!seat && !room ? nearestDoor(position) : undefined, !!access.exitNear(position), canPlay())
        metrics.dataset.room = access?.loading ? 'loading' : access?.entrance?.place.id ?? 'outdoor'
        metrics.dataset.streamingZ = (access?.entrance?.door.outside.z ?? z).toFixed(2)
        metrics.dataset.hunter = exploration.activeId
        metrics.dataset.x = (seat ? car.pose.x : position.x).toFixed(2)
        metrics.dataset.z = (seat ? car.pose.z : position.z).toFixed(2)
        metrics.dataset.yaw = yaw.toFixed(2)
        metrics.dataset.seat = seat ?? 'foot'
        metrics.dataset.carX = car.pose.x.toFixed(2)
        metrics.dataset.carZ = car.pose.z.toFixed(2)
        metrics.dataset.carYaw = car.pose.yaw.toFixed(2)
        metrics.dataset.carSpeed = car.speed.toFixed(2)
        metrics.dataset.route = String(route.index)
        lastSnapshot = now
      }
      return {
        z: access?.entrance?.door.outside.z ?? z,
        direction: room ? 0 : (seat ? car.pose.z - car.previous.z : position.z - previous.z) * (world ? 30 : 1),
      }
    },
    dispose() {
      hunters.dispose()
      carView.dispose()
      access?.leave()
      training?.dispose()
      marker.dispose()
    },
  }
}
