import type { SectorDef } from '../data/manifests'
import { budgets } from '../performance/budgets'

export function sectorRow(z: number): number {
  return Math.floor(z / budgets.sectorSize + 0.5)
}

export function selectSectors(sectors: readonly SectorDef[], z: number, direction: number): SectorDef[] {
  const current = sectorRow(z)
  const ahead = current + Math.sign(direction)
  const predicted = sectorRow(z + direction * 2.5)
  return sectors.filter(sector => Math.abs(sector.row - current) <= budgets.farSectors)
    .sort((first, second) => priority(first.row) - priority(second.row) || first.row - second.row)

  function priority(row: number): number {
    const distance = Math.abs(row - current)
    if (distance === 0) return 0
    if (row === ahead) return 1
    if (row === predicted) return 1.5
    return distance + 1 - (Math.sign(row - current) === Math.sign(direction) ? 0.25 : 0)
  }
}
