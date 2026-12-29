import {
  BoxGeometry, DataTexture, LinearFilter, ConeGeometry, LatheGeometry, Vector2, MeshBasicMaterial, MeshLambertMaterial,
  PlaneGeometry, RepeatWrapping, SRGBColorSpace, TextureLoader,
} from 'three'
import type { Texture } from 'three'
import { applyGroundHaze, createAtmosphereUniforms } from './environment/lighting'
import { surface } from './surface-atlas'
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
export function createSceneResources(groundTexture: Texture, surfaces?: Texture) {
  const lighting = createAtmosphereUniforms()
  const ground = new PlaneGeometry(1, 1)
  const box = new BoxGeometry()
  const detailedCrown = new ConeGeometry(1, 1, 10)
  const simpleCrown = new ConeGeometry(1, 1, 5)
  const canopyProxy = new ConeGeometry(1, 1, 4)
  // Three overlapping skirts in one indexed silhouette, reused by every close pine.
  const pine = new LatheGeometry([[0, -.5], [1, -.49], [.48, -.16], [.81, -.19],
    [.3, .13], [.56, .09], [0, .5]].map(([r,y]) => new Vector2(r,y)), 6)
  const window = new MeshBasicMaterial({ color: 0x638496 })
  const pixels = new Uint8Array(64 * 64 * 4).fill(255)
  for (let i = 0; i < 4096; i++) {
    const radius = Math.hypot(i % 64 - 31.5, Math.floor(i / 64) - 31.5) / 32
    pixels[i * 4 + 3] = 255 * Math.max(0, 1 - radius * radius) ** 3
  }
  const falloff = new DataTexture(pixels, 64, 64)
  falloff.magFilter = falloff.minFilter = LinearFilter
  falloff.needsUpdate = true
  const pool = new MeshBasicMaterial({ color: 0xffbd69, map: falloff, transparent: true, depthWrite: false, opacity: 0 })
  const shadow = new MeshBasicMaterial({ color: 0x050611, map: falloff, transparent: true, depthWrite: false, opacity: .78 })
  const terrain = new MeshLambertMaterial({ color: 0x697659, map: groundTexture })
  const asphalt = new MeshLambertMaterial({ color: 0x747980, map: groundTexture })
  // World-space grain keeps the road scale stable across uneven sector cuts.
  asphalt.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 pavingXZ;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', `#include <project_vertex>
        vec4 pavementPoint = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          pavementPoint = instanceMatrix * pavementPoint;
        #endif
        pavingXZ = (modelMatrix * pavementPoint).xz;`)
    shader.uniforms.roadBeam = lighting.roadBeam
    shader.uniforms.sceneReflection = lighting.sceneReflection
    shader.uniforms.surfaceWetness = lighting.surfaceWetness
    shader.fragmentShader = 'varying vec2 pavingXZ; uniform vec4 roadBeam; uniform vec3 sceneReflection; uniform float surfaceWetness;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>', `
        vec3 grain = texture2D(map, pavingXZ * .28).rgb;
        float x = abs(pavingXZ.x);
        float track = 1. - smoothstep(.08,.48,abs(abs(x-2.35)-.86));
        float edge = smoothstep(4.1,5.,x)*(1.-step(5.,x));
        diffuseColor.rgb *= max(vec3(.1), (grain - .5)*1.48 + .58) * (1. - .21*track - .4*edge);
      `).replace('#include <opaque_fragment>', `
        if (surfaceWetness > 0.) {
          vec3 wetView = normalize(cameraPosition - vec3(pavingXZ.x, .025, pavingXZ.y));
          float grazing = 1. - smoothstep(.03, .48, abs(wetView.y));
          outgoingLight += sceneReflection * surfaceWetness * grazing * (.025 + .055 * grain.r);
        }
        if (roadBeam.z != 0. || roadBeam.w != 0.) {
          vec2 deltaBeam = pavingXZ - roadBeam.xy;
          float along = dot(deltaBeam, roadBeam.zw);
          if (along > 2.2 && along < 40.) {
            float sideBeam = abs(dot(deltaBeam, vec2(roadBeam.w,-roadBeam.z)));
            float beam = 1. - smoothstep(.08, .42 + along*.22, abs(sideBeam-.69));
            float falloff = smoothstep(2.2,4.,along) * (1.-smoothstep(4.,40.,along));
            outgoingLight += vec3(1.,.79,.45) * beam * falloff * (.095+.14*grain.r);
          }
        }
        #include <opaque_fragment>
      `)
  }
  const stripe = new MeshBasicMaterial({ color: 0xae8b56 })
  const bark = new MeshLambertMaterial({ color: 0x594e46 })
  const leaves = new MeshLambertMaterial({ color: 0x526c51 })
  surface(bark, surfaces, 'bark', 1.5)
  surface(leaves, surfaces, 'leaves')
  for (const material of [terrain, asphalt, stripe, bark, leaves, window]) applyGroundHaze(material, lighting)
  return {
    lighting, surfaces, pine, pool, shadow, window, ground, box, detailedCrown, simpleCrown, canopyProxy, terrain, asphalt, stripe, bark, leaves,
    dispose() {
      surfaces?.dispose()
      for (const resource of [
        pine, pool, shadow, window, ground, box, detailedCrown, simpleCrown, canopyProxy, terrain, asphalt, stripe, bark, leaves, groundTexture, falloff,
      ]) resource.dispose()
    },
  }
}

export type SceneResources = ReturnType<typeof createSceneResources>
