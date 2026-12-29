/** Software cube sampler. The main thread sends decoded bitmaps. The
 * worker releases them after reading each texture, and transfers complete
 * frames back without a shared memory or cross-origin isolation requirement. */
import sampler from '../tools/panorama/sampler.wasm?url&inline'
import { front,side,guard,atlasWidth,atlasHeight,type View,type Crop } from './space'

export type Job=
  | {id:number,type:'load',index:number,photo:ImageBitmap,token:number,max:number,crop?:Crop}
  | {id:number,type:'draw',width:number,height:number,view:View,token:number,shade:number}
export type Reply=
  | {id:number,type:'ready',index:number,token:number}
  | {id:number,type:'frame',data:Uint8ClampedArray<ArrayBuffer>,width:number,height:number,token:number}
  | {id:number,type:'error'}

type Native=WebAssembly.Exports&{
  memory:WebAssembly.Memory
  __heap_base:WebAssembly.Global
  start:(ptr:number,width:number,side:number,border:number)=>void
  tile:(index:number,ptr:number,width:number,mip:number,left:number,top:number,span:number)=>void
  draw:(result:number,w:number,h:number,view:number,x:number,y:number,shade:number,compact:number)=>void
}

let program:WebAssembly.Module|undefined
function native(){
  if(!program){
    const raw=atob(sampler.slice(sampler.indexOf(',')+1))
    const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0))
    program=new WebAssembly.Module(bytes)
  }
  return new WebAssembly.Instance(program).exports as Native
}

function renderer(){
  const api=native()
  const {memory}=api
  const transfer=new OffscreenCanvas(1,1)
  const read=transfer.getContext('2d',{alpha:false,willReadFrequently:true})!
  const camera=Number(api.__heap_base.value)
  const base=camera+48
  // Keep the output after the last texture. Loading a new panorama is
  // a full reset, so even long sessions only need space for one room.
  let cursor=base
  const grow=(bytes:number)=>{
    const extra=cursor+bytes-memory.buffer.byteLength
    if(extra>0)memory.grow(Math.ceil(extra/65536))
  }
  const slots=new Map<number,{ptr:number,bytes:number}>()
  function upload(image:ImageBitmap,index:number,w:number,h:number,extra=0){
    const bytes=4*w*h
    let block=slots.get(index)
    if(!block||block.bytes<bytes+extra){
      block={ptr:cursor,bytes:bytes+extra}
      grow(block.bytes)
      cursor+=block.bytes
      slots.set(index,block)
    }
    const {ptr}=block
    transfer.width=w
    transfer.height=h
    read.drawImage(image,0,0,w,h)
    const frame=read.getImageData(0,0,w,h)
    new Uint8Array(memory.buffer,ptr,bytes).set(frame.data)
    transfer.width=transfer.height=1
    return ptr
  }
  function load(image:ImageBitmap,index:number,max:number,crop?:Crop){
    if(index<0){
      cursor=base
      slots.clear()
      api.start(upload(image,index,atlasWidth,atlasHeight),front,side,guard)
    }else{
      const n=Math.min(max,image.width)
      // Both variants of an arch reuse a single fixed-size allocation.
      const extra=n>1200?4*(n>>1)**2:0
      const pixels=upload(image,index,n,n,extra)
      const half=extra?pixels+4*n*n:0
      api.tile(index,pixels,n,half,...(crop??[0,0,1] as const))
    }
  }
  return {
    load,
    draw(v:View,w:number,h:number,shade:number){
      grow(w*h*4)
      new Float32Array(memory.buffer,camera,9).set([...v.forward,...v.right,...v.up])
      api.draw(cursor,w,h,camera,v.tanX,v.tanY,shade,Number(v.width<700))
      return new Uint8ClampedArray(memory.buffer,cursor,w*h*4).slice()
    },
  }
}

const engine=renderer()
let current=0
const send=(message:Reply)=>postMessage(message,{transfer:message.type==='frame'?[message.data.buffer]:[]})

self.onmessage=(event:MessageEvent<Job>)=>{
  const job=event.data
  const {id,token}=job
  try{
    if(job.type==='load'){
      const {index,photo}=job
      try{
        if(index<0)current=id
        if(current!==id)return
        engine.load(photo,index,job.max,job.crop)
      }finally{photo.close()}
      send({id,type:'ready',index,token})
    }else if(current===id){
      const {width,height,view}=job
      const data=engine.draw(view,width,height,job.shade)
      send({id,type:'frame',width,height,data,token})
    }
  }catch{send({id,type:'error'})}
}
