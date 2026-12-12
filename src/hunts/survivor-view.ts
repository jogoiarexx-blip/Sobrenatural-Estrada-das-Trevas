import {
  BufferGeometry, Color, Float32BufferAttribute, Group, MathUtils, Mesh,
  MeshLambertMaterial, Quaternion, Vector3,
} from 'three'
import { surface } from '../world/surface-atlas'
import type { SceneResources } from '../world/scene-resources'
import type { Point } from '../world/training-ground'
import type { HuntSite } from './catalog'

type XYZ = [number, number, number]
type Ring = [height: number, radiusX: number, radiusZ: number, offsetZ?: number]

// Loft the clothing and face along local Y. One indexed mesh per animated joint.
// Append small features last so the medium LOD can reuse the same buffers.
function panel() {
  const uvs: number[] = [], positions: number[] = [], colors: number[] = [], indices: number[] = []
  const position = new Vector3(), tint = new Color(), up = new Vector3(0, 1, 0)
  const rotation = new Quaternion()
  function loft(origin: XYZ, color: number, rings: Ring[], n = 10, end?: XYZ) {
    const base = new Vector3(...origin)
    if (end) rotation.setFromUnitVectors(up, new Vector3(...end).sub(base).normalize())
    else rotation.identity()
    tint.setHex(color)
    for (const [row, [height, rx, rz, dz = 0]] of rings.entries()) {
      const start = positions.length / 3
      for (let i = 0; i < n; i++) {
        const a = i * 2 * Math.PI / n
        position.set(rx * Math.sin(a), height, rz * Math.cos(a) + dz).applyQuaternion(rotation).add(base)
        uvs.push(i / n, row / (rings.length - 1))
        positions.push(position.x, position.y, position.z)
        colors.push(tint.r, tint.g, tint.b)
        const v = start + i, next = start + (i + 1) % n
        if (row) indices.push(v - n, next - n, v, v, next - n, next)
        if (i > 0 && i < n - 1) {
          if (row === 0) indices.push(start, next, v)
          if (row === rings.length - 1) indices.push(start, v, next)
        }
      }
    }
  }
  function span(a: XYZ, b: XYZ, r: number, tip: number, color: number, n = 8) {
    const length = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
    loft(a, color, [[-r * .44, r * .65, r * .65], [0, r, r], [length * .84, tip, tip],
      [length + tip * .38, tip * .8, tip * .8]], n, b)
  }
  function finish() {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
    geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    return geo
  }
  return { loft, span, finish, get count() { return indices.length } }
}

