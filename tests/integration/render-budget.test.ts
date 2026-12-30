import { BoxGeometry, Color, Frustum, InstancedMesh, Matrix4, MeshBasicMaterial, PerspectiveCamera, Scene, Texture } from 'three'
import { expect, it, vi } from 'vitest'
import { instanceFilter } from '../../src/performance/instance-filter'
import { createSceneResources } from '../../src/world/scene-resources'
import { createStreetView } from '../../src/world/region/street-view'
import { parked } from '../../src/world/region/street-life'

it('descarta blocos fora da câmera e recupera cores e posições sem reenviar a cauda estável',()=>{
  const box = new BoxGeometry(), material = new MeshBasicMaterial()
  const mesh = new InstancedMesh(box,material,48)
  const matrix = new Matrix4(), color = new Color()
  for(let i=0;i<48;i++){
    mesh.setMatrixAt(i,matrix.makeTranslation(i<16 ? -100 : i<32 ? 100 : 0,0,-12))
    mesh.setColorAt(i,color.setRGB(i/48,0,0))
  }
  const filter = instanceFilter(mesh,0)
  const camera = new PerspectiveCamera(75,1,.1,200)
  const frustum = new Frustum()
  const calls = vi.spyOn(frustum,'intersectsBox')
  function aim(x:number,yaw=0) {
    camera.position.x = x
    camera.rotation.y = yaw
    camera.updateMatrixWorld()
    calls.mockClear()
    filter(frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)))
  }
  aim(0,Math.PI)
  expect(mesh.count).toBe(0)
  expect(calls).toHaveBeenCalledTimes(1)
  aim(0)
  expect(mesh.count).toBe(16)
  expect(calls.mock.calls.length).toBeLessThan(48)
  mesh.getColorAt(0,color)
  expect(color.r).toBeCloseTo(32/48)
  mesh.instanceMatrix.clearUpdateRanges()
  mesh.instanceColor!.clearUpdateRanges()
  aim(100)
  expect(mesh.count).toBe(16)
  mesh.getMatrixAt(0,matrix)
  expect(matrix.elements[12]).toBe(100)
  mesh.getColorAt(0,color)
  expect(color.r).toBeCloseTo(16/48)
  expect(mesh.instanceMatrix.updateRanges).toEqual([{start:0,count:256}])
  filter()
  expect(mesh.count).toBe(48)
  mesh.getColorAt(47,color)
  expect(color.r).toBeCloseTo(47/48)
  mesh.dispose();box.dispose();material.dispose()
})

it('evita uploads idênticos ao estacionar e restaura o lote após interior e mudança de LOD',()=>{
  const scene = new Scene(), resources = createSceneResources(new Texture())
  const street = createStreetView(scene,resources,()=>true)
  const mesh = scene.children[0] as InstancedMesh
  const frustum = new Frustum()
  const {x,z} = parked[0]!
  try {
    street.draw(x,z,false,frustum)
    const count = mesh.count
    expect(count).toBeGreaterThan(0)
    const matrices = mesh.instanceMatrix.array.slice(0,count*16)
    const colors = mesh.instanceColor!.array.slice(0,count*3)
    const versions = () => [mesh.instanceMatrix.version,mesh.instanceColor!.version]
    const before = versions()
    for(let i=0;i<60;i++) street.draw(x,z,false,frustum)
    expect(versions()).toEqual(before)
    street.draw(x,z,true,frustum)
    expect(mesh.visible).toBe(false)
    street.draw(x+50,z,false,frustum)
    expect(mesh.count).toBeLessThan(count)
    street.draw(x,z,false,frustum)
    expect(mesh.count).toBe(count)
    expect(mesh.instanceMatrix.array.slice(0,count*16)).toEqual(matrices)
    expect(mesh.instanceColor!.array.slice(0,count*3)).toEqual(colors)
  } finally {street.dispose();resources.dispose()}
})

it('preserva a transformação dos membros ao alternar passada e repouso', () => {
  const scene = new Scene(), resources = createSceneResources(new Texture())
  const street = createStreetView(scene, resources, () => false)
  const mesh = scene.children[0] as InstancedMesh
  const person = street.residents[0]!
  Object.assign(person, { visible: true, x: 0, z: 0, direction: 1 })
  const matrix = new Matrix4(), expected = new Matrix4()
  try {
    for (const stride of [.8, -.5, 0]) {
      person.stride = stride
      street.draw(0, 0, false, new Frustum())
      // Each side of a nearby resident ends in a leg, boot, arm and hand.
      mesh.getMatrixAt(mesh.count - 4, matrix)
      expected.makeRotationZ(-.4 * stride).multiply(new Matrix4().makeScale(.19, .8, .2))
      expected.setPosition(.15 * stride, .46, .125)
      expected.elements.forEach((value, i) => expect(matrix.elements[i]).toBeCloseTo(value, 6))
    }
  } finally { street.dispose(); resources.dispose() }
})

it('desenha os acessórios na chuva e três perfis de teto no lote existente',()=>{
  const scene=new Scene(),resources=createSceneResources(new Texture())
  const street=createStreetView(scene,resources,()=>false)
  const mesh=scene.children[0] as InstancedMesh
  const frustum=new Frustum()
  const matrix=new Matrix4(), heights=new Set<number>()
  try {
    for(const car of street.traffic){
      Object.assign(car,{visible:true,z:0})
      street.draw(0,0,false,frustum)
      expect(mesh.count).toBe(16)
      mesh.getMatrixAt(2,matrix)
      heights.add(matrix.elements[13]!)
      car.visible=false
    }
    expect(heights.size).toBe(3)
    for(const person of street.residents){
      Object.assign(person,{visible:true,x:0,z:0,umbrella:person.style>=0})
      street.draw(0,0,false,frustum)
      expect(mesh.count).toBeLessThanOrEqual(16)
      if(person.umbrella)expect(mesh.count).toBe(15)
      street.draw(45,0,false,frustum)
      expect(mesh.count).toBe(6)
      person.visible=false
    }
    expect(scene.children).toHaveLength(1)
  } finally {street.dispose();resources.dispose()}
})
