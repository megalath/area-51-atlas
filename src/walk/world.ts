import { rad,clamp,smooth } from '../space.ts'
import type { Area } from './sets'
import type { Section } from './codec'

export type CameraState={
  pos:[number,number,number],yaw:number,pitch:number,
  zoom:number,inside:number,torch:number,screen:number,grid:number,fade:number,
}

export type District={
  area:Area
  detailed:boolean
  pause:()=>void
  upgrade:()=>Promise<void>
}

export function areas<T extends District>(signal:AbortSignal,open:(area:Area,signal:AbortSignal)=>Promise<T>){
  // Keep the last two sets while the visitor heads back and forth through
  // a doorway. Evict only after a successful arrival so a weak connection
  // cannot strand the visitor with a disposed scene.
  type Entry={ready:Promise<T>,controller:AbortController}
  const loaded=new Map<Area,Entry>()
  let candidate:{area:Area,entry:Entry}|undefined
  function cancelPreview(){
    candidate?.entry.controller.abort()
    candidate=undefined
  }
  signal.addEventListener('abort',()=>{
    cancelPreview()
    for(const value of loaded.values())value.controller.abort()
    loaded.clear()
  },{once:true})
  function create(area:Area):Entry{
    const controller=new AbortController()
    const ready=open(area,controller.signal)
    const entry={ready,controller}
    ready.catch(()=>{
      controller.abort()
      if(loaded.get(area)===entry)loaded.delete(area)
      if(candidate?.entry===entry)candidate=undefined
    })
    return entry
  }
  // A single prospective destination, independent of the two visited sets.
  // Waiting for a deliberate hover avoids pulling every room while scrolling.
  function preview(area:Area){
    if(signal.aborted||loaded.has(area)||candidate?.area===area)return
    cancelPreview()
    candidate={area,entry:create(area)}
  }
  async function load(area:Area,quick=false){
    signal.throwIfAborted()
    let entry=loaded.get(area)
    if(!entry&&candidate?.area===area){
      entry=candidate.entry
      candidate=undefined
    }
    cancelPreview()
    if(!entry)entry=create(area)
    loaded.set(area,entry)
    const set=await entry.ready
    if(!quick)await set.upgrade()
    entry.controller.signal.throwIfAborted()
    loaded.delete(area)
    loaded.set(area,entry)
    while(loaded.size>2){
      const [key,value]=loaded.entries().next().value!
      loaded.delete(key)
      value.controller.abort()
    }
    return set
  }
  function rest(){
    cancelPreview()
    while(loaded.size>1){
      const [key,value]=loaded.entries().next().value!
      loaded.delete(key)
      value.controller.abort()
    }
  }
  return {load,preview,cancelPreview,rest}
}

export function bayVisibility(state:CameraState,show:(parts:Section[],visible:boolean)=>void){
  const {inside,screen}=state
  const [x,y,z]=state.pos
  const lower=inside>.999&&z<1.694
  const a=state.yaw*rad
  const forward=Math.sin(a)*.80901699-Math.cos(a)*.58778525
  const external=!lower&&(inside<.98||forward>-.37||screen>.001)
  const seesHatch=inside>.001||(Math.hypot(x-5.6,y+4.5)<9.9&&z>1.28)
  show(['grid'],seesHatch)
  show(['inside','arch'],seesHatch)
  show(['below'],inside>.789)
  show(['passage','shell'],external)
  show(['set'],external)
  show(['extension'],external&&y<18&&(y<-16||Math.cos(a)<.62||x<-15))
  show(['outer'],external&&(x<-9||y>-24))
  show(['roof'],external&&y>-65)
}

export function exposure(area:Area,state:CameraState){
  const {inside}=state
  const [x,y]=state.pos
  const bay=.604-clamp((-x-12)/16,0,1)*.109+clamp((-y-18)/12,0,1)*.043
  const exposure={
    bay:bay+inside*(2.418+1.802*smooth(clamp((2.14-state.pos[2])/1.01,0,1))-bay),
    work:.79,coach:1.14,groom:.548,angel:.611,oxcart:.76,
  }
  return exposure[area]
}

export function samePose(a:CameraState,b:CameraState){
  return a.grid===b.grid&&a.fade===b.fade&&a.screen===b.screen&&a.torch===b.torch&&
    Math.abs(a.zoom-b.zoom)<=.00051&&Math.abs(a.yaw-b.yaw)<=.00051&&
    Math.abs(a.pitch-b.pitch)<=.00051&&a.pos.every((x,i)=>Math.abs(x-b.pos[i])<=.00075)
}
