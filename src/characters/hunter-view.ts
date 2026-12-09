import {
  AnimationClip, AnimationMixer, BoxGeometry, CylinderGeometry, Group, Mesh,
  MeshLambertMaterial, NumberKeyframeTrack, SphereGeometry,
} from 'three'
import type { AnimationAction, BufferGeometry, Material } from 'three'
import { hunterIds, hunters } from './exploration'
import type { HunterId } from './exploration'
import { combatClips } from '../combat/combat-clips'
import type { CombatPose } from '../combat/combat-clips'

const colors = {
  jim: { coat: 0x34373e, shirt: 0xb4ad9b, pants: 0x3a5063, hair: 0x513828 },
  sam: { coat: 0x426672, shirt: 0x88a8a9, pants: 0x424c54, hair: 0x3e2a22 },
  bob: { coat: 0x667442, shirt: 0xba9a60, pants: 0x63584b, hair: 0x929493 },
}

function swing(bone: string, times: number[], values: number[]): NumberKeyframeTrack {
  return new NumberKeyframeTrack(`${bone}.rotation[x]`, times, values)
}

// Clipes imutáveis compartilhados. Cada figura tem mixer e pivôs próprios.
const idle = new AnimationClip('idle', 2.4, [
  new NumberKeyframeTrack('spine.position[y]', [0, 1.2, 2.4], [1, 1.017, 1]),
  swing('head', [0, 1.2, 2.4], [0, -0.045, 0]),
  swing('arm-left', [0, 1.2, 2.4], [0.02, 0.075, 0.02]),
  swing('arm-right', [0, 1.2, 2.4], [-0.02, 0.035, -0.02]),
])

const stride = [0, 0.225, 0.45, 0.675, 0.9]
const walk = new AnimationClip('walk', 0.9, [
  new NumberKeyframeTrack('spine.position[y]', stride, [1, 1.032, 1, 1.032, 1]),
  swing('leg-left', stride, [0.52, 0, -0.52, 0, 0.52]),
  swing('leg-right', stride, [-0.52, 0, 0.52, 0, -0.52]),
  swing('arm-left', stride, [-0.38, 0, 0.38, 0, -0.38]),
  swing('arm-right', stride, [0.38, 0, -0.38, 0, 0.38]),
])

