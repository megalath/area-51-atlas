import { $, animate, available, ease, formats, has, arrivalCard, path, reduced, saveData, source, toast } from './ui'
import { studies,type Study,type Panel } from './filmRoute'
import { opening } from './cube'
import { Photos,type Plate } from './photos'
import { collapse } from './systems'
import { type Raster, webgl } from './raster'
import { panorama } from './panorama'
import { acceleration,probe } from './acceleration'
import { type Face, type Pose, type Vector, type View, type Resolution, resolution, atlasWidth, clamp, delta, faces, ray, spherical, view, visible } from './space'
import { type Stop, initial, isStop, stepIn } from './route'

export const limit=(p:Pose):Pose=>({
  yaw:delta(p.yaw),pitch:clamp(p.pitch,-89.9,89.9),zoom:clamp(p.zoom,.73,3.7),
})
type Visit = { pose?:Pose, immediate?:boolean, remember?:boolean, night?:boolean, study?:Study, front?:Panel }
type Hooks = {
  place:(id:Stop,remember:boolean)=>void,
  prepareNearby:(id:Stop)=>void,
  render:(v:View)=>void,
  interact:()=>void,
  tap:(x:number,y:number)=>void,
  measuring:()=>boolean,
  action:(to:Stop)=>void,
  active:()=>boolean,
}

export class Tour {
  viewport=$('#viewport')
  still=$<HTMLCanvasElement>('#outgoing')
  private raster!:Raster
  id:Stop='hangar'
  pose:Pose=initial(this.id)
  v=view(this.pose,innerWidth,innerHeight)
  offset:Vector=[0,0,0]
  busy=false
  ready=false
  panel?:Panel
  get arch(){return this.panel==='arch'}
  night=false
  study?:Study
  get plate(){return this.study??source(this.id,this.night)}
  private beforeArch?:Pose
  private token=0
  private epoch=0
  private baseReady?:Promise<void>
  private motion=0
  private frame=0
  private visibleTiles=new Map<Face,Resolution>()
  private rejected=new Set<string>()
  private loading=new Set<Face>()
  private touched=new Set<string>()
  private warning=false
  private cache=new Photos(()=>innerWidth<700||saveData(),()=>!!this.raster?.bitmaps)
  private displayed=0
  private enter?:Animation
  private centerTimer=0
  private edgesTimer=0
  private detailLevel=0
  private gesture=new Map<number,{x:number,y:number}>()
  private pinch=0
  private zoomGoal=1
  private zoomTween=false
  private keys=new Set<string>()
  private refresh=0
  private timer=0
  private inertia=0
  private snapshot?:Animation

  constructor(private hooks:Hooks,first?:Stop|Study,night=false){
    this.night=night
    // A 360° base can transfer and decode while the graphics driver starts.
    if(first&&!location.hash.startsWith('#research'))probe()
    // The HTML already preloads the available image. Only decode a known
    // base stop speculatively. For alternate views, go() resolves the
    // published fallback once the catalog arrives.
    if(first&&!night&&isStop(first)){
      this.cache.request(first,path(first,'index.webp')).catch(()=>{})
    }
    this.events()
    new ResizeObserver(()=>{
      const before=this.home(this.id,this.v.width,this.v.height)
      if(this.ready&&!this.busy&&this.pose.yaw===before.yaw&&this.pose.zoom===before.zoom&&
        Math.abs(this.pose.pitch-before.pitch)<.01)this.pose=this.home()
      this.request()
    }).observe(this.viewport)
  }

  preview(id:Stop){
    if(!this.ready)this.viewport.replaceChildren(opening(source(id,this.night),
      view(this.home(id),this.viewport.clientWidth,this.viewport.clientHeight)))
  }

  private async create(){
    const mode=await acceleration()
    if(mode&&mode!=='hardware')return panorama()
    try {
      const renderer=webgl(()=>{
        this.raster=panorama()
        this.mount()
        void this.go(this.id,{immediate:true,pose:this.pose,remember:false,study:this.study})
      })
      if(renderer)return renderer
    }catch(error){console.warn('Using canvas panorama renderer',error)}
    return panorama()
  }
  private mount(){
    const canvas=this.raster.element
    canvas.dataset.engine=this.raster.kind
    canvas.setAttribute('aria-hidden','true')
    this.viewport.replaceChildren(canvas)
    $('#tour').classList.toggle('light-ui',!!this.raster.cpu)
  }

