import { Group, Mesh, MeshBasicMaterial, MeshLambertMaterial } from 'three'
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
  const figures = Array.from({ length: 2 }, () => {
    const root = new Group()
    const body = new Mesh(assets.canopyProxy, hide)
    const head = new Mesh(assets.box, eye)
    const limbLeft = new Mesh(assets.box, hide)
    const limbRight = new Mesh(assets.box, hide)
    const limbs = [limbLeft, limbRight]
    const signal = new Mesh(assets.box, alert)
    signal.scale.set(2.2, 0.025, 2.2)
    signal.position.y = 0.085
    root.add(body, head, ...limbs, signal)
    root.visible = false
    scene.add(root)
    return { root, body, head, limbs, signal }
  })
  const cues = [clue, clue, clue, station, station].map(material => {
    const cue = new Mesh(assets.box, material)
    cue.scale.set(0.44, 0.045, 0.44)
    cue.rotation.y = Math.PI / 4
    cue.visible = false
    scene.add(cue)
    return cue
  })
  const captive = new Group()
  const coat = new Mesh(assets.box, hide)
  const face = new Mesh(assets.box, eye)
  coat.scale.set(0.72, 0.33, 1.12)
  coat.position.y = 0.22
  face.scale.setScalar(0.32)
  face.position.set(0, 0.28, -0.71)
  captive.add(coat, face)
  captive.visible = false
  scene.add(captive)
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
        body.position.set(0, tall * 0.49 + float, 0)
        body.scale.set(beast ? 0.98 : 0.65, tall * 0.72, beast ? 0.95 : 0.55)
        body.rotation.z = ghost ? Math.PI : 0
        head.position.set(0, tall * 0.82 + float, beast ? 0.26 : 0)
        head.scale.set(beast ? 0.47 : 0.33, ghost ? 0.28 : 0.32, 0.32)
        head.material = actor.behavior === 'warning' ? alert : eye
        signal.visible = actor.behavior === 'warning'
        for (const [side, limb] of limbs.entries()) {
          limb.visible = close && !ghost
          if (!limb.visible) continue
          const lean = actor.behavior === 'warning' ? 0.85 : 0.12 * Math.sin(now / 125 + side * Math.PI)
          limb.position.set((side ? 1 : -1) * (beast ? 0.56 : 0.42), tall * 0.45, 0)
          limb.scale.set(0.20, tall * 0.51, 0.24)
          limb.rotation.x = lean
          limb.rotation.z = (side ? 1 : -1) * -0.28
        }
      }
      const victim = encounter?.site.victim
      captive.visible = !!victim && !encounter?.rescued && distance(player, victim) < 18
      if (victim && captive.visible) captive.position.set(victim.x, 0, victim.z)
      for (let index = 0; index < 4; index += 1) {
        const cue = cues[index]!
        const point = encounter
          ? index === 3 ? !encounter.rescued ? encounter.site.victim ?? encounter.site.device : encounter.site.device : undefined
          : index === 3 ? undefined : (seen & (1 << index)) === 0 ? site?.signs?.[index]?.at : undefined
        cue.visible = !!point && distance(player, point) < 13
        if (point && cue.visible) cue.position.set(point.x, 0.08, point.z)
      }
    },
    startMarker(point: Point | undefined, player: Point) {
      const cue = cues[4]!
      cue.visible = !!point && distance(player, point) < 13
      if (point && cue.visible) cue.position.set(point.x, 0.08, point.z)
    },
    dispose() {
      figures.forEach(({ root }) => root.removeFromParent())
      cues.forEach(cue => cue.removeFromParent())
      captive.removeFromParent()
      for (const material of [hide, eye, alert, clue, station]) material.dispose()
    },
  }
}
