import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial,
  RGFormat, ShaderChunk, Texture,
} from 'three'

// The imported ORM is opaque. AO (red) is not used by Jim's material.
// Store roughness and metalness in R/G without quantization or resampling.
export function packJimOrm(rgba: Uint8Array | Uint8ClampedArray): Uint8Array | undefined {
  if (rgba.length % 4) return
  const packed = new Uint8Array(rgba.length / 2)
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 2) {
    if (rgba[i + 3] !== 255) return // canvas premultiplication could corrupt data
    packed[j] = rgba[i + 1]!
    packed[j + 1] = rgba[i + 2]!
  }
  return packed
}

// Keep the original WebP/bitmap path as fallback if canvas extraction is unavailable.
// The bitmap uses glTF orientation (no Y flip); the typed array keeps the same rows.
export function compactJimOrm(bitmap: ImageBitmap): DataTexture | undefined {
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  try {
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.drawImage(bitmap, 0, 0)
    const packed = packJimOrm(ctx.getImageData(0, 0, bitmap.width, bitmap.height).data)
    if (!packed) return
    const texture = new DataTexture(packed, bitmap.width, bitmap.height, RGFormat)
    texture.magFilter = LinearFilter
    texture.minFilter = LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.needsUpdate = true
    return texture
  } catch {
    return
  } finally {
    canvas.width = canvas.height = 0
  }
}

export function jimMaterial(color: Texture, normal: Texture, orm: Texture) {
  const material = new MeshStandardMaterial({
    map: color, normalMap: normal, roughnessMap: orm, metalnessMap: orm,
    metalness: 1, roughness: 1,
  })
  if (orm.format === RGFormat) {
    // Both uniforms refer to the same texture, UV set and transform.
    // The pinned Three.js shader evaluates roughness before metalness.
    material.customProgramCacheKey = () => 'jim-orm-rg-v1'
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <roughnessmap_fragment>',
          ShaderChunk.roughnessmap_fragment.replace('texelRoughness.g;', 'texelRoughness.r;'))
        .replace('#include <metalnessmap_fragment>', `
          float metalnessFactor = metalness;
          #if defined(USE_METALNESSMAP) && defined(USE_ROUGHNESSMAP)
            metalnessFactor *= texelRoughness.g;
          #elif defined(USE_METALNESSMAP)
            metalnessFactor *= texture2D(metalnessMap, vMetalnessMapUv).g;
          #endif
        `)
    }
  }
  return material
}

export function mipBytes(width: number, height: number, channels: number) {
  let bytes = 0
  while (width > 0 && height > 0) {
    bytes += width * height * channels
    if (width === 1 && height === 1) break
    width = Math.max(1, Math.floor(width / 2))
    height = Math.max(1, Math.floor(height / 2))
  }
  return bytes
}
