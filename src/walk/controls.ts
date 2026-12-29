import { clamp } from '../space'
import { input } from './walker'

export type Controls=ReturnType<typeof bind>
interface Hooks {
  look:(dx:number,dy:number)=>void
  pick:(u:number,v:number)=>void
  magnify:(factor:number)=>void
  command:(name:string)=>void
  wake:()=>void
  paused:()=>boolean
}

/** Controllers use normalized axes. The look gesture and joystick have
 * independent pointer captures, so two fingers can move and turn together. */
export function bind(root:HTMLElement,canvas:HTMLCanvasElement,pad:HTMLElement,hooks:Hooks,signal:AbortSignal){
  const events={signal}
  const held=new Set<string>()
  const look=new Map<number,{x:number,y:number}>()
  let reach=0,down=0,tap=true
  let stick=-1,cx=0,cy=0,scale=1,vx=0,vy=0
  function release(){
    stick=-1;vx=0;vy=0
    pad.style.setProperty('--dx','0px')
    pad.style.setProperty('--dy','0px')
    pad.classList.remove('held')
  }
  function clear(){
    release()
    held.clear()
    look.clear()
    canvas.classList.remove('held')
  }
  function endLock(){
    if(document.pointerLockElement===canvas)document.exitPointerLock()
  }
  function pointer(e:PointerEvent){
    if(e.pointerId!==stick)return
    const dx=(e.clientX-cx)/scale,dy=(e.clientY-cy)/scale
    const n=Math.hypot(dx,dy),t=n<.086?0:1/Math.max(1,n)
    vx=dx*t;vy=-dy*t
    pad.style.setProperty('--dx',scale*vx+'px')
    pad.style.setProperty('--dy',-scale*vy+'px')
    hooks.wake()
  }
  pad.addEventListener('pointerdown',e=>{
    if(hooks.paused()||stick!==-1)return
    e.preventDefault()
    const rect=pad.getBoundingClientRect()
    cx=rect.x+rect.width/2;cy=rect.y+rect.height/2
    scale=rect.width*.346
    stick=e.pointerId
    pad.setPointerCapture(stick)
    pad.classList.add('held')
    pointer(e)
  },events)
  pad.addEventListener('pointermove',pointer,events)
  function done(e:PointerEvent){if(stick===e.pointerId)release()}
  pad.addEventListener('pointerup',done,events)
  pad.addEventListener('pointercancel',done,events)
  pad.addEventListener('lostpointercapture',done,events)
  function distance(){
    const [a,b]=[...look.values()]
    return Math.max(9,Math.hypot(b.x-a.x,b.y-a.y))
  }
  canvas.addEventListener('pointerdown',e=>{
    if(hooks.paused()||e.button!==0||look.size>=2)return
    e.preventDefault()
    canvas.focus({preventScroll:true})
    if(document.pointerLockElement===canvas){hooks.command('action');return}
    canvas.setPointerCapture(e.pointerId)
    canvas.classList.add('held')
    look.set(e.pointerId,{x:e.clientX,y:e.clientY})
    down=performance.now();reach=0;tap=look.size===1&&stick===-1
  },events)
  canvas.addEventListener('pointermove',e=>{
    const p=look.get(e.pointerId)
    if(!p||hooks.paused())return
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    const separation=look.size===2?distance():0
    p.x=e.clientX;p.y=e.clientY
    if(separation)hooks.magnify(distance()/separation)
    else{
      reach+=Math.hypot(dx,dy)
      const speed=102/Math.max(460,Math.min(1060,canvas.offsetWidth))
      hooks.look(-dx*speed,dy*speed)
    }
  },events)
  function up(e:PointerEvent){
    if(!look.delete(e.pointerId))return
    if(!look.size)canvas.classList.remove('held')
    if(e.type==='pointerup'&&tap&&reach<7&&performance.now()-down<515&&!hooks.paused()){
      const rect=canvas.getBoundingClientRect()
      hooks.pick((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height)
    }
  }
  canvas.addEventListener('pointerup',up,events)
  canvas.addEventListener('pointercancel',up,events)
  canvas.addEventListener('lostpointercapture',up,events)
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    if(!hooks.paused())hooks.magnify(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?19:1),-326,326)*.0019))
  },{signal,passive:false})
  canvas.addEventListener('contextmenu',e=>e.preventDefault(),events)
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas&&!hooks.paused())hooks.look(e.movementX*.129,-e.movementY*.129)
  },events)
  document.addEventListener('pointerlockchange',()=>{
    root.classList.toggle('locked',document.pointerLockElement===canvas)
    if(document.pointerLockElement!==canvas)clear()
  },events)
  const keys:Record<string,string>={
    e:'action',f:'light',n:'lighting',c:'crouch',v:'sound',p:'capture',m:'destinations',h:'quiet',l:'share','?':'controls',
    '0':'reset','=':'closer','+':'closer','-':'farther',g:'close',
  }
  const axes=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift']
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented||hooks.paused())return
    const key=e.key.toLowerCase()
    if(axes.includes(key)){
      e.preventDefault()
      held.add(key)
      hooks.wake()
    }else if(keys[key]){
      e.preventDefault()
      if(!e.repeat)hooks.command(keys[key])
    }
  },events)
  document.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()),events)
  window.addEventListener('blur',clear,events)
  document.addEventListener('visibilitychange',clear,events)
  signal.addEventListener('abort',endLock,{once:true})
  const axis=(a:string,b:string)=>Number(held.has(a))-Number(held.has(b))
  return {
    clear,endLock,
    read(){
      const d=input()
      if(hooks.paused())return d
      d.forward=vy+axis('w','s')
      d.right=vx+axis('d','a')
      d.turn=axis('arrowright','arrowleft')
      d.lift=axis('arrowup','arrowdown')
      d.sprint=held.has('shift')
      return d
    },
  }
}