export function createHunterViews() {
  const box = new BoxGeometry()
  const limb = new CylinderGeometry(1, 0.85, 1, 7)
  const round = new SphereGeometry(1, 10, 7)
  const palette = new Map<number, MeshLambertMaterial>()
  const entries = hunterIds.map(id => [id, buildHunter(id)] as const)
  const views = new Map(entries)

  return {
    views,
    dispose() {
      for (const view of views.values()) {
        view.mixer.stopAllAction()
        view.mixer.uncacheRoot(view.root)
        view.root.removeFromParent()
      }
      for (const geometry of [box, limb, round]) geometry.dispose()
      for (const material of palette.values()) material.dispose()
    },
  }

  function material(color: number): Material {
    let value = palette.get(color)
    if (!value) {
      value = new MeshLambertMaterial({ color })
      palette.set(color, value)
    }
    return value
  }

  function buildHunter(id: HunterId) {
    const root = new Group()
    root.name = id
    root.scale.set(hunters[id].broad, hunters[id].tall, 1)
    const skin = 0xc49776
    const boot = 0x242329
    const { coat, shirt, pants, hair } = colors[id]

    const spine = joint(root, 'spine', 0, 1)
    piece(spine, limb, coat, [0, 0.23, 0], [0.37, 0.57, 0.21])
    piece(spine, box, shirt, [0, 0.25, 0.19], [0.155, 0.42, 0.043])
    piece(spine, box, boot, [0, -0.017, 0], [0.47, 0.083, 0.33])
    piece(spine, limb, skin, [0, 0.55, 0], [0.087, 0.11, 0.086])
    const head = joint(spine, 'head', 0, 0.683)
    piece(head, round, skin, [0, 0, 0], [0.15, 0.192, 0.133])
    piece(head, round, hair, [0, 0.09, -0.025], [0.155, 0.125, 0.135])
    const legs: Group[] = []
    const weapon = new Group()
    weapon.visible = false
    const extension = new Group()
    weapon.add(extension)
    piece(weapon, box, 0x344c57, [0, -0.61, 0.04], [0.115, 0.24, 0.12])
    piece(weapon, box, 0x6eada9, [0, -0.72, 0.053], [0.126, 0.057, 0.132])
    piece(extension, box, 0x534945, [0, -0.77, 0.056], [0.145, 0.37, 0.144])
    piece(extension, box, 0xbb9264, [0, -0.93, 0.058], [0.15, 0.065, 0.15])
    for (const side of [-1, 1]) {
      piece(head, box, boot, [side * 0.055, 0.025, 0.119], [0.025, 0.016, 0.019])
      const suffix = side < 0 ? 'left' : 'right'
      const arm = joint(spine, `arm-${suffix}`, side * 0.34, 0.42)
      arm.rotation.z = side * 0.14
      if (side > 0) arm.add(weapon)
      piece(arm, limb, coat, [0, -0.225, 0], [0.102, 0.54, 0.102])
      piece(arm, round, skin, [0, -0.515, 0], [0.068, 0.093, 0.063])
      const leg = joint(root, `leg-${suffix}`, side * 0.151, 0.94)
      legs.push(leg)
      piece(leg, limb, pants, [0, -0.372, 0], [0.132, 0.79, 0.129])
      piece(leg, box, boot, [0, -0.84, 0.052], [0.219, 0.2, 0.351])
    }
    if (id === 'sam') {
      piece(spine, box, 0x575343, [0, 0.26, -0.24], [0.42, 0.47, 0.19])
    }
    if (id === 'bob') {
      piece(head, limb, coat, [0, 0.146, 0], [0.159, 0.11, 0.156])
      piece(head, box, coat, [0, 0.104, 0.116], [0.27, 0.036, 0.215])
      piece(head, round, hair, [0, -0.096, 0.095], [0.12, 0.096, 0.065])
      piece(spine, box, 0x896b4d, [0.18, -0.09, 0.17], [0.15, 0.192, 0.12])
    }

    const mixer = new AnimationMixer(root)
    const idleAction = mixer.clipAction(idle).play()
    const walkAction = mixer.clipAction(walk).setEffectiveWeight(0).play()
    let blend = 0
    let overlay: AnimationAction | undefined
    mixer.update(0)

    return {
      root,
      mixer,
      setSeated(seated: boolean) {
        for (const leg of legs) leg.visible = !seated
      },
      animate(speed: number, dt: number, pose?: CombatPose) {
        const clip = pose ? combatClips[pose.clip] : undefined
        if (overlay?.getClip() !== clip) {
          overlay?.stop()
          overlay = clip ? mixer.clipAction(clip).play() : undefined
          if (overlay) overlay.paused = true
        }
        if (overlay && pose) overlay.time = Math.min(0.999, Math.max(0, pose.progress))
        weapon.visible = !!pose?.weapon
        extension.visible = pose?.weapon === 'scatter'
        const weight = pose ? 0.24 : 1
        overlay?.setEffectiveWeight(1 - weight)
        blend += (Math.min(1, speed / 2) - blend) * (1 - Math.exp(-14 * dt))
        idleAction.setEffectiveWeight((1 - blend) * weight)
        walkAction.setEffectiveWeight(blend * weight).setEffectiveTimeScale(Math.max(0.6, speed / 3.3))
        mixer.update(dt)
      },
    }
  }

  function joint(parent: Group, name: string, x: number, y: number): Group {
    const child = new Group()
    child.name = name
    child.position.set(x, y, 0)
    parent.add(child)
    return child
  }

  function piece(
    group: Group, geometry: BufferGeometry, color: number,
    position: [number, number, number], scale: [number, number, number],
  ): void {
    const mesh = new Mesh(geometry, material(color))
    mesh.position.set(...position)
    mesh.scale.set(...scale)
    group.add(mesh)
  }
}
