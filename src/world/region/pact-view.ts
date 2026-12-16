import { Color, InstancedMesh, MeshBasicMaterial, Object3D } from 'three'
import type { Scene } from 'three'
import { boxes } from '../../missions/pact'
import type { SceneResources } from '../scene-resources'

// Aparições postais sem colisão. Um lote para os dois lados da pista.
export function createPactView(scene: Scene, resources: SceneResources) {
  const material = new MeshBasicMaterial()
  const mesh = new InstancedMesh(resources.box, material, 40)
  const part = new Object3D()
  const color = new Color()
  mesh.position.z = boxes.mailWest.z
  scene.add(mesh)
  let marked: boolean | undefined
  return {
    update(east: boolean) {
      if (marked === east) return
      marked = east
      let i = 0
      for (const box of [boxes.mailWest, boxes.mailEast]) {
        const active = (box === boxes.mailEast) === east
        const gold = active ? 0xffd477 : 0x977052
        const red = active ? 0xbd4936 : 0x643831
        function block(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,roll=0) {
          part.position.set(box.x + x, y, z)
          part.scale.set(w,h,d)
          part.rotation.z = roll
          part.updateMatrix()
          mesh.setMatrixAt(i, part.matrix)
          mesh.setColorAt(i++, color.setHex(tint))
        }
        block(0,.54,0,.16,1.08,.16,0x5a4537)
        block(0,.98,0,.79,.09,.55,0x332d29)
        block(0,1.24,0,.71,.47,.48,red)
        block(0,1.5,0,.8,.08,.57,gold)
        block(0,1.34,.25,.56,.063,.024,0x1b2324)
        block(0,1.18,.25,.27,.12,.024,gold)
        block(.31,1.56,0,.04,.48,.04,0x352f2a)
        block(.45,1.76,0,.31,.15,.042,red)
        if (active) {
          block(0,2.22,0,.6,.38,.033,0xffefd4)
          for (const side of [-1,1]) {
            block(side*.14,2.28,0,.36,.033,.05,0x904339,side*.57)
            block(0,2.22+side*.32,0,.26,.025,.03,gold)
          }
          block(0,2.18,0,.09,.09,.06,0xab3728,.78)
        }
      }
      mesh.count = i
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
      mesh.computeBoundingSphere()
    },
    dispose() { mesh.removeFromParent(); mesh.dispose(); material.dispose() },
  }
}
