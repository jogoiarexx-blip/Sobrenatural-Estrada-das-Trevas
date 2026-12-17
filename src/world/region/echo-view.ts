import { Color, InstancedMesh, MeshBasicMaterial, Object3D, Sprite, SpriteMaterial } from 'three'
import type { Scene } from 'three'
import type { SceneResources } from '../scene-resources'
import type { EchoSite } from '../../missions/echo'

// One batch for the lamp, helmet and work suit. Keep only the lamp at long range.
export function createEchoView(scene:Scene, assets:SceneResources) {
  const material = new MeshBasicMaterial({ transparent:true,depthWrite:false })
  const shape = new InstancedMesh(assets.box,material,40)
  const halo = new Sprite(new SpriteMaterial({ map:assets.pool.map,color:0x8bffe9,transparent:true,depthWrite:false }))
  const t = new Object3D(), color = new Color()
  const glass = 0xedfff0, brass = 0x9fded5, suit = 0x438f95, dark = 0x1c4853
  let count = 0
  function piece(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,angle=0) {
    t.position.set(x,y,z)
    t.scale.set(w,h,d)
    t.rotation.z = angle
    t.updateMatrix()
    shape.setMatrixAt(count,t.matrix)
    shape.setColorAt(count++,color.setHex(tint))
  }
  piece(0,1.77,.21,.105,.095,.06,glass)
  piece(0,1.77,.16,.16,.14,.055,brass)
  piece(0,1.76,0,.32,.135,.32,brass)
  piece(0,1.70,.045,.39,.034,.415,glass)
  const helmet = count
  piece(0,1.57,0,.245,.25,.25,dark)
  piece(0,1.41,0,.16,.1,.18,suit)
  piece(0,1.18,0,.435,.47,.27,suit)
  piece(0,.91,0,.42,.14,.27,dark)
  piece(0,1.09,0,.46,.041,.28,brass)
  for (const side of [-1,1]) {
    piece(.14*side,1.26,.14,.038,.31,.018,brass)
    piece(.28*side,1.25,0,.14,.34,.17,suit,side*.15)
    piece(.304*side,1.13,0,.15,.04,.18,glass,side*.15)
    piece(.305*side,.975,.045,.12,.25,.16,dark)
    piece(.305*side,.81,.08,.115,.12,.115,brass)
    piece(.112*side,.68,0,.18,.36,.22,suit)
    piece(.115*side,.34,0,.16,.34,.18,dark)
    piece(.115*side,.27,0,.17,.04,.195,brass)
    piece(.115*side,.115,.038,.18,.14,.275,dark)
  }
  shape.computeBoundingSphere()
  scene.add(shape,halo)
  return {
    show(site:EchoSite | undefined,level:number,time:number,reduced:boolean) {
      shape.visible = halo.visible = !!site && level >= 2
      if (!site || !shape.visible) return
      const wave = reduced ? 0 : Math.sin(time*2.4)
      const full = site.id === 'gallery' && level >= 3
      shape.count = full ? count : helmet
      shape.position.set(site.x-(full?0:.87),.08 + wave*.045 - (full?0:.67),site.z)
      material.opacity = .22 + level*.085 + .06*wave
      halo.position.copy(shape.position)
      halo.position.y += 1.77
      halo.position.z += .26
      halo.material.opacity = .54 + wave*.12
      halo.scale.setScalar(1.48 + wave*.18)
    },
    dispose() {
      scene.remove(shape,halo)
      shape.dispose()
      material.dispose()
      halo.material.dispose()
    },
  }
}
