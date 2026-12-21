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
