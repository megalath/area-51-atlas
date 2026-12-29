import type { Tour } from '../tour'
import { asset } from '../assets'
import { shareView } from '../sharing'
import { clamp, type Pose } from '../space'
import { reduced, saveData } from '../ui'
import { captionAt, chapterAt, chapters, duration, starts } from './chapters'
import { Controls } from './interface'
import { guidedMoment,guidedTime } from './links'
import './style.css'

type Exit='exit'|'model'|'research'
const variantAt=(index:number,t:number)=>{
  const id=chapters[index].id
  if(id==='cabin'&&t>=10.14)return 'arch'
  if(id==='reactor'&&t>=15.27)return 'fold'
}

/** The voice track is the clock. Loading an uncached view pauses the clock.
 * If the browser cannot decode audio, the same captions can run on their own. */
export class Guide{
  private ui=new Controls()
  private player=new Audio()
  private life=new AbortController()
  private serial=0
  private at=0
  private chapter=0
  private aim=-1
  private elapsed=0
  private active=true
  private changing=false
  private scrubbing=false
  private free=false
  private subtitles=true
  private silent=false
  private shown?:'arch'|'fold'
  private playId=0
  private clock=0
  private menuPlaying=false
  private completed=false
  private get visible(){return !this.life.signal.aborted}
  constructor(private tour:Tour,private exit:(mode:Exit)=>void,autoplay=true,link='#guide'){
    const {root,slider}=this.ui
    const {signal}=this.life
    const voice=this.player
    this.active=autoplay
    this.ui.intro(!autoplay)
    voice.preload='none'
    voice.hidden=true
    root.append(voice)
    voice.addEventListener('loadedmetadata',()=>{
      if(!this.silent)voice.currentTime=this.at
    },{signal})
    voice.addEventListener('error',()=>this.readOnly(),{signal})
    voice.addEventListener('ended',()=>{if(!this.changing&&!this.scrubbing)this.finish()},{signal})
    voice.addEventListener('waiting',()=>root.setAttribute('aria-busy','true'),{signal})
    voice.addEventListener('playing',()=>root.removeAttribute('aria-busy'),{signal})
    // 12 Hz keeps the scrubber responsive without redrawing a still panorama.
    const timer=window.setInterval(()=>this.tick(),82)
    signal.addEventListener('abort',()=>clearInterval(timer),{once:true})
    const onOutside=(e:PointerEvent)=>{
      const hit=e.target as Element
      if(!this.ui.menu.hidden&&!hit.closest('#chapter-list,[data-guide="chapters"]'))this.menu(false)
    }
    document.addEventListener('pointerdown',onOutside,{signal,capture:true})
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&this.active)this.pause()
    },{signal})
    root.addEventListener('click',e=>{
      const b=(e.target as Element).closest('button')
      if(!b)return
      if(b.dataset.index!==undefined){
        this.menu(false,false)
        void this.go(starts[Number(b.dataset.index)],true)
      }else if(b.dataset.guide)this.handle(b.dataset.guide)
    },{signal})
    slider.addEventListener('input',()=>{
      if(!this.scrubbing){
        this.scrubbing=true
        this.halt()
      }
      this.ui.update(slider.valueAsNumber,'',true)
    },{signal})
    const seek=()=>{if(this.scrubbing)void this.go(slider.valueAsNumber,this.active)}
    slider.addEventListener('change',seek,{signal})
    slider.addEventListener('pointercancel',seek,{signal})
    slider.addEventListener('blur',seek,{signal})
    // Navigation shortcuts belong to the range when it has focus.
    slider.addEventListener('keydown',e=>{
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','End','Home'].includes(e.key))e.stopPropagation()
    },{signal})
    this.follow(link,autoplay)
  }
  follow(link:string,autoplay=false){
    this.menu(false,false)
    const {at,pose}=guidedTime(link)
    this.ui.intro(!autoplay&&!at&&!pose)
    void this.go(at,autoplay,pose)
    this.ui.button('play').focus({preventScroll:true})
  }
  get menuOpen(){return !this.ui.menu.hidden}
  manual(){
    this.free=true
    this.ui.intro(false)
  }
  key(e:KeyboardEvent){
    const key=e.key.toLowerCase()
    if(key==='escape'){
      if(this.menuOpen){
        this.menu(false)
        this.ui.button('chapters').focus({preventScroll:true})
      }else this.exit('exit')
      e.preventDefault()
      return
    }
    if(e.key===' '&&e.target instanceof HTMLButtonElement)return
    const keys:Record<string,string>={' ':'play',k:'play',v:'mute',c:'captions',m:'chapters',w:'next',s:'previous','[':'previous',']':'next','0':'recenter',l:'link',t:'exit'}
    if(!Object.hasOwn(keys,key))return
    e.preventDefault()
    e.stopPropagation()
    if(!e.repeat)this.handle(keys[key])
  }
  private menu(open:boolean,resume=true){
    if(open===this.menuOpen)return
    if(open){
      this.ui.intro(false)
      this.menuPlaying=this.active
      this.pause()
    }
    this.ui.showMenu(open)
    if(!open&&resume&&this.menuPlaying)this.resume()
  }
  private handle(key:string){
    switch(key){
      case 'play':
        if(this.completed)void this.go(0,true)
        else if(this.active)this.pause()
        else this.resume()
        break
      case 'chapters':this.menu(!this.menuOpen);break
      case 'previous':
      case 'next':{
        const i=this.chapter+(key==='next'?1:-1)
        if(i>=0&&i<chapters.length){
          this.menu(false,false)
          void this.go(starts[i],this.active||this.completed)
        }
        break
      }
      case 'mute':
        this.player.muted=!this.player.muted
        this.ui.volume(this.player.muted)
        break
      case 'captions':
        if(this.silent)return
        this.subtitles=!this.subtitles
        this.ui.button('captions').ariaPressed=String(this.subtitles)
        this.paint()
        break
      case 'recenter':
        this.free=false
        void this.tour.look(this.target().pose)
        break
      case 'link':void this.share();break
      case 'exit':case 'research':case 'model':this.exit(key);break
    }
  }
  private async share(){
    const at=this.completed?0:this.at
    const moment=guidedMoment(at,this.free&&!this.completed?this.tour.pose:undefined)
    const result=await shareView(moment)
    if(!this.visible)return
    if(result)this.ui.report(result)
    else this.ui.copied(at)
  }
  private readOnly(){
    if(!this.visible||this.silent)return
    this.silent=true
    this.elapsed=performance.now()-this.at*1000
    this.player.pause()
    this.subtitles=true
    this.ui.root.removeAttribute('aria-busy')
    this.ui.button('mute').disabled=true
    this.ui.button('captions').ariaPressed='true'
    this.ui.button('captions').disabled=true
    this.ui.report('Narration unavailable. Continuing with captions.',5000)
  }
  private halt(){
    this.playId++
    this.player.pause()
    this.tour.stopLook()
  }
  private pause(){
    this.active=false
    this.halt()
    this.ui.running(false,this.completed)
  }
  private resume(){
    if(!this.visible||this.completed)return
    this.active=true
    this.ui.running(true)
    if(this.changing||this.scrubbing)return
    if(this.silent){
      this.elapsed=performance.now()-this.at*1000
      return
    }
    if(!this.player.hasAttribute('src'))this.player.src=asset('./media/inside.mp3')
    if(this.player.readyState>=1&&Math.abs(this.player.currentTime-this.at)>.1)this.player.currentTime=this.at
    const id=++this.playId
    void this.player.play().catch((error:DOMException)=>{
      if(!this.visible||id!==this.playId||this.silent)return
      if(error.name==='NotSupportedError'){this.readOnly();return}
      this.pause()
      this.ui.root.removeAttribute('aria-busy')
      this.ui.report('Press play to continue.')
    })
  }
  private finish(){
    this.at=duration
    this.completed=true
    this.pause()
    this.paint()
  }
  private paint(){
    const line=this.subtitles?captionAt(this.chapter,this.at-starts[this.chapter]):''
    this.ui.update(this.at,line)
  }
  private target(){
    const {id,angles}=chapters[this.chapter]
    const t=this.at-starts[this.chapter]
    const index=angles.reduce((p,[start],i)=>t>=start?i:p,0)
    const [,yaw,pitch,zoom,ms]=angles[index]
    const pose:Pose={yaw,pitch,zoom}
    const portrait=this.tour.v.width<this.tour.v.height
    if(reduced()){
      // Retain both objects in frame when smooth tracking is disabled.
      if(id==='hangar')return {index,pose:{yaw:portrait?17:7,pitch:-5,zoom:.95},ms}
      if(id==='stairs')return {index,pose:{yaw:-13,pitch:6,zoom:1},ms}
      if(id==='cabin')return {index,pose:{yaw:portrait?7:4,pitch:-7,zoom:portrait?.82:1.13},ms}
      if(id==='reactor')return {index,pose:{yaw:2,pitch:-26,zoom:portrait?.76:.98},ms}
    }
    if(portrait){
      if(id==='hangar'&&!index)pose.yaw=14
      if(id==='stairs'&&!index)pose.yaw=-12
      if(id==='lower')pose.zoom=.735
    }
    return {index,pose,ms}
  }
  private warm(){
    const next=chapters[this.chapter+1]?.id
    if(next&&!saveData()){
      this.tour.preload(next)
    }
    const alternate=variantAt(this.chapter,Infinity)
    if(alternate)this.tour.prepareView(alternate)
  }
  private async go(seconds:number,play:boolean,view?:Pose){
    const stamp=++this.serial
    this.halt()
    this.changing=true
    this.scrubbing=false
    this.completed=false
    this.active=play
    this.at=clamp(seconds,0,duration)
    if(this.at>0)this.ui.intro(false)
    const i=this.chapter=chapterAt(this.at)
    this.ui.running(play)
    this.ui.setChapter(i)
    this.paint()
    const {id}=chapters[i], {pose,index}=this.target()
    this.aim=index
    this.free=!!view
    const alternate=variantAt(i,this.at-starts[i])
    const previous=this.shown??(this.tour.arch?'arch':undefined)
    const same=this.tour.ready&&!this.tour.busy&&!this.tour.night&&this.tour.id===id&&(!previous||previous===alternate)
    this.shown=same?previous:undefined
    // Seeking through a chapter or opening a shared link can reuse the
    // displayed panorama and its sharp tiles. Only the camera has changed.
    if(same)await this.tour.look(view??pose,0)
    else await this.tour.go(id,{pose:view??pose,remember:false,immediate:true,night:false})
    if(stamp!==this.serial)return
    if(this.tour.id!==id){
      this.changing=false
      this.pause()
      this.ui.report('Couldn’t load this chapter. Choose a chapter to retry.')
      return
    }
    this.warm()
    if(alternate&&!this.shown){
      this.shown=alternate
      await this.tour.variant(alternate,true)
      if(stamp!==this.serial)return
    }
    this.changing=false
    if(this.at>=duration)this.finish()
    else if(this.active)this.resume()
  }
  private tick(){
    if(!this.active||this.changing||this.scrubbing||!this.visible)return
    if(!this.silent&&(this.player.readyState<2||this.player.seeking||this.player.paused))return
    const seconds=this.silent?(performance.now()-this.elapsed)/1000:this.player.currentTime
    if(seconds>=duration){this.finish();return}
    if(chapterAt(seconds)!==this.chapter){void this.go(seconds,true);return}
    this.at=seconds
    this.paint()
    const {index,pose,ms}=this.target()
    if(index!==this.aim){
      this.aim=index
      if(!this.free&&!reduced())void this.tour.look(pose,ms)
    }
    const alternate=variantAt(this.chapter,this.at-starts[this.chapter])
    if(alternate&&!this.shown){
      this.shown=alternate
      void this.tour.variant(alternate,true)
    }
  }
  dispose(){
    this.serial++
    this.life.abort()
    this.halt()
    this.player.removeAttribute('src')
    this.player.load()
    this.ui.dispose()
    // A held-open floor is a chapter view. Restore the interactive hatch
    // when returning to the free panorama, even during a late transfer.
    if(this.shown==='fold'||this.tour.busy)void this.tour.go(this.tour.id,{pose:this.tour.pose,immediate:true,remember:false})
  }
}
