import { shaftRoom } from '../../mine/shaft'
import type { BoxGeometry, Object3D, Scene, Texture } from 'three'
import { clearPath } from '../training-ground'
import type { Point } from '../training-ground'
import { loadInterior } from './interior-data'
import { createInteriorMaterials, createInteriorView } from './interior-view'
import type { Door, Landmark } from './layout'

interface Access {
  place: Landmark
  door: Door
}

export function createInteriorAccess(scene: Scene, geometry: BoxGeometry, signal: AbortSignal, atlas?: Texture, prepare?: (root: Object3D) => Promise<unknown>) {
  const action = document.querySelector<HTMLButtonElement>('#place-action')!
  const status = document.querySelector<HTMLElement>('#place-status')!
  const materials = createInteriorMaterials(atlas)
  let room: Awaited<ReturnType<typeof loadInterior>> | undefined
  let view: ReturnType<typeof createInteriorView> | undefined
  let entrance: Access | undefined
  let loading = false
  let released = false
  function releaseMaterials() {
    if (released) return
    released = true
    materials.dispose()
  }
  signal.addEventListener('abort', releaseMaterials, {once:true})
  const light = document.querySelector<HTMLButtonElement>('#room-light')!
  const drawer = document.querySelector<HTMLButtonElement>('#drawer-action')!
  const examine = document.querySelector<HTMLButtonElement>('#photo-action')!
  const tap = document.querySelector<HTMLButtonElement>('#tap-action')!
  let lower = false
  let running = false
  function nearTap(point: Point) {
    const target = view?.tap?.point
    return !!room && !!target && point.z > target.z &&
      Math.hypot(point.x - target.x, point.z - target.z) <= 1.75 && clearPath(point, target, room.ground)
  }
  let drawerOpen = false
  function withinReach(point: Point) {
    const target = view?.drawerPoint
    return !!room && !!target && point.x > target.x &&
      Math.hypot(point.x - target.x, point.z - target.z) <= 1.48 && clearPath(point, target, room.ground)
  }
  let lit = true
  function nearSwitch(point: Point) {
    return room?.doorways.some(({ threshold }) =>
      Math.hypot(point.x - threshold.x - 1.1, point.z - threshold.z) < 1.35)
  }

  function tapMessage() {
    if (!entrance || !view?.tap) return
    const hint = view.tap.kitchen ? 'A água corre pela pia da cozinha.'
      : 'Quarto 12 · Procure a chave a leste da porta, do lado de fora.'
    message(running && !tap.hidden ? hint : entrance.place.name + ' · Interior')
  }

  function message(text: string) {
    status.textContent = text
    status.hidden = !text
  }

  return {
    action,
    disposeMaterials: releaseMaterials,
    toggleTap(point: Point) {
      if (!nearTap(point) || !view?.tap || !entrance) return
      running = !running
      view.setRunning(running)
      tap.textContent = running ? 'Fechar torneira' : 'Abrir torneira'
      tapMessage()
      document.dispatchEvent(new CustomEvent('field-cue', { detail: running ? 'water' : 'switch' }))
    },
    toggleDrawer(point: Point) {
      if (!withinReach(point)) return
      drawerOpen = !drawerOpen
      view?.setDrawer(drawerOpen)
      drawer.textContent = drawerOpen ? 'Fechar gaveta' : 'Abrir gaveta'
      examine.hidden = !drawerOpen
      document.dispatchEvent(new CustomEvent('field-cue', { detail: 'door' }))
    },
    canExamine(point: Point) {
      return drawerOpen && withinReach(point)
    },
    updateFurniture(point: Point, usable: boolean) {
      const showTap = usable && nearTap(point)
      if (tap.hidden === showTap) {
        tap.hidden = !showTap
        if (running) tapMessage()
      }
      const showDrawer = usable && withinReach(point)
      if (drawer.hidden === showDrawer) drawer.hidden = !showDrawer
      const showPhoto = showDrawer && drawerOpen
      if (examine.hidden === showPhoto) examine.hidden = !showPhoto
      const showLight = usable && !!nearSwitch(point)
      if (light.hidden === showLight) light.hidden = !showLight
    },
    toggleLight(point: Point) {
      if (!view || !nearSwitch(point)) return
      lit = !lit
      view.setLighting(lit)
      light.textContent = lit ? 'Apagar luz' : 'Acender luz'
      document.dispatchEvent(new CustomEvent('field-cue', { detail: 'switch' }))
    },
    expose(on: boolean) { if (room?.id === 'iris') view?.setRunning(on) },
    get room() { return lower ? shaftRoom : room },
    changeFloor(down:boolean) {
      if (room?.id!=='galeria' || lower===down) return false
      if (down) {
        view?.dispose()
        view=undefined
      } else {
        view=createInteriorView(geometry,room,atlas,materials)
        view.setLighting(lit)
        scene.add(view.root)
      }
      lower=down
      message(down?'Poço Nove · Nível inferior':'Galeria do Eco · Interior')
      return true
    },
    get entrance() { return entrance },
    get loading() { return loading },
    exitNear(point: Point) {
      return room?.doorways.find(doorway =>
        Math.hypot(doorway.threshold.x - point.x, doorway.threshold.z - point.z) <= 1.55)
    },
    message,
    async enter(access: Access): Promise<Point | undefined> {
      if (loading || room || signal.aborted) return
      loading = true
      message(`Carregando ${access.place.name}…`)
      try {
        const data = await loadInterior(access.place, signal)
        if (signal.aborted) return
        const start = data.doorways.find(portal => portal.door.id === access.door.id)
        if (!start) throw new Error('Entrada não encontrada.')
        view = createInteriorView(geometry, data, atlas,materials)
        // Prepare the exact room materials before committing the portal transition.
        // The candidate is owned by access during the wait so abort/leave disposes it.
        await prepare?.(view.root)
        if (signal.aborted) return
        scene.add(view.root)
        room = data
        entrance = access
        message(`${access.place.name} · Interior`)
        return start.spawn
      } catch {
        view?.dispose()
        view = undefined
        if (!signal.aborted) message(`Não foi possível abrir ${access.place.name}. Tente novamente.`)
      } finally {
        loading = false
      }
    },
    leave() {
      lower = false
      running = false
      tap.hidden = true
      tap.textContent = 'Abrir torneira'
      drawerOpen = false
      drawer.hidden = examine.hidden = true
      drawer.textContent = 'Abrir gaveta'
      light.hidden = true
      light.textContent = 'Apagar luz'
      lit = true
      view?.dispose()
      view = undefined
      room = undefined
      entrance = undefined
      message('')
    },
    update(near: Access | undefined, inside: boolean, canExit: boolean, usable: boolean) {
      action.hidden = lower || (!near && !inside && !loading)
      action.disabled = !usable || loading || (inside && !canExit)
      const label = loading ? 'Carregando interior…'
        : inside ? 'Sair do interior'
          : near ? `Entrar no local: ${near.place.name}` : 'Entrar no local'
      if (action.textContent !== label) action.textContent = label
    },
  }
}
