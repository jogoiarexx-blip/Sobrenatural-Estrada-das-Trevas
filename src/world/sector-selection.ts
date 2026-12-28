import type { SectorDef } from '../data/manifests'
import { budgets } from '../performance/budgets'

export function sectorRow(z: number): number {
  return Math.floor(z / budgets.sectorSize + 0.5)
}

// Reserve the neighboring sector before the footprint reaches the seam.
export function seamRow(z: number) {
  const current=sectorRow(z)
  const left=sectorRow(z-18), right=sectorRow(z+18)
  return left!==current?left:right!==current?right:current
}

// Predict the travel corridor rather than just the next seam. Never request
// additional sectors outside the existing window; the horizon is bounded.
export function prefetchRow(z: number, velocity: number): number {
  const lead = Math.min(budgets.sectorSize, 18 + Math.abs(velocity) * budgets.lookAheadSeconds)
  return sectorRow(z + Math.sign(velocity) * lead)
}
export function criticalSector(row: number, current: number, seam: number, predicted: number): boolean {
  return row === seam || row >= Math.min(current, predicted) && row <= Math.max(current, predicted)
}

export function selectSectors(sectors: readonly SectorDef[], z: number, direction: number, nextZ?: number): SectorDef[] {
  const current = sectorRow(z)
  const route = nextZ === undefined ? 0 : Math.sign(nextZ - z)
  const seam=seamRow(z)
  const ahead = current + (Math.sign(direction) || route)
  const predicted = prefetchRow(z, direction)
  return sectors.filter(sector => Math.abs(sector.row - current) <= budgets.farSectors)
    .sort((first, second) => priority(first.row) - priority(second.row) || first.row - second.row)

  function priority(row: number): number {
    const distance = Math.abs(row - current)
    if (distance === 0) return 0
    if (row === seam) return .5
    if (criticalSector(row,current,seam,predicted)) return 1 + distance * .1
    if (row === ahead) return 1.5
    if (route && row === current + route) return 1.75
    return distance + 1 - (Math.sign(row - current) === Math.sign(direction) ? 0.25 : 0)
  }
}
