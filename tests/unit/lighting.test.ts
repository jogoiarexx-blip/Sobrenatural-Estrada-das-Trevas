import { Texture } from 'three'
import type { Material, WebGLRenderer } from 'three'
import { expect, it } from 'vitest'
import { createSceneResources } from '../../src/world/scene-resources'
import { createCarView } from '../../src/vehicles/car-view'

function compile(material: Material) {
  const shader = {
    uniforms: {}, vertexShader: '#include <uv_vertex>\n#include <project_vertex>\n#include <fog_vertex>',
    fragmentShader: '#include <map_fragment>\n#include <opaque_fragment>\n#include <fog_fragment>',
  } as Parameters<Material['onBeforeCompile']>[0]
  material.onBeforeCompile(shader, {} as WebGLRenderer)
  return shader
}

it('compõe neblina com atlas e asfalto; mantém referências compartilhadas com a pintura', () => {
  const resources = createSceneResources(new Texture(), new Texture())
  const car = createCarView(resources.box, resources.surfaces, resources.lighting)
  try {
    const road = compile(resources.asphalt)
    expect(road.fragmentShader).toContain('if (surfaceWetness > 0.) {')
    expect(road.fragmentShader).toContain('if (roadBeam.z != 0. || roadBeam.w != 0.) {')
    expect(road.vertexShader).toContain('pavingXZ =')
    expect(road.vertexShader).toContain('instanceMatrix * hazePoint')
    expect(road.fragmentShader).toContain('texture2D(map, pavingXZ')
    expect(road.fragmentShader).toContain('fogFactor += (1. - fogFactor) * lowMist')
    expect(road.uniforms.surfaceWetness).toBe(resources.lighting.surfaceWetness)
    const bark = compile(resources.bark)
    expect(bark.uniforms.tileSettings).toBeDefined()
    expect(bark.uniforms.groundHaze).toBe(resources.lighting.groundHaze)
    expect(resources.bark.customProgramCacheKey()).toBe('surface-atlas-v2|ground-haze-v1')
    const carShader = compile(car.enamel)
    expect(carShader.uniforms.sceneReflection).toBe(road.uniforms.sceneReflection)
    expect(carShader.uniforms.surfaceWetness).toBe(road.uniforms.surfaceWetness)
  } finally { car.dispose(); resources.dispose() }
})
