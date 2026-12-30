import { expect, it, vi } from 'vitest'
import { Frustum, InstancedMesh, Matrix4, Scene, Texture } from 'three'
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
      const scene = new Scene()
      const root = result.value.group
      scene.add(root)
      const floor = root.children[0]!
      const expected = root.matrix.clone().multiply(floor.matrix)
      const recalculate = vi.spyOn(floor,'updateMatrix')
      scene.updateMatrixWorld(true)
      root.removeFromParent()
      scene.add(root)
      scene.updateMatrixWorld(true)
      expect(floor.matrixWorld.equals(expected)).toBe(true)
      expect(recalculate).not.toHaveBeenCalled()
      recalculate.mockRestore()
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

it('filtra halos noturnos sem cortar bordas e restaura os lotes após o dia', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) })
  const resources = createSceneResources(new Texture())
  const views = createBlackwoodViews(resources, createRegionalLayout(world.sectors).treesByRow, true)
  const sector = views.build(world.sectors.find(s => s.row === 0)!)
  try {
    let mesh: InstancedMesh | undefined
    sector.group.traverse(node => {
      if (node instanceof InstancedMesh && node.material === resources.pool) mesh = node
    })
    const pool = mesh!
    const count = pool.count
    expect(count).toBeGreaterThan(1)
    const original = pool.instanceMatrix.array.slice()
    const first = new Matrix4()
    pool.getMatrixAt(0, first)
    const x = first.elements[12]!, z = first.elements[14]!
    // Only a slice of the first halo overlaps this narrow orthographic view.
    const frustum = new Frustum().setFromProjectionMatrix(
      new Matrix4().makeOrthographic(x + 1, x + 2, 1, -1, -z - 1, -z + 1))
    resources.pool.opacity = .32
    sector.updateDetail!(0, 430, 0, frustum)
    expect(pool.count).toBeGreaterThan(0)
    expect(pool.count).toBeLessThan(count)
    expect(pool.instanceMatrix.array.slice(0,16)).toEqual(original.slice(0,16))
    const away = new Frustum().setFromProjectionMatrix(
      new Matrix4().makeOrthographic(800, 801, 1, -1, -1, 1))
    sector.updateDetail!(0, 430, 0, away)
    expect(pool.count).toBe(0)
    resources.pool.opacity = 0
    sector.updateDetail!(0, 430, 0)
    expect(pool.parent!.visible).toBe(false)
    resources.pool.opacity = .32
    sector.updateDetail!(0, 430, 0)
    expect(pool.parent!.visible).toBe(true)
    expect(pool.count).toBe(count)
    expect(pool.instanceMatrix.array).toEqual(original)
  } finally {
    sector.dispose()
    views.dispose()
    resources.dispose()
    vi.unstubAllGlobals()
  }
})

it('mantém uma copa por árvore em até dois lotes ao atravessar a faixa de troca', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) })
  const resources = createSceneResources(new Texture())
  const trees = createRegionalLayout(world.sectors).treesByRow
  const eye = {x:0,y:2,z:8}
  const views = createBlackwoodViews(resources,trees,true,eye)
  const sector = views.build(world.sectors.find(s => s.row === 0)!)
  try {
    for (eye.x of [0,40,46,50,46,0]) {
      sector.updateDetail(8,430,8)
      const positions: string[] = []
      const matrix = new Matrix4()
      let batches = 0
      sector.group.traverseVisible(node => {
        if (!(node instanceof InstancedMesh) || node.material !== resources.leaves) return
        batches++
        for (let i=0;i<node.count;i++) {
          node.getMatrixAt(i,matrix)
          positions.push([matrix.elements[12],matrix.elements[14]].join(','))
        }
      })
      expect(batches).toBeLessThanOrEqual(2)
      expect(positions).toHaveLength(trees.get(0)!.length)
      expect(new Set(positions).size).toBe(positions.length)
    }
  } finally {
    sector.dispose()
    views.dispose()
    resources.dispose()
    vi.unstubAllGlobals()
  }
})
