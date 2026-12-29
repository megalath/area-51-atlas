/** Host bindings for the small triangle renderer in tools/walk/raster.
 * The same module can also be exercised in Node without a canvas or a GPU. */
import {rad} from '../space.ts'
import {back,deckLayout,entryAngle} from '../deck.ts'
import {treatment} from './paint.ts'
import {scenes,type Area} from './sets.ts'
import type {MeshData,Layout,Section} from './codec.ts'
import {archInk,bayVisibility,exposure,type CameraState} from './world.ts'
import {tangent} from './lens.ts'

type Raster=WebAssembly.Exports&{
  memory:WebAssembly.Memory
  step:()=>number
  __heap_base:WebAssembly.Global
  stage:(info:number,film:number)=>void
  block:(id:number,points:number,indices:number,count:number,faces:number,key:number)=>void
  texture:(slot:number,bytes:number,w:number,h:number)=>void
  draw:(output:number,width:number,height:number,start:number,count:number,full:number,groups:number,pose:number)=>number
}
export type MapPixels={data:Uint8ClampedArray,width:number,height:number}
export const surfaces=['light','map','props','contact','sky','floor','grain','rock'] as const
type Slot=typeof surfaces[number]
const regions:Section[]=['set','shell','passage','inside','arch','below','grid','roof','extension','outer']
const energy=Float32Array.from({length:256},(_,i)=>2**(i/255*14-8)-2**-8)
const sky=Float32Array.from({length:256},(_,i)=>2**(i/255*16-7)-2**-7)
const gamma=Float32Array.from({length:256},(_,i)=>(i/255)**2.2)

function parameters(area:Area,meta:Layout){
  const colors=new Float32Array(48+256*3+256*8)
  const [x,y]=deckLayout.hatch,c=Math.cos(entryAngle),s=Math.sin(entryAngle)
  const mark=deckLayout.symbols
  colors.set([scenes[area],...meta.bounds,...meta.atlas,...back,mark.x,mark.y,mark.z,mark.width,mark.height,
    c*x-s*y,s*x+c*y,c,s,deckLayout.radius,Number(!!meta.evening)])
  colors.set(meta.probes.flat(),20)
  const field=deckLayout.field
  colors.set([field.x,field.y,field.z,field.width,field.height],41)
  colors.set(energy,48)
  colors.set(sky,304)
  colors.set(gamma,560)
  for(const [i,m] of meta.materials.entries()){
    colors.set([...m.color,m.power,m.metal,m.rough,treatment(m),m.slot??-1],816+i*8)
  }
  return new Uint8Array(colors.buffer)
}

