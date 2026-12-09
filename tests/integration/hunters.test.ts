import { Mesh } from 'three'
import { expect, it } from 'vitest'
import { createHunterViews } from '../../src/characters/hunter-view'

it('reusa as geometrias e anima pivôs individuais dos três caçadores', () => {
  const characters = createHunterViews()
  const jim = characters.views.get('jim')!
  const sam = characters.views.get('sam')!
  const bob = characters.views.get('bob')!
  try {
    const spine = jim.root.getObjectByName('spine')!
    const bobSpine = bob.root.getObjectByName('spine')!
    const jimBody = spine.children[0] as Mesh
    const samBody = sam.root.getObjectByName('spine')!.children[0] as Mesh
    expect(jimBody.geometry).toBe(samBody.geometry)
    expect(jimBody.material).not.toBe(samBody.material)
    const before = spine.position.y
    jim.animate(0, 0.6)
    expect(spine.position.y).toBeGreaterThan(before)
    expect(bobSpine.position.y).toBeCloseTo(before)
    jim.animate(3.65, 0.2)
    expect(Math.abs(jim.root.getObjectByName('leg-left')!.rotation.x)).toBeGreaterThan(0.01)
  } finally {
    characters.dispose()
  }
})
