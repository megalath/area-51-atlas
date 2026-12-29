type Size='base'|'arrival'|'detail'
type ImageTask={
  stop:string
  size:Size
  started:number
  image:HTMLImageElement
  promise:Promise<HTMLImageElement>
  cancel:()=>void
}
const mobile={base:7,arrival:3,detail:2}
const desktop={base:12,arrival:5,detail:3}

/** Keep completed images for return visits. Leave unfinished work separate
 * so that it can be dropped before the next location asks for bandwidth. */
export class Photos {
  private waiting=new Map<string,ImageTask>()
  private decoded=new Map<string,{image:HTMLImageElement,size:Size}>()
  private compact:()=>boolean
  constructor(compact:()=>boolean){this.compact=compact}

  private keep(url:string,image:HTMLImageElement,size:Size){
    this.decoded.delete(url)
    this.decoded.set(url,{image,size})
    const limit=(this.compact()?mobile:desktop)[size]
    const group=[...this.decoded].filter(([,item])=>item.size===size)
    if(group.length>limit)this.decoded.delete(group[0][0])
  }
  ready(url:string){
    const hit=this.decoded.get(url)
    if(hit)this.keep(url,hit.image,hit.size)
    return hit?.image
  }
  request(stop:string,url:string,priority:'low'|'high'='high',size:Size='base'){
    const hit=this.ready(url)
    if(hit)return Promise.resolve(hit)
    const pending=this.waiting.get(url)
    if(pending){
      if(priority==='high'&&pending.image.fetchPriority!=='high')pending.image.fetchPriority='high'
      return pending.promise
    }
    const image=new Image()
    image.decoding='async'
    image.fetchPriority=priority
    let cancel!:()=>void
    const promise=new Promise<HTMLImageElement>((resolve,reject)=>{
      cancel=()=>{
        // Removing the source also releases the network request. The decode
        // promise alone can stay pending indefinitely after src is removed.
        reject(new DOMException('Location changed','AbortError'))
        image.removeAttribute('src')
      }
      image.src=url
      image.decode().then(()=>resolve(image),reject)
    })
    const task={stop,size,started:performance.now(),image,promise,cancel}
    this.waiting.set(url,task)
    promise.then(()=>{
      if(this.waiting.get(url)!==task)return
      this.waiting.delete(url)
      this.keep(url,image,size)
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
      if(task.stop===stop||task.image.complete)continue
      // Keep at most four small previews already past the first round trip.
      // A visitor often taps a nearby stop, then returns a moment later.
      if(task.size==='base'&&now-task.started>=210&&finishing++<4)continue
      this.waiting.delete(url)
      task.cancel()
    }
  }
}
