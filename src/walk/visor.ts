import { ArrowRight, Glasses, Move, RotateCw, ScanLine } from 'lucide'
import { $, icon } from '../ui'
import { places, type Landmark } from './places'
import { setFor, type Level } from './sets'
import type { Overlay } from './overlay'
import type { Plan } from './navigation'
import type { HeadsetHost, District, LiveWorld } from './renderer'

type Visit=Omit<HeadsetHost,'hop'>&{
  signal:AbortSignal
  canvas:HTMLCanvasElement
  world:LiveWorld
  overlay:Overlay
  render:NonNullable<LiveWorld['headset']>
  planFor:(level:Level)=>Promise<Plan>
  night:boolean
  popup:(key:string,content:{header:string,body:string})=>void
  replace:(next:District)=>void
  pause:()=>void
  resume:()=>void
}

// Loaded only after an immersive device reports support. Enter VR must stay
// on the click stack, including when the stereo renderer is still downloading.
export function offer(visit:Visit){
  const {overlay,signal,canvas,world,walker,night}=visit
  const button=document.createElement('button')
  button.dataset.w='headset'
  button.ariaLabel='Explore in VR'
  button.innerHTML=icon(Glasses,18)+' VR'
  $('[data-w=share]',overlay.el).before(button)
  const open=()=>{
    visit.popup('headset',{header:'Explore in VR',body:`
      <p class="walk-copy">Start here at life size. Stay within your headset boundary. You can explore seated using just the triggers.</p>
      <div class="walk-list">
        <div>${icon(ArrowRight)} Right trigger moves to the next stop. Left goes back. A single controller advances.</div>
        <div>${icon(Move)} Walk with the left stick. Turn in 30° steps with the right stick.</div>
        <div>${icon(ScanLine)} Squeeze the grip for the flashlight or to change the arch on the main deck.</div>
        <div>${icon(RotateCw)} Exit from the headset menu to continue here.</div>
      </div>
      <button class="walk-return" data-w="immersive">Enter VR ${icon(Glasses,20)}</button>`})
    void import('./headset').catch(()=>{})
  }
  const hop=async (stop:Landmark,session:AbortSignal)=>{
    const level=places[stop].level
    const area=setFor(level)
    // A preview cannot evict the room that is still visible. Check for
    // headset removal before committing to the new world and position.
    const [,plan]=await Promise.all([world.preview(area,night),visit.planFor(level)])
    session.throwIfAborted()
    const district=await world.load(area,true,night)
    session.throwIfAborted()
    walker.jump(stop,plan)
    visit.replace(district)
    canvas.dataset.landmark=stop
    canvas.dataset.detail=district.detailed?'full':'quick'
    visit.sound()
  }
  async function begin(){
    if(!navigator.xr||signal.aborted||!overlay.paused)return
    visit.pause()
    const running=new AbortController()
    const stop=()=>running.abort()
    signal.addEventListener('abort',stop,{once:true})
    let session:XRSession|undefined
    try{
      session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})
      if(signal.aborted)return
      session.addEventListener('end',stop,{once:true})
      overlay.close()
      canvas.dataset.immersive='true'
      await visit.render(session,{walker,hop,district:visit.district,sound:visit.sound},running.signal)
    }catch(error){
      if(!running.signal.aborted){
        overlay.close()
        const denied=error instanceof DOMException&&error.name==='NotAllowedError'
        overlay.say(denied?'Headset access declined.':'Couldn’t start VR. Free walk is still available.',3800)
      }
    }finally{
      signal.removeEventListener('abort',stop)
      const ended=running.signal.aborted&&!signal.aborted
      stop()
      if(session&&!ended)await session.end().catch(()=>{})
      if(!signal.aborted){
        world.cancelPreview()
        delete canvas.dataset.immersive
        visit.resume()
      }
    }
  }
  return {open,begin}
}
