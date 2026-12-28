/** Spatial chunks, quantised in stage metres, compressed independently with meshopt. */
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

type XYZ=[number,number,number]
export type Paint={name:string,color:XYZ,metal:number,rough:number,power:number,slot?:number}
export type Section='set'|'roof'|'outer'|'extension'|'shell'|'passage'|'inside'|'arch'|'below'|'grid'
export interface Block{
  key:Section
  base:XYZ
  step:XYZ
  n:number
  i:number
  vb:number
  ib:number
  lo?:number
  lb?:number
}
export interface Layout{
  sections:string[]
  materials:Paint[]
  atlas:[number,number]
  blocks:Block[]
  probes:XYZ[]
  bounds:[number,number,number,number]
  lamps:number[][]
}
export interface Chunk{
  positions:Float32Array
  data:Uint8Array
  light:Uint8Array
  uv:Uint16Array
  index:Uint16Array|Uint32Array
  preview:Uint16Array|Uint32Array
  key:Section
}
export async function decode(input:ArrayBuffer,add:(q:Chunk)=>void,signal?:AbortSignal){
  await MeshoptDecoder.ready
  const header=new DataView(input)
  const n=header.getUint32(4,true)
  if(header.getUint32(0)!==0x41353157 || n>input.byteLength-8)throw new Error('Bad set header')
  const meta:Layout=JSON.parse(new TextDecoder().decode(new Uint8Array(input,8,n)))
  let offset=8+n,start=performance.now()
  for(const {n,i,key,base,step,vb,ib,lo=0,lb=0} of meta.blocks){
    if(!Number.isInteger(n)||!Number.isInteger(i)||n<1||n>2e6||i>9e6||i%3||lo>i||lo%3||offset+vb+ib+lb>input.byteLength)throw new Error('Bad spatial chunk')
    if(signal?.aborted)throw signal.reason
    const bytes=new Uint8Array(n*20)
    const words=new Uint16Array(bytes.buffer)
    MeshoptDecoder.decodeVertexBuffer(bytes,n,20,new Uint8Array(input,offset,vb))
    offset+=vb
    const index=n>=65535?new Uint32Array(i):new Uint16Array(i)
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(index.buffer),i,index.BYTES_PER_ELEMENT,new Uint8Array(input,offset,ib))
    offset+=ib
    const preview=!lo?index:n>=65535?new Uint32Array(lo):new Uint16Array(lo)
    if(lo)MeshoptDecoder.decodeIndexBuffer(new Uint8Array(preview.buffer),lo,preview.BYTES_PER_ELEMENT,new Uint8Array(input,offset,lb))
    offset+=lb
    const positions=new Float32Array(n*3)
    const data=new Uint8Array(n*4),light=new Uint8Array(n*4)
    const uv=new Uint16Array(n*2)
    // Convert integer positions only once. The walking camera stays in Blender
    // coordinates so contact tests and rendered surfaces use the same frame.
    for(let j=0;j<n;j++){
      const k=j*10
      for(let a=0;a<3;a++){
        positions[j*3+a]=words[k+a]*step[a]+base[a]
        data[j*4+a]=bytes[k*2+8+a]
        light[j*4+a]=bytes[k*2+12+a]
      }
      data[j*4+3]=bytes[k*2+11]
      light[j*4+3]=bytes[k*2+6]
      uv[j*2]=words[k+8]
      uv[j*2+1]=words[k+9]
    }
    add({positions,data,light,uv,index,preview,key})
    // Yield on mobile without forcing a frame per chunk.
    if(performance.now()-start>17){
      await new Promise(resolve=>setTimeout(resolve,0))
      start=performance.now()
    }
  }
  if(offset!==input.byteLength)throw new Error('Unexpected end of walking set')
  return meta
}
