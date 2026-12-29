import { stage } from './cube'
import { software,type Raster,type Tile } from './raster'
import { faces,type View } from './space'
import Sampler from './sampler?worker&inline'
import type { Job,Reply } from './sampler'

/** The compositor presents the new place at once, including drag controls.
 * Only promote the projected canvas when it catches up with that place.
 * A slow detail tile can never undo a subsequent navigation. */
export function panorama():Raster{
  if(typeof Worker!=='function'||typeof WebAssembly!=='object'||typeof OffscreenCanvas!=='function'||
    typeof createImageBitmap!=='function')return software()
  let worker:Worker
  try{worker=new Sampler({name:'Atlas · panorama'})}catch{return software()}
  const canvas=document.createElement('canvas')
  canvas.dataset.sampler='wasm'
  const ctx=canvas.getContext('2d',{alpha:false})!
  const compact=matchMedia('(pointer:coarse)').matches
  const shade=()=>document.body.classList.contains('quiet')?(document.body.classList.contains('guiding')?.78:.13):1
  let strength=shade()
  const settings=new MutationObserver(()=>{
    const amount=shade()
    if(amount===strength)return
    strength=amount
    dirty=true
    view()
  })
  settings.observe(document.body,{attributeFilter:['class']})
  const max=compact?2112:3072
  let id=0,token=0,version=0
  let base:HTMLImageElement|undefined
  let camera:View|undefined
  let moving=false,ready=false,shown=false,busy=false,dirty=false
  let preview:ReturnType<typeof stage>|undefined
  const tiles=new Map<number,Tile>()
  const settled=new Map<number,number>()
  let backup:Raster|undefined
  let disposed=false
  const waiting=new Set<()=>void>()
  function release(){
    for(const resolve of waiting)resolve()
    waiting.clear()
  }

  const send=(job:Job)=>worker.postMessage(job,job.type==='load'?[job.photo]:[])
  function closeStage(){
    preview?.element.remove()
    preview=undefined
  }
  function fallback(){
    if(backup||disposed)return
    worker.terminate()
    settings.disconnect()
    canvas.removeAttribute('data-toned')
    backup=software(canvas)
    canvas.dataset.sampler='js'
    canvas.removeAttribute('data-projecting')
    if(base){
      backup.start(base)
      for(const tile of tiles.values())backup.replace(tile)
      if(camera)backup.draw(camera,moving)
    }
    closeStage()
    release()
  }
  function view(){
    if(!dirty||busy||!ready||!camera)return
    // A newly requested front is being transferred. A still using the
    // old face would cost a full projection and mislabel a comparison.
    if(settled.has(0)&&(!shown||!moving))return
    const limit=moving?460_000:compact?2_500_000:4_600_000
    const ratio=Math.min(2,devicePixelRatio,Math.sqrt(limit/(camera.width*camera.height)))
    const width=Math.max(1,Math.round(camera.width*ratio))
    const height=Math.max(1,Math.round(camera.height*ratio))
    dirty=false
    busy=true
    send({id,type:'draw',width,height,view:camera,token:version,shade:strength})
  }
  async function transfer(index:number,image:Tile['image'],crop?:Tile['crop']){
    const serial=id
    const marker=++token
    settled.set(index,marker)
    canvas.toggleAttribute('data-projecting',true)
    try{
      const photo=await createImageBitmap(image)
      if(disposed||backup||serial!==id||settled.get(index)!==marker){photo.close();return}
      send({id,type:'load',photo,index,max,token:marker,crop})
    }catch{
      if(serial===id&&settled.get(index)===marker)fallback()
    }
  }
  worker.onerror=event=>{event.preventDefault();fallback()}
  worker.onmessage=(event:MessageEvent<Reply>)=>{
    const m=event.data
    if(m.id!==id||disposed||backup)return
    if(m.type==='error'){fallback();return}
    if(m.type==='ready'){
      if(m.index<0){
        ready=true
        for(const [side,tile] of tiles)void transfer(side,tile.image,tile.crop)
      }
      if(m.token===settled.get(m.index))settled.delete(m.index)
      dirty=true
      version++
    }else{
      busy=false
      const current=!settled.has(0)&&!dirty&&m.token===version
      if(current||shown&&!waiting.size){
        if(m.width!==canvas.width)canvas.width=m.width
        if(m.height!==canvas.height)canvas.height=m.height
        ctx.putImageData(new ImageData(m.data,m.width,m.height),0,0)
        if(!shown)canvas.setAttribute('data-toned','')
        shown=true
        closeStage()
        if(current){
          if(!settled.size&&!moving)canvas.removeAttribute('data-projecting')
          release()
        }
      }
    }
    view()
  }
  return {
    kind:'canvas2d',element:canvas,cpu:true,bitmaps:true,
    start(image){
      if(backup)return backup.start(image)
      release()
      id++
      canvas.removeAttribute('data-toned')
      base=image
      settled.clear()
      tiles.clear()
      ready=shown=busy=dirty=false
      camera=undefined
      closeStage()
      // Give the compositor the first paint before converting the bitmap.
      const serial=id
      setTimeout(()=>{if(id===serial&&!disposed&&!backup)void transfer(-1,image)},image.naturalWidth<1000?100:0)
    },
    replace(tile){
      if(backup)return backup.replace(tile)
      const index=faces.indexOf(tile.face)
      tiles.set(index,tile)
      if(!shown&&!tile.crop&&'src'in tile.image)preview?.tile(index,tile.image.src)
      if(ready)void transfer(index,tile.image,tile.crop)
    },
    depth(){},
    draw(v,active){
      if(backup)return backup.draw(v,active)
      if(!base)return
      camera=v
      moving=active
      if(!active)canvas.toggleAttribute('data-projecting',true)
      if(!shown){
        if(!preview){
          preview=stage(v,base.src)
          for(const [side,tile] of tiles)if(!tile.crop&&'src'in tile.image)preview.tile(side,tile.image.src)
          canvas.after(preview.element)
        }else preview.aim(v)
      }
      dirty=true
      view()
    },
    presented(){
      if(backup||disposed||!camera||shown&&!busy&&!dirty&&!settled.has(0))return Promise.resolve()
      return new Promise(resolve=>waiting.add(resolve))
    },
    dispose(){
      disposed=true
      release()
      settings.disconnect()
      closeStage()
      worker.terminate()
      tiles.clear()
      base=camera=undefined
      backup?.dispose()
      canvas.width=canvas.height=1
    },
  }
}
