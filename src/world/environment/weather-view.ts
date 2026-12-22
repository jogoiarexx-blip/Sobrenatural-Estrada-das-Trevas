import {
  BufferAttribute, BufferGeometry, Color, LineSegments, ShaderMaterial, Vector3,
} from 'three'
import type { DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene } from 'three'
import { seededRandom } from '../../data/random'
import type { Quality } from '../../performance/budgets'
import type { SceneResources } from '../scene-resources'
import { createHorizon } from './horizon'
import { sightRange } from './visibility'
import { dailyMinute } from './cycle'
import type { EnvironmentCycle } from './cycle'

const palette = [
  [0, 0x1e2c41, 0x9cadcf, 0.72, 1.02],
  [315, 0x263349, 0xabb8d3, 0.78, 1.07],
  [405, 0xa38073, 0xffbf91, 1.33, 1.15],
  [515, 0x8fabb7, 0xffe2b2, 1.64, 1.28],
  [1000, 0x829ba4, 0xffdeb0, 1.53, 1.26],
  [1115, 0x674e52, 0xffaa7b, 1.22, 1.13],
  [1205, 0x27364b, 0xb5c5e7, 0.81, 1.06],
  [1440, 0x1e2c41, 0x9cadcf, 0.72, 1.02],
].map(([minute, sky, sun, directed, ambient]) => ({
  minute: minute!, sky: new Color(sky), sun: new Color(sun), directed: directed!, ambient: ambient!,
}))

const drops: Record<Quality, number> = { low: 96, medium: 180, high: 288, ultra: 384 }

export function createWeatherView(scene: Scene, fog: Fog, light: DirectionalLight, ambient: HemisphereLight, resources: SceneResources) {
  const {rain,geometry,material}=createRain(scene)
  const background = scene.background as Color
  const sky = new Color()
  const horizon = createHorizon(sky)
  scene.add(horizon.mesh)
  const overcast = new Color(0x657883)
  const fallbackSky = new Color(0x293949)
  const wetRoad = new Color(0x262e34)
  const dayGlass = new Color(0x638496)
  const nightGlass = new Color(0xffcd88)
  const dryRoad = resources.asphalt.color.clone()
  const neutralSun = light.color.clone()
  const skyLight = ambient.color.clone()
  const neutralDirection = light.position.clone()
  const moonDirection = horizon.moon.clone().setY(.85).normalize().multiplyScalar(neutralDirection.length())
  const sunsetDirection = horizon.sun.clone().setY(.85).normalize().multiplyScalar(neutralDirection.length())
  const shadowColor = new Color(0x050611)
  const nightShadow = new Color(0x102039)
  const lighting = resources.lighting
  let lastQuality: Quality | undefined
  let lightQuality: Quality | undefined
  let lastLightUpdate = -1
  let inside = false
  let lastDarkness = -1

  return {
    get raining() { return rain.visible },
    update(cycle: EnvironmentCycle, camera: PerspectiveCamera, quality: Quality, interior: boolean, reduceMotion: boolean, blend: number, darkness=0) {
      rain.visible = !interior && !reduceMotion && cycle.precipitation > 0.025
      if (rain.visible) {
        if (quality !== lastQuality) {
          geometry.setDrawRange(0, drops[quality] * 2)
          lastQuality = quality
        }
        material.uniforms.travel!.value = ((cycle.elapsed + blend) % 640) * 1.35
        material.uniforms.strength!.value = cycle.precipitation
        material.uniforms.origin!.value.copy(camera.position)
      }
      if (lightQuality === quality && inside === interior && cycle.elapsed - lastLightUpdate < 0.075 &&
          (!interior || lastDarkness === darkness)) return
      lastDarkness = darkness
      lightQuality = quality
      inside = interior
      horizon.mesh.visible = !interior
      lastLightUpdate = cycle.elapsed
      if (interior) {
        resources.pool.opacity = 0
        resources.shadow.opacity = .78
        resources.shadow.color.copy(shadowColor)
        lighting.groundHaze.value = 0
        lighting.surfaceWetness.value = 0
        lighting.sceneReflection.value.setRGB(.38, .54, .68)
        light.position.copy(neutralDirection)
        setFar(camera, 64)
        background.copy(fallbackSky)
        fog.color.copy(fallbackSky)
        fog.near = 100
        fog.far = 430
        light.color.copy(neutralSun)
        light.intensity = 1.15 - darkness*1.07
        ambient.color.copy(skyLight)
        ambient.intensity = 1.25 - darkness*.92
        return
      }
      const time = dailyMinute(cycle.minute)
      const index = palette.findIndex(key => key.minute > time)
      const a = palette[Math.max(0, index - 1)]!
      const b = palette[index]!
      const t = (time - a.minute) / (b.minute - a.minute)
      const density = cycle.mist
      const range = sightRange(time, density, quality)
      sky.lerpColors(a.sky, b.sky, t).lerp(overcast, density * (0.56 - 0.32 * range.night))
      const dusk = Math.max(0, 1 - Math.abs(time - 1065) / 125)
      horizon.update(range.night, density, dusk)
      background.copy(sky)
      fog.color.copy(sky)
      fog.near = range.near * (1 - .7 * dusk)
      fog.far = range.far
      resources.pool.opacity = 0.32 * range.night + .1 * dusk
      resources.window.color.lerpColors(dayGlass, nightGlass, range.night)
      // Encurta a projeção dentro da parte totalmente encoberta pela neblina.
      setFar(camera, Math.min(480, 8 * Math.ceil((fog.far + 42) / 8)))
      const pulseTime = cycle.elapsed % 17
      const pulse = cycle.weather === 'storm' && !reduceMotion && pulseTime > 14
        ? Math.sin((pulseTime - 14) * Math.PI / 3) * cycle.precipitation * 0.16 : 0
      light.color.lerpColors(a.sun, b.sun, t).lerp(neutralSun, density * 0.58)
      light.intensity = (a.directed + (b.directed - a.directed) * t) * (1 - density * 0.32) + pulse
      // Use the existing radial contact-shadow atlas. Softer contrast under
      // diffuse night/overcast light; no extra shadow maps, textures or passes.
      light.position.copy(neutralDirection).lerp(sunsetDirection, dusk * .55).lerp(moonDirection, range.night * .65)
      lighting.groundHaze.value = .24 * density + .07 * range.night + .035 * dusk
      lighting.surfaceWetness.value = cycle.wetness
      lighting.sceneReflection.value.copy(light.color).lerp(sky, .38).multiplyScalar(.75 - .2 * range.night)
      resources.shadow.color.lerpColors(shadowColor, nightShadow, range.night)
      resources.shadow.opacity = .56 + .22 * Math.min(1, Math.max(0, light.intensity / 1.4))
      ambient.color.copy(skyLight).lerp(overcast, density * 0.18)
      ambient.intensity = a.ambient + (b.ambient - a.ambient) * t + pulse * 0.45 + 0.36 + range.night * .26 + dusk * .62
      resources.asphalt.color.lerpColors(dryRoad, wetRoad, cycle.wetness)
    },
    dispose() {
      horizon.dispose()
      rain.removeFromParent()
      geometry.dispose()
      material.dispose()
    },
  }
}

