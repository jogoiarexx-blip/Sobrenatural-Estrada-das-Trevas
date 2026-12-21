import type { Scene, Frustum } from 'three'
import type { SectorDef } from '../data/manifests'
import { budgets } from '../performance/budgets'
import { createDemoSector } from './demo-sector'
import type { SceneResources } from './scene-resources'
import { sectorRow, seamRow, selectSectors } from './sector-selection'

export interface SectorVisual {
  group: ReturnType<typeof createDemoSector>['group']
  /** Exclusive buffers and an allowance for CPU objects; shared resources are excluded. */
  readonly estimatedBytes?: number
  updateDetail(distance: number, far?: number, viewerZ?: number, frustum?:Frustum): void
  dispose(): void
}

export type SectorTask = Generator<void, SectorVisual, void>
type StreamOptions = {
  prepare?: (definition: SectorDef) => SectorTask
  cacheBytes?: number
  cacheCount?: number
}

export class SectorStream {
  private readonly active = new Map<string, SectorVisual>()
  private readonly cache = new Map<string, { visual: SectorVisual; bytes: number }>()
  private pending?: { id: string; task: SectorTask }
  private bytes = 0
  private desired: SectorDef[] = []
  private queue: SectorDef[] = []
  private row = NaN
  private direction = NaN
  private predicted = NaN
  private route = NaN
  private seam = NaN
  private work = 0
  private interior = false
  private readonly byRow: Map<number, SectorDef>

  constructor(
    private readonly scene: Scene,
    private readonly sectors: readonly SectorDef[],
    private readonly resources: SceneResources,
    private readonly build: (definition: SectorDef, resources: SceneResources) => SectorVisual = createDemoSector,
    private readonly options: StreamOptions = {},
  ) {
    this.byRow = new Map(sectors.map(sector => [sector.row, sector]))
  }

  get size(): number {
    return this.active.size
  }

  get cachedBytes(): number { return this.bytes }
  get cachedCount(): number { return this.cache.size }
  get backlog(): number { return this.queue.length }
  get lastWorkMs(): number { return this.work }

  private cancelPending() {
    const pending = this.pending
    this.pending = undefined
    // return() executes the builder's finally block, releasing partial batches.
    pending?.task.return(undefined as never)
  }

  private retain(id: string, visual: SectorVisual) {
    visual.group.removeFromParent()
    const bytes = visual.estimatedBytes
    const limit = this.options.cacheBytes ?? budgets.sectorCacheBytes
    const count = this.options.cacheCount ?? budgets.sectorCacheCount
    if (bytes === undefined || !Number.isFinite(bytes) || bytes < 0 || bytes > limit || count <= 0) {
      visual.dispose()
      return
    }
    this.cache.set(id, { visual, bytes })
    this.bytes += bytes
    while (this.bytes > limit || this.cache.size > count) {
      const [oldest, entry] = this.cache.entries().next().value!
      this.cache.delete(oldest)
      this.bytes -= entry.bytes
      entry.visual.dispose()
    }
  }

  isReady(z: number, margin = 0): boolean {
    for (let row = sectorRow(z - margin); row <= sectorRow(z + margin); row += 1) {
      const definition = this.byRow.get(row)
      if (!definition || !this.active.has(definition.id)) return false
    }
    return true
  }

  update(z: number, direction: number, nextZ?: number, far = 430,frustum?:Frustum, slowFrame=false, interior=false): void {
    const row = sectorRow(z)
    const heading = Math.sign(direction)
    const predicted = sectorRow(z + direction * 2.5)
    const route = nextZ === undefined ? 0 : Math.sign(nextZ - z)
    const seam = seamRow(z)
    if (seam !== this.seam || route !== this.route || row !== this.row || heading !== this.direction || predicted !== this.predicted) {
      this.seam = seam
      this.route = route
      this.row = row
      this.direction = heading
      this.predicted = predicted
      this.desired = selectSectors(this.sectors, z, direction, nextZ)
      const keep = new Set(this.desired.map(sector => sector.id))
      for (const definition of this.desired) {
        const cached = this.cache.get(definition.id)
        if (!cached) continue
        this.cache.delete(definition.id)
        this.bytes -= cached.bytes
        this.active.set(definition.id, cached.visual)
        if (!interior) this.scene.add(cached.visual.group)
      }
      for (const [id, sector] of this.active) {
        if (keep.has(id)) continue
        this.retain(id, sector)
        this.active.delete(id)
      }
      this.queue = this.desired.filter(sector => !this.active.has(sector.id))
      if (this.pending && (!keep.has(this.pending.id) ||
          !this.isReady(z,18) && this.pending.id !== this.queue[0]?.id)) this.cancelPending()
    }

    const start = performance.now()
    // Production sectors yield between buildings and batches. Never expose a
    // partial sector as ready: movement keeps using the existing safety gate.
    // Slow rendering only throttles background prefetch, never the sector
    // under the hunter or the seam directly ahead.
    const urgent = !this.isReady(z,18)
    const budget = slowFrame && !urgent ? 1 : budgets.sectorWorkMs
    while (this.queue.length && performance.now() - start < budget) {
      const index = this.pending ? this.queue.findIndex(item => item.id === this.pending!.id) : 0
      const definition = this.queue[index]!
      if (this.options.prepare) {
        this.pending ??= { id: definition.id, task: this.options.prepare(definition) }
        const result = this.pending.task.next()
        if (!result.done) continue
        this.pending = undefined
        this.active.set(definition.id, result.value)
        if (!interior) this.scene.add(result.value.group)
        this.queue.splice(index, 1)
        continue
      }
      this.queue.shift()
      const sector = this.build(definition, this.resources)
      this.active.set(definition.id, sector)
      if (!interior) this.scene.add(sector.group)
    }
    this.work = performance.now()-start
    // Rooms are spatially isolated at x=2048. Keep the entrance sectors
    // loaded for collision/exit but detach the exterior from the renderer.
    // This also avoids traversing their matrices (hidden meshes still update).
    if (interior) {
      if (!this.interior) for (const visual of this.active.values()) visual.group.removeFromParent()
    } else for (const definition of this.desired) {
      const visual = this.active.get(definition.id)
      if (!visual) continue
      if (this.interior && visual.group.parent !== this.scene) this.scene.add(visual.group)
      visual.updateDetail(Math.abs(definition.row * budgets.sectorSize - z), far, z,frustum)
    }
    this.interior = interior
  }

  dispose(): void {
    this.cancelPending()
    for (const sector of this.active.values()) sector.dispose()
    this.active.clear()
    for (const { visual } of this.cache.values()) visual.dispose()
    this.cache.clear()
    this.bytes = 0
    this.row = NaN
    this.direction = this.route = this.seam = NaN
    this.work = 0
    this.interior = false
    this.predicted = NaN
    this.desired = []
    this.queue = []
  }
}
