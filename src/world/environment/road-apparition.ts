import { Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial } from 'three'
import type { Scene } from 'three'
import type { SceneResources } from '../scene-resources'
import type { Point } from '../training-ground'
import { minutesPerDay, periodAt } from './cycle'

const sites = [-360, -570, -1048]
export const reactions = [
  'Uma mulher com uma mala. Como ela chegou aqui?',
  'Aquela mala de novo. Olha o chão… ela não tem sombra.',
  'É a mesma lanterna. A gente já passou por ela duas vezes.',
]

export function createRoadApparition(scene: Scene, resources: SceneResources,
  ready: (z:number)=>boolean, clear: (from:Point,to:Point)=>boolean,
  react: (pan:number, text:string)=>void) {
  const root = new Group()
  root.visible = false
  scene.add(root)
  const cloth = new MeshBasicMaterial({ transparent:true, depthWrite:false })
  const figure = new InstancedMesh(resources.box,cloth,12)
  const matrix = new Matrix4(), color = new Color()
  let parts = 0
  function piece(x:number,y:number,z:number,w:number,h:number,d:number,tint:number) {
    figure.setMatrixAt(parts,matrix.makeScale(w,h,d).setPosition(x,y,z))
    figure.setColorAt(parts++,color.setHex(tint))
  }
  // Casaco, capuz, rosto, mangas, mala e lanterna.
  piece(0,.42,0,.58,.68,.39,0x659baa)
  piece(0,1.04,0,.43,.58,.32,0x90c7cf)
  piece(0,1.37,0,.57,.14,.36,0xc1efed)
  piece(0,1.61,0,.36,.39,.35,0x83b3c6)
  piece(0,1.58,.18,.23,.23,.04,0x223849)
  for (const side of [-1,1]) {
    piece(side*.29,1.07,0,.13,.55,.19,0x79adbc)
    piece(side*.054,1.61,.21,.037,.025,.02,0xf4ffff)
  }
  piece(-.32,.57,0,.2,.39,.51,0x487c91)
  piece(.32,.68,0,.15,.23,.15,0xffefbf)
  piece(.32,.8,0,.19,.04,.19,0x486277)
  const glow = new Mesh(resources.ground,resources.pool.clone())
  glow.material.color.setHex(0x80eeff)
  glow.rotation.x = -Math.PI/2
  glow.scale.set(4,4,1)
  glow.position.y = .055
  root.add(figure,glow)
  let night = -1, seen = 0, encounters = 0, count = 0, age = 0, cooldown = 0, retreat = 1
  function hide() { root.visible = false }
  return {
    get count() { return count },
    get visible() { return root.visible },
    step(dt:number, minute:number, seed:number, point:Point, yaw:number, blocked:boolean, reduced:boolean) {
      cooldown = Math.max(0,cooldown-dt)
      if (blocked || periodAt(minute)!=='night' || Math.abs(point.x)>9) return hide()
      const key = Math.floor((minute+240)/minutesPerDay)
      if (night!==key) {
        night = key
        seen = encounters = cooldown = 0
        hide()
      }
      const pos = root.position
      if (!root.visible) {
        if (cooldown || Math.abs(point.x)>6) return
        for (let i=0;i<sites.length;i++) {
          if (seen & (1<<i)) continue
          const roll = Math.imul(seed ^ Math.imul(key,7919) ^ i,0x9e3779b1) >>> 0
          const z = sites[i]! + roll%9 - 4
          const dz = z-point.z
          if (Math.abs(dz)>42 || Math.abs(dz)<12) continue
          const x = roll >>> 31 ? 5.7 : -5.7
          const dx = x-point.x
          const distance = Math.hypot(dx,dz)
          if (-(dx*Math.sin(yaw)+dz*Math.cos(yaw)) < .84*distance || !ready(z)) continue
          pos.set(x,0,z)
          if (!clear(point,pos)) continue
          root.rotation.y = Math.atan2(-dx,-dz)
          root.visible = true
          age = 0
          retreat = 1
          cooldown = 35
          seen |= 1<<i
          count++
          const pan = (dx*Math.cos(yaw)-dz*Math.sin(yaw))/distance
          react(Math.max(-1,Math.min(1,pan*3)),reactions[encounters++]!)
          break
        }
        if (!root.visible) return
      }
      age += dt
      const range = Math.hypot(pos.x-point.x,pos.z-point.z)
      if (range<9 || retreat<1) retreat -= dt*3
      if (age>=5 || range>52 || retreat<=0 || !ready(pos.z)) return hide()
      const wave = reduced ? 0 : Math.sin(age*2.5)
      const fade = Math.min(1,age*2,(5-age)*1.4,retreat)
      figure.position.y = .07 + wave*.04
      cloth.opacity = fade*.79
      glow.material.opacity = fade*(.53+wave*.14)
    },
    dispose() {
      root.removeFromParent()
      figure.dispose()
      cloth.dispose()
      glow.material.dispose()
    },
  }
}