function tailor(miner: boolean) {
  const skin = miner ? 0xad7154 : 0xd49a78
  const hair = miner ? 0x372822 : 0x492821
  const coat = miner ? 0xaf5423 : 0x396565
  const trim = miner ? 0xf2ce61 : 0x9d422c
  const jeans = 0x303d50, leather = 0x39291f, sole = 0x211f20
  const body = panel(), head = panel()
  // Weight on the left palm. One knee up, the other leg extended.
  body.loft([0, 0, 0], coat, [[.08,.16,.126],[.19,.207,.155],[.38,.168,.136],
    [.58,.213,.153,.028],[.675,.216,.132,.04],[.73,.085,.09,.052]], 14)
  body.span([0,.685,.055],[0,.807,.086],.078,.066,skin)
  body.loft([0,.65,.03], miner ? 0x313432 : trim,
    [[-.048,.114,.122],[.018,.182,.17],[.079,.147,.14],[.1,.117,.108]])
  const left: XYZ = [-.225,.182,.49], right: XYZ = [.168,.476,.346]
  for (const side of [-1, 1]) {
    const knee = side < 0 ? left : right
    const ankle: XYZ = side < 0 ? [-.265,.115,.899] : [.218,.113,.596]
    body.span([side*.107,.144,.04],knee,.119,.089,jeans)
    body.span(knee,ankle,.094,.067,jeans)
    const [x,,z] = ankle
    body.loft([x,0,z],leather,[[.033,.085,.15,.068],[.102,.084,.143,.064],
      [.14,.076,.086],[.194,.074,.077,-.015]])
    body.loft([x,0,z],sole,[[.006,.087,.153,.068],[.044,.088,.152,.068]])
  }
  body.span([-.193,.627,.018],[-.29,.34,-.068],.095,.076,coat)
  body.span([-.29,.34,-.068],[-.36,.083,-.104],.079,.052,coat)
  body.span([-.36,.069,-.104],[-.417,.036,-.049],.046,.038,skin)
  body.span([.195,.632,.054],[.274,.473,.257],.097,.074,coat)
  body.span([.274,.473,.257],[.06,.536,.398],.078,.052,coat)
  body.span([.06,.536,.398],[-.012,.513,.423],.045,.038,skin)
  head.loft([0,0,0],skin,[[-.008,.048,.059,.049],[.035,.086,.091,.022],
    [.102,.106,.111,.01],[.174,.106,.107],[.23,.086,.091],[.255,.043,.055]],16)
  head.loft([0,0,0],hair,[[.055,.107,.083,-.039],[.155,.119,.114,-.012],
    [.197,.113,.121],[.25,.092,.097],[.272,.05,.056]],14)
  if (miner) {
    head.loft([0,0,0],0xe09c30,[[.167,.144,.18,.025],[.185,.147,.185,.024],
      [.193,.13,.135],[.25,.118,.115],[.298,.075,.085],[.306,.046,.05]],16)
    head.loft([0,0,0],hair,[[-.022,.056,.06,.045],[.009,.079,.081,.03],[.05,.095,.096,.021]],14)
  } else {
    head.span([0,.187,-.11],[0,.16,-.195],.071,.064,hair)
    for (const s of [-1,1]) head.span([s*.085,.16,.033],[s*.11,.008,.041],.032,.014,hair)
  }
  const coarse = [body.count, head.count] as const
  body.span([0,.2,.153],[0,.616,.183],.008,.01,sole)
  body.span([-.344,.143,-.095],[-.36,.092,-.105],.066,.057,trim)
  body.span([.102,.524,.372],[.059,.536,.398],.059,.055,trim)
  for (let i = 0; i < 4; i++) {
    body.span([-.008,.536-i*.015,.426],[-.062,.502-i*.014,.425],.01,.008,skin,6)
    body.span([-.424+i*.012,.031,-.049],[-.477+i*.022,.017,.02],.013,.01,skin,6)
  }
  for (const s of [-1,1]) {
    body.span([s*.141,.637,.138],[s*.083,.328,.121],.019,.017,miner ? trim : 0x294545)
    if (miner) {
      body.span([s*.169,.402,.039],[s*.104,.402,.116],.02,.02,trim)
      body.span([s*.104,.402,.116],[s*.012,.401,.143],.02,.02,trim)
    }
    const x = s < 0 ? -.265 : .218, z = s < 0 ? .899 : .596
    for (let i = 0; i < 3; i++) {
      body.span([x-.045,.148-i*.011,z+.072+i*.019],[x+.045,.148-i*.011,z+.072+i*.019],.006,.006,0xb3996d,6)
    }
    head.span([s*.098,.076,.006],[s*.106,.123,.005],.017,.018,skin)
    head.span([s*.021,.117,.119],[s*.065,.114,.098],.01,.007,0x35241c)
    head.span([s*.021,.145,.116],[s*.074,.135,.088],.008,.007,hair)
    head.span([s*.04,.118,.12],[s*.044,.118,.118],.003,.003,0xe4c7ae,6)
  }
  head.span([0,.132,.106],[0,.083,.133],.008,.015,skin)
  head.span([-.027,.047,.115],[.027,.048,.116],.006,.006,miner ? 0x985a45 : 0x713e32)
  if (miner) {
    head.span([0,.234,.111],[0,.234,.159],.042,.041,sole,12)
    head.span([0,.234,.158],[0,.234,.173],.032,.031,0xffeaa6,12)
  } else {
    head.span([-.088,.208,.055],[.045,.184,.107],.031,.02,hair)
    body.span([-.073,.664,.161],[.076,.65,.169],.038,.03,trim)
    body.span([-.074,.655,.161],[-.123,.461,.158],.036,.029,trim)
  }
  return { miner, body: body.finish(), head: head.finish(), coarse }
}

export function survivorView(assets: SceneResources) {
  const root = new Group()
  root.name = 'survivor'
  const cloth = surface(new MeshLambertMaterial({ vertexColors: true }), assets.surfaces, 'cloth')
  const shade = new Mesh(assets.ground, assets.shadow)
  shade.rotation.x = -Math.PI / 2
  shade.scale.set(1.5, 2.1, 1)
  shade.position.set(0, .012, .3)
  root.add(shade)
  root.visible = false
  let figure: ReturnType<typeof tailor> | undefined
  let face: Mesh | undefined
  let detailed = false
  let lastPose = -Infinity
  function release() {
    if (!figure) return
    figure.body.dispose()
    figure.head.dispose()
    root.clear()
    face = undefined
    figure = undefined
  }
  return {
    root,
    update(now: number, player: Point, site?: HuntSite) {
      const v = site?.victim
      const range = v ? Math.hypot(v.x-player.x, v.z-player.z) : Infinity
      root.visible = range < 18
      if (!site || !v || !root.visible) return
      const miner = site.survivor === 'miner'
      if (!figure || figure.miner !== miner) {
        release()
        figure = tailor(miner)
        face = new Mesh(figure.head, cloth)
        face.name = 'gaze'
        lastPose = -Infinity
        root.add(shade, new Mesh(figure.body, cloth), face)
      }
      root.position.set(v.x, .025, v.z)
      root.rotation.y = Math.atan2(site.start.x-v.x, site.start.z-v.z)
      detailed = range < (detailed ? 9 : 8)
      figure.body.setDrawRange(0, detailed ? Infinity : figure.coarse[0])
      figure.head.setDrawRange(0, detailed ? Infinity : figure.coarse[1])
      if (face && now - lastPose >= (detailed ? 1000 / 30 : 1000 / 5)) {
        lastPose = now
        const direction = Math.atan2(player.x-v.x, player.z-v.z) - root.rotation.y
        const look = MathUtils.clamp(Math.atan2(Math.sin(direction),Math.cos(direction)), -.65, .65)
        const near = 1 - MathUtils.smoothstep(range, 1.5, 6)
        const breath = Math.sin(now / 460)
        face.position.set(0, .756 + .006 * breath, .092)
        face.rotation.set(.33 - near * .43 + .022 * breath, look * near, -.08, 'YXZ')
      }
    },
    dispose() {
      root.removeFromParent()
      release()
      cloth.dispose()
    },
  }
}
