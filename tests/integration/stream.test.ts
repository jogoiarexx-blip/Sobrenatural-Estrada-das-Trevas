import { Group, InstancedMesh, LOD, Scene, Texture } from 'three'
import { expect, it, vi } from 'vitest'
import { createDemoSector } from '../../src/world/demo-sector'
import { createSceneResources } from '../../src/world/scene-resources'
import { SectorStream } from '../../src/world/sector-stream'
import type { SectorTask, SectorVisual } from '../../src/world/sector-stream'
import { world } from '../fixtures/manifests'
import region from '../../public/assets/world/blackwood/region.json'

it('instancia batches, alterna HLOD com histerese e preserva recursos compartilhados', () => {
  const texture = new Texture()
  const resources = createSceneResources(texture)
  const disposeTexture = vi.spyOn(texture, 'dispose')
  const disposeGeometry = vi.spyOn(resources.box, 'dispose')
  const sector = createDemoSector(world.sectors[0]!, resources)
  const cluster = sector.group.children.find(child => child instanceof LOD)!
  const proxy = sector.group.children.at(-1) as InstancedMesh
  const disposeProxy = vi.spyOn(proxy, 'dispose')
  expect(cluster.levels).toHaveLength(2)
  expect(proxy.count).toBe(6)
  expect(proxy.boundingSphere).not.toBeNull()
  sector.updateDetail(350)
  expect(cluster.visible).toBe(false)
  expect(proxy.visible).toBe(true)
  sector.updateDetail(300)
  expect(proxy.visible).toBe(true)
  sector.updateDetail(260)
  expect(cluster.visible).toBe(true)
  expect(proxy.visible).toBe(false)
  sector.dispose()
  expect(disposeProxy).toHaveBeenCalledOnce()
  expect(disposeTexture).not.toHaveBeenCalled()
  expect(disposeGeometry).not.toHaveBeenCalled()
  resources.dispose()
  expect(disposeTexture).toHaveBeenCalledOnce()
  expect(disposeGeometry).toHaveBeenCalledOnce()
})

it('publica somente o setor completo e cancela a montagem obsoleta sem liberar recursos compartilhados', () => {
  const resources = createSceneResources(new Texture())
  const texture = vi.spyOn(resources.terrain.map!, 'dispose')
  const disposed: string[] = []
  const scene = new Scene()
  const prepare = function* (definition: (typeof world.sectors)[number]): SectorTask {
    const group = new Group()
    let completed = false
    try {
      yield
      yield
      completed = true
      return { group, updateDetail() {}, dispose() { group.removeFromParent(); disposed.push(definition.id) } }
    } finally { if (!completed) disposed.push(definition.id) }
  }
  const stream = new SectorStream(scene, world.sectors, resources, undefined, { prepare })
  let time = 0
  const now = vi.spyOn(performance, 'now').mockImplementation(() => ++time)
  try {
    stream.update(0, 1)
    expect(stream.isReady(0)).toBe(false)
    expect(scene.children).toHaveLength(0)
    const first = world.sectors.find(s => s.row === 0)!.id
    stream.update(-768, -1)
    expect(disposed).toContain(first)
    expect(stream.isReady(-768)).toBe(false)
    stream.update(-768, -1)
    stream.update(-768, -1)
    expect(stream.isReady(-768)).toBe(true)
    expect(scene.children).toHaveLength(1)
    expect(texture).not.toHaveBeenCalled()
  } finally { now.mockRestore(); stream.dispose(); resources.dispose() }
})

