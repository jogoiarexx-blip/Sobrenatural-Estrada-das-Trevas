import type { BoxGeometry, Scene, Texture } from 'three'
import { clearPath } from '../training-ground'
import type { Point } from '../training-ground'
import { loadInterior } from './interior-data'
import { createInteriorView } from './interior-view'
import type { Door, Landmark } from './layout'

interface Access {
  place: Landmark
  door: Door
}

export function createInteriorAccess(scene: Scene, geometry: BoxGeometry, signal: AbortSignal, atlas?: Texture) {
  const action = document.querySelector<HTMLButtonElement>('#place-action')!
  const status = document.querySelector<HTMLElement>('#place-status')!
  let room: Awaited<ReturnType<typeof loadInterior>> | undefined
  let view: ReturnType<typeof createInteriorView> | undefined
  let entrance: Access | undefined
  let loading = false
  const light = document.querySelector<HTMLButtonElement>('#room-light')!
  const drawer = document.querySelector<HTMLButtonElement>('#drawer-action')!
  const examine = document.querySelector<HTMLButtonElement>('#photo-action')!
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

  function message(text: string) {
    status.textContent = text
    status.hidden = !text
  }

  return {
    action,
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
      drawer.hidden = !usable || !withinReach(point)
      examine.hidden = drawer.hidden || !drawerOpen
      light.hidden = !usable || !nearSwitch(point)
    },
    toggleLight(point: Point) {
      if (!view || !nearSwitch(point)) return
      lit = !lit
      view.setLighting(lit)
      light.textContent = lit ? 'Apagar luz' : 'Acender luz'
      document.dispatchEvent(new CustomEvent('field-cue', { detail: 'switch' }))
    },
    get room() { return room },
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
        view = createInteriorView(geometry, data, atlas)
        scene.add(view.root)
        room = data
        entrance = access
        message(`${access.place.name} · Interior`)
        return start.spawn
      } catch {
        if (!signal.aborted) message(`Não foi possível abrir ${access.place.name}. Tente novamente.`)
      } finally {
        loading = false
      }
    },
    leave() {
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
      action.hidden = !near && !inside && !loading
      action.disabled = !usable || loading || (inside && !canExit)
      const label = loading ? 'Carregando interior…'
        : inside ? 'Sair do interior'
          : near ? `Entrar no local: ${near.place.name}` : 'Entrar no local'
      if (action.textContent !== label) action.textContent = label
    },
  }
}
