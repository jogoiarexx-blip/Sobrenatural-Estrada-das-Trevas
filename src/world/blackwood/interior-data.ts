import { prisonPlan } from "./prison"
import { cabinets, end, walls } from '../../mine/depths'
import { siteUrl } from '../../data/manifests'
import type { GroundLayout, Point, Rectangle } from '../training-ground'
import { isGroundFree } from '../training-ground'
import { rectangle } from './layout'
import type { Door, Landmark } from './layout'

export interface Furnishing {
  kind?: 'reception' | 'kitchen' | 'vanity' | 'partition' | 'shower' | 'toilet' | 'studio' | 'parlor' | 'host'
  x: number
  z: number
  width: number
  depth: number
  height: number
  color: number
}

export interface Interior {
  readonly id: Landmark['id']
  readonly ground: GroundLayout
  readonly cameraWalls: readonly Rectangle[]
  readonly height: number
  readonly walls: number
  readonly floor: number
  readonly furniture: readonly Furnishing[]
  readonly doorways: ReadonlyArray<{ door: Door; threshold: Point; spawn: Point }>
}

const invalid = () => new Error('Planta do interior inválida.')
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const within = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
const color = (value: unknown): value is number => within(value, 0, 0xffffff) && Number.isInteger(value)

export function parseInterior(raw: unknown, place: Landmark): Interior {
  if (!isObject(raw) || raw.schemaVersion !== 1 || raw.id !== place.id ||
      !within(raw.width, 6, place.id === 'prisao' ? 34 : 24) || !within(raw.depth, 6, place.id === 'prisao' ? 50 : 18) || !within(raw.height, 2.6, 5) ||
      !color(raw.walls) || !color(raw.floor) || !Array.isArray(raw.furniture) || raw.furniture.length > (place.id === 'prisao' ? 72 : 24)) throw invalid()
  const { width, depth, height } = raw
  const bounds = rectangle(0, 0, width, depth)
  const obstacles: Rectangle[] = []
  const cameraWalls: Rectangle[] = []
  let hasTap = false
  const furniture = raw.furniture.map((item: unknown): Furnishing => {
    if (!isObject(item) || !within(item.x, bounds.minX, bounds.maxX) || !within(item.z, bounds.minZ, bounds.maxZ) ||
        !within(item.width, 0.2, width) || !within(item.depth, 0.2, depth) || !within(item.height, 0.2, height) ||
        !color(item.color)) throw invalid()
    const { kind } = item
    if (kind === 'kitchen' || kind === 'vanity') {
      if (hasTap || item.width < (kind === 'kitchen' ? 3 : 1.4) || item.depth < .9) throw invalid()
      hasTap = true
    } else if (kind !== undefined && kind !== 'reception' && kind !== 'partition' && kind !== 'shower' && kind !== 'toilet' &&
        kind !== 'studio' && kind !== 'parlor' && kind !== 'host') throw invalid()
    const shape = rectangle(item.x, item.z, item.width, item.depth)
    if (shape.minX < bounds.minX || shape.maxX > bounds.maxX || shape.minZ < bounds.minZ || shape.maxZ > bounds.maxZ) {
      throw invalid()
    }
    obstacles.push(shape)
    if (item.height >= 1.85 || kind === 'shower') cameraWalls.push(shape)
    return { kind, x: item.x, z: item.z, width: item.width, depth: item.depth, height: item.height, color: item.color }
  })
  const ground: GroundLayout = { bounds, obstacles }
  const doorways = place.doors.map(door => {
    const sign = door.rear ? -1 : 1
    const x = width * (door.rear ? 0.24 : -0.26)
    const threshold = { x, z: sign * (depth / 2 - 0.6) }
    const spawn = { x, z: sign * (depth / 2 - 1.65) }
    if (!isGroundFree(threshold, 0.5, ground) || !isGroundFree(spawn, 0.5, ground)) throw invalid()
    return { door, threshold, spawn }
  })
  // Extend only the gallery after validating the original foyer and doorway.
  if (place.id === 'galeria') {
    if (width !== 10 || depth !== 18) throw invalid()
    bounds.minZ = end
    obstacles.push(...walls,...cabinets)
    cameraWalls.push(...walls)
  }
  return { id: place.id, ground, cameraWalls, height, walls: raw.walls, floor: raw.floor, furniture, doorways }
}

export async function loadInterior(place: Landmark, signal: AbortSignal): Promise<Interior> {
  if (place.id === 'prisao') return parseInterior(prisonPlan().data, place)
  const response = await fetch(siteUrl(place.interiorPath ?? `assets/world/blackwood/${place.id}-interior.json`), { signal })
  if (!response.ok) throw new Error('O interior está indisponível.')
  const raw = await response.json()
  if ((place.id === 'vale' || place.id === 'ponte') && raw?.id === 'posto') raw.id = place.id
  return parseInterior(raw, place)
}
