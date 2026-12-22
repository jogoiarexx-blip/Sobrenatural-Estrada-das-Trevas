import { creatureMotion } from './locomotion'
import type { CreatureMotion } from './locomotion'
import { createTraceView } from './trace-view'
import { curseRadius, rushRadius } from './encounter'
import { preferences } from '../ui/preferences'
import { survivorView } from './survivor-view'
import { RingGeometry, Color, DynamicDrawUsage, InstancedMesh, Object3D, SphereGeometry, Sphere, Vector3, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial } from 'three'
import type { Scene } from 'three'
import type { Point } from '../world/training-ground'
import type { SceneResources } from '../world/scene-resources'
import type { HuntEncounter, Creature } from './encounter'
import { distance } from './catalog'
import type { HuntSite } from './catalog'

export function createHuntView(scene: Scene, assets: SceneResources) {
  const traces = createTraceView(scene)
  const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined
  const zone = new Mesh(new RingGeometry(.91, 1, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial())
  zone.visible = false
  scene.add(zone)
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
    mask.push([side * .1, .91, .38, .11, .06, .06, 0x251920, side * .38],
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
    const body = new Object3D()
    const muscle = new InstancedMesh(oval, hide, 3)
    muscle.name = 'creature-body-batch'
    muscle.instanceMatrix.setUsage(DynamicDrawUsage)
    // Covers the tallest boss, including animated arms and floating ghosts.
    muscle.boundingSphere = new Sphere(new Vector3(0, 1.7, 0), 3)
    const previousMatrices = new Float32Array(48)
    const head = new Mesh(oval, eye)
    const feet: Part[] = []
    for (const side of [-1,1]) feet.push(
      [side*.17,.245,0,.2,.47,.21,0x28222a,side*.12],
      [side*.21,.045,.05,.21,.09,.32,0x211e21])
    const features = model([...mask,...feet])
    features.instanceMatrix.setUsage(DynamicDrawUsage)
    features.computeBoundingSphere()
    features.boundingSphere!.radius += .25 // conservative bounds for animated feet

    const horns = model(antlers)
    root.add(features, horns)
    const cape = model([[0,.62,-.19,.8,.78,.24,0x421929], [0,.83,-.05,.94,.21,.48,0x692438]])
    root.add(cape)
    const limbLeft = new Object3D()
    const limbRight = new Object3D()
    const limbs = [limbLeft, limbRight]
    const signal = new Mesh(assets.box, alert)
    signal.scale.set(2.2, 0.025, 2.2)
    signal.position.y = 0.085
    root.add(muscle, head, signal)
    root.visible = false
    scene.add(root)
    return { root, body, muscle, previousMatrices, head, limbs, signal, features, horns, cape, legGait: -1, legPhase: -1, motion: undefined as CreatureMotion | undefined, actor: undefined as Creature | undefined }
  })
  const cues = [clue, clue, clue, station, station].map(material => {
    const cue = new Mesh(assets.box, material)
    cue.scale.set(0.44, 0.045, 0.44)
    cue.rotation.y = Math.PI / 4
    cue.visible = false
    scene.add(cue)
    return cue
  })
  const legPose = new Object3D()
  const captive = survivorView(assets)
  scene.add(captive.root)
  return {
    update(now: number, player: Point, site: HuntSite | undefined, seen: number, encounter: HuntEncounter | undefined) {
      const still = preferences.reduced || reduce?.matches
      const lead = encounter?.targets[0]
      const frost = lead?.behavior === 'hidden' && encounter?.site.species === 'fantasma'
      const hex = lead?.behavior === 'warning' && encounter?.site.species === 'demonio'
      zone.visible = frost || hex
      if (lead && zone.visible) {
        zone.position.set(lead.aim.x, .094, lead.aim.z)
        zone.scale.setScalar(frost ? .85 : curseRadius)
        zone.material.color.setHex(frost ? 0x8fddff : 0xde82ff)
      }
      for (const [index, figure] of figures.entries()) {
        const { root, body, muscle, previousMatrices, head, limbs, signal } = figure
        const actor = encounter?.targets[index]
        root.visible = !!actor && actor.hp > 0 && actor.behavior !== 'hidden' && distance(player, actor) < (root.visible ? 34 : 30)
        if (!actor || !root.visible || !encounter) {
          figure.motion = undefined
          figure.actor = undefined
          continue
        }
        const species = encounter.site.species
        const beast = species === 'wendigo' || encounter.transformed
        const ghost = species === 'fantasma'
        const tall = encounter.site.boss ? 3.35 : species === 'wendigo' ? 2.6 : encounter.transformed ? 1.42 : 1.8
        const float = ghost ? .54 + (still ? 0 : Math.sin(now / 260) * .12) : 0
        const charging = encounter.transformed && (actor.behavior === 'warning' || actor.behavior === 'rush')
        const look = charging || actor.behavior === 'echo' ? actor.aim :
          actor.behavior === 'retreat' ? species === 'vampiro' ? encounter.site.device : actor.spawn : player
        const crouch = charging ? .64 : actor.behavior === 'echo' ? .77 : encounter.guarding(actor) ? .91 : 1
        root.scale.y = crouch
        const close = distance(player, actor) < (figure.features.visible ? 16 : 14)
        figure.cape.visible = close && species === 'vampiro'
        figure.cape.scale.y = tall
        hide.color.setHex(encounter.site.color)
        root.position.set(actor.x, 0, actor.z)
        const facing = Math.atan2(look.x - actor.x, look.z - actor.z)
        figure.motion = creatureMotion(figure.actor === actor ? figure.motion : undefined, actor, encounter.elapsed, facing, beast ? 2.5 : 1.5)
        figure.actor = actor
        const motion = figure.motion
        const moving = actor.behavior === 'watch' || actor.behavior === 'retreat' || actor.behavior === 'echo'
        root.rotation.y = moving && motion.speed > .12 ? motion.heading : facing
        const gait = still || !moving && actor.behavior !== 'rush' ? 0 : Math.min(1,motion.speed/2)
        const bob = ghost ? 0 : Math.abs(Math.sin(motion.phase))*gait*tall*.025
        const width = beast ? 1.42 : 1
        figure.features.visible = close && !ghost
        figure.horns.visible = close && (species === 'wendigo' || species === 'demonio')
        const bulk = species === 'vampiro' ? .79 : species === 'demonio' ? 1.19 : 1
        figure.features.scale.set(width * bulk, tall, width)
        figure.horns.scale.copy(figure.features.scale)
        if (species === 'demonio') figure.horns.scale.y *= .56
        // Reuse the existing instance batch. Idle/reduced-motion poses require no upload.
        if (figure.features.visible && (figure.legGait !== gait || gait > 0 && figure.legPhase !== motion.phase)) {
          for (let i=0;i<2;i++) {
            const side = i ? 1 : -1
            const swing = Math.sin(motion.phase+i*Math.PI)*gait
            const foot = Math.max(0,Math.cos(motion.phase+i*Math.PI))*gait*.07
            legPose.scale.set(.2,.47,.21)
            legPose.position.set(side*.17,.245+foot*.5-bob/tall,swing*.065)
            legPose.rotation.set(swing*.5,0,side*.12)
            legPose.updateMatrix()
            figure.features.setMatrixAt(mask.length+i*2,legPose.matrix)
            legPose.scale.set(.21,.09,.32)
            legPose.position.set(side*.21,.045+foot-bob/tall,.05+swing*.14)
            legPose.rotation.set(0,0,0)
            legPose.updateMatrix()
            figure.features.setMatrixAt(mask.length+i*2+1,legPose.matrix)
          }
          const matrices = figure.features.instanceMatrix
          matrices.clearUpdateRanges()
          matrices.addUpdateRange(mask.length*16,4*16)
          matrices.needsUpdate = true
          figure.legGait = gait
          figure.legPhase = motion.phase
        }
        figure.features.position.y = figure.horns.position.y = figure.cape.position.y = bob
        if (species === 'demonio') figure.horns.position.y += tall*.42
        body.position.set(0, tall * 0.56 + float + bob, 0)
        body.scale.set(beast ? 0.98 : 0.65, tall * 0.72, beast ? 0.95 : 0.55)
        body.rotation.z = ghost ? Math.PI : 0
        head.position.set(0, tall * .905 + float + bob, .326 * width)
        head.scale.set(.23 * width, .047, .055)
        if (!figure.features.visible) {
          head.position.set(0, tall * .87 + float + bob, .11)
          head.scale.set(.34 * width, .37, .32)
        }
        head.material = actor.behavior === 'warning' ? alert : eye
        signal.visible = charging || (actor.behavior === 'warning' && !hex)
        if (signal.visible) {
          const extent = charging ? distance(actor,actor.aim) : 2.2
          signal.scale.set(charging ? rushRadius*2 : 2.2, .025, extent)
          signal.position.set(0, .09 / crouch, charging ? extent/2 : 0)
        }
        muscle.count = close && !ghost ? 3 : 1
        body.updateMatrix()
        muscle.setMatrixAt(0, body.matrix)
        for (const [side, limb] of limbs.entries()) {
          if (muscle.count === 1) break
          const lean = actor.behavior === 'warning' ? species === 'demonio' ? -2.4 : -.95 :
            actor.behavior === 'echo' ? -1.4 : actor.behavior === 'rush' ? -1.15 : actor.behavior === 'recover' ? .35 : -.65*gait*Math.sin(motion.phase+side*Math.PI)
          limb.position.set((side ? 1 : -1) * (beast ? 0.56 : 0.42), tall * 0.445 + bob, 0)
          limb.scale.set(beast ? .27 : .2, tall * .54, .25)
          limb.rotation.x = lean
          limb.rotation.z = (side ? 1 : -1) * 0.16
          limb.updateMatrix()
          muscle.setMatrixAt(side + 1, limb.matrix)
        }
        const matrices = muscle.instanceMatrix
        const activeElements = muscle.count * 16
        let changed = false
        for (let i = 0; i < activeElements; i++) {
          const value = matrices.array[i]!
          if (previousMatrices[i] !== value) {
            previousMatrices[i] = value
            changed = true
          }
        }
        if (changed) {
          // Upload all three slots: a second figure update before render may
          // change LOD again, and inactive arm slots must remain coherent.
          matrices.needsUpdate = true
        }
      }
      captive.update(now, player, encounter?.rescued ? undefined : encounter?.site)
      for (let index = 0; index < 4; index += 1) {
        const cue = cues[index]!
        const point = encounter
          ? index === 3 ? !encounter.rescued ? encounter.site.victim ?? encounter.site.device : encounter.site.device : undefined
          : index === 3 ? undefined : (seen & (1 << index)) === 0 ? site?.signs?.[index]?.at : undefined
        cue.visible = !!point && distance(player, point) < 13
        const sign = index < 3 && site?.signs?.[index]
        if (point && sign && cue.visible) traces.show(index, sign.kind, point.x, distance(player,point) < 1.6 ? 2.5 : .95, point.z)
        else traces.hide(index)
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
      traces.dispose()
      zone.removeFromParent()
      zone.geometry.dispose()
      zone.material.dispose()
      figures.forEach(({ root, muscle, features, horns, cape }) => {
        muscle.dispose()
        cape.dispose()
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
