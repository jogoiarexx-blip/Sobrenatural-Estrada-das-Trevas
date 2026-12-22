import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene, Texture } from 'three'
import { expect,it } from 'vitest'
import { createSceneResources } from '../../src/world/scene-resources'
import { createWeatherView } from '../../src/world/environment/weather-view'
import { EnvironmentCycle } from '../../src/world/environment/cycle'

it('recalcula a escuridão interna sem esperar o relógio e adapta a sombra de contato',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera()
  scene.background=new Color()
  const fog=new Fog(0,100,430)
  const sun=new DirectionalLight(),ambient=new HemisphereLight()
  const resources=createSceneResources(new Texture())
  const view=createWeatherView(scene,fog,sun,ambient,resources)
  const cycle=new EnvironmentCycle()
  try {
    cycle.minute=720
    view.update(cycle,camera,'low',false,false,0)
    const day=resources.shadow.opacity
    cycle.minute=0
    cycle.elapsed=1
    view.update(cycle,camera,'low',false,false,0)
    expect(resources.shadow.opacity).toBeLessThan(day)
    view.update(cycle,camera,'low',true,false,0,0)
    expect(sun.intensity).toBeCloseTo(1.15)
    view.update(cycle,camera,'low',true,false,0,1)
    expect(sun.intensity).toBeCloseTo(.08)
    expect(ambient.intensity).toBeCloseTo(.33)
  }finally{view.dispose();resources.dispose()}
})

it('transfere clima aos uniformes compartilhados sem recompilar e limpa efeitos no interior', () => {
  const scene = new Scene(), camera = new PerspectiveCamera()
  scene.background = new Color()
  const fog = new Fog(0, 100, 430), sun = new DirectionalLight(), ambient = new HemisphereLight()
  sun.position.set(-30, 55, 10)
  const originalDirection = sun.position.clone()
  const resources = createSceneResources(new Texture(), new Texture())
  const view = createWeatherView(scene, fog, sun, ambient, resources)
  const cycle = new EnvironmentCycle()
  const lighting = resources.lighting
  const wetness = lighting.surfaceWetness
  try {
    cycle.minute = 720
    view.update(cycle, camera, 'medium', false, false, 0)
    const dayTint = lighting.sceneReflection.value.clone()
    const version = resources.asphalt.version
    expect(lighting.groundHaze.value).toBe(0)
    cycle.minute = 1280
    cycle.elapsed = 1
    cycle.mist = .7
    cycle.wetness = 1
    view.update(cycle, camera, 'medium', false, false, 0)
    expect(lighting.groundHaze.value).toBeGreaterThan(.2)
    expect(wetness.value).toBe(1)
    expect(lighting.sceneReflection.value.equals(dayTint)).toBe(false)
    expect(sun.position.equals(originalDirection)).toBe(false)
    expect(resources.asphalt.version).toBe(version)
    view.update(cycle, camera, 'medium', true, false, 0)
    expect(lighting.groundHaze.value).toBe(0)
    expect(wetness.value).toBe(0)
    expect(resources.shadow.opacity).toBe(.78)
    expect(sun.position.equals(originalDirection)).toBe(true)
    view.update(cycle, camera, 'medium', false, false, 0)
    expect(wetness.value).toBe(1)
    expect(lighting.surfaceWetness).toBe(wetness)
  } finally { view.dispose(); resources.dispose() }
})
