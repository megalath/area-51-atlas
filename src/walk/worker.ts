/** Worker for browsers using software graphics. The caller owns requests
 * and cancellation. Decode, texture uploads and drawing stay off the UI. */
import { CameraMesh, type MapPixels,surfaces } from './cpuMesh'
import { decode,type MeshData } from './codec'
import type { Area } from './sets'
import type { CameraState } from './world'

export type Maps=Partial<Record<typeof surfaces[number],Blob|MapPixels>>
type Load={id:number,token:number,area:Area,bytes:Blob,maps:Maps}
type Render={action:'draw',id:number,token:number,state:CameraState,w:number,h:number,still:boolean}
export type Command=
  | Load&{action:'open',module:WebAssembly.Module,film:Uint8Array}
  | Load&{action:'upgrade'}
  | Render
  | {action:'drop',id:number}
  | {action:'pause'}
export type Result=
  | {result:'loaded',token:number}
  | {result:'error',token:number,error:string}
  | {result:'frame',token:number,pixels:Uint8ClampedArray<ArrayBuffer>}

type Room={engine:CameraMesh,base?:MeshData}
const rooms=new Map<number,Room>()
const loading=new Map<number,AbortController>()
let task:{id:number,iterator:ReturnType<CameraMesh['render']>,token:number}|undefined
const channel=new MessageChannel()
function send(result:Result){
  postMessage(result,{transfer:result.result==='frame'?[result.pixels.buffer]:[]})
}
function fail(token:number,error:unknown){
  send({result:'error',token,error:error instanceof Error?error.message:'Unable to draw this view'})
}

async function map(blob:Blob|MapPixels,signal:AbortSignal):Promise<MapPixels>{
  if(!(blob instanceof Blob))return blob
  const image=await createImageBitmap(blob,{colorSpaceConversion:'none'})
  try{
    signal.throwIfAborted()
    const {width,height}=image
    const canvas=new OffscreenCanvas(width,height)
    const context=canvas.getContext('2d',{willReadFrequently:true})!
    context.drawImage(image,0,0)
    const pixels=context.getImageData(0,0,width,height)
    canvas.width=canvas.height=1
    return pixels
  }finally{image.close()}
}

async function load(cmd:Extract<Command,{action:'open'|'upgrade'}>){
  const {token,id}=cmd
  loading.get(id)?.abort()
  const controller=new AbortController()
  loading.set(id,controller)
  const {signal}=controller
  try{
    const old=rooms.get(id)
    if(cmd.action==='upgrade'&&!old?.base)throw new Error('Missing first mesh')
    const entries=surfaces.filter(name=>cmd.maps[name])
    const [data,textures]=await Promise.all([
      cmd.bytes.arrayBuffer().then(bytes=>decode(bytes,signal,old?.base)),
      Promise.all(entries.map(name=>map(cmd.maps[name]!,signal))),
    ])
    signal.throwIfAborted()
    if(task?.id===id)task=undefined
    const engine=cmd.action==='open'?new CameraMesh(cmd.module,cmd.area,data.meta,cmd.film):old!.engine
    for(const [i,key] of entries.entries())engine.texture(key,textures[i])
    engine.geometry(data,cmd.action==='upgrade')
    rooms.set(id,{engine,base:cmd.action==='open'?data:undefined})
    send({result:'loaded',token})
  }catch(error){if(!signal.aborted)fail(token,error)}
  finally{if(loading.get(id)===controller)loading.delete(id)}
}

function advance(){
  if(!task)return
  const {iterator,token}=task
  try{
    const start=performance.now()
    do{
      const frame=iterator.next()
      if(frame.done){
        task=undefined
        send({result:'frame',token,pixels:frame.value.slice()})
        return
      }
    }while(performance.now()-start<7)
    channel.port2.postMessage(token)
  }catch(error){task=undefined;fail(token,error)}
}
channel.port1.onmessage=event=>{if(task?.token===event.data)advance()}

self.onmessage=(event:MessageEvent<Command>)=>{
  const cmd=event.data
  switch(cmd.action){
    case 'pause':task=undefined;break
    case 'drop':
      loading.get(cmd.id)?.abort()
      rooms.delete(cmd.id)
      if(task?.id===cmd.id)task=undefined
      break
    case 'open':case 'upgrade':void load(cmd);break
    case 'draw':{
      const {token,id}=cmd
      const room=rooms.get(id)
      if(!room){fail(token,'Missing scene');return}
      task={id,token,iterator:room.engine.render(cmd.state,cmd.w,cmd.h,cmd.still)}
      advance()
      break
    }
  }
}
