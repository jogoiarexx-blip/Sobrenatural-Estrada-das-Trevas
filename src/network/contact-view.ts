import { Color, InstancedMesh, Mesh, MeshLambertMaterial, Object3D, Sphere, Vector3 } from 'three'
import type { Scene } from 'three'
import { staff } from '../world/region/roster'
import { celia } from '../missions/moon'
import { helena } from '../missions/broadcast'
import { preferences } from '../ui/preferences'
import { interiorOffsetX } from '../world/blackwood/interior-view'
import type { SceneResources } from '../world/scene-resources'
import type { Point } from '../world/training-ground'
import { contacts, nearestContact } from './relations'
import type { ContactId } from './relations'

const cast = {
  ...staff,
  mara: { skin: 0xcb8f68, hair: 0x372321, trim: 0xc58b42 },
  ines: { skin: 0x9e6244, hair: 0x211c24, trim: 0x85b1ad },
  otto: { skin: 0xd6a582, hair: 0x99897a, trim: 0x9b5441 },
  celia: { skin: 0xbe805d, hair: 0x33222b, trim: 0xedb058 },
  helena: { skin: 0xe9b896, hair: 0x713626, trim: 0xe4b984 },
}
const residents = {
  ...staff,
  helena: { point: helena, tint: 0x8d4542 },
  celia: { point: celia, tint: 0x307172 },
}

