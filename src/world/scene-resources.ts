import {
  BoxGeometry, ConeGeometry, MeshBasicMaterial, MeshLambertMaterial,
  PlaneGeometry, RepeatWrapping, SRGBColorSpace, TextureLoader,
} from 'three'
import type { Texture } from 'three'
import { siteUrl } from '../data/manifests'
import type { AssetRecord } from '../data/manifests'

export async function loadGroundTexture(asset: AssetRecord): Promise<Texture> {
  const texture = await new TextureLoader().loadAsync(siteUrl(asset.path).href).catch(() => {
    throw new Error(`Não foi possível abrir a textura ${asset.id}.`)
  })
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(8, 8)
  return texture
}

// Única instância por cena. Setores descartam buffers próprios sem tocar nestes recursos.
export function createSceneResources(groundTexture: Texture) {
  const ground = new PlaneGeometry(1, 1)
  const box = new BoxGeometry()
  const detailedCrown = new ConeGeometry(1, 1, 10)
  const simpleCrown = new ConeGeometry(1, 1, 5)
  const canopyProxy = new ConeGeometry(1, 1, 4)
  const terrain = new MeshLambertMaterial({ color: 0x697659, map: groundTexture })
  const asphalt = new MeshLambertMaterial({ color: 0x32353a })
  const stripe = new MeshBasicMaterial({ color: 0xae8b56 })
  const bark = new MeshLambertMaterial({ color: 0x594e46 })
  const leaves = new MeshLambertMaterial({ color: 0x526c51 })
  return {
    ground, box, detailedCrown, simpleCrown, canopyProxy, terrain, asphalt, stripe, bark, leaves,
    dispose() {
      for (const resource of [
        ground, box, detailedCrown, simpleCrown, canopyProxy, terrain, asphalt, stripe, bark, leaves, groundTexture,
      ]) resource.dispose()
    },
  }
}

export type SceneResources = ReturnType<typeof createSceneResources>
