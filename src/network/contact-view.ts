import { Group, Mesh, MeshBasicMaterial, MeshLambertMaterial } from 'three'
import type { Scene } from 'three'
import type { SceneResources } from '../world/scene-resources'
import type { Point } from '../world/training-ground'
import { contacts, nearestContact } from './relations'
import type { ContactId } from './relations'

export function createContactView(scene: Scene, resources: SceneResources) {
  const root = new Group()
  const coat = new MeshLambertMaterial()
  const beacon = new MeshBasicMaterial({ color: 0xdfbd78 })
  const body = new Mesh(resources.box, coat)
  body.scale.set(0.64, 1.23, 0.36)
  body.position.y = 0.64
  const head = new Mesh(resources.box, resources.bark)
  head.scale.setScalar(0.26)
  head.position.y = 1.43
  const marker = new Mesh(resources.box, beacon)
  marker.scale.setScalar(0.15)
  marker.rotation.set(0, 0.6, Math.PI / 4)
  marker.position.y = 1.95
  root.add(body, head, marker)
  root.visible = false
  scene.add(root)
  let active: ContactId | undefined

  return {
    update(point: Point | undefined, away: ContactId | undefined, ready: (z: number) => boolean) {
      const id = point && nearestContact(point, 32)
      if (!id || id === away || !ready(contacts[id].point.z)) {
        root.visible = false
        return
      }
      const { point: position, tint } = contacts[id]
      if (id !== active) {
        active = id
        root.position.set(position.x, 0, position.z)
        coat.color.setHex(tint)
      }
      root.visible = true
      root.rotation.y = Math.atan2(point.x - position.x, point.z - position.z)
    },
    dispose() {
      root.removeFromParent()
      coat.dispose()
      beacon.dispose()
    },
  }
}