it('reutiliza o cache na volta e expulsa o setor menos usado pelo limite de bytes', () => {
  const resources = createSceneResources(new Texture())
  const scene = new Scene()
  const definitions = [0, 10, 20].map(row => ({ ...world.sectors[0]!, row, id: String(row) }))
  const disposed: string[] = []
  const build = vi.fn((definition: (typeof definitions)[number]): SectorVisual => {
    const group = new Group()
    return { group, estimatedBytes: 60, updateDetail() {}, dispose() { group.removeFromParent(); disposed.push(definition.id) } }
  })
  const stream = new SectorStream(scene, definitions, resources, build, { cacheBytes: 100 })
  try {
    stream.update(0, 0)
    const original = scene.children[0]
    stream.update(1280, 0)
    expect(stream.cachedBytes).toBe(60)
    expect(stream.isReady(0)).toBe(false)
    stream.update(0, 0)
    expect(scene.children[0]).toBe(original)
    expect(build).toHaveBeenCalledTimes(2)
    expect(stream.cacheHits).toBe(1)
    stream.update(2560, 0)
    expect(disposed).toContain('10')
    expect(disposed).not.toContain('0')
    expect(stream.cachedBytes).toBeLessThanOrEqual(100)
    expect(scene.children).toHaveLength(1)
    stream.dispose()
    expect(disposed.sort()).toEqual(['0', '10', '20'])
    expect(stream.cachedBytes).toBe(0)
  } finally { stream.dispose(); resources.dispose() }
})

it('continua a fila em outro quadro e remove grupos fora da janela', () => {
  const scene = new Scene()
  const resources = createSceneResources(new Texture())
  const stream = new SectorStream(scene, world.sectors, resources)
  let time = 0
  const now = vi.spyOn(performance, 'now').mockImplementation(() => ++time)
  try {
    stream.update(0, 1)
    expect(stream.size).toBe(1)
    expect(scene.children[0]?.position.z).toBe(0)
    stream.update(0, 1)
    expect(scene.children[1]?.position.z).toBe(128)
    stream.update(-768, -1)
    expect(scene.children.every(group => group.position.z < 0)).toBe(true)
    expect(scene.children[0]?.position.z).toBe(-768)
    stream.dispose()
    expect(scene.children).toHaveLength(0)
    stream.update(-768, -1)
    expect(scene.children[0]?.position.z).toBe(-768)
  } finally {
    now.mockRestore()
    stream.dispose()
    resources.dispose()
  }
  expect(scene.children).toHaveLength(0)
})

it('prioriza a emenda antes de mudar de setor, mesmo quando o quadro está lento',()=>{
  const scene=new Scene(),resources=createSceneResources(new Texture())
  const built:number[]=[]
  const stream=new SectorStream(scene,world.sectors,resources,(definition)=>{
    built.push(definition.row)
    const group=new Group()
    return {group,updateDetail(){},dispose(){group.removeFromParent()}}
  })
  let time=0
  const now=vi.spyOn(performance,'now').mockImplementation(()=>++time)
  try{
    stream.update(55,-1,undefined,430,undefined,true)
    stream.update(55,-1,undefined,430,undefined,true)
    expect(built).toEqual([0,1])
    expect(stream.assembledLastUpdate).toBe(true)
    expect(stream.isReady(55,18)).toBe(true)
    expect(stream.backlog).toBeGreaterThan(0)
  } finally{now.mockRestore();stream.dispose();resources.dispose()}
})

it('mantém limites de cache e libera todos os setores após dez idas e voltas',()=>{
  const scene=new Scene(), resources=createSceneResources(new Texture())
  let live=0,peak=0,built=0
  const stream=new SectorStream(scene,region.sectors,resources,(definition)=>{
    built++;live++;peak=Math.max(peak,live)
    const group=new Group()
    group.name=definition.id
    return {group,estimatedBytes:64000,updateDetail(){},dispose(){group.removeFromParent();live--}}
  },{cacheCount:4,cacheBytes:256000})
  try {
    for(let trip=0;trip<10;trip++) {
      for(const direction of [-1,1]){
        for(let row=0;row<=12;row++){
          const z=(direction<0?-row:row-12)*128
          for(let i=0;i<10;i++)stream.update(z,direction)
          expect(stream.isReady(z)).toBe(true)
          expect(live).toBe(stream.size+stream.cachedCount)
          expect(stream.cachedCount).toBeLessThanOrEqual(4)
          expect(stream.cachedBytes).toBeLessThanOrEqual(256000)
        }
      }
    }
    expect(built).toBeGreaterThan(15)
    expect(peak).toBeLessThanOrEqual(13)
    stream.dispose()
    expect(live).toBe(0)
    expect(scene.children).toHaveLength(0)
  } finally {stream.dispose();resources.dispose()}
})

