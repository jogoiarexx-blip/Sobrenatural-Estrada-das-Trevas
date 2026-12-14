import { LinearMipmapLinearFilter, TextureLoader, Vector3 } from 'three'
import type { MeshLambertMaterial, Texture } from 'three'
import { siteUrl } from '../data/manifests'
import type { AssetRecord } from '../data/manifests'

export async function loadSurfaceAtlas(asset: AssetRecord): Promise<Texture | undefined> {
  try {
    const texture = await new TextureLoader().loadAsync(siteUrl(asset.path).href)
    if (texture.image.width !== 512 || texture.image.height !== 256) {
      texture.dispose()
      return
    }
    // One channel of linear detail modulates the original material colours.
    texture.minFilter = LinearMipmapLinearFilter
    texture.generateMipmaps = true
    return texture
  } catch {
    return undefined
  }
}

export const roomTextureScale = 2.4

const tiles = ['brick', 'wood', 'cloth', 'paint', 'bark', 'leaves', 'roof', 'plaster'] as const
type Tile = typeof tiles[number]

// The same program is shared across surfaces. Regions are selected per material,
// with physical repeats for stretched box instances and native UVs for organic shapes.
export function surface(material: MeshLambertMaterial, atlas: Texture | undefined, tile: Tile, metres = 0) {
  if (!atlas) return material
  const index = tiles.indexOf(tile)
  const settings = new Vector3(index % 4, 1 - Math.floor(index / 4), metres)
  material.map = atlas
  material.customProgramCacheKey = () => 'surface-atlas-v2'
  material.onBeforeCompile = shader => {
    shader.uniforms.tileSettings = { value: settings }
    shader.vertexShader = `uniform vec3 tileSettings; varying vec2 tileBase;
      #ifdef PACKED_INTERIOR
        attribute float plaster;
      #endif
      ` + shader.vertexShader.replace(
      '#include <uv_vertex>', `
      #include <uv_vertex>
      tileBase = tileSettings.xy;
      #ifdef PACKED_INTERIOR
        tileBase = mix(tileBase, vec2(3., 0.), plaster);
      #elif defined(USE_INSTANCING)
        if (tileSettings.z > 0.) {
          vec3 dimensions = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          vec2 face = abs(normal.y) > .5 ? dimensions.xz : abs(normal.x) > .5 ? dimensions.zy : dimensions.xy;
          vMapUv *= max(face / tileSettings.z, vec2(.05));
          // Room walls get plaster, while the floor and lower furniture keep timber.
          if (tileSettings.x == 1. && tileSettings.y == 1. && dimensions.y > 2.3)
            tileBase = vec2(3., 0.);
          if (tileSettings.x == 0. && tileSettings.y == 1. && dimensions.y < 2.)
            tileBase = vec2(3., 0.);
        }
      #endif`)
    // Read the active filter on upload so a preset switch also affects a loaded room.
    shader.uniforms.roomMip = { get value() { return atlas.anisotropy <= 4 } }
    shader.fragmentShader = 'uniform bool roomMip; varying vec2 tileBase;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>', `
      vec2 texel = vec2(1./512., 1./256.);
      vec2 pixelUV = vMapUv * 112.;
      vec2 dx = dFdx(pixelUV), dy = dFdy(pixelUV);
      float footprint = max(length(dx), length(dy));
      vec2 sampleUV = (tileBase * 128. + 8. + fract(vMapUv) * 112.) * texel;
      // Derivatives before wrapping prevent seams. Fade before mips cross the gutter.
      // Small static parts can cover the same pixels several times. Reuse
      // the footprint for trilinear sampling at low and medium settings.
      float detail;
      #ifdef PACKED_INTERIOR
        if (roomMip) detail = textureLod(map, sampleUV, log2(max(1., footprint))).r;
        else detail = textureGrad(map, sampleUV, dx * texel, dy * texel).r;
      #else
        detail = textureGrad(map, sampleUV, dx * texel, dy * texel).r;
      #endif
      diffuseColor.rgb *= mix(detail * 1.18, 1., smoothstep(3., 8., footprint));`)
  }
  return material
}