export function createContactView(scene: Scene, resources: SceneResources) {
  // One local rig for the closest visible speaker, updated with the HUD at 10 Hz.
  const material = new MeshLambertMaterial()
  const root = new InstancedMesh(resources.box, material, 48)
  root.boundingSphere = new Sphere(new Vector3(0, 1, 0), 1.25)
  const marker = new Mesh(resources.box, resources.stripe)
  marker.scale.set(.115, .115, .05)
  marker.rotation.z = Math.PI / 4
  marker.position.y = 2.06
  root.add(marker)
  root.visible = false
  scene.add(root)
  const joint = new Object3D()
  const tint = new Color()
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let previous = ''
  let time = 0

  function part(x: number, y: number, z: number, w: number, h: number, d: number, color: number, roll = 0, pitch = 0) {
    joint.position.set(x, y, z)
    joint.rotation.set(pitch, 0, roll)
    joint.scale.set(w, h, d)
    joint.updateMatrix()
    root.setMatrixAt(root.count, joint.matrix)
    root.setColorAt(root.count++, tint.setHex(color))
  }

  function pose(id: keyof typeof cast, coat: number, close: boolean, greeting: boolean) {
    const { skin, hair, trim } = cast[id]
    const dark = 0x28252a
    const lift = close ? Math.sin(time * 2.4) * .011 : 0
    const nod = greeting ? .014 * Math.sin(time * 3) : 0
    const face = 1.6 + lift + nod
    root.count = 0
    part(0, 1.13 + lift, 0, .45, .61, .275, coat)
    part(0, face, 0, .24, .29, .24, skin)
    part(0, face + .135, -.01, .28, .11, .29, hair)
    for (const s of [-1, 1]) {
      part(s * .116, .49, 0, .191, .81, .2, 0x343747)
      // Listening, checking a shift log, or greeting the approaching team.
      const listen = id === 'nara' && s < 0
      const check = id === 'ivo' && s > 0
      const wave = listen ? 2.47 + .09 * Math.sin(time * 1.6) : check ? 1.5 + .15 * Math.sin(time * 1.1)
        : greeting && s > 0 ? .84 + Math.sin(time * 3) * .16 : .16
      const x = s * .313
      const elbowY = 1.08 + lift + (listen ? .16 : 0)
      part(s * .29, listen ? 1.34 + lift : 1.25 + lift, 0, .148, listen ? .23 : .37, .19, coat, s * .14)
      part(x, elbowY - .158 * Math.cos(wave), .158 * Math.sin(wave), .135, .34, .15, coat, 0, -wave)
      if (!close) continue
      if (check) part(x, elbowY + .07 - .36 * Math.cos(wave), .36 * Math.sin(wave) + .06,
        .23, .3, .042, 0xc8b28a, 0, .34)
      part(x, elbowY - .36 * Math.cos(wave), .36 * Math.sin(wave), .113, .146, .123, skin, 0, -wave)
      part(s * .116, .092, .046, .2, .166, .33, dark)
      part(s * .066, face + .01, .123, .036, .025, .014, dark)
      part(s * .066, face + .049, .127, .065, .012, .012, hair, s * .08)
      part(s * .128, face - .018, -.063, .052, id === 'otto' ? .17 : .35, .208, hair)
      part(s * .095, 1.31 + lift, .147, .053, .255, .029, trim, -s * .47)
      part(s * .134, 1.02 + lift, .147, .122, .089, .028, coat)
    }
    if (close) {
      part(0, face - .035, .134, .04, .061, .044, skin)
      part(0, face - .085, .124, .077, .013, .017, 0x914734)
      part(0, 1.451 + lift, 0, .16, .1, .172, skin)
      part(0, 1.21 + lift, .139, .11, .382, .019, 0xe5d1b3)
      part(0, .918, 0, .464, .07, .296, dark)
      part(0, .918, .15, .087, .057, .025, trim)
      if (id === 'otto') part(0, face - .135, .055, .233, .1, .174, hair)
      else part(0, face - .084, -.12, .275, .361, .107, hair)
      if (id === 'mara') part(0, face + .103, .122, .308, .034, .183, coat)
      if (id === 'lia' || id === 'bento') {
        part(0, face + .194, 0, .31, .095, .3, coat)
        part(0, face + .138, .113, .33, .033, .196, trim)
        part(.117, 1.235 + lift, .171, .12, .061, .031, trim)
        if (id === 'bento') part(0, face - .084, .14, .114, .033, .046, hair)
        else part(0, 1.39 + lift, .135, .364, .062, .121, trim)
      }
      if (id === 'ivo' || id === 'nara') {
        part(0, face + .19, 0, .33, .146, .36, trim)
        part(0, face + .13, .072, .37, .035, .34, trim)
        part(0, face + .2, .188, .105, .086, .039, 0xfff6ce)
        for (const s of [-1, 1]) {
          part(s * .146, 1.16 + lift, .151, .07, .525, .018, trim)
          if (id === 'nara') part(s * .155, face, 0, .065, .154, .172, dark)
        }
        if (id === 'ivo') part(0, face - .134, .074, .24, .112, .152, hair)
      }
      if (id === 'celia') {
        part(0, face + .19, -.105, .18, .165, .168, hair)
        part(0, 1.113 + lift, .167, .33, .382, .025, 0xe1cca1)
        part(.084, 1.215 + lift, .183, .113, .052, .012, 0x684536)
        for (const side of [-1, 1]) part(.133 * side, face - .082, .05, .036, .094, .036, trim)
      }
      if (id === 'helena') part(0, 1.39 + lift, .142, .387, .106, .1, trim)
    }
    root.instanceMatrix.needsUpdate = true
    root.instanceColor!.needsUpdate = true
  }

  return {
    update(outdoor: Point | undefined, away: ContactId | undefined, ready: (z: number) => boolean,
      inside: { id: keyof typeof residents; point: Point } | undefined, running: boolean, guest?: { id: ContactId; point: Point }) {
      const point = inside?.point ?? outdoor
      const id = guest?.id ?? inside?.id ?? (outdoor && nearestContact(outdoor, 32))
      const actor = id && (id === 'mara' || id === 'ines' || id === 'otto' ? contacts[id] : residents[id])
      const position = guest?.point ?? actor?.point
      if (!point || !id || !actor || !position || id === away || (!inside && !ready(position.z))) {
        root.visible = false
        return
      }
      const { tint } = actor
      const distance = Math.hypot(point.x - position.x, point.z - position.z)
      const close = distance < 12
      const greeting = distance < 3.4
      root.visible = true
      root.position.set(position.x + (inside ? interiorOffsetX : 0), 0, position.z)
      if (distance > .1) root.rotation.y = Math.atan2(point.x - position.x, point.z - position.z)
      const key = id + Number(close) + Number(greeting)
      const animate = running && close && !reduce.matches && !preferences.reduced
      if (animate) time = performance.now() * .001
      if (animate || previous !== key) pose(id, tint, close, greeting)
      previous = key
    },
    dispose() {
      root.removeFromParent()
      root.dispose()
      material.dispose()
    },
  }
}
