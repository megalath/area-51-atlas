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
  rb?:number
}
export interface Layout{
  baseID:string
  evening?:boolean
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
  key:Section
}
export interface MeshData{meta:Layout,chunks:Chunk[]}

// Keep compression independent of server headers and compatible with the
// single-file edition. Older hosts and uncompressed developer builds still
// supply the original A51Q/A51D streams.
export async function unpack(input:ArrayBuffer,signal?:AbortSignal):Promise<ArrayBuffer>{
  signal?.throwIfAborted()
  const bytes=new Uint8Array(input)
  if(bytes[0]!==31||bytes[1]!==139)return input
  try{
    if(typeof DecompressionStream==='function'){
      const source=new Response(input).body!
      const stream=source.pipeThrough(new DecompressionStream('gzip'),{signal})
      return await new Response(stream).arrayBuffer()
    }
    const {gunzipSync}=await import('fflate')
    signal?.throwIfAborted()
    return gunzipSync(bytes).slice().buffer
  }catch{
    signal?.throwIfAborted()
    throw new Error('Damaged spatial chunk stream')
  }
}

export async function decode(input:ArrayBuffer,signal?:AbortSignal,base?:MeshData):Promise<MeshData>{
  input=await unpack(input,signal)
  await MeshoptDecoder.ready
  signal?.throwIfAborted()
  if(input.byteLength<8)throw new Error('Missing set header')
  const header=new DataView(input)
  const n=header.getUint32(4,true)
  const magic=base?0x41353144:0x41353151 // A51D refinement or A51Q standalone
  if(header.getUint32(0)!==magic||n>input.byteLength-8)throw new Error('Bad set header')
  const meta:Layout=JSON.parse(new TextDecoder().decode(new Uint8Array(input,8,n)))
  if(!meta.baseID||!Array.isArray(meta.blocks)||
      (base&&(base.meta.baseID!==meta.baseID||base.chunks.length!==meta.blocks.length))){
    throw new Error('Incompatible walking set')
  }
  const chunks:Chunk[]=[]
  let offset=8+n,start=performance.now()
  for(const {n,i,key,base:origin,step,vb,ib,rb=0} of meta.blocks){
    signal?.throwIfAborted()
    const low=base?.chunks[chunks.length]
    const added=n-(low?.positions.length??0)/3
    if(![n,i,vb,ib,rb].every(Number.isInteger)||n<1||n>2e6||i<3||i>9e6||i%3||
       vb<0||ib<1||rb<0||offset+vb+ib+rb>input.byteLength||added<0||
       Boolean(low)!==Boolean(rb)||(low&&low.key!==key)||Boolean(added)!==Boolean(vb)){
      throw new Error('Bad spatial chunk')
    }
    // A non-zero reference copies a vertex already resident in the light
    // mesh. A zero consumes the next new vertex in this chunk.
    const refs=rb?new Uint32Array(n):null
    if(refs)MeshoptDecoder.decodeVertexBuffer(new Uint8Array(refs.buffer),n,4,new Uint8Array(input,offset,rb))
    offset+=rb
    const bytes=new Uint8Array(added*20)
    const words=new Uint16Array(bytes.buffer)
    if(added)MeshoptDecoder.decodeVertexBuffer(bytes,added,20,new Uint8Array(input,offset,vb))
    offset+=vb
    const index=n>=65535?new Uint32Array(i):new Uint16Array(i)
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(index.buffer),i,index.BYTES_PER_ELEMENT,new Uint8Array(input,offset,ib))
    offset+=ib
    const positions=new Float32Array(n*3)
    const data=new Uint8Array(n*4),light=new Uint8Array(n*4)
    const uv=new Uint16Array(n*2)
    const tones=new Uint32Array(light.buffer),corners=new Uint32Array(data.buffer),mapping=new Uint32Array(uv.buffer)
    const fromLight=low&&new Uint32Array(low.light.buffer)
    const fromData=low&&new Uint32Array(low.data.buffer)
    const fromUV=low&&new Uint32Array(low.uv.buffer)
    let j=0
    for(let p=0;p<n;p++){
      if(low&&refs![p]){
        const q=refs![p]-1
        if(q>=fromLight!.length)throw new Error('Invalid vertex reference')
        for(let a=0;a<3;a++)positions[p*3+a]=low.positions[q*3+a]
        tones[p]=fromLight![q]
        corners[p]=fromData![q]
        mapping[p]=fromUV![q]
        continue
      }
      const k=j++*10
      for(let a=0;a<3;a++){
        positions[p*3+a]=words[k+a]*step[a]+origin[a]
        data[p*4+a]=bytes[k*2+8+a]
      }
      data[p*4+3]=bytes[k*2+11]
      const green=bytes[k*2+13]
      light[p*4]=green+bytes[k*2+12]
      light[p*4+1]=green
      light[p*4+2]=green+bytes[k*2+14]
      light[p*4+3]=bytes[k*2+6]
      uv[p*2]=words[k+8]
      uv[p*2+1]=words[k+9]
    }
    if(j!==added)throw new Error('Unexpected vertex count')
    chunks.push({positions,data,light,uv,index,key})
    // Yield on mobile without forcing a frame per chunk.
    if(performance.now()-start>17){
      await new Promise(resolve=>setTimeout(resolve,0))
      start=performance.now()
    }
  }
  if(offset!==input.byteLength)throw new Error('Unexpected end of walking set')
  return {meta,chunks}
}
