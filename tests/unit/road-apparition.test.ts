import { expect, test, vi } from 'vitest'
import { Scene, Texture, Mesh, MeshBasicMaterial, BufferGeometry } from 'three'
import { createSceneResources } from '../../src/world/scene-resources'
import { createRoadApparition, reactions } from '../../src/world/environment/road-apparition'

function setup() {
  const scene = new Scene()
  const resources = createSceneResources(new Texture())
  const ready = vi.fn(()=>true), clear = vi.fn(()=>true), react = vi.fn()
  const ghost = createRoadApparition(scene,resources,ready,clear,react)
  const step = (z=-324, minute=1280, dt=.1, yaw=0, blocked=false, reduced=false) =>
    ghost.step(dt,minute,1050,{x:0,z},yaw,blocked,reduced)
  return {scene,resources,ready,clear,react,ghost,step}
}

test('o vulto aguarda noite, estrada livre, câmera e setor carregado',()=>{
  const {ghost,ready,clear,react,step} = setup()
  step(-324,1199)
  step(-324,1280,.1,Math.PI)
  step(-324,1280,.1,0,true)
  expect(ready).not.toHaveBeenCalled()
  ready.mockReturnValue(false)
  step()
  ready.mockReturnValue(true)
  clear.mockReturnValue(false)
  step()
  expect(ghost.visible).toBe(false)
  clear.mockReturnValue(true)
  step()
  step()
  expect(react).toHaveBeenCalledTimes(1)
  expect(ghost.visible).toBe(true)
  ready.mockReturnValue(false)
  step()
  expect(ghost.visible).toBe(false)
})

test('a meia-noite não repete encontros e cada noite reinicia a sequência',()=>{
  const {ghost,react,step} = setup()
  step()
  step(-324,1281,5)
  expect(ghost.visible).toBe(false)
  step(-535,1282)
  expect(ghost.count).toBe(1)
  step(-324,1450,40)
  expect(ghost.count).toBe(1)
  step(-535,1450)
  step(-535,1451,40)
  step(-1080,1500,.1,Math.PI)
  expect(react.mock.calls.map(call=>call[1])).toEqual(reactions)
  step(-1080,1770)
  expect(ghost.visible).toBe(false)
  step(-324,2640)
  expect(ghost.count).toBe(4)
})

test('movimento reduzido estabiliza o halo e a aproximação dissolve a figura sem descartar recursos comuns',()=>{
  const {scene,ghost,step,resources} = setup()
  const dispose = vi.spyOn(resources.box,'dispose')
  const root = scene.children[0]!
  expect(root.visible).toBe(false)
  step(-324,1280,1,0,false,true)
  const [figure,halo] = root.children as Mesh<BufferGeometry,MeshBasicMaterial>[]
  const opacity = halo!.material.opacity
  const y = figure!.position.y
  step(-324,1280,1,0,false,true)
  expect(halo!.material.opacity).toBe(opacity)
  expect(figure!.position.y).toBe(y)
  step(-360,1280,.4)
  expect(ghost.visible).toBe(false)
  ghost.dispose()
  expect(scene.children).toHaveLength(0)
  expect(dispose).not.toHaveBeenCalled()
  resources.dispose()
})
