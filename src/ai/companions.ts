import { hunterIds, hunterRadius } from '../characters/exploration'
import type { Exploration, HunterId } from '../characters/exploration'
import type { GroundLayout, Point, Rectangle } from '../world/training-ground'
import { distance, localPath } from './local-navigation'

export const orders = {
  follow: 'Seguir', hold: 'Aguardar', regroup: 'Reagrupar', vehicle: 'Embarcar',
  investigate: 'Investigar pistas', cover: 'Dar cobertura', protect: 'Proteger líder',
} as const

export type Order = keyof typeof orders
export type FieldTask = { point: Point; speed: number; reach: number; activity: string; direct?: boolean }
export type Intent = {
  point: Point
  ground: GroundLayout
  parkedCar?: Rectangle
  blocked?: (point: Point) => boolean
  speed: number
  reach: number
  activity: string
  direct?: boolean
}

interface Agent {
  order: Order
  goal?: Point
  path: Point[]
  nextPlan: number
  activity: string
}

export function isOrder(value: string): value is Order {
  return Object.hasOwn(orders, value)
}

export class Companions {
  private readonly agents = new Map<HunterId, Agent>(hunterIds.map((id, index) => [
    id, { order: 'follow', path: [], nextPlan: index * 0.07, activity: orders.follow },
  ]))
  private elapsed = 0

  constructor(private readonly exploration: Exploration) {}

  order(id: HunterId): Order { return this.agents.get(id)!.order }
  activity(id: HunterId): string { return this.agents.get(id)!.activity }

  setOrder(id: HunterId, command: Order): void {
    const agent = this.agents.get(id)!
    agent.order = command
    this.invalidate(id)
  }

  invalidate(id: HunterId): void {
    const agent = this.agents.get(id)!
    agent.path = []
    agent.goal = undefined
    agent.nextPlan = this.elapsed
  }

  step(dt: number, intentFor: (id: HunterId, order: Order) => Intent | undefined, isSeated: (id: HunterId) => boolean) {
    this.elapsed += dt
    for (const [id, agent] of this.agents) {
      if (id === this.exploration.activeId) continue
      const state = this.exploration.states[id]
      const intent = state.hp > 0 ? intentFor(id, agent.order) : undefined
      agent.activity = state.hp === 0 ? 'Incapacitado' : intent?.activity ?? (isSeated(id) ? 'No carro' : orders[agent.order])
      if (!intent || distance(state.position, intent.point) <= intent.reach) {
        if (state.speed) this.exploration.place(id, state.position, state.facing)
        continue
      }
      if (intent.direct) {
        this.invalidate(id)
        const length = distance(state.position, intent.point)
        const factor = length ? Math.min(length, intent.speed * dt) / length : 0
        this.exploration.move(id, { x: (intent.point.x - state.position.x) * factor, z: (intent.point.z - state.position.z) * factor }, dt, intent.blocked, intent.ground)
        continue
      }
      if (this.elapsed >= agent.nextPlan &&
          (!agent.goal || distance(agent.goal, intent.point) > 0.8 || !agent.path.length)) {
        agent.path = localPath(state.position, intent.point, intent.ground, intent.parkedCar)
        agent.goal = { ...intent.point }
        agent.nextPlan = this.elapsed + 0.38
      }
      let point = agent.path[0]
      while (point && distance(point, state.position) < 0.22) {
        agent.path.shift()
        point = agent.path[0]
      }
      const start = state.position
      const length = point ? distance(start, point) : 0
      const factor = length ? Math.min(length, intent.speed * dt) / length : 0
      this.exploration.move(id, {
        x: point ? (point.x - start.x) * factor : 0,
        z: point ? (point.z - start.z) * factor : 0,
      }, dt, intent.blocked, intent.ground)
      if (point && state.speed < hunterRadius * 0.5) agent.path = []
    }
  }
}
