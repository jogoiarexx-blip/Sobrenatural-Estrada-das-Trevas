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
