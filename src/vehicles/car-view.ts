import { createCabin } from './cabin'
import {
  Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, Group, MeshPhongMaterial, InstancedMesh, LOD, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, Object3D, RingGeometry,
} from 'three'
import { axles, buildSedan, buildWheel, tyreRadius } from './coachwork'
import { createAtmosphereUniforms } from '../world/environment/lighting'
import type { AtmosphereUniforms } from '../world/environment/lighting'
import { surface } from '../world/surface-atlas'
import type { Texture, BoxGeometry, BufferGeometry, Material } from 'three'

type Triplet = readonly [number, number, number]
type Part = readonly [Triplet, Triplet]

export function createCarView(box: BoxGeometry, atlas?: Texture, lighting: AtmosphereUniforms = createAtmosphereUniforms()) {
  const root = new LOD()
  const wheelGeometry = buildWheel()
  const panels = buildSedan()
  const rimGeometry = new CylinderGeometry(1, 1, 1, 12)
  const paint = new MeshLambertMaterial({ color: 0x141c24 })
  const tires = new MeshLambertMaterial({ color: 0x18191a })
  const enamel = new MeshPhongMaterial({ side: DoubleSide, vertexColors: true, specular: 0x566777, shininess: 38 })
  // A sky gradient reflected along the curved shoulders, without a cube map or extra pass.
  enamel.onBeforeCompile = shader => {
    shader.uniforms.sceneReflection = lighting.sceneReflection
    shader.uniforms.surfaceWetness = lighting.surfaceWetness
    shader.fragmentShader = 'uniform vec3 sceneReflection; uniform float surfaceWetness;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 eye = normalize(vViewPosition);
      vec3 reflection = transformDirectionByInverseViewMatrix(reflect(-eye, normal), viewMatrix);
      float edge = pow(1.0 - clamp(dot(eye, normal), 0.0, 1.0), 3.0);
      float sky = smoothstep(-.04, .22, reflection.y);
      float horizon = exp(-abs(reflection.y - .14) * 17.);
      outgoingLight += sceneReflection * (sky*.035 + edge*(.07+.035*surfaceWetness) + horizon*(.049+.025*surfaceWetness));
      #include <opaque_fragment>
    `)
  }
  const glass = new MeshPhongMaterial({ side: DoubleSide, vertexColors: true, transparent: true,
    opacity: .38, depthWrite: false, forceSinglePass: true, specular: 0x8dadbf })
  const opaqueGlass = new MeshLambertMaterial({ color: 0x405361 })
  const lights = new MeshBasicMaterial({ side: DoubleSide, vertexColors: true })
  const brakes = new MeshBasicMaterial({ side: DoubleSide, vertexColors: true })
  const alloys = new MeshLambertMaterial({ side: DoubleSide, vertexColors: true })
  const tailLights = new MeshBasicMaterial({ color: 0xb04938 })
  surface(paint, atlas, 'paint', 1.6)
  const batches: InstancedMesh[] = []
  const transform = new Object3D()

  const chassis: Part = [[0, 0.64, 0], [1.82, 0.58, 4.37]]
  const cabin: Part = [[0, 1.15, 0.18], [1.51, 0.53, 1.94]]
  const near = new Group()
  const interior = createCabin()
  near.add(interior.root)
  const medium = new Group()
  const far = new Group()
  const wheels = new InstancedMesh(wheelGeometry, alloys, 4)
  wheels.instanceMatrix.setUsage(DynamicDrawUsage)
  batches.push(wheels)
  const wheel = new Object3D()
  let angle = 0
  let lastSteer = NaN
  function drive(metres: number, steer: number, braking: boolean) {
    brakes.color.setScalar(braking ? 1.75 : .68)
    if (!metres && steer === lastSteer) return
    interior.turn(steer)
    lastSteer = steer
    angle = (angle - metres / tyreRadius) % (2 * Math.PI)
    let i = 0
    for (const z of axles) {
      for (let side = -1; side <= 1; side += 2) {
        const turn = z === axles[0] ? -.36 * steer : 0
        wheel.position.set(.818 * side, .415, z)
        wheel.rotation.set(side * angle, turn + (side < 0 ? Math.PI : 0), 0, 'YXZ')
        wheel.updateMatrix()
        wheels.setMatrixAt(i++, wheel.matrix)
      }
    }
    wheels.instanceMatrix.needsUpdate = true
  }
  drive(0, 0, false)
  wheels.computeBoundingSphere()
  const rear = new Mesh(panels.tail, brakes)
  rear.name = 'brake-lights'
  near.add(new Mesh(panels.body, enamel), new Mesh(panels.glass, glass),
    new Mesh(panels.front, lights), rear, wheels)
  const seated = new Group()
  near.add(seated)

  medium.add(
    batch(box, paint, [chassis, [[0, 1.46, 0.18], [1.44, 0.13, 1.84]]]),
    batch(box, opaqueGlass, [cabin]),
    batch(rimGeometry, tires, wheelParts(tyreRadius, .23, .818), true),
    batch(box, tailLights, [-1, 1].map(side => [[side * .583, .757, 2.21], [.54, .14, .055]])),
  )
  // Keep a recognizable silhouette at long range in one draw call.
  // Per-instance tint avoids separate materials for glass, wheels and tail lamps.
  const distantParts: Part[] = [chassis, cabin, [[0, 1.46, .18], [1.44, .13, 1.84]],
    ...[-1, 1].flatMap(side => axles.map(z =>
      [[side * .818, .415, z], [.23, .65, .65]] satisfies Part)),
    ...[-1, 1].map(side => [[side * .583, .757, 2.21], [.54, .14, .055]] satisfies Part)]
  const distant = new MeshLambertMaterial({color: 0xffffff})
  const silhouette = batch(box, distant, distantParts)
  silhouette.name = 'distant-car-silhouette'
  distantParts.forEach((_, i) => silhouette.setColorAt(i, new Color(
    i === 1 ? 0x405361 : i < 3 ? 0x141c24 : i < 7 ? 0x18191a : 0xb04938)))
  far.add(silhouette)
  root.addLevel(near, 0)
  root.addLevel(medium, 20, 0.12)
  root.addLevel(far, 60, 0.12)
  return {
    root,
    seated, interior, enamel, brakes, lights,
    inside(active:boolean) {
      glass.opacity = active ? .085 : .38
      // Fill the near opaque depth before shading the outside world in the cockpit.
      interior.root.renderOrder = active ? -5 : 0
      seated.renderOrder = active ? -4 : 0
      near.renderOrder = active ? -3 : 0
    },
    drive,
    dispose() {
      root.removeFromParent()
      interior.dispose()
      for (const mesh of batches) mesh.dispose()
      for (const panel of Object.values(panels)) panel.dispose()
      wheelGeometry.dispose()
      rimGeometry.dispose()
      for (const material of [paint, enamel, tires, glass, opaqueGlass, lights, brakes, alloys, tailLights, distant]) material.dispose()
    },
  }

  function wheelParts(radius: number, thickness: number, x: number): Part[] {
    return [-1, 1].flatMap(side => axles.map(z =>
      [[side * x, .415, z], [radius, thickness, radius]] satisfies Part))
  }

  function batch(geometry: BufferGeometry, material: Material, parts: readonly Part[], wheel = false) {
    const mesh = new InstancedMesh(geometry, material, parts.length)
    parts.forEach(([position, scale], index) => {
      transform.position.set(...position)
      transform.scale.set(...scale)
      transform.rotation.z = wheel ? Math.PI / 2 : 0
      transform.updateMatrix()
      mesh.setMatrixAt(index, transform.matrix)
    })
    mesh.computeBoundingSphere()
    batches.push(mesh)
    return mesh
  }
}

export function createRouteMarker() {
  const geometry = new RingGeometry(1.8, 2, 32)
  const material = new MeshBasicMaterial({ color: 0xd6a45b })
  const root = new Mesh(geometry, material)
  root.rotation.x = -Math.PI / 2
  return {
    root,
    dispose() {
      root.removeFromParent()
      geometry.dispose()
      material.dispose()
    },
  }
}