export class CameraMesh{
  private api:Raster
  private cursor:number
  private pose:number
  private first=0
  private count=0
  private views:{w:number,h:number,pointer:number,buffer:ArrayBuffer,pixels:Uint8ClampedArray<ArrayBuffer>}|undefined
  private readonly area:Area
  private readonly evening:boolean
  constructor(module:WebAssembly.Module,area:Area,meta:Layout,film:Uint8Array){
    if(film.length!==98304||meta.materials.length>256||meta.probes.length>7||meta.atlas.some(n=>n<1))
      throw new Error('Invalid lighting data')
    this.api=new WebAssembly.Instance(module).exports as Raster
    this.area=area
    this.evening=!!meta.evening
    this.cursor=Number(this.api.__heap_base.value)
    this.pose=this.reserve(24*4)
    this.api.stage(this.copy(parameters(area,meta)),this.copy(film))
  }
  private ensure(end:number){
    const memory=this.api.memory
    const extra=end-memory.buffer.byteLength
    if(extra>0)memory.grow(Math.ceil(extra/65536))
  }
  private reserve(n:number){
    const address=this.cursor
    this.cursor+=Math.ceil(n/16)*16
    this.ensure(this.cursor)
    return address
  }
  private copy(bytes:Uint8Array|Uint8ClampedArray){
    const address=this.reserve(bytes.byteLength)
    new Uint8Array(this.api.memory.buffer,address,bytes.byteLength).set(bytes)
    return address
  }
  texture(key:Slot,map:MapPixels|undefined){
    if(!map)return
    if(map.width<2||map.height<2||map.width*map.height*4!==map.data.byteLength)throw new Error('Invalid surface')
    this.api.texture(surfaces.indexOf(key),this.copy(map.data),map.width,map.height)
  }
  geometry({chunks}:MeshData,full=false){
    if(chunks.length*2>768||full&&this.first!==chunks.length)throw new Error('Unexpected chunk count')
    // Grow once per level. Reuse the output after each frame, and reclaim
    // all linear memory when the set leaves the two-room cache.
    const size=chunks.reduce((n,c)=>n+c.positions.length/3*40+c.index.length*4+32,0)
    this.ensure(this.cursor+size)
    let id=full?this.first:0
    const buffer=this.api.memory.buffer
    for(const chunk of chunks){
      const {positions,data,light,uv,index,key}=chunk
      const count=positions.length/3
      const v=this.reserve(count*40),ptr=this.reserve(index.length*4)
      const f=new Float32Array(buffer,v,count*10)
      const bits=new Uint32Array(buffer,v,count*10)
      const normals=new Uint32Array(data.buffer,data.byteOffset,count)
      const lights=new Uint32Array(light.buffer,light.byteOffset,count)
      const coords=new Uint32Array(uv.buffer,uv.byteOffset,count)
      for(let i=0,k=0;i<count;i++,k+=10){
        f[k]=positions[3*i]
        f[k+1]=positions[3*i+1]
        f[k+2]=positions[3*i+2]
        bits[k+3]=normals[i]
        bits[k+4]=lights[i]
        bits[k+5]=coords[i]
      }
      const pointers=new Uint32Array(buffer,ptr,index.length)
      for(let i=0;i<index.length;i++){
        if(index[i]>=count)throw new Error('Invalid triangle')
        pointers[i]=v+40*index[i]
      }
      const section=regions.indexOf(key)
      if(section<0)throw new Error('Invalid region')
      this.api.block(id++,v,ptr,count,index.length/3,section)
    }
    if(!full)this.first=id
    this.count=id
  }
  *render(state:CameraState,w:number,h:number,still:boolean){
    let visible=(1<<regions.length)-1
    if(this.area==='bay')bayVisibility(state,(parts,show)=>{
      if(!show)for(const name of parts)visible&=~(1<<regions.indexOf(name))
    })
    const start=still&&this.count>this.first?this.first:0
    const yaw=state.yaw*rad,pitch=state.pitch*rad
    const a=Math.sin(yaw),b=Math.cos(yaw),c=Math.cos(pitch),s=Math.sin(pitch)
    const floor=(this.area==='bay'||this.area==='bays'||this.area==='work'||this.area==='oxcart')&&
      state.pos[2]>.16&&state.inside<.48&&pitch<.46&&state.pos[0]>-37
    const count=w*h
    this.ensure(this.cursor+count*(still?40:20)+4096)
    const buffer=this.api.memory.buffer
    const values=new Float32Array(buffer,this.pose,24)
    values.set([...state.pos,a*c,b*c,s,b,-a,0,-a*s,-b*s,c,tangent(w/h)/state.zoom,
      state.inside,state.torch,state.screen,state.grid,state.fade,exposure(this.area,state,this.evening),
      this.area==='work'?1:this.area==='coach'?.87:state.inside,+floor,archInk(state)])
    const result=this.api.draw(this.cursor,w,h,start,this.first,+still,visible,this.pose)
    if(!result)throw new Error('Incomplete frame')
    if(result<0)while(this.api.step())yield
    const old=this.views
    if(!old||old.buffer!==buffer||old.w!==w||old.h!==h||old.pointer!==this.cursor){
      this.views={w,h,pointer:this.cursor,buffer,pixels:new Uint8ClampedArray(buffer,this.cursor,count*4)}
    }
    return this.views!.pixels
  }
  draw(state:CameraState,w:number,h:number,still:boolean){
    const frame=this.render(state,w,h,still)
    while(true){const next=frame.next();if(next.done)return next.value}
  }
}
