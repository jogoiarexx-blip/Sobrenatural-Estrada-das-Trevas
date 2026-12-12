import { survivorView } from './survivor-view'
import { Color, InstancedMesh, Object3D, SphereGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial } from 'three'
import type { Scene } from 'three'
import type { Point } from '../world/training-ground'
import type { SceneResources } from '../world/scene-resources'
import type { HuntEncounter } from './encounter'
import { distance } from './catalog'
import type { HuntSite } from './catalog'

export function createHuntView(scene: Scene, assets: SceneResources) {
  const hide = new MeshLambertMaterial({ color: 0xb6ab99 })
  const eye = new MeshBasicMaterial({ color: 0xd5edf0 })
  const alert = new MeshBasicMaterial({ color: 0xf1a558 })
  const clue = new MeshBasicMaterial({ color: 0xffcf89 })
  const station = new MeshBasicMaterial({ color: 0x8bd9d4 })
  const oval = new SphereGeometry(.5, 8, 6)
  const cloth = new MeshLambertMaterial({ color: 0xffffff })
  type Part = [number, number, number, number, number, number, number, number?, number?]
  function model(parts: Part[]) {
    const mesh = new InstancedMesh(oval, cloth, parts.length)
    const pose = new Object3D()
    parts.forEach(([x, y, z, width, height, depth, color, roll = 0, pitch = 0], index) => {
      pose.position.set(x, y, z)
      pose.scale.set(width, height, depth)
      pose.rotation.set(pitch, 0, roll)
      pose.updateMatrix()
      mesh.setMatrixAt(index, pose.matrix)
      mesh.setColorAt(index, new Color(color))
    })
    return mesh
  }
  const mask: Part[] = [[0, .78, .09, .44, .25, .35, 0x382b29],
    [0, .895, .29, .31, .22, .24, 0xc8b999], [0, .84, .36, .18, .15, .23, 0x84796b]]
  const antlers: Part[] = []
  for (const side of [-1, 1]) {
    mask.push([side * .17, .235, 0, .2, .5, .21, 0x28222a, side * .15],
      [side * .22, .045, .05, .21, .09, .32, 0x211e21],
      [side * .1, .91, .38, .11, .06, .06, 0x251920, side * .38],
      [side * .075, .807, .433, .032, .065, .035, 0xefe3c5])
    mask.push([side * .275, .69, .02, .36, .21, .46, 0x332927, side * .38],
      [side * .42, .64, .01, .15, .19, .23, 0x493a31, side * .3],
      [side * .103, .91, .412, .048, .024, .034, 0xff9a32])
    for (let rib = 0; rib < 4; rib++) {
      mask.push([side * .129, .715 - rib * .052, .26 + rib * .014, .29, .027, .083, 0x958270, side * .27])
    }
    antlers.push([side * .24, 1.05, .24, .07, .38, .065, 0xa99a7f, -side * .85],
      [side * .38, 1.21, .24, .04, .24, .045, 0xe0cba3, side * .15],
      [side * .23, 1.16, .24, .04, .21, .04, 0xcaba95, side * .17])
  }
  const figures = Array.from({ length: 2 }, () => {
    const root = new Group()
    const body = new Mesh(oval, hide)
    const head = new Mesh(oval, eye)
    const features = model(mask)
    const horns = model(antlers)
    root.add(features, horns)
    const limbLeft = new Mesh(oval, hide)
    const limbRight = new Mesh(oval, hide)
    const limbs = [limbLeft, limbRight]
    const signal = new Mesh(assets.box, alert)
    signal.scale.set(2.2, 0.025, 2.2)
    signal.position.y = 0.085
    root.add(body, head, ...limbs, signal)
    root.visible = false
    scene.add(root)
    return { root, body, head, limbs, signal, features, horns }
  })
  const cues = [clue, clue, clue, station, station].map(material => {
    const cue = new Mesh(assets.box, material)
    cue.scale.set(0.44, 0.045, 0.44)
    cue.rotation.y = Math.PI / 4
    cue.visible = false
    scene.add(cue)
    return cue
  })
  const captive = survivorView(assets)
  scene.add(captive.root)
  return {
    update(now: number, player: Point, site: HuntSite | undefined, seen: number, encounter: HuntEncounter | undefined) {
      for (const [index, figure] of figures.entries()) {
        const { root, body, head, limbs, signal } = figure
        const actor = encounter?.targets[index]
        root.visible = !!actor && actor.hp > 0 && actor.behavior !== 'hidden' && distance(player, actor) < 25
        if (!actor || !root.visible || !encounter) continue
        const species = encounter.site.species
        const beast = species === 'wendigo' || encounter.transformed
        const ghost = species === 'fantasma'
        const tall = encounter.site.boss ? 3.35 : species === 'wendigo' ? 2.6 : encounter.transformed ? 1.42 : 1.8
        const float = ghost ? 0.54 + Math.sin(now / 260) * 0.12 : 0
        const close = distance(player, actor) < 14
        hide.color.setHex(encounter.site.color)
        root.position.set(actor.x, 0, actor.z)
        root.rotation.y = Math.atan2(player.x - actor.x, player.z - actor.z)
        const width = beast ? 1.42 : 1
        figure.features.visible = close && !ghost
        figure.horns.visible = close && (species === 'wendigo' || species === 'demonio')
        const bulk = species === 'vampiro' ? .79 : species === 'demonio' ? 1.19 : 1
        figure.features.scale.set(width * bulk, tall, width)
        figure.horns.scale.copy(figure.features.scale)
        if (species === 'demonio') {
          figure.horns.scale.y *= .56
          figure.horns.position.y = tall * .42
        } else figure.horns.position.y = 0
        body.position.set(0, tall * 0.56 + float, 0)
        body.scale.set(beast ? 0.98 : 0.65, tall * 0.72, beast ? 0.95 : 0.55)
        body.rotation.z = ghost ? Math.PI : 0
        head.position.set(0, tall * .905 + float, .326 * width)
        head.scale.set(.23 * width, .047, .055)
        if (!figure.features.visible) {
          head.position.set(0, tall * .87 + float, .11)
          head.scale.set(.34 * width, .37, .32)
        }
        head.material = actor.behavior === 'warning' ? alert : eye
        signal.visible = actor.behavior === 'warning'
        for (const [side, limb] of limbs.entries()) {
          limb.visible = close && !ghost
          if (!limb.visible) continue
          const lean = actor.behavior === 'warning' ? 0.85 : 0.12 * Math.sin(now / 125 + side * Math.PI)
          limb.position.set((side ? 1 : -1) * (beast ? 0.56 : 0.42), tall * 0.445, 0)
          limb.scale.set(beast ? .27 : .2, tall * .54, .25)
          limb.rotation.x = lean
          limb.rotation.z = (side ? 1 : -1) * 0.16
        }
      }
      captive.update(now, player, encounter?.rescued ? undefined : encounter?.site)
      for (let index = 0; index < 4; index += 1) {
        const cue = cues[index]!
        const point = encounter
          ? index === 3 ? !encounter.rescued ? encounter.site.victim ?? encounter.site.device : encounter.site.device : undefined
          : index === 3 ? undefined : (seen & (1 << index)) === 0 ? site?.signs?.[index]?.at : undefined
        cue.visible = !!point && distance(player, point) < 13
        if (point && cue.visible) {
          const rescue = index === 3 && point === encounter?.site.victim
          cue.scale.x = cue.scale.z = rescue ? .26 : .44
          cue.position.set(point.x, .08, point.z)
          if (rescue) {
            cue.position.x += Math.cos(captive.root.rotation.y) * .52
            cue.position.z -= Math.sin(captive.root.rotation.y) * .52
          }
        }
      }
    },
    startMarker(point: Point | undefined, player: Point) {
      const cue = cues[4]!
      cue.visible = !!point && distance(player, point) < 13
      if (point && cue.visible) cue.position.set(point.x, 0.08, point.z)
    },
    dispose() {
      figures.forEach(({ root, features, horns }) => {
        root.removeFromParent()
        features.dispose()
        horns.dispose()
      })
      captive.dispose()
      cloth.dispose()
      oval.dispose()
      cues.forEach(cue => cue.removeFromParent())
      for (const material of [hide, eye, alert, clue, station]) material.dispose()
    },
  }
}
