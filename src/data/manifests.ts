import { budgets } from '../performance/budgets'

export interface AssetRecord {
  id: string
  category: 'shared'
  path: string
  sha256: string
  license: string
  origin: string
  version: number
  bytes: number
  dependencies: string[]
  trianglesByLod: number[]
  materialSlots: number
  resolution: [number, number]
  format: 'webp'
  rig: null
  animations: string[]
  collision: null
  status: 'technical-fixture' | 'runtime'
}

export interface SectorDef {
  id: string
  row: number
  seed: number
  neighbors: string[]
  assetRefs: string[]
}

export interface Manifests {
  surfaces?: AssetRecord
  ground: AssetRecord
  sectors: SectorDef[]
}

const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const validId = (value: unknown): value is string => typeof value === 'string' && idPattern.test(value)
const ids = (value: unknown): value is string[] => Array.isArray(value) && value.every(validId)
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function parseManifests(catalog: unknown, world: unknown): Manifests {
  if (!record(catalog) || catalog.schemaVersion !== 1 || !Array.isArray(catalog.assets) ||
      catalog.assets.length < 1 || !record(world) || world.schemaVersion !== 1 ||
      world.sectorSize !== budgets.sectorSize || !Array.isArray(world.sectors)) {
    throw new Error('Versão ou estrutura inválida nos manifestos da cena.')
  }
  const assetIds = catalog.assets.map((entry: unknown) => record(entry) ? entry.id : undefined)
  if (!assetIds.every(validId) || new Set(assetIds).size !== assetIds.length) {
    throw new Error('Identificador inválido ou duplicado no catálogo de assets.')
  }
  const menu = catalog.assets.find((entry: unknown) => record(entry) && entry.id === 'blackwood-menu')
  if (menu && (menu.category !== 'ui' || menu.path !== 'assets/ui/blackwood.webp' ||
      !menu.license || !menu.origin || menu.format !== 'webp')) {
    throw new Error('Registro inválido para a capa.')
  }
  const ground = validateTexture(
    catalog.assets.find((entry: unknown) => record(entry) && entry.id === 'ground-grain'),
    'ground-grain',
  )
  const materials = catalog.assets.find((entry: unknown) => record(entry) && entry.id === 'materials')
  const surfaces = materials ? validateTexture(materials, 'materials') : undefined
  if (surfaces && (surfaces.path === ground.path || surfaces.resolution[0] !== 512 || surfaces.resolution[1] !== 256)) {
    throw new Error('Atlas de superfícies inválido.')
  }
  function validateTexture(ground: unknown, id: string): AssetRecord {
    if (!record(ground) || ground.id !== id || ground.category !== 'shared' ||
        typeof ground.path !== 'string' || !/^assets\/shared\/[a-z0-9-]+\.webp$/.test(ground.path) ||
        typeof ground.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(ground.sha256) ||
        typeof ground.origin !== 'string' || !ground.origin.trim() ||
        typeof ground.license !== 'string' || !ground.license.trim() || ground.version !== 1 ||
        typeof ground.bytes !== 'number' || !Number.isSafeInteger(ground.bytes) || ground.bytes < 1 ||
        !Array.isArray(ground.resolution) || ground.resolution.length !== 2 ||
        !ground.resolution.every(size => Number.isInteger(size) && size > 0 && size <= 1024) ||
        ground.format !== 'webp' || ground.status !== (id === 'materials' ? 'runtime' : 'technical-fixture') ||
        !Array.isArray(ground.dependencies) || ground.dependencies.length !== 0 ||
        !Array.isArray(ground.animations) || ground.animations.length !== 0 ||
        !Array.isArray(ground.trianglesByLod) || ground.trianglesByLod.length !== 0 ||
        ground.materialSlots !== 0 || ground.rig !== null || ground.collision !== null) {
      throw new Error('Registro inválido para a textura compartilhada.')
    }

    return ground as unknown as AssetRecord
  }

  const sectors: SectorDef[] = world.sectors.map((entry: unknown) => {
    if (!record(entry) || !validId(entry.id) || typeof entry.row !== 'number' ||
        !Number.isSafeInteger(entry.row) || typeof entry.seed !== 'number' ||
        !Number.isInteger(entry.seed) || entry.seed < 0 || entry.seed > 0xffffffff ||
        !ids(entry.neighbors) || !ids(entry.assetRefs) ||
        entry.assetRefs.length !== 1 || entry.assetRefs[0] !== ground.id) {
      throw new Error('Setor inválido no manifesto da cena.')
    }
    return { id: entry.id, row: entry.row, seed: entry.seed, neighbors: entry.neighbors, assetRefs: entry.assetRefs }
  })
  const byId = new Map(sectors.map(sector => [sector.id, sector]))
  const byRow = new Map(sectors.map(sector => [sector.row, sector]))
  if (byId.size !== sectors.length || byRow.size !== sectors.length || !byRow.has(0)) {
    throw new Error('Setores duplicados ou ponto inicial ausente.')
  }
  for (const sector of sectors) {
    const expected = [byRow.get(sector.row - 1), byRow.get(sector.row + 1)]
      .flatMap(neighbor => neighbor ? [neighbor.id] : [])
    if (sector.neighbors.length !== expected.length || !expected.every(id => sector.neighbors.includes(id))) {
      throw new Error(`Vizinhança inválida no setor ${sector.id}.`)
    }
  }
  return { ground, surfaces, sectors }
}

export function siteUrl(path: string): URL {
  return new URL(path, new URL(import.meta.env.BASE_URL, document.baseURI))
}

export async function loadManifests(signal: AbortSignal, worldPath = 'assets/world/cp00-sectors.json'): Promise<Manifests> {
  async function load(path: string): Promise<unknown> {
    const response = await fetch(siteUrl(path), { signal })
    if (!response.ok) throw new Error(`Falha ao carregar ${path} (HTTP ${response.status}).`)
    return response.json()
  }
  const [catalog, world] = await Promise.all([
    load('assets/catalog.json'),
    load(worldPath),
  ])
  return parseManifests(catalog, world)
}
