import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parseManifests } from '../../src/data/manifests'
import { catalog, world } from '../fixtures/manifests'

it('valida os manifestos, o SHA-256 e os formatos dos arquivos', () => {
  const manifests = parseManifests(catalog, world)
  for (const asset of catalog.assets) {
    const bytes = readFileSync(new URL(`../../public/${asset.path}`, import.meta.url))
    expect(bytes.length).toBe(asset.bytes)
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(asset.sha256)
    if(asset.format==='webp') expect(bytes.subarray(8, 12).toString()).toBe('WEBP')
    else if(asset.format==='glb') expect(bytes.subarray(0,4).toString()).toBe('glTF')
    else {
      expect(asset.format).toBe('uint16')
      const model = catalog.assets.find(item => item.id === 'jim-model')!
      expect(bytes.length).toBe(model.trianglesByLod[1]! * 3 * Uint16Array.BYTES_PER_ELEMENT)
    }
  }
  expect(manifests.sectors).toHaveLength(13)
})

it('rejeita referência a asset inexistente', () => {
  const altered = structuredClone(world)
  altered.sectors[0]!.assetRefs = ['missing']
  expect(() => parseManifests(catalog, altered)).toThrow('Setor inválido')
})

it('rejeita IDs duplicados e vizinhança inconsistente', () => {
  const duplicated = { ...world, sectors: [...world.sectors, world.sectors[0]] }
  expect(() => parseManifests(catalog, duplicated)).toThrow('duplicados')
  const altered = structuredClone(world)
  altered.sectors[0]!.neighbors = ['missing']
  expect(() => parseManifests(catalog, altered)).toThrow('Vizinhança')
})

it('rejeita caminho externo e asset sem licença', () => {
  const altered = structuredClone(catalog)
  altered.assets[0]!.path = 'https://example.org/ground.webp'
  expect(() => parseManifests(altered, world)).toThrow('textura compartilhada')
  altered.assets[0]!.path = catalog.assets[0]!.path
  altered.assets[0]!.license = ''
  expect(() => parseManifests(altered, world)).toThrow('textura compartilhada')
})

it('verifica o atlas WebP, o limite de download e o catálogo anterior', () => {
  const atlas = parseManifests(catalog, world).surfaces!
  const bytes = readFileSync(new URL(`../../public/${atlas.path}`, import.meta.url))
  expect(bytes.length).toEqual(atlas.bytes)
  expect(bytes.length).toBeLessThan(40960)
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(atlas.sha256)
  expect(bytes.subarray(8, 12).toString()).toBe('WEBP')
  expect(atlas.resolution).toEqual([512, 256])
  expect(parseManifests({ ...catalog, assets: catalog.assets.slice(0, 1) }, world).surfaces).toBeUndefined()
  const altered = structuredClone(catalog)
  altered.assets[1]!.resolution = [256, 512]
  expect(() => parseManifests(altered, world)).toThrow('Atlas')
  altered.assets[1]!.path = 'https://example.org/materials.webp'
  expect(() => parseManifests(altered, world)).toThrow('textura compartilhada')
})
