import { Group, Mesh, MeshBasicMaterial } from 'three'
import type { Scene } from 'three'
import type { createCampaignMode } from './campaign-mode'
import type { Destination } from '../world/region/roads'
import type { SceneResources } from '../world/scene-resources'
import type { Point } from '../world/training-ground'
import type { EnvironmentCycle } from '../world/environment/cycle'
import { formatClock, nextVisitTime, periodLabels, startMinute, weatherLabels } from '../world/environment/cycle'
import { relayInRange, relays } from '../world/environment/relays'
import { nearbyRoadEvent, roadEvents } from '../world/environment/road-events'
import type { RoadEventId } from '../world/environment/road-events'

interface EnvironmentWorld {
  point(): Point | undefined
  usable(): boolean
  stopped(): boolean
  ready(z: number): boolean
  flushTravel(): Promise<boolean>
  route(to: Destination): void
  focus(): void
}

export function createEnvironmentMode(
  scene: Scene, resources: SceneResources, cycle: EnvironmentCycle,
  campaign: ReturnType<typeof createCampaignMode>, world: EnvironmentWorld, signal: AbortSignal,
) {
  const readout = document.querySelector<HTMLElement>('#environment-readout')!
  const button = document.querySelector<HTMLButtonElement>('#road-event-action')!
  const message = document.querySelector<HTMLElement>('#road-event-message')!
  const material = new MeshBasicMaterial({ color: 0xe4b36c })
  const marker = new Group()
  const cube = new Mesh(resources.box, material)
  cube.scale.setScalar(0.33)
  cube.rotation.set(0.5, 0.3, Math.PI / 4)
  marker.add(cube)
  marker.visible = false
  scene.add(marker)
  readout.hidden = false
  let working = false
  let lastSave = startMinute
  let notice = 0
  let radioUsed = false

  const canUse = (id: RoadEventId, point: Point) => {
    const anchor = roadEvents[id].position
    return Math.hypot(point.x - anchor.x, point.z - anchor.z) <= (id === 'signal' ? 23 : 7) &&
      (id === 'signal' || world.stopped())
  }

  function nearby(point: Point | undefined) {
    if (!point) return
    const id = nearbyRoadEvent(point, cycle.period, cycle.weather, campaign.state.world?.roadside ?? 0)
    if (id === 'signal' && radioUsed) return
    return id && world.ready(roadEvents[id].position.z) ? id : undefined
  }

  async function interact() {
    if (working || !campaign.ready || !world.usable()) return
    const point = world.point()
    const id = nearby(point)
    const stage = campaign.state.relay ?? 0
    const relay = relays[stage]
    if (!point) return
    if (!id && (!relay || cycle.period !== 'night' || !world.stopped() || !world.ready(relay.z) || !relayInRange(point, stage, 7))) return
    if (id && !canUse(id, point)) return
    working = true
    world.focus()
    try {
      if (!id) {
        if (!await world.flushTravel() || signal.aborted) return
        const result = await campaign.execute({ type: 'relay', stage, minute: Math.floor(cycle.minute) })
        message.textContent = result === 'applied' ? relay!.message : 'Confira o horário e o espaço na mochila e tente de novo.'
      } else if (id === 'signal') {
        radioUsed = true
        world.route('raven-falls')
        message.textContent = roadEvents.signal.done
      } else {
        if (!await world.flushTravel() || signal.aborted) {
          if (!signal.aborted) message.textContent = 'A viagem ainda está sendo registrada. Tente novamente.'
          return
        }
        const result = await campaign.execute({ type: 'road-event', event: id, minute: Math.floor(cycle.minute) })
        if (signal.aborted) return
        message.textContent = result === 'applied' ? roadEvents[id].done
          : result === 'ignored' ? 'Reserva já recolhida ou estoque cheio.' : 'O registro falhou. Tente novamente.'
      }
    } finally {
      working = false
      notice = cycle.elapsed + (id ? 5 : 10)
    }
  }

  button.addEventListener('click', () => void interact(), { signal })
  return {
    interact,
    step(dt: number, z: number, canSave: boolean) {
      if (!campaign.ready) return
      const saved = campaign.state.world?.minute ?? startMinute
      cycle.step(dt, campaign.state.seed, z, saved)
      if (canSave && !working && !campaign.busy && cycle.minute >= Math.max(lastSave, saved) + 24) {
        lastSave = Math.floor(cycle.minute)
        void campaign.execute({ type: 'world-time', minute: lastSave }).then(result => {
          if (result === 'failed') lastSave -= 21
        })
      }
    },
    async wait(when: 'morning' | 'evening') {
      const minute = nextVisitTime(Math.max(cycle.minute, campaign.state.world?.minute ?? startMinute), when)
      return await campaign.execute({ type: 'world-time', minute }) === 'applied'
    },
    update(metrics: HTMLElement) {
      const clock = formatClock(cycle.minute)
      const description = `${clock} · ${periodLabels[cycle.period]} · ${weatherLabels[cycle.weather]}`
      if (readout.textContent !== description) readout.textContent = description
      const point = world.point()
      const id = nearby(point)
      button.hidden = !id
      button.disabled = !point || !id || working || !world.usable() || !canUse(id, point)
      if (id) {
        const event = roadEvents[id]
        const label = `${event.title} · ${event.action}`
        if (button.textContent !== label) button.textContent = label
        marker.position.set(event.position.x, id === 'cache' ? 1.95 : 1.2, event.position.z)
      }
      marker.visible = !!id && id !== 'signal'
      const stage = campaign.state.relay ?? 0
      const relay = relays[stage]
      if (!id && point && relay && cycle.period === 'night' && world.ready(relay.z) && relayInRange(point, stage, 49)) {
        button.hidden = false
        button.disabled = working || !world.usable() || !world.stopped() || !relayInRange(point, stage, 7)
        const meters = Math.round(Math.hypot(relay.x - point.x, relay.z - point.z))
        const label = `Frequência perdida · ${stage + 1}/3 · ${meters} m · Parar e sintonizar (H)`
        if (button.textContent !== label) button.textContent = label
        marker.position.set(relay.x, 1.85, relay.z)
        marker.visible = true
      }
      metrics.dataset.relay = String(stage)
      message.hidden = cycle.elapsed > notice || !message.textContent
      metrics.dataset.worldTime = clock
      metrics.dataset.period = cycle.period
      metrics.dataset.weather = cycle.weather
      metrics.dataset.roadEvent = id ?? ''
      metrics.dataset.visibility = cycle.visibility.toFixed(2)
      metrics.dataset.gripWeather = cycle.grip.toFixed(2)
    },
    dispose() {
      marker.removeFromParent()
      material.dispose()
      readout.hidden = true
      button.hidden = true
      message.hidden = true
    },
  }
}
