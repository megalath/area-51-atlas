/** A high-resolution file is optional. Give each transfer its own lifetime
 * so it can yield to a new room without evicting textures that already
 * finished, including the three materials shared by all the sets. */
export function refinement<T>(lifetime:AbortSignal,load:(signal:AbortSignal)=>Promise<T>){
  let current:Promise<T>|undefined
  let cancel:(()=>void)|undefined
  function get(){
    if(lifetime.aborted)return Promise.reject<T>(lifetime.reason)
    if(current)return current
    const controller=new AbortController()
    const stop=()=>controller.abort()
    lifetime.addEventListener('abort',stop,{once:true})
    const result=(async()=>{
      const value=await load(controller.signal)
      controller.signal.throwIfAborted()
      return value
    })()
    current=result
    const release=()=>{
      if(current===result){current=undefined;cancel=undefined}
      lifetime.removeEventListener('abort',stop)
      stop()
    }
    cancel=release
    // Successful textures still belong to the set. Only a failed or
    // abandoned request should be unlinked from the parent signal early.
    result.then(()=>{if(current===result)cancel=undefined},release)
    return result
  }
  return {get,pause:()=>cancel?.()}
}
