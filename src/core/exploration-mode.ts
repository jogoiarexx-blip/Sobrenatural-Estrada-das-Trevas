import { createPhantomCar, transmissions } from '../world/environment/phantom-car'
import { createRoadApparition } from '../world/environment/road-apparition'
import { preferences } from '../ui/preferences'
import { companionAnimation } from '../characters/animation-lod'
import { createSquareMode } from './square-mode'
import { wet, shaftRoom } from '../mine/shaft'
import { createDepthMode } from './depth-mode'
import { createEchoMode } from './echo-mode'
import { fieldCamera } from './field-camera-mode'
import { fieldTarget } from '../hunts/field-camera'
import { roadSnapshot } from '../save/road-snapshot'
import { createRiders } from '../vehicles/riders'
import { cabinCamera } from '../vehicles/cabin'
import { fuelCapacity } from '../economy/market'
import { createWatchMode } from './watch-mode'
import { createRescueMode } from './road-rescue-mode'
import { createPassengerMode } from './passenger-mode'
import { cue } from '../audio/effects'
import { transmit } from '../ui/dispatch'
import { createCrewPicker } from '../ui/crew-picker'
import { scenes } from '../missions/season'
import { roadCalls } from '../missions/crews'
import { createEpitaphMode } from './epitaph-mode'
import { createSignalMode } from './signal-mode'
import { inclineCamera, overlapsReticleRow, verticalLook } from '../characters/vertical-view'
import { atDesk } from '../world/region/roster'
import { createStreetView } from '../world/region/street-view'
import { InstancedMesh, MathUtils, Object3D, SpotLight } from 'three'
import { createNavigationHud } from '../ui/navigation-hud'
import type { PerspectiveCamera, Scene } from 'three'
import { Exploration, hunterIds, hunterRadius, hunters as roster, isHunterId } from '../characters/exploration'
import type { HunterId } from '../characters/exploration'
import { createHunterViews } from '../characters/hunter-view'
import { createExplorationInput } from '../ui/exploration-input'
import { createRegionalGps } from '../ui/regional-gps'
import { allLandmarks } from '../world/region/places'
import { visitWaypoints } from '../world/region/roads'
import { createVehicleHud } from '../ui/vehicle-hud'
import { createCarView, createRouteMarker } from '../vehicles/car-view'
import { trafficGround } from '../world/region/traffic-ground'
import { distanceToCar, overlapsCar } from '../vehicles/car-footprint'
import type { CarPose } from '../vehicles/car-footprint'
import { TrainingCar, seats } from '../vehicles/training-car'
import { TrainingRoute } from '../vehicles/training-route'
import { createInteriorAccess } from '../world/blackwood/interior-access'
import { createRoomParty } from '../world/blackwood/room-party'
import { interiorOffsetX } from '../world/blackwood/interior-view'
import { blackwoodRoute, nearestDoor } from '../world/blackwood/layout'
import { firstBarrier } from '../combat/targeting'
import { nearbyObstacles, isGroundFree, clearPath } from '../world/training-ground'
import type { GroundLayout, Point, Rectangle } from '../world/training-ground'
import { createTrainingView } from '../world/training-view'
import type { SceneResources } from '../world/scene-resources'
import type { SectorStream } from '../world/sector-stream'
import { createInteriorCaseMode } from './interior-case-mode'
import { createBroadcastMode } from './broadcast-mode'
import { createIrisMode } from './iris-mode'
import { createTrainMode } from './train-mode'
import { createMoonMode } from './moon-mode'
import { onShift } from '../missions/moon'
import { createSeasonMode } from './season-mode'
import { createNetworkMode } from './network-mode'
import { createPropertyMode } from './property-mode'
import { isProperty } from '../economy/properties'
import { createTeamMode } from './team-mode'
import { createInvestigationMode } from './investigation-mode'
import { steeringFactor } from '../progression/progression'
import { createProgressionMode } from './progression-mode'
import { createServiceMode } from './service-mode'
import { createEnvironmentMode } from './environment-mode'
import type { EnvironmentCycle } from '../world/environment/cycle'
import { createCampaignMode } from './campaign-mode'
import { createCombatMode } from './combat-mode'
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
  world?: { ground: GroundLayout; stream: SectorStream; environment: EnvironmentCycle; setWatchLight(color:number):void },
  resetClock?: () => void,
  resumeTravel=false,
  prepareRoom?: (root: Object3D) => Promise<unknown>,
): SceneMode {
  const exploration = new Exploration()
  const wheel = world ? document.querySelector<HTMLDialogElement>('#equipment-wheel') : null
  const bag = wheel?.querySelector<HTMLButtonElement>('[value=bag]')
  const qualitySelector = document.querySelector<HTMLSelectElement>('#quality')
  const flashlight = new SpotLight(0xffefd0, 32, 23, .43, .58, 1.45)
  flashlight.visible = false
  if (wheel) scene.add(flashlight, flashlight.target)
  let lightOn = false
  wheel?.querySelector('form')!.addEventListener('submit', event => {
    event.preventDefault()
    const choice = event.submitter instanceof HTMLButtonElement ? event.submitter.value : ''
    wheel.close()
    if (choice === 'light') { lightOn = !lightOn; cue('switch') }
    if (choice === 'inspect' || choice === 'emf') {
      const selector = document.querySelector<HTMLSelectElement>('#investigation-tool')!
      selector.value = choice
      selector.dispatchEvent(new Event('change'))
    }
    canvas.focus({ preventScroll: true })
    if (choice === 'bag') services?.openInventory()
  }, { signal })
  const input = createExplorationInput(canvas, signal, () => !!combat?.engaged(), !!world)
  const training = world ? undefined : createTrainingView(resources.box)
  const access = world ? createInteriorAccess(scene, resources.box, signal, resources.surfaces, prepareRoom) : undefined
  const hunters = createHunterViews(resources.surfaces)
  const readyStreet = (z: number) => !!world?.stream.isReady(z, 2.3)
  const street = world && createStreetView(scene, resources, readyStreet)
  const ground = world && street ? trafficGround(world.ground, street.traffic) : undefined
  const car = new TrainingCar(undefined, ground)
  const trafficOccupied = (box: Rectangle) => {
    if (overlapsCar(car.pose, box)) return true
    for (const id of hunterIds) {
      if (team?.isReserve(id)) continue
      const p = exploration.states[id].position
      if (p.z > box.minZ - hunterRadius && p.z < box.maxZ + hunterRadius &&
          p.x > box.minX - hunterRadius && p.x < box.maxX + hunterRadius &&
          !car.seatOf(id) && !roomParty?.inside(id)) return true
    }
    return false
  }
  const streetBlocked = (x: number, z: number) => {
    // A hunter beside the lane may be within sight but clear of the sedan.
    if (Math.hypot(x - car.pose.x, z - car.pose.z) < 3.1) return true
    for (const id of hunterIds) {
      if (team?.isReserve(id)) continue
      const p = exploration.states[id].position
      if (!car.seatOf(id) && !roomParty?.inside(id) && Math.abs(x - p.x) < 1.48 && Math.abs(z - p.z) < 2.55) return true
    }
    return false
  }
  const carView = createCarView(resources.box, resources.surfaces, resources.lighting)
  const riders = createRiders(carView.seated,hunters.views)
  const outsideProjection = {fov:camera.fov,near:camera.near}
  const cabinButton = document.querySelector<HTMLButtonElement>('#cabin-view')!
  const drivingHud = document.querySelector<HTMLElement>('#drive-hud')!
  let insideCar = false
  const shadows = new InstancedMesh(resources.ground, resources.shadow, 7)
  shadows.frustumCulled = false
  shadows.renderOrder = 2
  scene.add(shadows)
  const stamp = new Object3D()
  function shadow(x: number, z: number, yaw: number, width: number, depth: number) {
    stamp.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ')
    stamp.position.set(x, .071, z)
    stamp.scale.set(width, depth, 1)
    stamp.updateMatrix()
    shadows.setMatrixAt(shadows.count++, stamp.matrix)
  }
  const route = new TrainingRoute(world ? blackwoodRoute : undefined)
  const marker = createRouteMarker()
  const hud = createVehicleHud()
  const roomParty = access ? createRoomParty(access, exploration, exitPositionFree, allLandmarks) : undefined
  const team: ReturnType<typeof createTeamMode> | undefined = world && roomParty ? createTeamMode(exploration, car, {
    ground: ground ?? world.ground,
    rooms: roomParty,
    ready: z => world.stream.isReady(z, hunterRadius),
    outsideFree: exitPositionFree,
    seatsChanged: syncSeats,
    select: id => select(id),
    safe: () => !combat?.engaged() && !access?.loading,
    canPlay: () => canPlay() && !access?.loading,
    focus: () => canvas.focus({ preventScroll: true }),
  }, signal) : undefined
  const campaign = world ? createCampaignMode(signal) : undefined
  const combat: ReturnType<typeof createCombatMode> | undefined = world && campaign ? createCombatMode(scene, resources, exploration, {
    ground: world.ground,
    environment: world.environment,
    usable: () => canPlay() && !car.seatOf(exploration.activeId) &&
      !roomParty?.inside(exploration.activeId) && !access?.loading,
    crew: () => team!.crew,
    assisting: id => team!.nearby(id,7) && exploration.activeId !== id,
    present: () => team!.present(),
    tacticalOrder: id => team!.tacticalOrder(id),
    free: (point, id) => exitPositionFree(point, id),
    canHandoff: id => !team?.isReserve(id) && !car.seatOf(id) && !roomParty?.inside(id),
    handoff: id => select(id, true),
    inView: figure => {
      // A look and a click can arrive in the same simulation tick, before render.
      const { x, z } = exploration.hunter.position
      placeOutdoorCamera(x, z, exploration.yaw, true)
      inclineCamera(camera, pitch, x, z, Infinity)
      camera.updateMatrixWorld()
      return overlapsReticleRow(camera, figure)
    },
    ghostReady: () => investigation?.diagnosis === 'fantasma',
    focus: () => canvas.focus({ preventScroll: true }),
  }, signal, campaign) : undefined
  const field=campaign && world && combat && fieldCamera(campaign,{
    target(){
      const candidate=combat.photoSite()
      return candidate && fieldTarget(candidate.site,candidate.mask,exploration.hunter.position,ground??world.ground,car.pose)
    },
    actor:()=>exploration.activeId,
    position:()=>exploration.hunter.position,
    resume(){input.reset();resetClock?.();canvas.focus({preventScroll:true})},
  },signal)
  const services: ReturnType<typeof createServiceMode> | undefined = campaign ? createServiceMode(campaign, car, exploration, {
    room: id => roomParty?.inside(id) ? access?.entrance?.place.id : undefined,
    canOpen: () => canPlay() && !combat?.engaged() && !access?.loading,
    minute: () => Math.floor(Math.max(world?.environment.minute ?? 0, campaign.state.world?.minute ?? 0)),
    wait: when => environment?.wait(when) ?? Promise.resolve(false),
    reset() {
      resetClock?.()
      canvas.focus({ preventScroll: true })
    },
  }, signal) : undefined
  const progression = campaign ? createProgressionMode(campaign, {
    canOpen: () => canPlay() && !combat?.engaged() && !access?.loading,
    canCraft: () => !!roomParty?.inside(exploration.activeId) && (['motel', 'posto', 'garagem'].includes(access?.entrance?.place.id ?? '') ||
      (access?.entrance?.place.id === 'bunker' && !!campaign.state.estate?.bunker?.improvements.includes('workshop'))),
    canImproveCar: () => !!services?.canWorkshop(),
    atMotel: () => !!roomParty?.inside(exploration.activeId) && access?.entrance?.place.id === 'motel',
    active: () => exploration.activeId,
    reset() {
      resetClock?.()
      canvas.focus({ preventScroll: true })
    },
  }, signal) : undefined
  const investigation = world ? createInvestigationMode(scene, signal, () => {
    const id = exploration.activeId
    const canOpen = canPlay() && !combat?.engaged() && !access?.loading
    return {
      point: exploration.hunter.position,
      ground: roomParty?.roomFor(id)?.ground ?? world.ground,
      area: (roomParty?.inside(id) ? access?.entrance?.place.id : undefined) ?? 'outdoor',
      canOpen,
      usable: canOpen && !car.seatOf(id) && exploration.hunter.hp > 0,
    }
  }, () => {
    resetClock?.()
    if (!document.querySelector<HTMLDialogElement>('#investigation-journal')?.open) canvas.focus({ preventScroll: true })
  }, index => progression?.record({ type: 'journal', index, hunter: exploration.activeId })) : undefined
  const regional = world && createRegionalGps(signal, () => canPlay() && !combat?.engaged() && !access?.loading,
    () => roomParty?.inside(exploration.activeId) ? roomParty.portal!.outside
      : car.seatOf(exploration.activeId) ? car.pose : exploration.hunter.position, () => {
      resetClock?.()
      canvas.focus({ preventScroll: true })
    })
  const navigation = world && createNavigationHud()
  const environment = world && campaign && createEnvironmentMode(scene, resources, world.environment, campaign, {
    point: () => roomParty?.inside(exploration.activeId) ? undefined
      : car.seatOf(exploration.activeId) ? car.pose : exploration.hunter.position,
    usable: () => canPlay() && !combat?.engaged() && !access?.loading && exploration.hunter.hp > 0,
    stopped: () => car.stopped,
    ready: z => world.stream.isReady(z),
    flushTravel: () => services?.flush() ?? Promise.resolve(true),
    route: destination => regional?.choose(destination, true),
    focus: () => {
      input.reset()
      canvas.focus({ preventScroll: true })
    },
  }, signal)
  function propertyInterior() {
    const id = roomParty?.inside(exploration.activeId) ? access?.entrance?.place.id : undefined
    return isProperty(id) ? id : undefined
  }
  const property = campaign && createPropertyMode(campaign, {
    usable: () => canPlay() && !combat?.engaged() && !access?.loading &&
      !car.seatOf(exploration.activeId) && exploration.hunter.hp > 0,
    site() {
      if (roomParty?.inside(exploration.activeId)) return propertyInterior()
      const id = nearestDoor(exploration.hunter.position, allLandmarks)?.place.id
      return isProperty(id) ? id : undefined
    },
    inside: propertyInterior,
    canTreat: () => hunterIds.some(id => roomParty?.inside(id) && exploration.states[id].hp > 0 && exploration.states[id].hp < 75),
    treat() {
      for (const id of hunterIds) {
        const state = exploration.states[id]
        if (roomParty?.inside(id) && state.hp > 0) state.hp = Math.max(state.hp, 75)
      }
    },
    flush: () => services?.flush() ?? Promise.resolve(true),
    focus() {
      resetClock?.()
      canvas.focus({ preventScroll: true })
    },
  }, signal)
  const season = campaign && createSeasonMode(campaign, signal, {
    usable: () => canPlay() && !combat?.engaged() && !access?.loading && exploration.hunter.hp > 0,
    point: () => roomParty?.inside(exploration.activeId) || car.seatOf(exploration.activeId) ? undefined : exploration.hunter.position,
    route: destination => regional?.choose(destination, false),
    minute: () => localMinute(), weather: () => world?.environment.weather??'clear',
    form: size => team?.form(size),
    crew: () => team!.crew,
    canForm: () => !!team?.canSeparate(),
    focus() { resetClock?.(); canvas.focus({ preventScroll: true }) },
  })
  const interiorWorld = {
    room: () => roomParty?.inside(exploration.activeId) ? access?.entrance?.place.id : undefined,
    position: () => exploration.hunter.position,
    usable: () => canPlay() && !access?.loading && !combat?.engaged() && exploration.hunter.hp > 0,
  }
  const updateEpitaph = campaign && createEpitaphMode(campaign, signal, () =>
    interiorWorld.usable() && !car.seatOf(exploration.activeId)
      ? { room: interiorWorld.room() ?? 'outdoor', point: exploration.hunter.position } : undefined,
    id => { season?.clearTracking(); regional?.choose(id,false) }, () => canvas.focus({ preventScroll: true }))
  const updateCases = season && campaign && createInteriorCaseMode(scene, resources, campaign, signal, {
    ...interiorWorld, report: season.report, duo: () => team?.crew === 'partners',
  })
  const localMinute = () => Math.max(world?.environment.minute ?? 0, campaign?.state.world?.minute ?? 0)
  const iris = season && campaign && access && createIrisMode(campaign, signal, camera, {
    ...interiorWorld,
    expose: on => access.expose(on),
    follow: season.followNegatives,
    focus() { resetClock?.(); canvas.focus({ preventScroll: true }) },
  })
  const updateTrain = season && campaign && createTrainMode(campaign, signal, {
    ...interiorWorld,
    minute: localMinute,
    follow: season.followTrain,
    followGallery: season.followGallery,
    focus() { resetClock?.(); canvas.focus({ preventScroll: true }) },
  })
  const updateMoon = season && campaign && createMoonMode(campaign, signal, {
    ...interiorWorld,
    minute: localMinute,
    hunter: () => exploration.activeId,
    follow: season.followMoon,
    focus() { resetClock?.(); canvas.focus({ preventScroll: true }) },
  })
  const updateBroadcast = season && campaign && createBroadcastMode(campaign, signal, {
    ...interiorWorld,
    follow: season.followBroadcast,
    focus() { resetClock?.(); canvas.focus({ preventScroll: true }) },
  })
  document.querySelector('#gps-destination')?.addEventListener('change', () => season?.clearTracking(), { signal })
  const network = world && campaign && createNetworkMode(scene, resources, campaign, {
    usable: () => canPlay() && !combat?.engaged() && !access?.loading && exploration.hunter.hp > 0,
    position: () => car.seatOf(exploration.activeId) || roomParty?.inside(exploration.activeId)
      ? undefined : exploration.hunter.position,
    host() {
      const room = interiorWorld.room()
      const worker = atDesk(room, localMinute())
      if (worker) return { id: worker, point: exploration.hunter.position }
      if (room === 'leal') return { id: 'helena', point: exploration.hunter.position }
      if (room === 'bar' && onShift(localMinute())) return { id: 'celia', point: exploration.hunter.position }
    },
    followBroadcast: () => season?.followBroadcast(),
    followPact: () => season?.followPact(),
    outdoorView: () => roomParty?.inside(exploration.activeId) ? undefined
      : car.seatOf(exploration.activeId) ? car.pose : exploration.hunter.position,
    minute: () => Math.max(world.environment.minute, campaign.state.world?.minute ?? 0),
    ready: z => world.stream.isReady(z),
    focus() {
      resetClock?.()
      canvas.focus({ preventScroll: true })
    },
  }, signal)
  const focus = () => { resetClock?.(); canvas.focus({preventScroll:true}) }
  const openPicker = team && campaign && createCrewPicker(exploration,car,signal,{
    select, canSelect: selectable, crew: () => team.crew, focus,
    usable: () => canPlay() && !combat?.engaged() && !access?.loading,
    brief: () => scenes[campaign.state.season?.step ?? 0],
  })
  const square = campaign && season && world && createSquareMode(scene,resources.box,campaign,{
    position:()=>exploration.hunter.position,minute:localMinute,ready:readyStreet,focus,
    outside:()=>!interiorWorld.room(),finish:season.finishSquare,
    usable:()=>interiorWorld.usable()&&!interiorWorld.room()&&!car.seatOf(exploration.activeId),
  },signal)
  const signals = team && campaign && season && street && createSignalMode(scene,resources,campaign,signal,{
    team, residents:street.residents, minute:localMinute, focus, follow: season.followSignal,
    position: () => exploration.hunter.position, active: () => exploration.activeId,
    ready: readyStreet, outside: () => !interiorWorld.room(), usable: () => interiorWorld.usable() && !interiorWorld.room() && !car.seatOf(exploration.activeId),
    route: destination => { season.clearTracking(); regional?.choose(destination,false) },
  })
  const ride = world && campaign && season && createPassengerMode(scene,carView.seated,resources,car,campaign,world.environment,signal,{
    driver: () => interiorWorld.usable() && car.occupant('driver')===exploration.activeId,
    seated: () => canPlay() && !!car.seatOf(exploration.activeId),
    ready: readyStreet, outside: () => !interiorWorld.room(), focus,
    follow: season.followPassenger, flush: () => services?.flush() ?? Promise.resolve(true),
  })
  const depth = world && campaign && season && createDepthMode(scene,resources.box,campaign,exploration,{
    room:interiorWorld.room, usable:interiorWorld.usable, focus, finish:season.finishDepths,
    light:()=>lightOn, toggle:()=>{lightOn=!lightOn;cue('switch')},
  },signal,resources.surfaces,down=>{
    if (!roomParty?.ride(down)) return false
    pitch=0
    cameraYaw.clear()
    input.reset()
    lastSnapshot=-Infinity
    return true
  })
  const echo = world && investigation && campaign && season && createEchoMode(scene,resources,campaign,world.ground,{
    point:interiorWorld.position, ready:readyStreet, outside:()=>!interiorWorld.room(),
    usable:()=>!car.seatOf(exploration.activeId) && interiorWorld.usable(),
    selected:()=>investigation.detector, motel:()=>investigation.power, focus, follow:season.followEcho,
  },signal)
  const watch = world && campaign && season && createWatchMode(scene,resources,campaign,{
    position:interiorWorld.position, room:interiorWorld.room, ready:readyStreet,
    usable:()=>!car.seatOf(exploration.activeId) && interiorWorld.usable(), actor:()=>exploration.activeId,
    focus, setLight:world.setWatchLight, terminal:season.openWatch, follow:season.followWatch, flush:()=>services?.flush() ?? Promise.resolve(true),
  },signal)
  const rescue = world && campaign && season && createRescueMode(scene,carView.seated,resources,car,campaign,{
    position:interiorWorld.position, ready:readyStreet, outside:()=>!interiorWorld.room(),
    usable:()=>!car.seatOf(exploration.activeId) && !interiorWorld.room() && interiorWorld.usable(),
    follow:season.followRescue, focus, flush:()=>services?.flush() ?? Promise.resolve(true),
  },signal)
  let lastChapter: number | undefined
  const cameraYaw = new Map<HunterId, number>()
  for (const hunter of hunters.views.values()) scene.add(hunter.root)
  if (training) scene.add(training.root)
  scene.add(carView.root, marker.root)
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let lastSnapshot = -Infinity
  const partnerStride = {jim:0, sam:0, bob:0}
  const partnerAnimation = {jim:companionAnimation(), sam:companionAnimation(), bob:companionAnimation()}
  let stride = 0
  let engineInterval = 0
  const heard = {bob:new Set<number>(), partners:new Set<number>()}
  let braking = false
  let streamStops = 0
  let interactHeld = false
  let doorHeld = false
  const apparition = world && createRoadApparition(scene,resources,readyStreet,
    (from,to)=>clearPath(from,to,world.ground), (pan,line)=>{
      cue('roadWhisper',pan,.6)
      if (!document.querySelector('#radio-line')?.hasAttribute('hidden')) return
      const actor = exploration.activeId
      const other = hunterIds.find(id=>id!==actor && !team?.isReserve(id) && exploration.states[id].hp>0)
      const remote = other && (roomParty?.inside(other) || (!!car.seatOf(actor)!==!!car.seatOf(other)) ||
        (!car.seatOf(actor) && Math.hypot(exploration.hunter.position.x-exploration.states[other].position.x,
          exploration.hunter.position.z-exploration.states[other].position.z)>12))
      transmit(roster[other ?? actor].name + (remote ? ' · Rádio' : ''),line,false)
    })
  const frequency = 'Frequência 17'
  const radioLine = document.querySelector<HTMLElement>('#radio-line')
  let pendingSignal = '', signalTime = 0
  const phantom = world && createPhantomCar(scene,resources,readyStreet,(phase,pan)=>{
    if (!radioLine || (!radioLine.hidden && radioLine.querySelector('strong')?.textContent!==frequency)) return
    cue('radioDrift',pan,.62,phase==='escaped' ? .75 : 1)
    pendingSignal = transmissions[phase]
    signalTime = 6
  })
  let carLook = 0
  let pitch = 0

  function placeOutdoorCamera(x: number, z: number, yaw: number, shoulder: boolean) {
    if (!world) return
    if (shoulder) {
      const sine = Math.sin(yaw), cosine = Math.cos(yaw)
      camera.position.set(x + sine * 3.1 + cosine * .68, 1.72, z + cosine * 3.1 - sine * .68)
      camera.lookAt(x - sine * 21, 1.42, z - cosine * 21)
    }
    const dx = camera.position.x - x, dz = camera.position.z - z
    const length = Math.hypot(dx, dz)
    const walls = nearbyObstacles(world.ground, Math.min(z, z + dz), Math.max(z, z + dz))
    const hit = firstBarrier({ x, z }, { x: dx / length, z: dz / length }, walls, length)
    if (hit < length) {
      const factor = Math.max(.05, hit - .26) / length
      camera.position.x = x + dx * factor
      camera.position.z = z + dz * factor
      if (!shoulder) camera.lookAt(x, 1.63, z)
    }
  }

  function setCabin(value:boolean) {
    if (value === insideCar) return
    insideCar = value
    carLook = pitch = 0
    camera.near = value ? .035 : outsideProjection.near
    camera.fov = value ? 77 : outsideProjection.fov
    camera.updateProjectionMatrix()
    carView.inside(value)
    drivingHud.toggleAttribute('data-inside',value)
    cabinButton.setAttribute('aria-pressed',String(value))
    cabinButton.textContent = value ? 'Y · Câmera externa' : 'Y · Ver cabine'
    lastSnapshot = -Infinity
  }

  function toggleCabin() {
    if (!canPlay() || !car.seatOf(exploration.activeId)) return
    setCabin(!insideCar)
    canvas.focus({preventScroll:true})
  }

  function syncSeats() {
    if (!car.seatOf(exploration.activeId)) setCabin(false)
    lastSnapshot = -Infinity
  }

  function exitPositionFree(point: Point, actor: HunterId): boolean {
    return isGroundFree(point, hunterRadius, ground) &&
      (!world || world.stream.isReady(point.z, hunterRadius)) && distanceToCar(car.pose, point) >= hunterRadius &&
      hunterIds.every(id => id === actor || team?.isReserve(id) || car.seatOf(id) || roomParty?.inside(id) ||
        Math.hypot(exploration.states[id].position.x - point.x, exploration.states[id].position.z - point.z) >= 2 * hunterRadius)
  }

  function carBlocked(pose: CarPose): boolean {
    return hunterIds.some(id => !team?.isReserve(id) && !car.seatOf(id) && !roomParty?.inside(id) && distanceToCar(pose, exploration.states[id].position) < hunterRadius)
  }

  // Reuse the same handlers and availability checks as pointer input.
  const actions = ['epitaph-action','square-action','depth-action','echo-action','watch-action','rescue-action','passenger-action','signal-action', 'iris-action', 'train-action', 'moon-action', 'broadcast-action', 'case-action', 'investigate-action', 'hunt-action', 'photo-action', 'drawer-action', 'tap-action', 'place-action', 'local-service', 'room-light', 'team-rescue',
    'contact-action', 'road-event-action', 'vehicle-action', 'neighbor-action'].map(id =>
    document.getElementById(id) as HTMLButtonElement)
  let primary: HTMLButtonElement | undefined
  function refreshAction() {
    // A swap and an interaction can arrive between consecutive HUD snapshots.
    updateEpitaph?.()
    square?.update(metrics)
    signals?.update(metrics)
    ride?.update(metrics)
    watch?.update(metrics)
    rescue?.update(metrics)
    const next = canPlay() ? actions.find(button => !button.disabled && !button.closest('[hidden]')) : undefined
    if (next !== primary) {
      primary?.removeAttribute('data-primary')
      primary = next
      primary?.setAttribute('data-primary', world ? 'E' : 'X')
    }
    return primary
  }

  function interact() {
    if (!canPlay() || combat?.engaged() || roomParty?.inside(exploration.activeId) || access?.loading) return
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
      team?.disembarking()
      cue('carDoor')
      hud.message(`${name} saiu do carro.`)
    } else {
      const seat = car.board(actor, exploration.hunter.position)
      if (!seat) {
        hud.message('Aproxime-se do carro para entrar.')
        return
      }
      carLook = pitch = 0
      exploration.suspend()
      team?.boarding(seat === 'driver')
      cue(seat === 'driver' ? 'ignition' : 'carDoor')
      hud.message(`${name} entrou. ${seats[seat].name}.`)
    }
    input.reset()
    syncSeats()
    canvas.focus({ preventScroll: true })
  }

  async function useDoor() {
    if (!roomParty || !canPlay() || combat?.engaged() || access?.loading || car.seatOf(exploration.activeId)) return
    const id = exploration.activeId
    input.reset()
    exploration.suspend()
    hud.clearMessage()
    if (!roomParty.inside(id) && nearestDoor(exploration.hunter.position, allLandmarks)?.place.id === 'bunker' &&
        !campaign?.state.estate?.bunker) {
      property?.show()
      return
    }
    const passed = await roomParty.use(id)
    if (signal.aborted) return
    if (passed) {
      document.dispatchEvent(new CustomEvent('field-cue', { detail: 'door' }))
      pitch = 0
      exploration.yaw = 0
      input.reset()
    }
    lastSnapshot = -Infinity
    canvas.focus({ preventScroll: true })
  }

  function selectable(id: HunterId): boolean {
    if (id === exploration.activeId) return true
    if (team?.isReserve(id)) return team.canSeparate()
    return exploration.states[id].hp > 0 && !access?.loading &&
      (!roomParty || roomParty.sameSpace(exploration.activeId, id)) &&
      (!team || car.stopped || (!car.seatOf(exploration.activeId) && !car.seatOf(id)))
  }

  function select(id: HunterId, emergency = false):void {
    const previous = exploration.activeId
    if (previous === id || !selectable(id) || (!emergency && combat && !combat.canSwitch())) {
      if (team?.isReserve(id)) transmit('Equipe','Para trocar de grupo, desembarque, cuide dos feridos e saia para um local seguro.')
      selector.value = previous
      return
    }
    hunters.views.get(previous)?.animate(0, 1)
    cameraYaw.set(previous, exploration.yaw)
    exploration.select(id)
    if (!car.seatOf(id)) setCabin(false)
    if (team) exploration.yaw = cameraYaw.get(id) ?? 0
    selector.value = id
    team?.switching(previous, id)
    if (team) {
      cue(id)
      transmit(roster[id].name, team.crew === 'trio' ? 'Estamos juntos. Eu assumo.' :
        id === 'bob' ? 'Vou conferir essa frequência sozinho.' : id === 'jim' ? 'Sam, vem comigo.' : 'Jim, vou na frente.',false)
      canvas.focus({preventScroll:true})
    }
    combat?.switching(previous)
    carLook = pitch = 0
    input.reset()
    hud.clearMessage()
    lastSnapshot = -Infinity
  }

  if (team) selector.value = exploration.activeId
  else if (isHunterId(selector.value)) exploration.select(selector.value)
  const listeners = { signal }
  selector.addEventListener('change', () => {
    if (isHunterId(selector.value)) select(selector.value)
  }, listeners)
  const photo = document.querySelector<HTMLDialogElement>('#cabin-photo')!
  const front = photo.querySelector('figure')!
  const back = photo.querySelector('blockquote')!
  const flip = photo.querySelector('button')!
  function showBack(visible: boolean) {
    front.hidden = visible
    back.hidden = !visible
    flip.textContent = visible ? 'Ver frente' : 'Ver verso'
  }
  flip.addEventListener('click', () => showBack(!!back.hidden), listeners)
  photo.addEventListener('close', () => {
    input.reset()
    canvas.focus({ preventScroll: true })
  }, listeners)
  document.getElementById('drawer-action')!.addEventListener('click', () => {
    if (!canPlay() || !roomParty?.inside(exploration.activeId)) return
    access?.toggleDrawer(exploration.hunter.position)
    cue('drawer')
    canvas.focus({ preventScroll: true })
  }, listeners)
  document.getElementById('photo-action')!.addEventListener('click', () => {
    if (!canPlay() || !roomParty?.inside(exploration.activeId) || !access?.canExamine(exploration.hunter.position)) return
    input.reset()
    showBack(false)
    photo.showModal()
  }, listeners)
  document.getElementById('tap-action')!.addEventListener('click', () => {
    if (!canPlay() || !roomParty?.inside(exploration.activeId)) return
    access?.toggleTap(exploration.hunter.position)
    canvas.focus({ preventScroll: true })
  }, listeners)
  document.getElementById('room-light')!.addEventListener('click', () => {
    if (!canPlay() || !roomParty?.inside(exploration.activeId)) return
    access?.toggleLight(exploration.hunter.position)
    canvas.focus({ preventScroll: true })
  }, listeners)
  hud.interact.addEventListener('click', interact, listeners)
  access?.action.addEventListener('click', () => void useDoor(), listeners)
  cabinButton.addEventListener('click',toggleCabin,listeners)
  hud.swap.addEventListener('click', () => {
    if (!canPlay() || !car.takeWheel(exploration.activeId)) return
    team?.boarding(true)
    hud.message(`${roster[exploration.activeId].name} assumiu a direção.`)
    carLook = 0
    input.reset()
    syncSeats()
    canvas.focus({ preventScroll: true })
  }, listeners)
  canvas.addEventListener('keydown', event => {
    if (event.repeat || event.altKey || event.metaKey || event.ctrlKey) return
    if (event.code === 'KeyY' && car.seatOf(exploration.activeId)) {
      event.preventDefault()
      toggleCabin()
    } else if (event.code === 'KeyY' && wheel && canPlay() && !access?.loading && !combat?.engaged() && !car.seatOf(exploration.activeId)) {
      event.preventDefault()
      const tool = document.querySelector<HTMLSelectElement>('#investigation-tool')!.value
      for (const item of wheel.querySelectorAll<HTMLButtonElement>('button:not([value=close])')) {
        item.setAttribute('aria-pressed', String(item.value === 'light' ? lightOn : item.value === tool))
      }
      if (bag) bag.disabled = !campaign?.ready
      input.reset()
      wheel.showModal()
    } else if (event.code === 'KeyT' && rescue && !combat?.engaged()) {
      event.preventDefault()
      rescue.open()
    } else if (event.code === 'KeyC' && ride && car.seatOf(exploration.activeId)) {
      event.preventDefault()
      ride.tune()
    } else if (event.code==='KeyC' && field && !combat?.engaged()) {
      field.open()
    } else if (ride?.rock && (event.key === '[' || event.key === ']') && car.seatOf(exploration.activeId)) {
      event.preventDefault()
      ride.skip(event.key === '[' ? -1 : 1)
    } else if (event.code === 'KeyO' && openPicker) {
      event.preventDefault()
      openPicker()
    } else if (event.code === 'KeyX' || (world && event.code === 'KeyE')) {
      event.preventDefault()
      refreshAction()?.click()
    } else if (event.code === 'KeyF') {
      event.preventDefault()
      if (depth && interiorWorld.room()==='galeria') depth.toggle()
      else interact()
    } else if (event.code === 'KeyG' && access) {
      event.preventDefault()
      void useDoor()
    } else if (event.code === 'KeyB' && combat) {
      event.preventDefault()
      combat.interactHunt()
    } else if (event.code === 'KeyN' && season) {
      event.preventDefault()
      season.open()
    } else if (event.code === 'KeyV' && network) {
      event.preventDefault()
      network.open()
    } else if (event.code === 'KeyU' && property) {
      event.preventDefault()
      property.show()
    } else if (event.code === 'KeyP' && progression) {
      event.preventDefault()
      progression.open()
    } else if (event.code === 'KeyL' && services) {
      event.preventDefault()
      services.open()
    } else if (event.code === 'KeyH' && environment) {
      event.preventDefault()
      void environment.interact()
    } else if (event.code === 'KeyM' && regional) {
      event.preventDefault()
      regional.show()
    } else if (event.code === 'KeyJ' && investigation) {
      event.preventDefault()
      investigation.open()
    } else if (event.code === 'KeyI' && investigation) {
      event.preventDefault()
      if (!echo?.inspect()) investigation.inspect()
    } else if (event.code === 'KeyR' && team && canPlay()) {
      event.preventDefault()
      team.rescue()
    } else if (team && canPlay()) {
      const index = ['Digit1', 'Digit2', 'Digit3'].indexOf(event.code)
      const id = hunterIds[index]
      if (id) {
        event.preventDefault()
        select(id)
      }
    }
  }, listeners)

  let streetX=0,streetZ=0,indoors=false
  let journey:ReturnType<typeof roadSnapshot>|undefined
  const loaded = campaign?.loaded.then(()=>{
    if(signal.aborted || !team || !campaign || !world) return
    journey=roadSnapshot(campaign.state.seed,exploration,car,world.ground,()=>team.crew,
      ()=>!access?.loading && !combat?.engaged() && hunterIds.every(id=>!roomParty?.inside(id)),signal)
    if(resumeTravel && journey.restore(team.restoreCrew)){
      selector.value=exploration.activeId
      syncSeats()
    }
  })
  return {
    shaderLight: wheel ? flashlight : undefined,
    loaded,
    afterRender(){field?.exposeView(canvas)},
    drawStreet(frustum){street?.draw(streetX,streetZ,indoors,frustum)},
    step(elapsed) {
      journey?.tick(elapsed)
      const motion = input.read()
      const interactNow = motion.interact && !interactHeld
      interactHeld = motion.interact
      const doorNow = motion.door && !doorHeld
      doorHeld = motion.door
      if (interactNow) {
        if (world) refreshAction()?.click()
        else interact()
      }
      if (doorNow) void useDoor()
      if (access?.loading) return
      const id = exploration.activeId
      const seat = car.seatOf(id)
      const room = roomParty?.roomFor(id)
      environment?.step(elapsed, room ? roomParty?.portal?.outside.z ?? 8 : seat ? car.pose.z : exploration.hunter.position.z,
        !combat?.engaged())
      if (world && !room) street?.step(elapsed, seat ? car.pose : exploration.hunter.position, world.environment, readyStreet, streetBlocked, trafficOccupied,campaign?.state.shaft==='safe',
        combat?.streetThreats, (a,b)=>clearPath(a,b,world.ground), Math.abs(car.speed)>5 ? {x:car.pose.x,z:car.pose.z,radius:5} : undefined)
      const healing = !!team?.playerRecovering()
      if (world && campaign) apparition?.step(elapsed,world.environment.minute,campaign.state.seed,
        seat ? car.pose : exploration.hunter.position, seat ? car.pose.yaw+carLook : exploration.yaw,
        !!room || !!access?.loading || healing || !!combat?.engaged(),reducedMotion.matches)
      if (world) phantom?.step(elapsed,world.environment.minute,car.pose,car.speed,
        seat==='driver' && !room && !healing && !combat?.engaged() && !apparition?.visible,reducedMotion.matches)
      if (pendingSignal && radioLine) {
        signalTime -= elapsed
        if (signalTime<=0 || seat!=='driver' || healing || combat?.engaged() ||
          (!radioLine.hidden && radioLine.querySelector('strong')?.textContent!==frequency)) pendingSignal = ''
        else if (radioLine.hidden) {
          transmit(frequency,pendingSignal,false)
          pendingSignal = ''
        }
      }
      const canFight = !seat && !room && !healing
      const dodge = combat?.prepare(motion, elapsed, canFight)
      if (combat?.aiming && preferences.aimSpeed !== 100) {
        const factor = preferences.aimSpeed / 100
        motion.look *= factor
        motion.turn *= factor
        motion.rise *= factor
        motion.tilt *= factor
      }
      pitch = verticalLook(pitch, motion, elapsed)
      const walkBlocked = (point: Point) => distanceToCar(car.pose, point) < hunterRadius ||
        (!!world && !world.stream.isReady(point.z, hunterRadius))
      if (seat) {
        const next = carLook + motion.turn * elapsed * 1.9 + motion.look
        carLook = insideCar ? motion.center ? 0 : MathUtils.clamp(next,-1.58,1.58) : next % (Math.PI * 2)
        if (insideCar) pitch = MathUtils.clamp(pitch,-.64,.55)
      } else {
        if (dodge) {
          exploration.move(id, dodge, elapsed, walkBlocked, ground)
        } else {
          const water=room===shaftRoom && wet(exploration.hunter.position,campaign?.state.shaft)
          const pace = healing ? 0 : motion.crouch ? .43 : water ? .68 : combat?.aiming ? 0.56 : 1
          const move = pace === 1 ? motion : { ...motion, right: motion.right * pace, forward: motion.forward * pace, sprint: false }
          exploration.step(move, elapsed, room ? undefined : walkBlocked, room?.ground ?? ground)
        }
      }
      depth?.step(elapsed,room,pitch,motion.crouch)
      combat?.actions(motion, elapsed, canFight, point =>
        distanceToCar(car.pose, point) < 0.72 || (!!world && !world.stream.isReady(point.z, 0.72)))
      const active = exploration.activeId
      if (world && (engineInterval -= elapsed) <= 0) {
        engineInterval = .2
        if (team && seat === 'driver' && car.speed > 1) {
          const group = team.crew === 'bob' ? 'bob' : 'partners'
          const call = roadCalls.find(entry => Math.abs(car.pose.z-entry.z) < 8 && !heard[group].has(entry.z))
          if (call) {
            heard[group].add(call.z)
            const other = active === 'sam' ? 'jim' : 'sam'
            transmit(roster[other].name + (car.seatOf(other) ? '' : ' · Rádio'),call[group])
          }
        }
        document.dispatchEvent(new CustomEvent('soundscape', {detail:{
          rock: !!seat && ride?.rock,
          speed: seat && services?.fuel ? car.speed : undefined, weather: room ? undefined : world.environment.weather,
        }}))
      }
      if (world && !seat && exploration.hunter.speed > .2 && !dodge) {
        stride += exploration.hunter.speed * elapsed
        if (stride > (motion.sprint ? 1.65 : 1.22)) {
          stride = 0
          const surface = room ? 'floor' : Math.abs(exploration.hunter.position.x) < 5 ? 'road' : 'earth'
          if (room===shaftRoom && wet(exploration.hunter.position,campaign?.state.shaft)) cue('splash')
          else document.dispatchEvent(new CustomEvent('footstep', { detail: { surface, quiet: motion.crouch } }))
        }
      }
      if (!car.seatOf(active)) {
        const pose = combat?.pose()
        if (combat?.aiming || (pose && pose.clip !== 'dodge')) exploration.hunter.facing = exploration.yaw + Math.PI
        const strafe = combat?.aiming && !dodge && exploration.hunter.speed > .01
        hunters.views.get(active)!.animate(exploration.hunter.speed, elapsed, pose, motion.crouch && !dodge, pitch,
          strafe ? motion.right : 0, strafe ? motion.forward : 1)
      }
      team?.step(elapsed, room ? 1 : world?.environment.visibility, combat?.fieldTask)
      if (team) for (const other of hunterIds) {
        const state = exploration.states[other]
        if (other !== id && !team.isReserve(other) && !car.seatOf(other) && state.hp > 0 &&
            roomParty?.sameSpace(id,other)) {
          const ear = seat ? car.pose : exploration.hunter.position
          const dx = state.position.x-ear.x, dz = state.position.z-ear.z
          const range = Math.hypot(dx,dz)
          const support = combat?.supportPose(other)
          const visualDt = partnerAnimation[other].step(elapsed, range, !!support)
          if (visualDt !== undefined) hunters.views.get(other)!.animate(state.speed, visualDt, support)
          if (range < 9 && state.speed > .2 && (partnerStride[other] += elapsed * state.speed) >= 1.45) {
            partnerStride[other] = 0
            const pan = (dx*Math.cos(exploration.yaw) - dz*Math.sin(exploration.yaw)) / Math.max(2,range)
            cue(room ? 'floor' : Math.abs(state.position.x) < 5 ? 'road' : 'earth',pan,(1-range/9)*.34,other==='sam'?1.12:.89)
          }
        } else partnerAnimation[other].reset()
      }
      const canDrive = !services || services.fuel > 0
      if (!canDrive) car.speed = 0
      const x = car.pose.x
      const z = car.pose.z
      const impact = car.step(id, canDrive && seat && !team?.waitingForPickup() ? motion.forward : 0, seat ? motion.right : 0, elapsed, pose => {
        if (carBlocked(pose)) return true
        if (world && !world.stream.isReady(pose.z, 2.6)) {
          streamStops++
          return true
        }
        return false
      }, services?.speedFactor,
        campaign && seat === 'driver' && motion.right ? steeringFactor(campaign.state.progression, id) : 1,
      world?.environment.grip)
      const metres = Math.hypot(car.pose.x - x, car.pose.z - z)
      const driving = seat === 'driver'
      const slowing = driving && motion.forward * car.speed < 0
      if (slowing && !braking && Math.abs(car.speed) > 5) cue('brake')
      if (impact > 1) cue('impact')
      braking = slowing
      carView.drive(metres * Math.sign(car.speed), driving ? car.steering : 0, slowing)
      services?.track(metres, impact, elapsed)
      const driver = car.occupant('driver')
      if (!room) regional?.gps.update(seat ? car.pose : exploration.hunter.position, elapsed)
      if (driver) {
        if (x !== car.pose.x || z !== car.pose.z) {
          progression?.arrive(x, z, car.pose, driver)
          if (progression) for (const {index, point} of visitWaypoints) {
            const inside = Math.hypot(car.pose.x - point.x, car.pose.z - point.z) <= 9
            if (inside && Math.hypot(x - point.x, z - point.z) > 9) {
              progression.record({ type: 'regionalRoute', index, hunter: driver })
            }
          }
        }
        const previousCheckpoint = route.index
        route.update(car.pose)
        if (progression && route.index > previousCheckpoint) {
          progression.record({ type: 'route', index: previousCheckpoint, hunter: driver })
        }
      }
    },
    reset() {
      input.reset()
      exploration.suspend()
      car.sync()
      lastSnapshot = -Infinity
    },
    placeCamera(alpha) {
      const { position, previous } = exploration.hunter
      const room = roomParty?.roomFor(exploration.activeId)
      for (const [id, hunter] of hunters.views) {
        if (car.seatOf(id)) continue
        const state = exploration.states[id]
        const blend = id === exploration.activeId || !!team ? alpha : 1
        hunter.root.rotation.z = state.hp <= 0 ? Math.PI * 0.46 : 0
        hunter.root.position.set(
          MathUtils.lerp(state.previous.x, state.position.x, blend) + (roomParty?.inside(id) ? interiorOffsetX : 0),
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
      const yawStep = car.pose.yaw - car.previous.yaw
      const roll = MathUtils.clamp(yawStep * car.speed * .14, -.045, .045)
      carView.root.rotation.z = reducedMotion.matches ? 0 : roll
      const seat = car.seatOf(exploration.activeId)
      if (!seat && insideCar) setCabin(false)
      riders.update(car,carView.interior.steering,insideCar ? exploration.activeId : undefined)
      carView.interior.instruments.update(insideCar,car.speed,(services?.fuel ?? fuelCapacity)/fuelCapacity,ride?.station ?? 0)
      const x = seat ? px : MathUtils.lerp(previous.x, position.x, alpha)
      const z = seat ? pz : MathUtils.lerp(previous.z, position.z, alpha)
      streetX=x
      streetZ=z
      indoors=!!room
      const yaw = seat ? heading + carLook : exploration.yaw
      // Open a sightline over the shoulder when approaching someone head on.
      const speaker = !room && !seat && !combat?.aiming && network?.speaker(position)
      const sine = Math.sin(yaw), cosine = Math.cos(yaw)
      let talk = 0
      if (speaker) {
        const dx = speaker.x - x, dz = speaker.z - z
        const forward = -sine * dx - cosine * dz
        talk = MathUtils.smoothstep(forward, -.1, .68) * (1 - MathUtils.smoothstep(Math.hypot(dx, dz), 2.5, 6))
      }
      const distance = seat ? 7.25 : MathUtils.lerp(reducedMotion.matches ? 6.3 : 5.8, 2.35, talk)
      camera.position.set(x + Math.sin(yaw) * distance, seat ? 3.25 : 2.85, z + Math.cos(yaw) * distance)
      if (room) {
        const bounds = room.ground.bounds
        camera.position.set(
          interiorOffsetX + MathUtils.clamp(x + Math.sin(yaw) * 3.3 + Math.cos(yaw) * .68, bounds.minX + 0.35, bounds.maxX - 0.35),
          2.22,
          MathUtils.clamp(z + Math.cos(yaw) * 3.3 - Math.sin(yaw) * .68, bounds.minZ + 0.35, bounds.maxZ - 0.35),
        )
        if (room.cameraWalls.length) {
          const dx = camera.position.x - interiorOffsetX - x
          const dz = camera.position.z - z
          const len = Math.hypot(dx, dz)
          if (len > .001) {
            const limit = firstBarrier({ x, z }, { x: dx / len, z: dz / len }, room.cameraWalls, len)
            if (limit < len) {
              const scale = Math.max(.05, limit - .24) / len
              camera.position.x = interiorOffsetX + x + scale * dx
              camera.position.z = z + scale * dz
            }
          }
        }
        camera.lookAt(interiorOffsetX + x - Math.sin(yaw) * 1.6, 1.12, z - Math.cos(yaw) * 1.6)
      } else {
        camera.position.x += cosine * talk * 3.12
        camera.position.z -= sine * talk * 3.12
        camera.lookAt(x - sine * talk, seat ? 1.5 : 1.63 - talk * .37, z - cosine * talk)
      }
      if (seat && insideCar) cabinCamera(camera,carView.root,seat,carLook,pitch)
      else {
        if (world && !room) placeOutdoorCamera(x, z, yaw, !!combat?.aiming)
        inclineCamera(camera, pitch, x + (room ? interiorOffsetX : 0), z, room?.height ?? Infinity)
      }
      square?.frame(world!.environment.elapsed,reducedMotion.matches)
      echo?.frame(world!.environment.elapsed,reducedMotion.matches)
      watch?.frame(z,world!.environment.elapsed,reducedMotion.matches)
      const photographing=!!field?.frame(camera)
      const framing = photographing || !!iris?.frame() || !!rescue?.frame(camera,z,reducedMotion.matches,world!.environment.elapsed)
      const headlamps = !!seat && !!world && !room && !framing &&
        (world.environment.period !== 'day' || world.environment.mist > .22)
      const projected = headlamps && qualitySelector?.value === 'low'
      if (projected) resources.lighting.roadBeam.value.set(px,pz,-Math.sin(heading),-Math.cos(heading))
      else resources.lighting.roadBeam.value.set(0,0,0,0)
      flashlight.visible = (headlamps && !projected) || (lightOn && !seat && !framing)
      carView.lights.color.setScalar(headlamps ? 2.5 : 1)
      if (headlamps && !projected) {
        const dx = -Math.sin(heading), dz = -Math.cos(heading)
        flashlight.position.set(px+dx*2.28,.84,pz+dz*2.28)
        flashlight.target.position.set(px+dx*20,.08,pz+dz*20)
        flashlight.color.setHex(0xffe1a8)
        flashlight.intensity = 145
        flashlight.distance = 46
        flashlight.angle = .39
        flashlight.penumbra = .72
      } else if (flashlight.visible) {
        flashlight.color.setHex(0xffefd0)
        flashlight.intensity = room ? 29 : 48
        flashlight.distance = room ? 19 : 31
        flashlight.angle = combat?.aiming ? .29 : room ? .54 : .45
        flashlight.penumbra = .76
        const originX = x + (room ? interiorOffsetX : 0)
        flashlight.position.set(originX + Math.cos(yaw) * .24, 1.47, z - Math.sin(yaw) * .24)
        const reach = 8 * Math.cos(pitch)
        flashlight.target.position.set(originX - sine * reach, .78 + 8 * Math.sin(pitch), z - cosine * reach)
      }
      shadows.count = 0
      if (!room) shadow(px, pz, heading, 3.8, 7.3)
      for (const [id, hunter] of hunters.views) {
        const tooClose = !seat && Math.hypot(hunter.root.position.x - camera.position.x,
          hunter.root.position.z - camera.position.z) < .84
        hunter.root.visible = !car.seatOf(id) && !team?.isReserve(id) && !framing && !tooClose && !(combat?.aiming && id !== exploration.activeId && !car.seatOf(id) &&
          Math.hypot(hunter.root.position.x - camera.position.x, hunter.root.position.z - camera.position.z) < 2.2)
        if (hunter.model && hunter.root.visible) hunter.model.detail(hunter.root.position.distanceTo(camera.position))
        if (hunter.root.visible && !car.seatOf(id) && !room && !roomParty?.inside(id)) {
          shadow(hunter.root.position.x, hunter.root.position.z, 0, 1.48, 1.13)
          shadow(hunter.root.position.x-.24, hunter.root.position.z+.62, -.36, 1.24, 2.84)
        }
      }
      shadows.instanceMatrix.needsUpdate = true
      const point = regional?.gps.destination ? regional.gps.next : route.next
      marker.root.visible = !photographing && !!point
      if (point) marker.root.position.set(point.x, 0.078, point.z)

      investigation?.render(position, (room ? access?.entrance?.place.id : undefined) ?? 'outdoor', !seat && !combat?.engaged() && !access?.loading)
      const now = performance.now()
      combat?.render(now,photographing)
      if (now - lastSnapshot >= 100) {
        hud.interact.hidden = !!room || !!access?.loading || !!combat?.engaged()
        hud.update(car, route, seat, !room && car.withinReach(position), !canPlay(), regional?.gps, services?.fuel, services?.condition)
        const contract = campaign?.state.phase === 'accepted' ? campaign.offer.site : undefined
        const next = regional?.gps.destination ? regional.gps.next
          : contract ? { ...contract.start, name: contract.title, radius: 6 } : route.next
        navigation?.update(seat ? car.pose : position, seat ? heading : exploration.yaw,
          regional?.gps.destination ? regional.gps.remaining : undefined, next, !!room)
        access?.update(!seat && !room ? nearestDoor(position, allLandmarks) : undefined, !!room, !!room && !!access.exitNear(position), canPlay() && !combat?.engaged())
        if (team) {
          const chapter = campaign?.state.season?.step ?? 0
          if (lastChapter !== undefined && chapter !== lastChapter) team.finishJoint()
          lastChapter = chapter
          metrics.dataset.crew = team.crew
          team.update()
          for (const option of selector.options) {
            if (isHunterId(option.value)) option.disabled = !selectable(option.value)
          }
          selector.disabled = !!access?.loading || (!!room && !hunterIds.some(id => id !== exploration.activeId && selectable(id)))
          for (const id of hunterIds) {
            const state = exploration.states[id]
            metrics.dataset[`${id}X`] = state.position.x.toFixed(2)
            metrics.dataset[`${id}Z`] = state.position.z.toFixed(2)
            metrics.dataset[`${id}Hp`] = String(state.hp)
            metrics.dataset[`${id}Area`] = roomParty?.inside(id) ? access?.entrance?.place.id : 'outdoor'
          }
        }
        season?.update()
        updateCases?.()
        updateBroadcast?.()
        updateMoon?.()
        updateTrain?.()
        iris?.update()
        network?.update()
        property?.update()
        environment?.update(metrics)
        if (phantom) metrics.dataset.phantomCount = String(phantom.count)
        if (apparition) metrics.dataset.apparitionCount = String(apparition.count)
        if (street) {
          metrics.dataset.residents = String(street.counts.residents)
          metrics.dataset.alarmedResidents = String(street.counts.alarmed)
          metrics.dataset.braking = String(street.traffic.filter(c => c.visible && c.braking).length)
          metrics.dataset.traffic = String(street.counts.traffic)
          metrics.dataset.parked = String(street.counts.parked)
        }
        progression?.update(now, metrics)
        services?.update(metrics)
        if (wheel?.open && bag) bag.disabled = !campaign?.ready
        combat?.update(metrics)
        field?.update()
        investigation?.update(now, metrics)
        echo?.update(now)
        depth?.update(metrics)
        access?.updateFurniture(position, !!room && canPlay())
        refreshAction()
        metrics.dataset.headlights = String(headlamps)
        metrics.dataset.flashlight = String(flashlight.visible && !headlamps)
        metrics.dataset.room = access?.loading ? 'loading' : room ? access?.entrance?.place.id ?? 'outdoor' : 'outdoor'
        metrics.dataset.streamStops = String(streamStops)
        metrics.dataset.streamingZ = (room ? roomParty?.portal?.outside.z ?? z : z).toFixed(2)
        metrics.dataset.hunter = exploration.activeId
        metrics.dataset.x = (seat ? car.pose.x : position.x).toFixed(2)
        metrics.dataset.z = (seat ? car.pose.z : position.z).toFixed(2)
        metrics.dataset.yaw = yaw.toFixed(2)
        metrics.dataset.pitch = pitch.toFixed(3)
        metrics.dataset.seat = seat ?? 'foot'
        metrics.dataset.cabin = insideCar ? seat : 'outside'
        const jim=hunters.views.get('jim')!
        metrics.dataset.jimModel=jim.status
        metrics.dataset.jimOrmFormat=jim.model?.ormFormat??'none'
        metrics.dataset.jimTextureBytes=String(jim.model?.textureBytes??0)
        metrics.dataset.jimMotion=jim.model?.action??'fallback'
        metrics.dataset.riders = riders.seats.filter(r=>r.root.visible).map(r=>r.id).join(',')
        metrics.dataset.carX = car.pose.x.toFixed(2)
        metrics.dataset.carZ = car.pose.z.toFixed(2)
        metrics.dataset.carYaw = car.pose.yaw.toFixed(2)
        metrics.dataset.carSteering = car.steering.toFixed(3)
        metrics.dataset.carSpeed = car.speed.toFixed(2)
        metrics.dataset.route = String(route.index)
        const city = regional?.update(room ? roomParty?.portal?.outside.z ?? z : z)
        if (regional) {
          metrics.dataset.city = city ?? 'highway'
          metrics.dataset.gps = regional.gps.destination ?? 'local'
          metrics.dataset.gpsNext = regional.gps.next?.name ?? ''
        }
        lastSnapshot = now
      }
      return {
        z: room ? roomParty?.portal?.outside.z ?? z : z,
        interior: !!room,
        darkness: depth?.frame(room,z,reducedMotion.matches) ?? 0,
        routeZ: seat ? regional?.gps.next?.z : undefined,
        direction: room ? 0 : seat && world ? car.travelVelocityZ :
          seat ? car.pose.z - car.previous.z : (position.z - previous.z) * (world ? 30 : 1),
      }
    },
    dispose() {
      primary?.removeAttribute('data-primary')
      photo.close()
      wheel?.close()
      flashlight.removeFromParent()
      flashlight.target.removeFromParent()
      flashlight.dispose()
      phantom?.dispose()
      apparition?.dispose()
      street?.dispose()
      navigation?.dispose()
      network?.dispose()
      property?.dispose()
      environment?.dispose()
      regional?.dispose()
      investigation?.dispose()
      combat?.dispose()
      services?.dispose()
      progression?.dispose()
      campaign?.dispose()
      setCabin(false)
      riders.dispose()
      hunters.dispose()
      shadows.removeFromParent()
      shadows.dispose()
      carView.dispose()
      access?.leave()
      access?.disposeMaterials()
      training?.dispose()
      marker.dispose()
    },
  }
}