function setFar(camera: PerspectiveCamera, distance: number) {
  if (camera.far === distance) return
  camera.far = distance
  camera.updateProjectionMatrix()
}

export function createRain(scene:Scene) {
  const geometry = new BufferGeometry()
  const coordinates = new Float32Array(drops.ultra * 6)
  const ends = new Float32Array(drops.ultra * 2)
  const random = seededRandom(0x7712)
  for (let i = 0; i < coordinates.length; i += 6) {
    const x = random()
    const y = random()
    const z = random()
    coordinates.set([x, y, z, x, y, z], i)
    ends[i / 3 + 1] = 1
  }
  geometry.setAttribute('position', new BufferAttribute(coordinates, 3))
  geometry.setAttribute('endpoint', new BufferAttribute(ends, 1))
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { travel: { value: 0 }, strength: { value: 0 }, origin: { value: new Vector3() } },
    vertexShader: `
      attribute float endpoint;
      uniform float travel;
      uniform vec3 origin;
      varying float fade;
      void main() {
        float fall = fract(position.y - travel);
        vec3 local = vec3((fract(position.x + travel * 0.16) - 0.5) * 21.0,
          fall * 9.0 - 2.3, (position.z - 0.5) * 21.0);
        local.xy += vec2(0.07, 0.47) * endpoint;
        fade = smoothstep(0.0, 0.09, fall) * smoothstep(1.0, 3.0, length(local))
          * (1.0 - smoothstep(7.0, 13.0, length(local)));
        gl_Position = projectionMatrix * viewMatrix * vec4(origin + local, 1.0);
      }`,
    fragmentShader: `
      uniform float strength;
      varying float fade;
      void main() {
        gl_FragColor = vec4(0.69, 0.78, 0.86, fade * strength * 0.34);
      }`,
  })
  const rain = new LineSegments(geometry, material)
  rain.frustumCulled = false
  rain.visible = false
  scene.add(rain)

  return {rain,geometry,material}
}
