import { expect, it, vi } from 'vitest'
import { warmShaders } from '../../src/core/shader-warmup'
it('aguarda a compilação antes de liberar e reconhece falha',async()=>{
  const signal=new AbortController().signal
  expect(await warmShaders(async()=>{},signal)).toBe('ready')
  expect(await warmShaders(async()=>{throw Error('driver')},signal)).toBe('fallback')
})
it('cancela carregamento ou libera fallback sem prender a campanha',async()=>{
  vi.useFakeTimers()
  try {
    const controller=new AbortController()
    const pending=()=>new Promise<void>(()=>{})
    const stalled=warmShaders(pending,controller.signal,3000)
    await vi.advanceTimersByTimeAsync(3000)
    expect(await stalled).toBe('fallback')
    const another=warmShaders(pending,controller.signal)
    const result=expect(another).rejects.toThrow('cancelado')
    controller.abort(Error('cancelado'))
    await result
    expect(vi.getTimerCount()).toBe(0)
  } finally {vi.useRealTimers()}
})

it('prepara as duas variantes de luz e restaura visibilidade antes de ceder ao render',async()=>{
  const {warmLightVariants}=await import('../../src/core/shader-warmup')
  const light={visible:false},variants:boolean[]=[]
  const compile=async()=>{variants.push(light.visible)}
  expect(await warmLightVariants(compile,light,new AbortController().signal)).toBe('ready')
  expect(variants).toEqual([false,true])
  expect(light.visible).toBe(false)
  expect(await warmLightVariants(async()=>{
    if(light.visible) throw Error('driver')
  },light,new AbortController().signal)).toBe('fallback')
  expect(light.visible).toBe(false)
})

it('não inicia a segunda variante após timeout da primeira',async()=>{
  const {warmLightVariants}=await import('../../src/core/shader-warmup')
  vi.useFakeTimers()
  try{
    const light={visible:true}
    const compile=vi.fn(()=>new Promise<void>(()=>{}))
    const result=warmLightVariants(compile,light,new AbortController().signal,100)
    await vi.advanceTimersByTimeAsync(100)
    expect(await result).toBe('fallback')
    expect(compile).toHaveBeenCalledOnce()
    expect(light.visible).toBe(true)
  }finally{vi.useRealTimers()}
})
