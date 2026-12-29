import { walkAsset } from '../preload'
import { backdrop,hasCharts,lightingSet,type Area } from './sets'
import { refinement } from './refinement'
import { MotionBudget } from './resolution'
import { areas,samePose,type CameraState,type District } from './world'
import type { LiveWorld } from './renderer'
import Renderer from './worker?worker&inline'
import type { Command,Maps,Result } from './worker'

async function bytes(name:string,signal:AbortSignal,optional=false){
  const response=await walkAsset(name,signal,optional)
  if(!response.ok)throw new Error('Missing '+name)
  return response.blob()
}
async function common(signal:AbortSignal){
  const names=['floor','grain','tuff']
  const maps=([floor,grain,rock]:Blob[])=>({floor,grain,rock})
  const [initial,film]=await Promise.all([
    Promise.all(names.map(name=>bytes(name+'-quick.webp',signal))).then(maps),
    bytes('film.bin',signal).then(v=>v.arrayBuffer()).then(v=>new Uint8Array(v)),
  ])
  const refine=names.map(name=>refinement(signal,s=>bytes(name+'.webp',s,true)))
  return {initial,film,full:()=>Promise.all(refine.map(r=>r.get())).then(maps),
    pause(){for(const r of refine)r.pause()}}
}

interface Room extends District{id:number}
type View={id:number,state:CameraState,still:boolean,detailed:boolean,arrival:boolean,w:number,h:number,token:number}
type Build={finish:()=>void,fail:(e:unknown)=>void}