it('mantém a saída pronta sem filtrar o exterior até retornar do interior',()=>{
  const scene=new Scene(),resources=createSceneResources(new Texture())
  const updateDetail=vi.fn()
  const stream=new SectorStream(scene,world.sectors,resources,()=>{
    const group=new Group()
    return {group,updateDetail,dispose(){group.removeFromParent()}}
  })
  try{
    for(let i=0;i<10;i++) stream.update(0,0,undefined,430,undefined,false,true)
    expect(stream.isReady(0)).toBe(true)
    expect(scene.children).toHaveLength(0)
    expect(updateDetail).not.toHaveBeenCalled()
    stream.update(0,0)
    expect(scene.children).toHaveLength(stream.size)
    expect(scene.children.every(group=>group.visible)).toBe(true)
    expect(updateDetail).toHaveBeenCalled()
    expect(stream.isReady(0)).toBe(true)
  } finally {stream.dispose();resources.dispose()}
})

it('antecipa o corredor a 15 m/s e interrompe só a montagem de fundo obsoleta',()=>{
  const scene=new Scene(), resources=createSceneResources(new Texture())
  const started:number[]=[], aborted:number[]=[]
  const prepare=function*(definition:typeof world.sectors[number]):SectorTask {
    started.push(definition.row)
    let complete=false
    const group=new Group()
    try {
      yield; yield
      complete=true
      return {group,updateDetail(){},dispose(){group.removeFromParent()}}
    } finally {if(!complete) aborted.push(definition.row)}
  }
  const stream=new SectorStream(scene,world.sectors,resources,undefined,{prepare})
  let time=0
  const now=vi.spyOn(performance,'now').mockImplementation(()=>++time)
  try{
    for(let i=0;i<4;i++) stream.update(0,0)
    expect(started).toEqual([0,-1])
    expect(stream.isReady(0)).toBe(true)
    stream.update(0,15,undefined,430,undefined,true)
    expect(aborted).toEqual([-1])
    expect(started).toEqual([0,-1,1])
    expect(stream.urgentBacklog).toBe(1)
    // Speed fluctuations do not restart the already critical neighbor.
    stream.update(0,14,undefined,430,undefined,true)
    stream.update(0,15,undefined,430,undefined,true)
    expect(stream.isReady(128)).toBe(true)
    expect(stream.urgentBacklog).toBe(0)
    expect(stream.cancelledTasks).toBe(1)
    expect(stream.size).toBe(2)
  }finally{now.mockRestore();stream.dispose();resources.dispose()}
})

it('avança ao menos uma etapa em relógio grosseiro e não monta fundo no interior',()=>{
  const scene=new Scene(), resources=createSceneResources(new Texture())
  const built:number[]=[]
  const stream=new SectorStream(scene,world.sectors,resources,definition=>{
    built.push(definition.row)
    const group=new Group()
    return {group,updateDetail(){},dispose(){group.removeFromParent()}}
  })
  let time=0
  const now=vi.spyOn(performance,'now').mockImplementation(()=>time+=5)
  try{
    for(let i=0;i<8;i++) stream.update(55,0,undefined,430,undefined,true,true)
    expect(built).toEqual([0,1])
    expect(stream.assembledLastUpdate).toBe(false)
    expect(stream.isReady(55,18)).toBe(true)
    expect(stream.urgentBacklog).toBe(0)
    expect(stream.backlog).toBeGreaterThan(0)
    expect(scene.children).toHaveLength(0)
    stream.update(55,0,undefined,430,undefined,true,false)
    expect(built).toHaveLength(3)
    expect(stream.assembledLastUpdate).toBe(true)
    expect(scene.children).toHaveLength(3)
  }finally{now.mockRestore();stream.dispose();resources.dispose()}
})
