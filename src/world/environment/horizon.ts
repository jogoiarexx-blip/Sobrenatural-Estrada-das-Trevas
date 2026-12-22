import { BackSide, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three'
import type { Color } from 'three'

// Sky at the far plane. The horizon uses the same linear colour as the fog.
export function createHorizon(sky: Color, travel=false) {
  const geometry = new SphereGeometry(1, 24, 12)
  const uniforms = {
    horizon: { value: sky },
    night: { value: 0 },
    dusk: { value: 0 },
    clarity: { value: 1 },
    sunDirection: {value:new Vector3(.32,.133,-1).normalize()},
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
      uniform vec3 horizon, moon, sunDirection;
      uniform float night, clarity, dusk;
      float wave(float x) {
        return sin(x*7.1)*.028 + sin(17.*x)*.012 + sin(43.*x)*.006 + sin(103.*x)*.002;
      }
      void main() {
        vec3 dir = normalize(ray);
        float height = smoothstep(0., .25, dir.y);
        vec3 zenith = mix(vec3(.068, .17, .31), vec3(.002, .005, .023), night);
        vec3 color = mix(horizon, zenith, height * clarity);
        // Two silhouettes and a shallow band of sunset haze, in the existing sky pass.
        float a = dir.x + dir.z*.37;
        float sun = distance(dir, sunDirection);
        float halo = max(0.,1.-sun*1.8);
        float warm = dusk * clarity;
        color = mix(color, vec3(.94,.405,.204), warm * (1.-smoothstep(.035,.31,dir.y))*.74);
        color += warm * vec3(1.,.61,.22) * (halo*halo*.76 + 2.*(1.-smoothstep(.024,.028,sun)));
        if (dir.y < .12) {
          float ridge = .062 + wave(a);
          float foothill = .034 + wave(a*1.43+7.)*.72;
          vec3 rock = mix(vec3(.105,.15,.19),vec3(.009,.015,.03),night);
          color = mix(color, mix(rock,color,.42), clarity*(1.-smoothstep(ridge,ridge+.004,dir.y)));
          color = mix(color, mix(rock,horizon,.12), clarity*(1.-smoothstep(foothill,foothill+.003,dir.y)));
        }
        float d = distance(dir, moon);
        float disc = 1. - smoothstep(.018, .021, d);
        float glow = max(0., 1. - d * 8.);
        color += night * clarity * vec3(.72,.84,1.) * (disc + .11 * glow * glow);
        if (night > .1 && dir.y > .22) {
          vec2 cells = dir.xz / max(.065, dir.y) * 55.;
          float star = fract(sin(dot(floor(cells), vec2(33.19,9.17))) * 34893.);
          float point = 1. - smoothstep(.05, .27, length(fract(cells) - .5));
          color += night * clarity * step(.998, star) * point * .45 * smoothstep(.22,.58,dir.y);
        }
        ${travel?`
        vec2 uv=dir.xz/max(.065,dir.y);
        float belt=.5+.25*sin(uv.x*1.1+sin(uv.y*3.))+.25*sin(uv.y*4.+sin(uv.x*1.7));
        color=mix(color,horizon,.21*belt*smoothstep(.06,.38,dir.y));
        color+=vec3(1.,.62,.26)*warm*exp(-sun*9.5);
        `:''}
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 1000
  return {
    mesh, sun:uniforms.sunDirection.value, moon:uniforms.moon.value,
    update(night: number, mist: number, dusk: number) {
      uniforms.dusk.value = dusk
      uniforms.night.value = night
      uniforms.clarity.value = 1 - mist
    },
    dispose() { mesh.removeFromParent(); geometry.dispose(); material.dispose() },
  }
}
