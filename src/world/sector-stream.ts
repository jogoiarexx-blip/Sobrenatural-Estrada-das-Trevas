import type { Scene, Frustum } from 'three'
import type { SectorDef } from '../data/manifests'
import { budgets } from '../performance/budgets'
import { createDemoSector } from './demo-sector'
import type { SceneResources } from './scene-resources'
import { sectorRow, selectSectors } from './sector-selection'

export interface SectorVisual {
  group: ReturnType<typeof createDemoSector>['group']
  updateDetail(distance: number, far?: number, viewerZ?: number, frustum?:Frustum): void
  dispose(): void
}

export class SectorStream {
  private readonly active = new Map<string, SectorVisual>()
  private desired: SectorDef[] = []
  private queue: SectorDef[] = []
  private row = NaN
  private direction = NaN
  private predicted = NaN
  private route = NaN
  private readonly byRow: Map<number, SectorDef>

  constructor(
    private readonly scene: Scene,
    private readonly sectors: readonly SectorDef[],
    private readonly resources: SceneResources,
    private readonly build: (definition: SectorDef, resources: SceneResources) => SectorVisual = createDemoSector,
  ) {
    this.byRow = new Map(sectors.map(sector => [sector.row, sector]))
  }

  get size(): number {
    return this.active.size
  }

  isReady(z: number, margin = 0): boolean {
    for (let row = sectorRow(z - margin); row <= sectorRow(z + margin); row += 1) {
      const definition = this.byRow.get(row)
      if (!definition || !this.active.has(definition.id)) return false
    }
    return true
  }

  update(z: number, direction: number, nextZ?: number, far = 430,frustum?:Frustum): void {
    const row = sectorRow(z)
    const heading = Math.sign(direction)
    const predicted = sectorRow(z + direction * 2.5)
    const route = nextZ === undefined ? 0 : Math.sign(nextZ - z)
    if (route !== this.route || row !== this.row || heading !== this.direction || predicted !== this.predicted) {
      this.route = route
      this.row = row
      this.direction = heading
      this.predicted = predicted
      this.desired = selectSectors(this.sectors, z, direction, nextZ)
      const keep = new Set(this.desired.map(sector => sector.id))
      for (const [id, sector] of this.active) {
        if (keep.has(id)) continue
        sector.dispose()
        this.active.delete(id)
      }
      this.queue = this.desired.filter(sector => !this.active.has(sector.id))
    }

    const start = performance.now()
    // A tarefa indivisível é um setor da fixture. O orçamento é cooperativo.
    while (this.queue.length && performance.now() - start < budgets.sectorWorkMs) {
      const definition = this.queue.shift()!
      const sector = this.build(definition, this.resources)
      this.active.set(definition.id, sector)
      this.scene.add(sector.group)
    }
    for (const definition of this.desired) {
      this.active.get(definition.id)?.updateDetail(Math.abs(definition.row * budgets.sectorSize - z), far, z,frustum)
    }
  }

  dispose(): void {
    for (const sector of this.active.values()) sector.dispose()
    this.active.clear()
    this.row = NaN
    this.predicted = NaN
    this.desired = []
    this.queue = []
  }
}