  suspendDetails(){
    if(this.ready&&!this.busy)this.cache.focus()
  }
  preload(stop:string,priority=false,night=this.night){
    const id=source(stop,night)
    if(!has(id,'atlas')||saveData()||document.hidden)return
    const importance=priority?'high':'low'
    const base=this.cache.request(id,path(id,'index.webp'),importance).catch(()=>undefined)
    return base
  }
  private choose(name:string,face:Face,camera:View){
    const level=resolution(camera,face,formats(name),devicePixelRatio||1)
    // In the single-file edition, resolving a path also decodes the file.
    if(level!=='full'&&(document.documentElement.hasAttribute('data-portable')||!this.cache.known(path(name,face+'.webp')))){
      const url=path(name,level+'.webp')
      if(!this.rejected.has(url))return {level,url}
    }
    return {level:'full' as const,url:path(name,face+'.webp')}
  }
  private install(name:string,face:Face,image:Plate,level:Resolution){
    const crop=level==='detail'?formats(name)?.inset?.uv:undefined
    this.raster.replace({face,image,crop})
    if(face==='f')this.raster.element.dataset.front=level
    this.visibleTiles.set(face,level)
  }
  /** A chapter may be about a small feature on a side wall. Warm that
   * face after the base, only for an authored close-up. */
  async preloadView(stop:Stop|Study,pose:Pose,night:boolean){
    if(saveData()||document.hidden)return
    const stamp=this.token,id=source(stop,night)
    if(!await this.preload(stop,false,night)||stamp!==this.token||document.hidden||this.busy)return
    const camera=view(pose,innerWidth,innerHeight)
    const face=faces[visible(camera)[0]]
    if((face!=='f'||pose.zoom>1.1)&&available(id,face))
      await this.cache.request(id,this.choose(id,face,camera).url,'low','detail').catch(()=>{})
  }
  private refine(first=false,quickVisit=false){
    clearTimeout(this.centerTimer)
    clearTimeout(this.edgesTimer)
    this.detailLevel=0
    const center=()=>{
      this.detailLevel=1
      this.detail()
    }
    // The forward view has more pixels in the first download, so the
    // visitor can change places without starting another large request.
    const quick=visible(this.v)[0]===0&&this.v.zoom<=1.1
    if(first&&!quick)center()
    else this.centerTimer=window.setTimeout(center,quickVisit?(quick?720:160):quick?280:58)
    this.edgesTimer=window.setTimeout(()=>{
      this.detailLevel=2
      this.detail()
    },quickVisit?1050:620)
  }
  private detail(){
    const source=this.plate
    const epoch=this.epoch
    if(!this.ready||!this.detailLevel||this.busy||document.hidden||!this.hooks.active())return
    const sides=visible(this.v)
    if(this.detailLevel===1)sides.length=1
    for(const side of sides){
      const face=faces[side]
      if(this.loading.size>1||this.loading.has(face)||this.visibleTiles.get(face)==='full')continue
      const name=this.panel&&face==='f'?this.panel:source
      if(!available(name,face))continue
      if(face==='f'&&!this.panel&&this.v.zoom<=1.08&&
        (saveData()||this.v.width*Math.min(devicePixelRatio,2)/this.v.tanX<880))continue
      const {level,url}=this.choose(name,face,this.v)
      if(level===this.visibleTiles.get(face))continue
      this.loading.add(face)
      this.cache.request(name,url,side===sides[0]?'high':'low','detail').then(image=>{
        if(this.epoch!==epoch||this.busy||!this.hooks.active())return
        this.install(name,face,image,level)
        this.request()
      }).catch(error=>{
        if(this.epoch!==epoch||error?.name==='AbortError')return
        // A missing optional crop can fall back to its original face.
        if(level!=='full'){this.rejected.add(url);return}
        console.warn("Unavailable detail",name,face,String(error),error?.stack)
        this.visibleTiles.set(face,'full')
        if(!this.warning){
          this.warning=true
          toast('Detail unavailable. Showing the lighter panorama.')
        }
      }).finally(()=>{
        if(this.epoch!==epoch)return
        this.loading.delete(face)
        this.detail()
      })
    }
  }
  private draw(moving=false){
    const w=this.viewport.clientWidth,h=this.viewport.clientHeight
    if(!w||!h||!this.raster)return
    this.v=view(this.pose,w,h,this.offset)
    this.raster.draw(this.v,moving)
    this.hooks.render(this.v)
    if(!this.busy)this.detail()
  }
  request(moving=false) {
    if(!this.frame){
      this.frame=requestAnimationFrame(()=>{
        this.frame=0
        this.draw(moving)
      })
    }
    if(moving){
      window.clearTimeout(this.refresh)
      this.refresh=window.setTimeout(()=>this.draw(),136)
    }
  }
  /** Composite the view in the same frame that produced the WebGL buffer. */
  private capture(){
    this.snapshot?.cancel()
    this.draw(true)
    const src=this.raster.element
    this.still.width=src.width
    this.still.height=src.height
    this.still.getContext('2d',{alpha:false})!.drawImage(src,0,0)
    this.still.hidden=false
  }
  private dissolve(duration:number, push=true){
    const fade=this.snapshot=this.still.animate([
      {opacity:1,transform:'scale(1)'},
      {opacity:0,transform:push?'scale(1.155)':'scale(1)'},
    ],{duration,easing:'cubic-bezier(.11,.45,.22,1)',fill:'both'})
    return fade.finished.catch(()=>{}).then(()=>{
      if(fade!==this.snapshot)return
      this.still.hidden=true
      this.still.width=this.still.height=1
      fade.cancel()
      this.snapshot=undefined
    })
  }
  private indicate(on:boolean){
    const signal=$('.signal')
    window.clearTimeout(this.timer)
    if(on)this.timer=window.setTimeout(()=>{signal.hidden=false},360)
    else signal.hidden=true
  }
  private cancelMotion(){
    this.motion++
    this.inertia++
    this.zoomTween=false
    this.keys.clear()
    this.gesture.clear()
    this.viewport.classList.remove('dragging')
    this.offset=[0,0,0]
  }
  home(id=this.id,w=this.viewport.clientWidth,h=this.viewport.clientHeight){
    const pose=initial(id)
    if(id==='hangar'){
      // Keep floor lettering above the instructions on wide, shallow displays.
      if(h>550&&w>980)pose.pitch-=clamp((w/h-1.57)*5+(850-h)*.009,0,2.45)
    }
    if(id==='stairs'&&w<h)pose.yaw=-4.35
    return pose
  }
  async go(id:Stop,options:Visit={}){
    const stamp=++this.token
    this.cancelMotion()
    this.enter?.cancel()
    clearTimeout(this.refresh)
    const first=!this.ready
    const night=options.night??this.night
    const study=options.study&&studies[options.study]===id&&has(options.study,'atlas')?options.study:undefined
    const file=study??source(id,night)
    const relight=!first&&this.id===id&&file!==this.plate
    const quickVisit=!first&&performance.now()-this.displayed<1150
    const slide=!relight&&!first&&!this.raster.cpu&&!options.immediate&&!reduced()&&!document.hidden
    let preview=false
    this.busy=true
    this.indicate(true)
    this.viewport.setAttribute('aria-busy','true')
    if(slide){
      this.enter=this.raster.element.animate([{transform:'none'},{transform:'scale(1.045)'}],
        {duration:240,fill:'forwards',easing:'ease-out'})
    }
    try{
      if(!has(file,'atlas'))throw new Error('Missing panorama')
      this.cache.focus(file)
      const pose=limit(options.pose||this.home(id))
      const camera=view(pose,innerWidth,innerHeight)
      const aim=faces[visible(camera)[0]]
      const url=path(file,'index.webp')
      const card=!first&&!this.cache.ready(url)?arrivalCard(file,!this.cache.known(url)):undefined
      const base=this.cache.request(file,url)
      const {url:aimedURL,level}=this.choose(file,aim,camera)
      const front=options.front&&id===(options.front==='fold'?'reactor':'cabin')&&available(options.front,'f')?options.front:undefined
      if(front)void this.cache.request(front,path(front,'f.webp'),'high','detail').catch(()=>{})
      const image=await (card?Promise.race([base,card.catch(()=>base)]):base)
      if(stamp!==this.token)return
      // Nothing large competes with the first interactive view. Fetch the
      // subject while the browser is presenting the winning panorama.
      if(!(front&&aim==='f')&&(aim!=='f'||pose.zoom>1.1)&&available(file,aim)&&!saveData()&&!document.hidden)
        void this.cache.request(file,aimedURL,'high','detail').catch(error=>{
          if(error?.name!=='AbortError'&&level!=='full')this.rejected.add(aimedURL)
        })
      if(!this.raster){
        this.hooks.prepareNearby(id)
        if(CSS.supports('transform-style','preserve-3d')&&!document.hidden){
          const look=view(pose,this.viewport.clientWidth,this.viewport.clientHeight)
          this.viewport.replaceChildren(opening(file,look))
          // A background tab may stop issuing frames between these callbacks.
          await new Promise<void>(resolve=>{
            const timeout=window.setTimeout(resolve,100)
            requestAnimationFrame(()=>requestAnimationFrame(()=>{clearTimeout(timeout);resolve()}))
          })
          if(stamp!==this.token)return
        }
        const raster=await this.create()
        if(stamp!==this.token){raster.dispose();return}
        this.raster=raster
        this.mount()
      }
      if(relight&&!reduced())this.capture()
      this.raster.start(image)
      delete this.raster.element.dataset.front
      this.night=night
      this.study=study
      this.epoch++
      this.id=id
      this.panel=undefined
      this.beforeArch=undefined
      this.pose=pose
      this.visibleTiles.clear()
      this.loading.clear()
      const showDetail=()=>{
        const tile=this.cache.ready(aimedURL)
        if(tile){
          this.install(file,aim,tile,level)
        }else this.visibleTiles.delete(aim)
      }
      showDetail()
      this.baseReady=undefined
      if(image.naturalWidth<atlasWidth){
        // A thumbnail from the location strip is an entire panoramic
        // view. It has the same rays and can be panned while downloading.
        preview=true
        clearTimeout(this.centerTimer)
        clearTimeout(this.edgesTimer)
        this.detailLevel=0
        // A change of arch can start while the cabin base is loading.
        // Finish promoting the preview before applying any alternate.
        const epoch=this.epoch
        const current=()=>epoch===this.epoch&&id===this.id
        this.baseReady=base.then(image=>{
          if(!current())return
          this.raster.start(image)
          delete this.raster.element.dataset.front
          this.visibleTiles.clear()
          showDetail()
          this.request()
        }).catch(error=>{
          if(current()&&error?.name!=='AbortError')toast('Using the preview while detail loads.')
        }).finally(()=>{if(current())this.refine(false,quickVisit)})
      }
      this.warning=false
      this.ready=true
      this.displayed=performance.now()
      this.hooks.place(id,options.remember!==false)
      this.touched.add(id)
      // Render once and release input. The compositor animates the canvas
      // without GPU readback or a delay before the next click or pan.
      this.draw()
      if(relight&&!reduced())this.dissolve(320,false)
    }catch(e){
      if(stamp===this.token){
        toast('Couldn’t load that view. Please try again.',4000)
        if(!this.ready)throw e
      }
    }finally{
      if(stamp===this.token){
        this.enter?.cancel()
        this.indicate(false)
        this.viewport.removeAttribute('aria-busy')
        this.busy=false
        if(this.ready){
          if(slide&&this.id===id)this.enter=this.raster.element.animate([
            {opacity:.78,transform:'scale(1.035)'},{opacity:1,transform:'none'}
          ],{duration:155,easing:'ease-out'})
          if(!preview)this.refine(first&&!options.front,quickVisit)
        }
      }
    }
  }
  prepareView(kind:Panel){
    if(available(kind,'f')&&!saveData()&&!document.hidden)
      this.cache.request(kind,path(kind,'f.webp'),'low','detail').catch(()=>{})
  }
  stopLook(){
    this.motion++
    this.inertia++
  }
  async variant(kind:Panel,hold=false,focus=false){
    if(this.busy)return
    const id=this.id, epoch=this.epoch,stamp=++this.token
    this.cancelMotion()
    const name=kind===this.panel?id:kind
    if(!available(name,'f')){
      if(kind==='fold'&&!hold)await this.go('lower')
      else toast('This view is unavailable.')
      return
    }
    this.busy=true
    this.indicate(true)
    try{
      // Only a visitor picking a hotspot initiates this camera move.
      // Bookmarks, inspection and the guided tour own their exact poses.
      let target:Pose|undefined
      if(focus){
        if(kind==='fold')target={yaw:26,pitch:-23,zoom:1.83}
        else if(!this.arch){
          this.beforeArch={...this.pose}
          target={yaw:22,pitch:-4,zoom:1.91}
        }else if(Math.abs(delta(this.pose.yaw-22))<5&&Math.abs(this.pose.pitch+4)<5){
          target=this.beforeArch
        }
      }
      const [image]=await Promise.all([
        this.cache.request(name,path(name,'f.webp'),'high','detail'),
        target&&this.look(target,kind==='fold'?285:402),
        this.baseReady,
      ])
      if(this.epoch!==epoch||stamp!==this.token)return
      // Avoid forcing a blocking GPU readback when WebGL itself runs on
      // the CPU. The alternate painting can be presented directly there.
      const dissolve=!reduced()&&!this.raster.cpu
      if(dissolve)this.capture()
      this.epoch++
      this.loading.clear()
      this.panel=name===kind?kind:undefined
      if(!this.arch)this.beforeArch=undefined
      this.install(name,'f',image,'full')
      this.draw()
      await this.raster.presented?.()
      if(stamp!==this.token)return
      this.indicate(false)
      if(!reduced()){
        if(kind==='fold'&&name===kind){
          await Promise.all([dissolve&&this.dissolve(176,false),collapse(()=>this.v,()=>stamp===this.token)])
        }else if(dissolve)await this.dissolve(hold?172:660,false)
      }
      if(this.id!==id||stamp!==this.token)return
      this.hooks.place(id,false)
      if(kind==='fold'&&!hold){
        await this.look({pitch:-22.6,yaw:26.7,zoom:2.69},396)
        if(stamp===this.token&&this.id===id)await this.go('lower')
      }
    }catch{
      if(stamp===this.token)toast('Couldn’t load this view. Please try again.')
    }finally{
      if(stamp===this.token){
        this.busy=false
        this.indicate(false)
        this.request()
      }
    }
  }
  async look(to:Pose,duration=515) {
    this.cancelMotion()
    const start={...this.pose},goal=limit(to),version=this.motion
    const yaw=delta(goal.yaw-start.yaw)
    await animate(duration,t=>{
      if(this.motion!==version)return false
      const k=ease(t)
      this.pose={
        yaw:start.yaw+yaw*k,
        pitch:start.pitch+(goal.pitch-start.pitch)*k,
        zoom:start.zoom+(goal.zoom-start.zoom)*k,
      }
      // Already in the animation tick. Avoid queuing the previous bearing
      // for another frame when two chapter views share the same camera.
      cancelAnimationFrame(this.frame)
      this.frame=0
      this.draw(t<1)
    })
  }
  zoom(factor:number){
    if(this.busy)return
    this.hooks.interact()
    if(!this.zoomTween)this.zoomGoal=this.pose.zoom
    this.zoomGoal=clamp(this.zoomGoal*factor,.73,3.7)
    if(this.zoomTween)return
    this.zoomTween=true
    const version=++this.motion
    this.inertia++
    let last=performance.now()
    const tick=(now:number)=>{
      if(version!==this.motion)return
      const dt=Math.max(6,now-last)
      last=now
      const d=this.zoomGoal-this.pose.zoom
      if(Math.abs(d)<.002||reduced()){
        this.pose.zoom=this.zoomGoal
        this.zoomTween=false
        this.request()
        return
      }
      this.pose.zoom+=d*(1-Math.exp(-dt*.019))
      this.request(true)
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
  private move(dx:number,dy:number) {
    const speed=114.59156*this.v.tanX/this.v.width
    this.pose.yaw=delta(this.pose.yaw+dx*speed)
    this.pose.pitch=clamp(this.pose.pitch+dy*speed,-89.9,89.9)
    this.request(true)
  }
  private drift(dx:number,dy:number){
    if(reduced())return
    const version=++this.inertia
    let last=performance.now()
    const tick=(now:number)=>{
      if(this.inertia!==version||!this.hooks.active())return
      const t=Math.min(now-last,33)
      dx*=Math.exp(-t*.014)
      dy*=Math.exp(-t*.014)
      last=now
      this.move(dx*t,dy*t)
      if(Math.abs(dx)+Math.abs(dy)>.011)requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
  private events(){
    const el=this.viewport
    let effort=0,dx=0,dy=0,last=0
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden&&this.ready)this.detail()
    })
    el.addEventListener('pointerdown',e=>{
      if(this.busy||e.button!==0)return
      if(!this.gesture.size){
        this.cancelMotion()
        effort=dx=dy=0
        last=e.timeStamp
      }
      el.focus({preventScroll:true})
      el.setPointerCapture(e.pointerId)
      el.classList.add('dragging')
      this.gesture.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(this.gesture.size>=2)this.pinch=this.spread()
    })
    el.addEventListener('pointermove',e=>{
      const p=this.gesture.get(e.pointerId)
      if(!p)return
      const x=p.x-e.clientX,y=e.clientY-p.y
      p.x=e.clientX;p.y=e.clientY
      if(this.gesture.size===2){
        const d=this.spread()
        this.pose.zoom=clamp(this.pose.zoom*d/Math.max(1,this.pinch),.73,3.7)
        this.pinch=d
        effort=99
        dx=dy=0
        this.request(true)
        this.hooks.interact()
        return
      }
      const dt=Math.max(5,e.timeStamp-last)
      dx=.4*dx+.6*x/dt
      dy=.4*dy+.6*y/dt
      last=e.timeStamp
      effort+=Math.hypot(x,y)
      if(effort>3){
        this.move(x,y)
        this.hooks.interact()
      }
    })
    const end=(e:PointerEvent)=>{
      if(!this.gesture.delete(e.pointerId)||this.gesture.size)return
      el.classList.remove('dragging')
      if(e.type!=='pointerup')return
      if(effort>3&&e.timeStamp-last<68)this.drift(clamp(dx,-2,2),clamp(dy,-2,2))
      else if(effort<=3)this.hooks.tap(e.clientX,e.clientY)
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)el.addEventListener(event,end)
    el.addEventListener('wheel',e=>{
      e.preventDefault()
      const d=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?160:1)
      this.zoom(Math.exp(-clamp(d,-195,195)*(e.ctrlKey?.009:.00184)))
    },{passive:false})
    el.addEventListener('dblclick',e=>{
      if(this.busy||this.hooks.measuring())return
      this.hooks.interact()
      const to=spherical(ray(this.v,e.clientX,e.clientY))
      void this.look({...to,zoom:this.pose.zoom>1.91?1:this.pose.zoom*1.64},360)
    })
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||!this.hooks.active())return
      const key=e.key.toLowerCase()
      if(!['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','+','-','='].includes(key))return
      e.preventDefault()
      if(this.busy)return
      this.hooks.interact()
      if(key==='w'||key==='s'){
        if(!e.repeat)this.hooks.action(stepIn(this.id,this.pose.yaw+(key==='s'?180:0),key==='s'))
        return
      }
      if(['+','-','='].includes(key)){this.zoom(key==='-'?.8:1.25);return}
      if(this.keys.size===0){
        this.cancelMotion()
        this.keyPan()
      }
      this.keys.add(key)
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.key.toLowerCase()))
    window.addEventListener('blur',()=>this.cancelMotion())
  }
  private keyPan(){
    let last=performance.now()-16
    const has=(a:string,b?:string)=>Number(this.keys.has(a)||!!b&&this.keys.has(b))
    const tick=(now:number)=>{
      if(!this.keys.size||!this.hooks.active()){this.keys.clear();return}
      const dist=clamp(now-last,10,51)*.075/this.pose.zoom
      this.pose.yaw=delta(this.pose.yaw+dist*(has('arrowright','d')-has('arrowleft','a')))
      this.pose.pitch=clamp(this.pose.pitch+dist*(has('arrowup')-has('arrowdown')),-89.9,89.9)
      this.request(true)
      last=now
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
  private spread(){
    const [a,b]=this.gesture.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  visited(id:Stop){return this.touched.has(id)||this.id===id}
}
