import { BackSide, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three'
import type { Color } from 'three'

// Sky at the far plane. The horizon uses the same linear colour as the fog.
export function createHorizon(sky: Color) {
  const geometry = new SphereGeometry(1, 24, 12)
  const uniforms = {
    horizon: { value: sky },
    night: { value: 0 },
    clarity: { value: 1 },
    moon: { value: new Vector3(-.29, .115, -1).normalize() },
  }
  const material = new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms,
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position = clip.xyww;
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform vec3 horizon, moon;
      uniform float night, clarity;
      void main() {
        vec3 dir = normalize(ray);
        float height = smoothstep(0., .25, dir.y);
        vec3 zenith = mix(vec3(.068, .17, .31), vec3(.002, .005, .023), night);
        vec3 color = mix(horizon, zenith, height * clarity);
        float d = distance(dir, moon);
        float disc = 1. - smoothstep(.018, .021, d);
        float glow = max(0., 1. - d * 8.);
        color += night * clarity * vec3(.72,.84,1.) * (disc + .11 * glow * glow);
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 1000
  return {
    mesh,
    update(night: number, mist: number) {
      uniforms.night.value = night
      uniforms.clarity.value = 1 - mist
    },
    dispose() { mesh.removeFromParent(); geometry.dispose(); material.dispose() },
  }
}