export async function prepare(canvas:HTMLCanvasElement,module:WebAssembly.Module,signal:AbortSignal,loss:()=>void):Promise<LiveWorld>{
  const worker=new Renderer({name:'Atlas · software graphics'})
  const compact=matchMedia('(pointer:coarse)').matches
  const failed=(e:unknown)=>{for(const r of builds.values())r.fail(e);builds.clear()}
  const builds=new Map<number,Build>()
  let counter=0
  let current:View|undefined,shown:View|undefined,pending:View|undefined
  let viewport='',w=1,h=1,still=false
  const budget=new MotionBudget()
  let began=0,arrival=false
  const context=canvas.getContext('2d',{alpha:false})!
  const send=(message:Command)=>worker.postMessage(message)
  // Keep one in-flight image and at most one newer camera pose. A turn
  // never builds a queue, and can interrupt a still at a batch boundary.
  function run(view:View){
    current=view
    pending=undefined
    const {w,h,id,token,state,still}=view
    began=performance.now()
    send({action:'draw',w,h,id,token,state,still})
  }
  signal.addEventListener('abort',()=>{
    worker.terminate()
    failed(signal.reason)
    current=pending=shown=undefined
    canvas.width=canvas.height=1
  },{once:true})
  worker.onerror=e=>{
    if(signal.aborted)return
    failed(new Error(e.message))
    loss()
  }
  worker.onmessage=(event:MessageEvent<Result>)=>{
    if(signal.aborted)return
    const data=event.data
    const {token}=data
    if(data.result==='frame'){
      if(current?.token!==token)return
      const {w,h}=current
      if(canvas.width!==w)canvas.width=w
      if(canvas.height!==h)canvas.height=h
      context.putImageData(new ImageData(data.pixels,w,h),0,0)
      if(current.still||current.arrival)budget.reset()
      else{
        const now=performance.now()
        budget.sample(now,now-began)
      }
      canvas.dataset.frame=current.still?'still':'motion'
      shown=current
      current=undefined
      if(pending)run(pending)
      return
    }
    const build=builds.get(token)
    builds.delete(token)
    if(data.result==='loaded')build?.finish()
    else if(build)build.fail(new Error(data.error))
    else if(current?.token===token){
      console.warn('Software drawing failed',data.error)
      current=undefined
      loss()
    }
  }
  async function build(cmd:Extract<Command,{action:'open'|'upgrade'}>,lifetime:AbortSignal){
    lifetime.throwIfAborted()
    const buffers:Transferable[]=[]
    // On pre-OffscreenCanvas browsers prepare only the texture pixels on
    // the page. Decode one at a time and transfer ownership immediately.
    // Rasterisation and mesh decompression still run on the worker.
    if(typeof OffscreenCanvas!=='function'){
      const surface=document.createElement('canvas')
      const ctx=surface.getContext('2d',{willReadFrequently:true})!
      for(const name of Object.keys(cmd.maps) as (keyof Maps)[]){
        const blob=cmd.maps[name]
        if(!(blob instanceof Blob))continue
        const image=await createImageBitmap(blob,{colorSpaceConversion:'none'})
        try{
          lifetime.throwIfAborted()
          const {width,height}=image
          surface.width=width;surface.height=height
          ctx.drawImage(image,0,0)
          const {data}=ctx.getImageData(0,0,width,height)
          buffers.push(data.buffer)
          cmd.maps[name]={data,width,height}
        }finally{image.close()}
      }
      surface.width=surface.height=1
    }
    const {token}=cmd
    let rejectBuild:(reason:unknown)=>void
    const stop=()=>{builds.delete(token);rejectBuild(lifetime.reason)}
    const result=new Promise<void>((finish,fail)=>{
      rejectBuild=fail
      builds.set(token,{finish,fail})
      lifetime.addEventListener('abort',stop,{once:true})
      worker.postMessage(cmd,buffers)
    })
    return result.finally(()=>{builds.delete(token);lifetime.removeEventListener('abort',stop)})
  }
  const shared=await common(signal)
  signal.throwIfAborted()
  async function open(area:Area,lifetime:AbortSignal,night:boolean):Promise<Room>{
    const id=++counter
    lifetime.addEventListener('abort',()=>{
      if(current?.id===id)current=undefined
      if(pending?.id===id)pending=undefined
      if(shown?.id===id)shown=undefined
      if(!signal.aborted)send({action:'drop',id})
    },{once:true})
    const file=lightingSet(area,night)
    const exterior=backdrop(area,night)
    const texture=(name:string)=>bytes(name+'.webp',lifetime)
    const [mesh,light,map,props,contact,sky]=await Promise.all([
      bytes(file+'-quick.bin',lifetime),texture(file+'-light-quick'),texture(file+'-irradiance-quick'),
      texture(area+'-props-quick'),hasCharts(area)?texture(file+'-contacts'):undefined,
      exterior?texture(exterior+'-quick'):undefined,
    ])
    await build({action:'open',token:++counter,area,id,bytes:mesh,module,film:shared.film,
      maps:{...shared.initial,light,map,props,contact,sky}},lifetime)
    let detailed=false
    let making:Promise<void>|undefined
    const geometry=refinement(lifetime,s=>bytes(file+'.bin',s,true))
    const detailedMap=(name:string)=>refinement(lifetime,s=>bytes(name+'.webp',s,true))
    const atlas=detailedMap(area+'-props')
    const lighting=detailedMap(file+'-light')
    const irradianceMap=detailedMap(file+'-irradiance')
    const skyMap=exterior?detailedMap(exterior):undefined
    return {
      id,area,get detailed(){return detailed},
      pause(){
        if(!detailed){geometry.pause();atlas.pause();lighting.pause();irradianceMap.pause();skyMap?.pause();shared.pause()}
      },
      async upgrade(){
        if(detailed)return
        if(making)return making
        const [full,maps,props,light,map,sky]=await Promise.all([
          geometry.get(),shared.full(),atlas.get(),lighting.get(),irradianceMap.get(),skyMap?.get(),
        ])
        lifetime.throwIfAborted()
        if(making)return making
        const fine:Maps={...maps,props,light,map,sky}
        making=build({action:'upgrade',token:++counter,area,id,bytes:full,maps:fine},lifetime)
        try{await making;detailed=true}
        finally{making=undefined}
      },
    }
  }
  const cache=areas(signal,open)
  const size=(width:number,height:number)=>width+' '+height+' '+devicePixelRatio
  const sameViewport=(width:number,height:number)=>viewport===size(width,height)
  return {
    ...cache,cpu:true,compact,software:true,
    rest(){
      send({action:'pause'})
      current=pending=undefined
      cache.rest()
    },
    sameViewport,
    ready(){return !current||current.still},
    sent(){},
    replay(zone,state,width,height){
      if(!shown||shown.id!==(zone as Room).id||!sameViewport(width,height)||!samePose(shown.state,state))return
      return shown.still&&shown.detailed===zone.detailed?'stable':'quick'
    },
    resize(width,height,_ratio,stable,first=false){
      viewport=size(width,height)
      still=stable
      arrival=first
      const resolution=budget.size(width,height,devicePixelRatio,stable,first)
      w=resolution.w;h=resolution.h
    },
    draw(zone,state){
      if(signal.aborted)return
      const id=(zone as Room).id,token=++counter
      const next={w,h,still,arrival,token,id,state,detailed:zone.detailed}
      if(current&&!current.still&&current.id===id)pending=next
      else run(next)
    },
  }
}
