import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parseManifests } from '../../src/data/manifests'
import { catalog, world } from '../fixtures/manifests'

it('valida os manifestos distribuídos e o SHA-256 dos arquivos WebP', () => {
  const manifests = parseManifests(catalog, world)
  for (const asset of catalog.assets) {
    const bytes = readFileSync(new URL(`../../public/${asset.path}`, import.meta.url))
    expect(bytes.length).toBe(asset.bytes)
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(asset.sha256)
    expect(bytes.subarray(8, 12).toString()).toBe('WEBP')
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
