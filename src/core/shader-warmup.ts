// Keep loading cancellable even on drivers where shader completion is slow.
// A timeout allows the normal render path to finish compilation as a fallback.
export function warmShaders(compile: () => Promise<unknown>, signal: AbortSignal, limit = 5000): Promise<'ready'|'fallback'> {
  return new Promise((resolve,reject)=>{
    if(signal.aborted){reject(signal.reason);return}
    let timeout: ReturnType<typeof setTimeout>
    function cleanup() {
      clearTimeout(timeout)
      signal.removeEventListener('abort',abort)
    }
    function abort(){cleanup();reject(signal.reason)}
    function finish(status:'ready'|'fallback'){cleanup();resolve(status)}
    signal.addEventListener('abort',abort,{once:true})
    timeout=setTimeout(()=>finish('fallback'),limit)
    Promise.resolve().then(()=>{
      if(signal.aborted) throw signal.reason
      return compile()
    }).then(()=>finish('ready'),()=>finish('fallback'))
  })
}

// A spotlight changes Three's program key even when every material is unchanged.
// compileAsync submits synchronously; restore visibility before yielding so the
// loading pass cannot temporarily change lighting in a rendered frame.
export async function warmLightVariants(
  compile: () => Promise<unknown>, light: { visible: boolean } | undefined,
  signal: AbortSignal, limit = 5000,
): Promise<'ready'|'fallback'> {
  const begin = performance.now()
  const first = await warmShaders(compile, signal, limit)
  if (!light || first !== 'ready') return first
  const remaining = limit - (performance.now() - begin)
  if (remaining <= 0) return 'fallback'
  return warmShaders(() => {
    const previous = light.visible
    try {
      light.visible = !previous
      return compile()
    } finally { light.visible = previous }
  }, signal, remaining)
}
