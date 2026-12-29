/** The inspection scene uses the same geometry and lighting as the WebGL
 * renderer. Keep rasterization, depth testing and shading off the UI thread. */
import {cameraFloats,stride} from './layout'
export type Still={pixels:Uint8ClampedArray,width:number,height:number}
export type PartData={vertices:Float32Array,triangles:Uint32Array}
export type Frame={action:'draw',id:number,params:Float32Array,width:number,height:number,still:boolean}
export type Start=PartData&{action:'open',module:WebAssembly.Module,count:number,sky?:Still,probe?:Still}
export type Result={id:number,width:number,height:number,still:boolean,pixels:Uint8ClampedArray<ArrayBuffer>}|{error:string}

type API={
  memory:WebAssembly.Memory
  __heap_base:WebAssembly.Global
  install:(vertex:number,index:number,projected:number,header:number,count:number,sky:number,w:number,h:number,probe:number)=>void
  lighting:(i:number,v:number)=>void
  prepare:(w:number,h:number,workspace:number,still:number)=>number
  lines:(first:number,last:number)=>void
  smooth:(first:number,last:number)=>void
}
let api:API,offset:number,parameters:number,workspace:number
let task:Generator<void>|undefined
const channel=new MessageChannel()
function allocate(n:number){
  const base=offset
  offset+=Math.ceil(n/16)*16
  const delta=offset-api.memory.buffer.byteLength
  if(delta>0)api.memory.grow(Math.ceil(delta/65536))
  return base
}
function install(input?:ArrayBufferView){
  if(!input)return 0
  const address=allocate(input.byteLength)
  new Uint8Array(api.memory.buffer,address,input.byteLength).set(new Uint8Array(input.buffer,input.byteOffset,input.byteLength))
  return address
}

function open(data:Start){
  api=new WebAssembly.Instance(data.module).exports as unknown as API
  offset=Number(api.__heap_base.value)
  const {vertices,triangles,count,sky,probe}=data
  const source=install(vertices),indices=install(triangles)
  const projected=allocate(vertices.length/6*32)
  parameters=allocate(4*(cameraFloats+count*stride))
  api.install(source,indices,projected,parameters,count,install(sky?.pixels),sky?.width||0,sky?.height||0,install(probe?.pixels))
  for(let i=0;i<256;i++)api.lighting(i,Math.max(0,2**(i/255*16-9)-.002))
  workspace=offset
}

function* draw({id,width,height,params,still}:Frame){
  offset=workspace
  allocate(width*height*(still?28:24))
  new Float32Array(api.memory.buffer,parameters,params.length).set(params)
  const base=api.prepare(width,height,workspace,+still)
  const slice=still?Math.max(8,Math.floor(43000/width)):height
  // A high resolution still never holds up the next gesture for an entire
  // render. A new camera command replaces the generator between slices.
  for(let y=0;y<height;y+=slice){
    api.lines(y,Math.min(height,y+slice))
    if(still)yield
  }
  if(still)for(let y=0;y<height;y+=slice*3){
    api.smooth(y,Math.min(height,y+slice*3))
    yield
  }
  const pixels=new Uint8ClampedArray(api.memory.buffer,base,width*height*4).slice()
  const result:Result={id,width,height,pixels,still}
  postMessage(result,{transfer:[pixels.buffer]})
}
function report(error:unknown){
  task=undefined
  postMessage({error:error instanceof Error?error.message:String(error)})
}
let waiting=false
function resume(){
  if(!task)return
  try{
    if(task.next().done)task=undefined
    else if(!waiting){waiting=true;channel.port2.postMessage(0)}
  }catch(e){report(e)}
}
channel.port1.onmessage=()=>{waiting=false;resume()}
self.onmessage=({data}:MessageEvent<Frame|Start>)=>{
  try{
    if(data.action==='open')open(data)
    else{task=draw(data);resume()}
  }catch(e){report(e)}
}
