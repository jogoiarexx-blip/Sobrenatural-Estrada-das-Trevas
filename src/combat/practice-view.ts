import { Group, Mesh, MeshBasicMaterial, MeshLambertMaterial } from 'three'
import type { Scene } from 'three'
import type { SceneResources } from '../world/scene-resources'
import type { Encounter } from './encounter'

export function createPracticeView(scene: Scene, assets: SceneResources) {
  const veil = new MeshLambertMaterial({ color: 0x4c817e, emissive: 0x173132 })
  const ember = new MeshBasicMaterial({ color: 0x93f5c6 })
  const warning = new MeshBasicMaterial({ color: 0xe9ad61 })
  const hit = new MeshBasicMaterial({ color: 0xdce7c7 })
  const figures = [0, 1].map(index => {
    const root = new Group()
    const body = new Mesh(assets.canopyProxy, veil)
    body.rotation.z = Math.PI
    body.position.y = 1.12
    body.scale.set(0.77, 1.72, 0.77)
    const face = new Mesh(assets.box, ember)
    face.position.y = 1.72
    face.scale.set(0.44, 0.44, 0.44)
    face.rotation.y = Math.PI / 4
    const ring = new Mesh(assets.box, warning)
    ring.position.y = 0.075
    ring.scale.set(2.6, 0.024, 2.6)
    root.add(ring, body, face)
    root.visible = false
    if (index === 1) body.scale.set(0.88, 1.98, 0.88)
    scene.add(root)
    return { root, ring, face, body }
  })

  return {
    update(encounter: Encounter, now: number, visible: boolean) {
      figures.forEach(({ root, ring, face }, index) => {
        const state = encounter.targets[index]!
        root.visible = visible && (encounter.phase === 'active' || encounter.phase === 'cleared') &&
          (state.hp > 0 || state.time > 0)
        if (!root.visible) return
        root.position.set(state.x, 0, state.z)
        face.position.y = 1.72 + Math.sin(now / 330 + index) * 0.11
        face.material = state.phase === 'warning' ? warning : state.phase === 'stagger' ? hit : ember
        ring.visible = state.phase === 'warning'
        root.scale.setScalar(state.hp > 0 ? 1 : Math.max(0.12, state.time / 0.42))
      })
    },
    dispose() {
      figures.forEach(({ root }) => root.removeFromParent())
      for (const material of [veil, ember, warning, hit]) material.dispose()
    },
  }
}
