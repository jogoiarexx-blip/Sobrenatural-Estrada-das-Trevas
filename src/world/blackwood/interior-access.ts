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

  function message(text: string) {
    status.textContent = text
    status.hidden = !text
  }

  return {
    action,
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
      view?.dispose()
      view = undefined
      room = undefined
      entrance = undefined
      message('')
    },
    update(near: Access | undefined, inside: boolean, canExit: boolean, usable: boolean) {
      action.hidden = !near && !inside && !loading
      action.disabled = !usable || loading || (inside && !canExit)
      action.textContent = loading ? 'Carregando interior…'
        : inside ? 'Sair do interior'
          : near ? `Entrar no local: ${near.place.name}` : 'Entrar no local'
    },
  }
}
