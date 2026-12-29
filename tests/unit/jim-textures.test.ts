import { expect, it } from 'vitest'
import { DataTexture, MeshStandardMaterial, RGFormat, ShaderLib, Texture } from 'three'
import { jimMaterial, mipBytes, packJimOrm } from '../../src/characters/jim-textures'

it('preserva exatamente rugosidade G e metal B em RG8, sem inverter pixels', () => {
  const rgba = new Uint8ClampedArray([255, 68, 112, 255, 255, 255, 0, 255, 255, 129, 46, 255])
  expect([...packJimOrm(rgba)!]).toEqual([68, 112, 255, 0, 129, 46])
  expect(packJimOrm(new Uint8Array([255, 68, 112, 254]))).toBeUndefined()
  expect(packJimOrm(new Uint8Array(3))).toBeUndefined()
})

it('contabiliza a cadeia completa de mipmaps e economiza 10,67 MiB em Jim', () => {
  expect(mipBytes(3, 2, 2)).toBe(14)
  expect(mipBytes(2048, 2048, 12)).toBe(67108860)
  expect(mipBytes(2048, 2048, 10)).toBe(55924050)
})

it('reutiliza uma única leitura RG e mantém o shader padrão no fallback', () => {
  const orm = new DataTexture(new Uint8Array(2), 1, 1, RGFormat)
  const packed = jimMaterial(new Texture(), new Texture(), orm)
  expect(packed.roughnessMap).toBe(orm)
  expect(packed.metalnessMap).toBe(orm)
  const standard = ShaderLib.standard.fragmentShader
  expect(standard.indexOf('#include <roughnessmap_fragment>')).toBeLessThan(standard.indexOf('#include <metalnessmap_fragment>'))
  const shader = { fragmentShader: standard } as Parameters<MeshStandardMaterial['onBeforeCompile']>[0]
  packed.onBeforeCompile(shader, {} as Parameters<MeshStandardMaterial['onBeforeCompile']>[1])
  expect(shader.fragmentShader).toContain('roughnessFactor *= texelRoughness.r;')
  expect(shader.fragmentShader).toContain('metalnessFactor *= texelRoughness.g;')
  expect(shader.fragmentShader).not.toContain('#include <metalnessmap_fragment>')
  const fallback = jimMaterial(new Texture(), new Texture(), new Texture())
  expect(packed.customProgramCacheKey()).not.toBe(fallback.customProgramCacheKey())
  shader.fragmentShader = standard
  fallback.onBeforeCompile(shader, {} as Parameters<MeshStandardMaterial['onBeforeCompile']>[1])
  expect(shader.fragmentShader).toBe(standard)
})
