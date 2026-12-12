import type { BoxGeometry, Scene, Texture } from 'three'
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
    switchAvailable(point: Point, usable: boolean) {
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
