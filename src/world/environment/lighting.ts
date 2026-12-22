import { Color, ShaderChunk, Vector4 } from 'three'
import type { Material } from 'three'

// Stable uniform references: weather changes never recompile a material.
export function createAtmosphereUniforms() {
  return {
    roadBeam: { value: new Vector4(0,0,0,0) },
    groundHaze: { value: 0 },
    sceneReflection: { value: new Color().setRGB(.38, .54, .68) },
    surfaceWetness: { value: 0 },
  }
}
export type AtmosphereUniforms = ReturnType<typeof createAtmosphereUniforms>

// Approximate a low layer of mist in the existing distance-fog pass.
// Height is evaluated per vertex; the extra opacity is bounded and fades in
// beyond interaction distance. Works with the existing instanced meshes.
export function applyGroundHaze(material: Material, lighting: AtmosphereUniforms) {
  const original = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '|ground-haze-v1'
  material.onBeforeCompile = function(shader, renderer) {
    original.call(this, shader, renderer)
    shader.uniforms.groundHaze = lighting.groundHaze
    shader.vertexShader = 'varying float vGroundHaze;\n' + shader.vertexShader.replace(
      '#include <fog_vertex>', `#include <fog_vertex>
        #ifdef USE_FOG
          vec4 hazePoint = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            hazePoint = instanceMatrix * hazePoint;
          #endif
          vGroundHaze = 1. - smoothstep(.3, 7., (modelMatrix * hazePoint).y);
        #endif`)
    shader.fragmentShader = 'uniform float groundHaze; varying float vGroundHaze;\n' +
      shader.fragmentShader.replace('#include <fog_fragment>', ShaderChunk.fog_fragment.replace(
        'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',
        `float lowMist = groundHaze * vGroundHaze * smoothstep(12., 90., vFogDepth);
          fogFactor += (1. - fogFactor) * lowMist;
          gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );`))
  }
}
