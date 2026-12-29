import { clamp,rad,type Vector } from '../space'
import type { Sound } from '../sound'
import { shareView } from '../sharing'
import type { Stop } from '../route'
import { $, reduced, saveData } from '../ui'
import { bind,type Controls } from './controls'
import { loadPlan,type Level,type Point } from './navigation'
import { onLoss,takeStage,releaseStage } from './standby'
import { closest,Overlay } from './overlay'
import { exitDoors,labDoor,staffDoor,landing,order,places,type Landmark } from './places'
import { prepare,type District,type LiveWorld } from './renderer'
import { Walker } from './walker'
import { setFor } from './sets'
import { tangent,type Arrival,type Inspection } from './lens'
import './walk.css'
export { layout } from './overlay'

export async function start(root:HTMLDialogElement,id:Stop,sound:Sound,lifetime:AbortSignal,go:(id:Stop,inspect?:Inspection)=>void,arrival:Arrival={}){
  const controller=new AbortController()
  const {signal}=controller
  lifetime.addEventListener('abort',()=>controller.abort(),{once:true})
  let night=!!arrival.night
  const stage=takeStage($<HTMLCanvasElement>('.walk-view',root),night)
  const {canvas,plans}=stage
  const overlay=new Overlay(root,signal,night)
  const track=sound.track
  let scene:District
  let walker:Walker
  let world:LiveWorld
  let controls:Controls
  let frame=0,inProgress=true,immersed=false
  let headset:ReturnType<typeof import('./visor').offer>|undefined
  let lastDraw=0,previous=0,changed=0,quality=1
  let paint=true,stable=true,refine=false
  let deferred=false,needFeedback=false,nearLine=false
  let lastSurface=''
  let delivered=false
  let upgradeTimer=0,veilTimer=0
  function planFor(level:Level){
    const plan=plans.get(level)
    if(plan)return plan
    const next=loadPlan(level,stage.controller.signal)
    plans.set(level,next)
    next.catch(()=>plans.delete(level))
    return next
  }
  let hoverTimer=0
  function prepareTravel(level:Level){
    if(signal.aborted||inProgress||immersed||switching||document.hidden||saveData()||setFor(level)===scene.area)return
    world.preview(setFor(level),night)
    void planFor(level)
  }
  function preparePlace(e:PointerEvent|FocusEvent){
    if(inProgress||!delivered||switching||immersed||document.hidden||saveData())return
    const choice=(e.target as Element).closest<HTMLElement>('[data-w^="goto-"],.vicinity [data-w^="action-"]')
    if(!choice)return
    const pointer='pointerType' in e
    if(pointer&&(e.pointerType==='touch'||e.buttons))return
    const intent=pointer?':hover':':focus-visible'
    if(!pointer&&!choice.matches(intent))return
    const action=choice.dataset.w!
    const contextual=action.startsWith('action-')
    if(contextual&&walker.autopilot)return
    const cue=contextual?walker.actions[Number(action.slice(7))]?.do:action
    if(!cue)return
    let level:Level
    if(cue==='staff-door')level=walker.level==='work'?'entry':'work'
    else if(cue==='lab-door'||cue==='door')level=walker.level==='work'?'bay':'work'
    else if(cue.startsWith('goto-')){
      const stop=cue.slice(5) as Landmark
      if(!order.includes(stop))return
      level=places[stop].level
    }else return
    clearTimeout(hoverTimer)
    hoverTimer=window.setTimeout(()=>{
      if(!choice.isConnected||!choice.getClientRects().length||!choice.matches(intent))return
      prepareTravel(level)
    },185)
  }
  function pauseDetail(){
    clearTimeout(upgradeTimer)
    scene?.pause()
  }
  function improve(zone:District){
    clearTimeout(upgradeTimer)
    if(saveData()||zone.detailed||signal.aborted)return
    upgradeTimer=window.setTimeout(()=>{
      if(scene!==zone||signal.aborted||document.hidden)return
      void zone.upgrade().then(()=>{
        if(scene===zone&&!signal.aborted){
          canvas.dataset.detail='full'
          refreshMaterials()
        }
      },error=>{
        if(error?.name==='AbortError')return
        // Full detail is optional. Keep the working 3D route on a weak network.
        if(!signal.aborted&&scene===zone)overlay.say('Connection interrupted · Using lighter graphics.',3200)
      })
    },300)
  }

  function fail(error:unknown){
    if(signal.aborted)return
    console.warn('Walking mode unavailable',error)
    controller.abort()
    if(!lifetime.aborted)overlay.failed()
  }
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(frame)
    pauseDetail()
    clearTimeout(hoverTimer)
    clearTimeout(veilTimer)
    releaseStage(stage,lifetime.aborted&&delivered&&!inProgress&&!immersed)
    void sound.mix(track)
  },{once:true})
  const paused=()=>immersed||inProgress&&!overlay.preview||overlay.paused||signal.aborted||document.hidden
  function wake(redraw=false){
    if(paused())return
    if(redraw){paint=true;changed=performance.now()}
    if(!frame)frame=requestAnimationFrame(update)
  }
  // New light maps and geometry do not imply movement. Preserve the
  // visitor’s last motion time so a still camera stays sharp on swaps.
  function refreshMaterials(){
    if(world.software)delete canvas.dataset.frame
    paint=true
    wake()
  }
  function soundFor(zone:Walker['context']=walker.context){
    if(zone!==lastSurface){lastSurface=zone;void sound.mix(zone)}
  }
  function hud(force=false){
    const zone=walker.context
    overlay.update(walker,force,zone)
    soundFor(zone)
    if((walker.level==='bay'||walker.level==='bays')&&walker.point.y<-20.79&&walker.point.x>-16.59){
      if(!nearLine)overlay.say('Beyond the line · Artist’s interpretation',4800)
      nearLine=true
    }else nearLine=false
  }
  function update(now:number){
    frame=0
    if(paused())return
    try{
      const seconds=previous?Math.min(.212,(now-previous)*.001):.0167
      previous=now
      const keys=controls.read()
      if(inProgress){
        if(keys.turn||keys.lift){
          overlay.turn(keys.turn*seconds*96,keys.lift*seconds*69)
          wake()
        }else previous=0
        return
      }
      const moving=keys.forward||keys.right||keys.lift||keys.turn
      const steady=reduced()
      const n=Math.max(1,Math.ceil(seconds/.035))
      for(let i=0;i<n;i++){
        if(walker.tick(keys,seconds/n,steady)){paint=true;changed=now}
      }
      // Wait for the first mesh upgrade before paying for a large still.
      // The interactive resolution stays responsive on slow connections.
      const delay=!scene.detailed&&!saveData()?850:world.cpu?410:175
      const atRest=now-changed>delay
      const settled=atRest&&!walker.autopilot
      if(settled&&!stable)refine=true
      if(paint||refine){
        const ready=world.software||world.ready()
        if(ready){
          hud()
          const interval=now-lastDraw
          if(!stable&&!settled&&interval<390&&!world.cpu){
            if(interval>52)quality=Math.max(.5,quality-.043)
            else if(interval<22)quality=Math.min(1,quality+.018)
          }
          stable=settled
          const ratio=settled?1:quality
          world.resize(root.clientWidth,root.clientHeight,ratio,settled)
          world.draw(scene,walker.camera)
          world.sent()
          paint=false;refine=false;deferred=false
          lastDraw=now
        }else deferred=true
      }
      if(paint||deferred||refine||!stable||moving||walker.autopilot)wake()
      else previous=0
    }catch(error){fail(error)}
  }

  async function finishFrame(){
    // Wait for the first canvas image before lifting the loading shade.
    await new Promise<void>(resolve=>{
      const show=()=>{
        if(signal.aborted||world.ready())resolve()
        else requestAnimationFrame(show)
      }
      requestAnimationFrame(show)
    })
  }

  function present(){
    const {clientWidth:w,clientHeight:h}=root
    const camera=walker.camera
    const replay=!delivered&&world.replay(scene,camera,w,h)
    if(!replay){
      world.resize(w,h,world.cpu?.53:quality,false,true)
      world.draw(scene,camera)
    }
    world.sent()
    paint=false;refine=false;stable=replay==='stable';deferred=false;needFeedback=false
    changed=lastDraw=performance.now()
  }

  // Prepare the other lighting set offscreen. Input, audio, the current
  // walking path and all physical state keep running while it streams.
  let switching:symbol|undefined
  function cancelLighting(){
    if(!switching)return
    switching=undefined
    world.cancelPreview()
    overlay.lighting(night)
    improve(scene)
  }
  async function relight(){
    if(switching){cancelLighting();return}
    if(scene.area!=='bay'||walker.context==='deck')return
    const target=!night
    const version=switching=Symbol()
    const current=()=>switching===version&&!signal.aborted
    pauseDetail()
    overlay.lighting(night,true)
    try{
      await world.preview('bay',target)
      if(!current())return
      const ready=await world.load('bay',true,target)
      if(!current())return
      scene=ready
      night=target
      canvas.dataset.lighting=night?'night':'day'
      canvas.dataset.detail=scene.detailed?'full':'quick'
      refreshMaterials()
    }catch{
      if(current())overlay.say('Couldn’t change lighting. Try again.',3200)
    }finally{
      if(current()){
        switching=undefined
        overlay.lighting(night)
        improve(scene)
      }
    }
  }
  async function enter(stop:Landmark,at?:Point,yaw?:number,viaHatch=false){
    if(signal.aborted)return
    cancelLighting()
    const {level}=places[stop]
    if(scene&&scene.area!==setFor(level))pauseDetail()
    overlay.close()
    if(delivered)controls.clear()
    walker?.clear()
    inProgress=true
    // A jump inside the current set needs no loading screen. The old image
    // stays on screen until the next place has a complete, interactive view.
    if(delivered&&scene.area!==setFor(level))veilTimer=window.setTimeout(()=>overlay.loading(stop),92)
    try{
      const [area,plan]=await Promise.all([world.load(setFor(level),true,night),planFor(level)])
      if(signal.aborted)return
      clearTimeout(veilTimer)
      scene=area
      canvas.dataset.detail=area.detailed?'full':'quick'
      if(viaHatch)walker.changeDeck(plan,reduced())
      else if(walker)walker.jump(stop,plan,at,yaw)
      else{
        walker=new Walker(stop,plan)
        walker.onStep=(material,volume)=>sound.step(material,volume)
      }
      if(at===staffDoor.inside)walker.pitch=-17
      if(!at&&stop==='stairs'&&id==='stairs'&&!delivered)walker.pitch=12
      const stale=!delivered&&!walker.arrive(id,arrival,root.clientWidth,root.clientHeight)
      overlay.preview?.camera.carry(walker)
      present()
      if(!delivered||world.software)await finishFrame()
      if(signal.aborted)return
      if(overlay.preview?.camera.carry(walker))needFeedback=true
      inProgress=false
      // A visible destination and its actions must accept the next input,
      // even if it arrives in the very first frame after a transfer.
      hud(true)
      canvas.dataset.landmark=stop
      changed=performance.now()
      previous=0
      overlay.loading()
      canvas.focus({preventScroll:true})
      if(stale)overlay.say('This viewpoint has changed. Showing the nearest stop.',4400)
      else if(stop==='angel'||stop==='oxcart')overlay.say('Historical aircraft · Reconstructed surroundings',3800)
      if(stop==='fluted'||stop==='thin')overlay.say('Neighboring craft · Artist’s interpretation',4600)
      delivered=true
      improve(scene)
      wake(needFeedback)
      needFeedback=false
    }catch(error){
      clearTimeout(veilTimer)
      if(signal.aborted)return
      if(delivered&&walker.level!==level){
        inProgress=false
        overlay.loading()
        overlay.say('Couldn’t load that room. Try again.',4500)
        improve(scene)
        wake(true)
      }else fail(error)
    }
  }
  function popup(key:string,custom?:{header:string,body:string}){
    cancelLighting()
    controls.clear()
    controls.endLock()
    walker.clear()
    previous=0
    overlay.popup(key,walker,custom)
    hud(true)
  }
  function zoom(scale:number){
    if(inProgress){overlay.turn(0,0,scale);return}
    walker.zoom=clamp(walker.zoom*scale,.82,2.73)
    wake(true)
  }
  function look(x:number,y:number){
    if(inProgress){overlay.turn(x,y);return}
    walker.aim(x/walker.zoom,y/walker.zoom)
    wake(true)
  }
  function stepTo(id:Landmark){
    overlay.close()
    controls.clear()
    if(!walker.walkTo(id))overlay.say('No clear path. Choose a starting point in Places.')
    wake(true)
  }
  function pick(u:number,v:number){
    if(inProgress)return
    if(overlay.quiet){command('quiet');return}
    if(walker.autopilot){walker.clear();wake(true);return}
    const vertical=tangent(root.clientWidth/root.clientHeight)/walker.zoom
    const across=(u-.5)*2*vertical*root.clientWidth/root.clientHeight
    const height=(.5-v)*2*vertical
    const yaw=walker.yaw*rad
    const d=walker.pitch*rad
    const z=Math.cos(d)-height*Math.sin(d)
    const ray:Vector=[Math.sin(yaw)*z+Math.cos(yaw)*across,Math.cos(yaw)*z-Math.sin(yaw)*across,Math.sin(d)+height*Math.cos(d)]
    const target=walker.pick(ray)
    if(!target||!walker.route(target)){
      overlay.say('Point at the floor to walk there.',2350)
    }
    wake(true)
  }
  function capture(){
    if(document.pointerLockElement===canvas){controls.endLock();return}
    if(!canvas.requestPointerLock){overlay.say('Drag the scene to look around.');return}
    try{
      const result=canvas.requestPointerLock()
      if(result)void result.catch(()=>overlay.say('Mouse capture is unavailable. Drag to look.'))
    }catch{overlay.say('Mouse capture is unavailable. Drag to look.')}
  }

  async function share(){
    const result=await shareView(walker.bookmark(closest(walker))+(night?',night':''))
    if(!signal.aborted)overlay.say(result||'Walking view link copied')
  }
  function command(action:string){
    if(signal.aborted||immersed)return
    if(inProgress){
      if(action==='closer'||action==='farther')zoom(action==='closer'?1.178:1/1.178)
      return
    }
    if(action==='action'||action.startsWith('action-')){
      if(walker.autopilot){walker.clear();wake(true);return}
      const choice=walker.actions[Number(action.split('-')[1]||0)]
      if(!choice)return
      const {do:key,detail}=choice
      if(key==='door'&&detail!==undefined){
        const inward=walker.level==='bay'
        void enter(inward?'passage':'hangar',{x:inward?18.31:14.83,y:exitDoors[detail]},inward?88:-90)
        return
      }
      if(key==='sit'){walker.sit('seat',detail);wake(true);return}
      return command(key)
    }
    if(action.startsWith('goto-')){
      const id=action.slice(5) as Landmark
      if(order.includes(id))void enter(id)
      return
    }
    switch(action){
      case 'headset':headset?.open();return
      case 'immersive':void headset?.begin();return
      case 'stop':walker.clear();break
      case 'walk-apron':stepTo('groom');return
      case 'walk-ramp':stepTo('ramp');return
      case 'walk-aisle':stepTo('driver');return
      case 'walk-doors':stepTo('threshold');return
      case 'walk-court':stepTo('court');return
      case 'walk-hangar':stepTo('hangar');return
      case 'walk-stand':stepTo('stairs');return
      case 'rider':walker.sit('rider');break
      case 'driver':walker.sit('driver');break
      case 'board':stepTo('cabin');return
      case 'exit-hull':stepTo('stairs');return
      case 'to-doorway':stepTo('bays');return
      case 'to-lines':stepTo('lines');return
      case 'to-fluted':case 'to-thin':{
        const {find,yaw,pitch}=action==='to-fluted'?places.fluted:places.thin
        if(!walker.route(find,{yaw,pitch}))overlay.say('Move closer to the open partition.')
        break
      }
      case 'follow-medical':stepTo('medical');return
      case 'follow-briefing':stepTo('briefing');return
      case 'follow-lab':stepTo('lab');return
      case 'approach-entry':
        if(walker.level==='entry'){
          if(walker.route(staffDoor.outside,{yaw:94,pitch:13.5}))prepareTravel('work')
          else overlay.say('Approach the door from the bus.')
        }
        break
      case 'staff-door':
        if(walker.level==='entry')void enter('corridor',staffDoor.inside,-29)
        else if(walker.level==='work')void enter('entry',staffDoor.outside,-92)
        return
      case 'walk-reader':stepTo('corridor');return
      case 'find-lab-door':
        if(walker.level==='work'){
          if(walker.route(labDoor.work,{yaw:0,pitch:-8}))prepareTravel('bay')
          else overlay.say('Move closer to the left wall.')
        }
        break
      case 'lab-door':
        if(walker.level==='bay'||walker.level==='bays')void enter('lab',labDoor.work,-135)
        else if(walker.level==='work')void enter('hangar',labDoor.bay,places.bays.yaw)
        return
      case 'arch':walker.open=!walker.open;break
      case 'next-seat':{
        const index=walker.nextSeat()
        if(index!==undefined)overlay.say('Seat '+(index+1)+' of 3')
        break
      }
      case 'stand':walker.rise();break
      case 'briefing':walker.sit('briefing');break
      case 'crouch':walker.low=!walker.low;break
      case 'lighting':void relight();return
      case 'light':walker.torch=!walker.torch;break
      case 'reset':walker.zoom=1;walker.pitch=0;break
      case 'closer':zoom(1.178);return
      case 'farther':zoom(1/1.178);return
      case 'share':void share();return
      case 'capture':capture();return
      case 'resume':world.cancelPreview();overlay.close();break
      case 'quiet':overlay.hide();hud(true);break
      case 'honeycomb':{
        if(!walker.floorHatch(reduced()))overlay.say('Move a little closer to the floor hatch.')
        else void planFor('lower')
        break
      }
      case 'down':void enter('lower',undefined,undefined,true);return
      case 'ascend':{
        if(!walker.approachExit(()=>void enter('reactor',undefined,undefined,true),reduced())){
          overlay.say('Move closer to the opening to return to the deck.')
        }
        break
      }
      case 'gallery':void enter('gallery',{x:15.05,y:clamp(walker.point.y,-16.18,16.18)},-90);return
      case 'floor':void enter('hangar',{x:13.82,y:walker.point.y},-90);return
      case 'inspect-lab':go('lab');return
      case 'inspect-cylinder':go('cylinder');return
      case 'panorama':{
        const view=walker.inspect(closest(walker),root.clientWidth,root.clientHeight)
        go(view.id,{...view,night})
        return
      }
      case 'sound':$('[data-act=audio]',root).click();return
      case 'close':$('[data-act=close]',root).click();return
      case 'reader':case 'controls':case 'destinations':case 'boundary':popup(action);return
      case 'scan':overlay.scan();return
      case 'flip-badge':overlay.flipBadge();return
    }
    wake(true)
  }
  try{
    overlay.loading(landing(id),arrival)
    controls=bind(overlay.el,canvas,overlay.pad,{look,pick,magnify:zoom,command,paused,wake:()=>wake()},signal)
    // New actions can slide under a stationary pointer as the walker
    // arrives. Only prime a destination after the visitor moves over it.
    $('.vicinity',overlay.el).addEventListener('pointermove',preparePlace,{signal})
    overlay.sheet.addEventListener('pointermove',preparePlace,{signal})
    overlay.el.addEventListener('focusin',preparePlace,{signal})
    overlay.el.addEventListener('click',e=>{
      const target=e.target as Element
      if(target===overlay.sheet){command('resume');return}
      const b=target.closest<HTMLElement>('[data-w]')
      if(!b)return
      e.preventDefault()
      command(b.dataset.w!)
    },{signal})
    root.addEventListener('cancel',e=>{
      if(overlay.paused){e.preventDefault();command('resume')}
      else if(walker?.autopilot){e.preventDefault();command('stop')}
    },{signal})
    document.addEventListener('pointerlockchange',()=>{
      if(document.pointerLockElement===canvas)overlay.say('Mouse captured · Esc to release')
    },{signal})
    document.addEventListener('pointerlockerror',()=>overlay.say('Drag the scene to look around.'),{signal})
    document.addEventListener('visibilitychange',()=>{
      previous=0
      if(document.hidden)pauseDetail()
      else{wake(true);if(scene&&!immersed)improve(scene)}
    },{signal})
    const observer=new ResizeObserver(()=>{
      if(inProgress)overlay.turn()
      if(!world||world.sameViewport(root.clientWidth,root.clientHeight))return
      if(inProgress)needFeedback=!!walker
      else wake(true)
    })
    observer.observe(root)
    signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
    const initial=places[landing(id)].level
    // A software graphics driver can block the main thread during startup.
    // Let the destination appear before asking for the WebGL context.
    if(!stage.world&&!document.hidden)await new Promise<void>(resolve=>{
      const timeout=window.setTimeout(resolve,165)
      requestAnimationFrame(()=>requestAnimationFrame(()=>{clearTimeout(timeout);resolve()}))
    })
    if(signal.aborted)return
    stage.lost=()=>fail(new Error('WebGL context lost'))
    const [prepared]=await Promise.all([
      stage.world??prepare(canvas,stage.controller.signal,onLoss(stage)),
      planFor(initial),
    ])
    world=stage.world=prepared
    if(signal.aborted)return
    overlay.el.classList.toggle('software',!!world.software)
    quality=world.cpu?.32:world.compact?.71:.91
    await enter(landing(id))
    // No headset code, graphics setup or permission prompt on a normal visit.
    const render=world.headset
    if(render&&navigator.xr&&delivered&&!signal.aborted){
      void navigator.xr.isSessionSupported('immersive-vr').then(async supported=>{
        if(!supported||signal.aborted)return
        const {offer}=await import('./visor')
        if(signal.aborted)return
        headset=offer({
          signal,overlay,canvas,render,world,walker,planFor,night,popup,
          district:()=>scene,sound:soundFor,
          replace:next=>{scene=next},
          pause:()=>{immersed=true;pauseDetail()},
          resume:()=>{
            immersed=false
            hud(true)
            previous=0
            improve(scene)
            wake(true)
          },
        })
      }).catch(()=>{/* A browser policy can withhold XR support. */})
    }
    if(arrival.checkIn&&id==='corridor'&&delivered&&!signal.aborted)popup('reader')
  }catch(error){fail(error)}
}
