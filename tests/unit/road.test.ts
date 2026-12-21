import { expect,test } from 'vitest'
import { BoxGeometry, Color, Frustum, Group, InstancedMesh, Matrix4, MeshBasicMaterial, PerspectiveCamera } from 'three'
import { instanceFilter } from '../../src/performance/instance-filter'
import { director } from '../../src/road/director'
import { regionAt, regions, road, shotAt, shots, span } from '../../src/road/route'
import { validPosition } from '../../src/save/road-snapshot'
import type { Position } from '../../src/save/road-snapshot'

test('o filtro preserva matriz, cor e componentes na borda ao inverter a câmera',()=>{
  const model=new BoxGeometry(),surface=new MeshBasicMaterial()
  const batch=new InstancedMesh(model,surface,3)
  const camera=new PerspectiveCamera(90,1,.1,100)
  const frustum=new Frustum()
  const matrix=new Matrix4()
  const tint=new Color()
  for(const [index,x,z,color] of [[0,0,-13,0xff0000],[1,0,2,0x00ff00],[2,10.22,-13,0x0011ff]] as const) {
    batch.setMatrixAt(index,matrix.makeTranslation(x,0,z))
    batch.setColorAt(index,tint.setHex(color))
  }
  const filter=instanceFilter(batch,3)
  for(const turn of [0,Math.PI,0,Math.PI]){
    camera.rotation.y=turn
    camera.updateMatrixWorld()
    filter(frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)))
    expect(batch.count).toBe(turn?1:2)
    batch.getColorAt(0,tint)
    expect(tint.getHex()).toBe(turn?0x00ff00:0xff0000)
    batch.getMatrixAt(0,matrix)
    expect(matrix.elements[14]).toBe(turn?2:-13)
    if(!turn){
      batch.getColorAt(1,tint)
      expect(tint.getHex()).toBe(0x0011ff)
    }
  }
  filter()
  expect(batch.count).toBe(3)
  batch.dispose()
  model.dispose()
  surface.dispose()
})

test('a pista é contínua nas emendas e libera ambientes conforme os capítulos',()=>{
  const seen=new Set()
  for(let index=-50;index<650;index++){
    const a=road(index*span-.001),b=road(index*span+.001)
    expect(Math.hypot(a.x-b.x,a.y-b.y,a.yaw-b.yaw,a.grade-b.grade)).toBeLessThan(.001)
    expect(regionAt(index,1)).toBeLessThan(10)
    expect(regionAt(index,4)).toBeLessThan(12)
    seen.add(regionAt(index,5))
  }
  expect(seen.size).toBe(regions.length)
})

test('doze câmeras, intervalos entre 10 e 20 s, Bob em viagem separada e projeção válida',()=>{
  const camera=new PerspectiveCamera(),car=new Group(),aim=director(camera)
  for(const aspect of [1.78,.49,2.2]){
    camera.aspect=aspect
    for (let i=0;i<shots.length;i++){
      const {active,duration,solo}=shotAt(i,5)
      expect(shotAt(i,1).solo).toBe(false)
      expect(solo).toBe(i===3 || i===4)
      expect(duration).toBeGreaterThanOrEqual(10)
      expect(duration).toBeLessThanOrEqual(20)
      for(const p of [0,.5,1]){
        aim(active,p,car,80,0)
        expect(camera.projectionMatrix.elements.every(Number.isFinite)).toBe(true)
        expect(camera.position.distanceTo(car.position)).toBeGreaterThan(.3)
      }
    }
  }
})

test('um ponto de retorno não pode duplicar assentos, deslocar reservas ou usar valores inválidos',()=>{
  const pose:Position={actor:'jim',crew:'partners',yaw:0,car:{x:0,z:8,yaw:0},members:[
    {id:'jim',hp:90,x:1,z:8,facing:0,seat:'driver'},
    {id:'sam',hp:95,x:0,z:8,facing:0,seat:'front'},
    {id:'bob',hp:100,x:1,z:-4,facing:0},
  ]}
  expect(validPosition(pose)).toBe(true)
  expect(validPosition({...pose,actor:'bob'})).toBe(false)
  expect(validPosition({...pose,car:{...pose.car,z:Infinity}})).toBe(false)
  pose.members[1]!.seat='driver'
  expect(validPosition(pose)).toBe(false)
})

test('a câmera manual é cíclica e só mantém planos de acompanhamento',async()=>{
  const {nextLens,tracking}=await import('../../src/road/tour')
  expect(new Set(tracking).size).toBe(8)
  for(const shot of tracking) expect(nextLens(nextLens(shot,1),-1)).toBe(shot)
  for(const shot of shots) for(const step of [-1,1]) expect(tracking).toContain(nextLens(shot,step))
  expect(nextLens('aérea',1)).toBe('frente')
  expect(nextLens('acostamento',-1)).toBe('retrovisor')
})

test('as duas copas dividem o mesmo limite lateral sem sumir ou duplicar na troca',()=>{
  const eye={x:0,z:-990}
  const model=new BoxGeometry(4,6,4),proxy=new BoxGeometry(3,6,3)
  model.computeBoundingBox()
  const range={eye,near:43,far:49,sharedBounds:model.boundingBox!}
  const surface=new MeshBasicMaterial()
  const high=new InstancedMesh(model,surface,1),low=new InstancedMesh(proxy,surface,1)
  for(const mesh of [high,low])mesh.setMatrixAt(0,new Matrix4().makeTranslation(100,3,34))
  const close=instanceFilter(high,-1024,range),far=instanceFilter(low,-1024,{...range,distant:true})
  for(const [x,z,detail] of [[100,-990,1],[49.2,-990,1],[48,-990,0],[53,-990,0],[56,-990,1],[100,-930,0],[100,-990,1]] as const){
    Object.assign(eye,{x,z})
    close()
    far()
    expect(high.count).toBe(detail)
    expect(low.count+high.count).toBe(1)
  }
  high.dispose()
  low.dispose()
  surface.dispose()
  model.dispose()
  proxy.dispose()
})

test('filtro ignora quadro idêntico mas recalcula ao mover o observador',()=>{
  const geometry=new BoxGeometry(), material=new MeshBasicMaterial()
  const batch=new InstancedMesh(geometry,material,1)
  const matrix=new Matrix4()
  batch.setMatrixAt(0,matrix.makeTranslation(0,0,-3))
  const eye={x:0,z:0}
  const camera=new PerspectiveCamera(90,1,.1,100)
  camera.updateMatrixWorld()
  const frustum=new Frustum().setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const filter=instanceFilter(batch,0,{eye,near:5,far:6})
  let checks=0
  const original=frustum.intersectsBox.bind(frustum)
  frustum.intersectsBox=(box)=>{checks++;return original(box)}
  filter(frustum)
  expect(batch.count).toBe(1)
  const initial=checks
  for(let i=0;i<50;i++)filter(frustum)
  expect(checks).toBe(initial)
  eye.x=12
  filter(frustum)
  expect(batch.count).toBe(0)
  expect(checks).toBeGreaterThan(initial)
  batch.dispose();geometry.dispose();material.dispose()
})
