import type { Scene } from 'three'
import type { SectorDef } from '../data/manifests'
import { budgets } from '../performance/budgets'
import { createDemoSector } from './demo-sector'
import type { SceneResources } from './scene-resources'
import { sectorRow, selectSectors } from './sector-selection'

export class SectorStream {
  private readonly active = new Map<string, ReturnType<typeof createDemoSector>>()
  private desired: SectorDef[] = []
  private queue: SectorDef[] = []
  private row = NaN
  private direction = NaN

  constructor(
    private readonly scene: Scene,
    private readonly sectors: readonly SectorDef[],
    private readonly resources: SceneResources,
  ) {}

  get size(): number {
    return this.active.size
  }

  update(z: number, direction: number): void {
    const row = sectorRow(z)
    const heading = Math.sign(direction)
    if (row !== this.row || heading !== this.direction) {
      this.row = row
      this.direction = heading
      this.desired = selectSectors(this.sectors, z, heading)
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
      const sector = createDemoSector(definition, this.resources)
      this.active.set(definition.id, sector)
      this.scene.add(sector.group)
    }
    for (const definition of this.desired) {
      this.active.get(definition.id)?.updateDetail(Math.abs(definition.row * budgets.sectorSize - z))
    }
  }

  dispose(): void {
    for (const sector of this.active.values()) sector.dispose()
    this.active.clear()
    this.desired = []
    this.queue = []
  }
}
