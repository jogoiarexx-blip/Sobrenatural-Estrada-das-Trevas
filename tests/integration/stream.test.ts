import { InstancedMesh, LOD, Scene, Texture } from 'three'
import { expect, it, vi } from 'vitest'
import { createDemoSector } from '../../src/world/demo-sector'
import { createSceneResources } from '../../src/world/scene-resources'
import { SectorStream } from '../../src/world/sector-stream'
import { world } from '../fixtures/manifests'

it('instancia batches, alterna HLOD com histerese e preserva recursos compartilhados', () => {
  const texture = new Texture()
  const resources = createSceneResources(texture)
  const disposeTexture = vi.spyOn(texture, 'dispose')
  const disposeGeometry = vi.spyOn(resources.box, 'dispose')
  const sector = createDemoSector(world.sectors[0]!, resources)
  const cluster = sector.group.children.find(child => child instanceof LOD)!
  const proxy = sector.group.children.at(-1) as InstancedMesh
  const disposeProxy = vi.spyOn(proxy, 'dispose')
  expect(cluster.levels).toHaveLength(2)
  expect(proxy.count).toBe(6)
  expect(proxy.boundingSphere).not.toBeNull()
  sector.updateDetail(350)
  expect(cluster.visible).toBe(false)
  expect(proxy.visible).toBe(true)
  sector.updateDetail(300)
  expect(proxy.visible).toBe(true)
  sector.updateDetail(260)
  expect(cluster.visible).toBe(true)
  expect(proxy.visible).toBe(false)
  sector.dispose()
  expect(disposeProxy).toHaveBeenCalledOnce()
  expect(disposeTexture).not.toHaveBeenCalled()
  expect(disposeGeometry).not.toHaveBeenCalled()
  resources.dispose()
  expect(disposeTexture).toHaveBeenCalledOnce()
  expect(disposeGeometry).toHaveBeenCalledOnce()
})

it('continua a fila em outro quadro e remove grupos fora da janela', () => {
  const scene = new Scene()
  const resources = createSceneResources(new Texture())
  const stream = new SectorStream(scene, world.sectors, resources)
  let time = 0
  const now = vi.spyOn(performance, 'now').mockImplementation(() => ++time)
  try {
    stream.update(0, 1)
    expect(stream.size).toBe(1)
    expect(scene.children[0]?.position.z).toBe(0)
    stream.update(0, 1)
    expect(scene.children[1]?.position.z).toBe(128)
    stream.update(-768, -1)
    expect(scene.children.every(group => group.position.z < 0)).toBe(true)
    expect(scene.children[0]?.position.z).toBe(-768)
    stream.dispose()
    expect(scene.children).toHaveLength(0)
    stream.update(-768, -1)
    expect(scene.children[0]?.position.z).toBe(-768)
  } finally {
    now.mockRestore()
    stream.dispose()
    resources.dispose()
  }
  expect(scene.children).toHaveLength(0)
})
