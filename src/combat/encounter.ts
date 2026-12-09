import { moveOnGround } from '../world/training-ground'
import type { GroundLayout, Point } from '../world/training-ground'
import { firstBarrier } from './targeting'
import type { Target } from './targeting'

export const practiceGround = { minX: -21, maxX: 21, minZ: -39, maxZ: 22 }
export type EncounterPhase = 'idle' | 'active' | 'cleared' | 'failed'
type EchoPhase = 'follow' | 'warning' | 'recover' | 'stagger' | 'fade'

export interface Echo extends Target {
  maxHp: number
  phase: EchoPhase
  time: number
}

function echoes(): Echo[] {
  return [[0, -12, 72], [6, -19, 96]].map(([x, z, hp]) => ({
    x: x!, z: z!, hp: hp!, maxHp: hp!, radius: 0.73, phase: 'follow', time: 0,
  }))
}

export function inPractice(point: Point): boolean {
  const area = practiceGround
  return point.x > area.minX && point.x < area.maxX && point.z > area.minZ && point.z < area.maxZ
}

export class Encounter {
  phase: EncounterPhase = 'idle'
  targets: Echo[] = echoes()
  private readonly ground: GroundLayout

  constructor(ground: GroundLayout) {
    this.ground = { bounds: practiceGround, obstacles: ground.obstacles.filter(box =>
      box.maxX >= practiceGround.minX && box.minX <= practiceGround.maxX &&
      box.maxZ >= practiceGround.minZ && box.minZ <= practiceGround.maxZ) }
  }

  start(): void {
    this.targets = echoes()
    this.phase = 'active'
  }

  end(phase: 'idle' | 'failed'): void { this.phase = phase }

  hit(echo: Echo, damage: number): void {
    if (this.phase !== 'active' || echo.hp <= 0) return
    echo.hp = Math.max(0, echo.hp - damage)
    echo.phase = echo.hp === 0 ? 'fade' : 'stagger'
    echo.time = echo.hp === 0 ? 0.42 : 0.2
    if (this.targets.every(target => target.hp === 0)) this.phase = 'cleared'
  }

  step(dt: number, player: Point, damage: (amount: number) => void, blocked?: (point: Point) => boolean): void {
    for (const echo of this.targets) {
      echo.time = Math.max(0, echo.time - dt)
      if (this.phase !== 'active' || echo.hp <= 0) continue
      const x = player.x - echo.x
      const z = player.z - echo.z
      const distance = Math.hypot(x, z)
      const clear = distance === 0 || firstBarrier(echo, { x: x / distance, z: z / distance }, this.ground.obstacles, distance) >= distance
      if (echo.phase === 'warning') {
        if (echo.time > 0) continue
        echo.phase = 'recover'
        echo.time = 0.78
        if (distance <= 2.15 && clear) damage(18)
      } else {
        if (echo.time > 0) continue
        if (distance <= 1.55 && clear) {
          echo.phase = 'warning'
          echo.time = 0.62
        } else if (distance) {
          echo.phase = 'follow'
          moveOnGround(echo, { x: x / distance * 2.9 * dt, z: z / distance * 2.9 * dt }, echo.radius, blocked, this.ground)
        }
      }
    }
  }
}
