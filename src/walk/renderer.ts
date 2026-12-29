import type { CameraState, District } from './world'
import type { Area } from './sets'
import type { Walker } from './walker'
import type { Landmark } from './places'
import { walkDriver } from '../acceleration'
import { asset } from '../assets'

export type { CameraState,District }
export type HeadsetHost={
  walker:Walker
  district:()=>District
  hop:(stop:Landmark,signal:AbortSignal)=>Promise<void>
  sound:()=>void
}
export interface LiveWorld{
  headset?:(session:XRSession,host:HeadsetHost,lifetime:AbortSignal)=>Promise<void>
  cpu:boolean
  compact:boolean
  software?:boolean
  load(area:Area,quick?:boolean,night?:boolean):Promise<District>
  preview(area:Area,night?:boolean):Promise<District>|undefined
  cancelPreview():void
  rest():void
  sameViewport(width:number,height:number):boolean
  replay(zone:District,state:CameraState,w:number,h:number):'quick'|'stable'|undefined
  resize(width:number,height:number,ratio:number,still:boolean,arrival?:boolean):void
  draw(zone:District,state:CameraState):void
  ready():boolean
  sent():void
}

// Three.js and the CPU renderer are alternative downloads. The software
// edition is useful on VMs and on browsers with graphics acceleration off.
let program:WebAssembly.Module|undefined
async function compile(signal:AbortSignal){
  if(program)return program
  const response=await fetch(asset('./walk/draw.wasm'),{signal})
  if(!response.ok)throw new Error('Missing drawing module')
  program=await WebAssembly.compile(await response.arrayBuffer())
  return program
}

export async function prepare(canvas:HTMLCanvasElement,signal:AbortSignal,loss:()=>void):Promise<LiveWorld>{
  const driver=await walkDriver()
  signal.throwIfAborted()
  if(driver!=='hardware'&&typeof WebAssembly==='object'&&typeof Worker==='function'&&
    (typeof OffscreenCanvas==='function'||typeof createImageBitmap==='function')){
    try{
      const [module,software]=await Promise.all([compile(signal),import('./software')])
      signal.throwIfAborted()
      canvas.dataset.engine='wasm'
      return software.prepare(canvas,module,signal,loss)
    }catch(error){
      if(signal.aborted||driver==='absent')throw error
      // The module needs SIMD. Browsers missing it can still use WebGL.
    }
  }
  const renderer=await import('./webgl')
  signal.throwIfAborted()
  const world=await renderer.prepare(canvas,signal,loss)
  canvas.dataset.engine='webgl2'
  return world
}
