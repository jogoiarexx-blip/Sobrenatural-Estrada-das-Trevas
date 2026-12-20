import { expect, test } from 'vitest'
import { Group, Mesh } from 'three'
import { createHunterViews } from '../../src/characters/hunter-view'
import type { CombatPose } from '../../src/combat/combat-clips'

test('Sam e Bob têm cotovelos móveis, passos de corrida e recuperam a postura',()=>{
  const crew=createHunterViews()
  try{
    for(const id of ['sam','bob'] as const){
      const view=crew.views.get(id)!
      const joint=(name:string)=>view.root.getObjectByName(name)!
      view.animate(0,1)
      const elbow=joint('elbow-right'),left=joint('elbow-left')
      expect(elbow.parent).toBe(joint('arm-right'))
      const angles=[]
      for(let i=0;i<90;i++){
        view.animate(6.2,1/60)
        angles.push(elbow.rotation.x)
      }
      expect(Math.min(...angles)).toBeLessThan(-.7)
      expect(Math.max(...angles)-Math.min(...angles)).toBeGreaterThan(.2)
      expect(Math.abs(elbow.rotation.x-left.rotation.x)).toBeLessThan(.6)
      const aim:CombatPose={clip:'aim',progress:0,weapon:'pulse'}
      for(let i=0;i<60;i++)view.animate(0,1/60,aim,false,.5)
      const weapon=elbow.children.find(o=>o instanceof Group)!
      expect(weapon.visible).toBe(true)
      expect(elbow.rotation.x).toBeCloseTo(-.07,1)
      expect(left.rotation.x).toBeCloseTo(-.52,1)
      const reload:CombatPose={clip:'reload',progress:.5,weapon:'pulse'}
      for(let i=0;i<60;i++)view.animate(0,1/60,reload)
      expect(elbow.rotation.x).toBeLessThan(-1)
      for(let i=0;i<120;i++)view.animate(0,1/60)
      expect(weapon.visible).toBe(false)
      expect(elbow.rotation.x).toBeCloseTo(-.1,1)
      expect(joint('spine').rotation.x).toBeCloseTo(0)
      expect(joint('arm-right').rotation.x).toBeCloseTo(0,1)
      let tris=0,meshes=0
      view.root.traverse(o=>{if(o instanceof Mesh){tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;meshes++}})
      expect(tris).toBeLessThan(4000)
      expect(meshes).toBeLessThanOrEqual(13)
    }
  }finally{crew.dispose()}
})
