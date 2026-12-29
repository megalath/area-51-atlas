import Probe from './probe?worker&inline'
import { graphics,known,remember,unreported } from './graphics'

let attempt:Promise<void>|undefined
export function probe(){
  if(known()||attempt||typeof Worker!=='function'||typeof OffscreenCanvas!=='function')return
  attempt=new Promise<void>(resolve=>{
    let worker:Worker
    try{worker=new Probe({name:'Atlas · check graphics support'})}catch{resolve();return}
    const timer=setTimeout(done,2800)
    function done(){
      clearTimeout(timer)
      worker.terminate()
      resolve()
    }
    worker.onmessage=({data})=>{
      if(data&&!known())remember(data)
      done()
    }
    worker.onerror=done
  })
}

/** A slow driver never delays a first frame. Keep its eventual capability
 * for the next visit to the real-time spaces. */
export async function acceleration(wait=45){
  probe()
  if(!known()&&attempt){
    let timer=0
    const timeout=new Promise<true>(resolve=>{timer=window.setTimeout(()=>resolve(true),wait)})
    const slow=await Promise.race([attempt,timeout])
    clearTimeout(timer)
    if(slow)return 'software'
  }
  return known()
}

export async function walkDriver(){
  // Direct links on older platforms cannot test WebGL in a worker.
  // Start the software view without creating a blocking throwaway context.
  if(!known()&&typeof OffscreenCanvas!=='function'&&typeof Worker==='function'&&
    typeof WebAssembly==='object'&&typeof createImageBitmap==='function')return 'software'
  const driver=(await acceleration(340))??graphics()
  // A masked driver without an off-thread canvas may take seconds per
  // PBR frame. Prefer the worker when the platform cannot identify a GPU.
  return unreported()&&typeof OffscreenCanvas!=='function'&&typeof Worker==='function'?'software':driver
}
