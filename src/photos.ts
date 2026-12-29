type Size='base'|'detail'
export type Plate=HTMLImageElement|ImageBitmap
type ImageTask={
  stop:string
  size:Size
  started:number
  image?:HTMLImageElement
  promise:Promise<Plate>
  cancel:()=>void
}
const mobile={base:7,detail:2}
const desktop={base:12,detail:3}

/** Keep completed images for return visits. Leave unfinished work separate
 * so that it can be dropped before the next location asks for bandwidth. */
export class Photos {
  private waiting=new Map<string,ImageTask>()
  private decoded=new Map<string,{image:Plate,size:Size}>()
  private compact:()=>boolean
  private bitmaps:()=>boolean
  constructor(compact:()=>boolean,bitmaps:()=>boolean=()=>false){
    this.compact=compact
    this.bitmaps=bitmaps
  }

  private keep(url:string,image:Plate,size:Size){
    this.decoded.delete(url)
    this.decoded.set(url,{image,size})
    const limit=(this.compact()?mobile:desktop)[size]
    const group=[...this.decoded].filter(([,item])=>item.size===size)
    if(group.length>limit)this.decoded.delete(group[0][0])
  }
  known(url:string){return this.decoded.has(url)||this.waiting.has(url)}
  ready(url:string){
    const hit=this.decoded.get(url)
    if(hit)this.keep(url,hit.image,hit.size)
    return hit?.image
  }
  request(stop:string,url:string,priority?:'low'|'high',size?:'base'):Promise<HTMLImageElement>
  request(stop:string,url:string,priority:'low'|'high',size:'detail'):Promise<Plate>
  request(stop:string,url:string,priority:'low'|'high'='high',size:Size='base'):Promise<Plate>{
    const hit=this.ready(url)
    if(hit)return Promise.resolve(hit)
    const pending=this.waiting.get(url)
    if(pending){
      if(priority==='high'&&pending.image&&pending.image.fetchPriority!=='high')pending.image.fetchPriority='high'
      return pending.promise
    }
    let image:HTMLImageElement|undefined
    let cancel:()=>void
    let promise:Promise<Plate>
    if(size==='detail'&&this.bitmaps()){
      // Creating a bitmap directly from a large <img> can force a
      // synchronous decode. Blob decoding runs on a browser worker.
      const controller=new AbortController()
      const {signal}=controller
      cancel=()=>controller.abort()
      promise=fetch(url,{signal,priority}).then(async response=>{
        if(!response.ok)throw new Error('Missing detail')
        const bytes=await response.blob()
        signal.throwIfAborted()
        const bitmap=await createImageBitmap(bytes)
        if(signal.aborted){bitmap.close();signal.throwIfAborted()}
        return bitmap
      })
    }else{
      const element=image=new Image()
      element.decoding='async'
      element.fetchPriority=priority
      promise=new Promise<HTMLImageElement>((resolve,reject)=>{
        cancel=()=>{
          reject(new DOMException('Location changed','AbortError'))
          element.removeAttribute('src')
        }
        element.src=url
        element.decode().then(()=>resolve(element),reject)
      })
    }
    const task={stop,size,started:performance.now(),image,promise,cancel:cancel!}
    this.waiting.set(url,task)
    promise.then(value=>{
      if(this.waiting.get(url)!==task)return
      this.waiting.delete(url)
      this.keep(url,value,size)
    },()=>{
      if(this.waiting.get(url)===task)this.waiting.delete(url)
    })
    return promise
  }
  focus(stop?:string){
    let finishing=0
    const now=performance.now()
    for(const [url,task] of this.waiting){
      // A complete file can finish decoding without holding up a transfer.
      if(task.stop===stop||task.image?.complete)continue
      // Keep at most four small previews already past the first round trip.
      // A visitor often taps a nearby stop, then returns a moment later.
      if(task.size==='base'&&now-task.started>=210&&finishing++<4)continue
      this.waiting.delete(url)
      task.cancel()
    }
  }
}
