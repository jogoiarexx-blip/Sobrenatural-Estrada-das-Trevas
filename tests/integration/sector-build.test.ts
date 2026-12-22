import { expect, it, vi } from 'vitest'
import { InstancedMesh, Texture } from 'three'
import type { Group } from 'three'
import { createSceneResources } from '../../src/world/scene-resources'
import { createBlackwoodViews } from '../../src/world/blackwood/sector-view'
import { createRegionalLayout } from '../../src/world/region/layout'
import world from '../../public/assets/world/blackwood/region.json'

it('a montagem parcelada mantém todas as instâncias e libera lotes ao cancelar', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) })
  const resources = createSceneResources(new Texture())
  const views = createBlackwoodViews(resources, createRegionalLayout(world.sectors).treesByRow, true)
  const shared = vi.spyOn(resources.box, 'dispose')
  const disposed = vi.spyOn(InstancedMesh.prototype, 'dispose')
  function instances(root: Group) {
    const records: unknown[] = []
    root.traverse(mesh => {
      if (mesh instanceof InstancedMesh) records.push({
        count: mesh.count, matrices: Array.from(mesh.instanceMatrix.array),
        colors: mesh.instanceColor && Array.from(mesh.instanceColor.array),
      })
    })
    return records
  }
  try {
    for (const definition of world.sectors) {
      const immediate = views.build(definition)
      const task = views.prepare(definition)
      let result = task.next(), slices = 0
      while (!result.done) { slices++; result = task.next() }
      expect(slices).toBeGreaterThan(10)
      // The builder should yield for local structures, not the entire map.
      expect(slices).toBeLessThan(45)
      expect(instances(result.value.group)).toEqual(instances(immediate.group))
      expect(result.value.estimatedBytes).toBeGreaterThan(0)
      immediate.dispose()
      result.value.dispose()
    }
    disposed.mockClear()
    const pending = views.prepare(world.sectors.find(sector => sector.row === 0)!)
    pending.next()
    pending.next()
    expect(disposed).not.toHaveBeenCalled()
    pending.return(undefined as never)
    expect(disposed).toHaveBeenCalled()
    expect(shared).not.toHaveBeenCalled()
  } finally {
    views.dispose()
    resources.dispose()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  }
})
