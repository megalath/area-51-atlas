import {ArrowLeft,ArrowUpRight,Eye,Footprints,Link2,Move,RotateCcw,X,ZoomIn,ZoomOut} from 'lucide'
import {$,$$,icon,saveData} from '../ui'
import {shareView} from '../sharing'
import {filmLink,scenes} from '../filmRoute'
import {takeStage,releaseStage,onLoss} from './standby'
import {prepare,type LiveWorld,type District} from './renderer'
import {baseline,limits,adjust,readSight,sightCamera,walkFromSight,sightLink,trace,section,flagLine,type Sight} from './sightline'
import './sight.css'

const presets=[['VR · 5′10″',baseline.height],['Standing',1.66],['Crouching',1.05]] as const
const onAir='https://www.youtube.com/watch?v=Lb_1d68vx-g&t=9241s'
const units=(m:number)=>{
  const inches=Math.round(m/.0254)
  return Math.floor(inches/12)+'′'+inches%12+'″'
}
const x=(u:number)=>237+89*u
const y=(h:number)=>13+(2.33-h)*86
const pair=(u:number,h:number)=>x(u).toFixed(2)+','+y(h).toFixed(2)
const line=(points:number[][])=>points.map(p=>pair(p[0],p[1])).join(' ')
function diagram(){
  const shell=[...section.slice().reverse(),...section.map(([u,,bottom])=>[u,bottom])]
  return `<svg class="ray-figure" viewBox="0 0 336 148" aria-hidden="true">
    <defs>
      <linearGradient id="ray-hull" x1="0" x2="0" y1="0" y2="1">
        <stop stop-color="#6c8790"/><stop offset=".53" stop-color="#394955"/><stop offset="1" stop-color="#1b252e"/>
      </linearGradient>
      <pattern id="ray-points" width="11" height="11" patternUnits="userSpaceOnUse">
        <circle r=".82" cx="2" cy="2" fill="#819ba9" opacity=".42"/>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#ray-points)"/>
    <polyline points="${line(shell)}" fill="url(#ray-hull)" stroke="#b0c7d1" stroke-width="1"/>
    <polyline points="${line(flagLine)}" fill="none" stroke="#ff905e" stroke-width="4"/>
    <line data-ray="behind" stroke="#dce6ed" stroke-dasharray="3 4" stroke-width="1.4"/>
    <line data-ray="front" stroke="currentColor" stroke-width="1.7"/>
    <circle data-ray="end" r="3.5" fill="currentColor" stroke="#142027" stroke-width="1"/>
    <g data-ray="eye">
      <circle r="12" fill="#1f2b32" stroke="currentColor"/>
      <path fill="none" stroke="#f9fafb" stroke-width="1.3" d="M-8,0Q0,-10 8,0Q0,10 -8,0Z"/>
      <circle r="2.8" fill="#f9fafb"/>
    </g>
  </svg>`
}
function slider(key:keyof Sight,label:string){
  const [min,max]=limits[key]
  return `<label class="ray-slider">
    <span>${label}</span><span aria-hidden="true"><em></em><b></b></span>
    <input name="${key}" aria-label="${label}" type="range" min="${min}" max="${max}" step=".01">
  </label>`
}

export function layout(night:boolean){
  return `<section class="sight">
    <div class="ray-view">
      <canvas class="walk-view" tabindex="-1" aria-label="Live view toward the flag on the upper shell"></canvas>
      <div class="ray-load" role="status">Loading the hangar…</div>
      <div class="ray-bar">
        <a class="glass ray-back" href="${filmLink('stairs',scenes.stairs.pose,night)}">${icon(ArrowLeft,16)} S4 film notes</a>
        <button class="glass round" data-ray="detail" aria-label="Magnify the flag" data-tooltip="Magnify the flag" aria-pressed="false">${icon(ZoomIn,18)}</button>
        <button class="glass round" data-ray="share" aria-label="Copy sightline link" data-tooltip="Copy link">${icon(Link2,18)}</button>
        <button class="glass round" data-act="close" aria-label="Return to the 360° tour">${icon(X,19)}</button>
      </div>
      <div class="ray-base">
        <span>${icon(Move,17)} Drag to change the view</span>
        <a class="glass ray-roam">${icon(Footprints,16)} Walk here</a>
      </div>
      <div class="ray-notice" role="status" hidden></div>
    </div>
    <div class="ray-controls">
      <div class="ray-content">
        <div class="ray-heading">
          <div><p class="mono">Sport Model · 52 ft</p><h2 id="panel-title">The reversed flag</h2></div>
          <button class="round" aria-label="Reset view" data-ray="reset" data-tooltip="Reset view">${icon(RotateCcw,17)}</button>
        </div>
        <div class="ray-section">
          ${diagram()}
          <p role="status">${icon(Eye,16)} <span></span></p>
        </div>
        <div class="ray-options" role="group" aria-label="Camera height presets">
          ${presets.map(([title],i)=>`<button data-height="${i}">${title}</button>`).join('')}
        </div>
        ${slider('height','Camera height')}
        ${slider('gap','Distance from rim')}
        <div class="ray-source">
          <p>Vendittelli tried a 5′10″ view in VR. He puts the sticker at about seven inches wide. We estimated its position and the hull curve. Magnify to check the stripes.</p>
          <div class="ray-interviews">
            <a href="https://www.youtube.com/watch?v=-PMPEGUCirw&t=4774s" target="_blank" rel="noopener noreferrer">Size <span>1:19:34</span> ${icon(ArrowUpRight,14)}</a>
            <a href="${onAir}" target="_blank" rel="noopener noreferrer">VR <span>2:34:01</span> ${icon(ArrowUpRight,14)}</a>
            <a href="https://www.youtube.com/watch?v=fZyKcJQZrDA&t=4289s" target="_blank" rel="noopener noreferrer">Lazar <span>1:11:29</span> ${icon(ArrowUpRight,14)}</a>
          </div>
        </div>
      </div>
    </div>
  </section>`
}

function controls(root:HTMLElement,signal:AbortSignal,hash:string,night:boolean,paint:()=>void){
  let p=readSight(hash)
  let detail=hash===sightLink(p,night,true)
  const magnify=$('[data-ray=detail]',root)
  const lens=(close:boolean)=>{
    detail=close
    magnify.ariaPressed=String(close)
    magnify.dataset.tooltip=close?'Show the full view':'Magnify the flag'
    magnify.innerHTML=icon(close?ZoomOut:ZoomIn,18)
  }
  lens(detail)
  magnify.addEventListener('click',()=>{lens(!detail);paint()},{signal})
  const chosen=$$('[data-height]',root)
  const height=$<HTMLInputElement>('input[name=height]',root)
  const gap=$<HTMLInputElement>('input[name=gap]',root)
  const viewport=$('.ray-view',root)
  const output=$('.ray-section p span',root)
  const graphic=$('.ray-section',root)
  const front=$('[data-ray=front]',root),behind=$('[data-ray=behind]',root)
  const eye=$('[data-ray=eye]',root),point=$('[data-ray=end]',root)
  const link=$<HTMLAnchorElement>('.ray-roam',root)
  const updateSlider=(control:HTMLInputElement,n:number)=>{
    const {min,max}=control
    control.value=String(n)
    control.style.setProperty('--fill',((n-Number(min))/(Number(max)-Number(min))*100)+'%')
    const label=control.parentElement!
    $('em',label).textContent=units(n)
    $('b',label).textContent=n.toFixed(2)+' m'
    control.setAttribute('aria-valuetext',Math.round(n*100)+' cm, about '+units(n))
  }
  const set=(values:Sight)=>{
    p=values
    updateSlider(height,p.height)
    updateSlider(gap,p.gap)
    for(const [i,btn] of chosen.entries())btn.ariaPressed=String(p.height===presets[i][1])
    const ray=trace(p)
    const coords=(el:Element,a:number,b:number,c:number,d:number)=>{
      for(const [k,v] of Object.entries({x1:x(a),y1:y(b),x2:x(c),y2:y(d)}))el.setAttribute(k,v.toFixed(2))
    }
    coords(front,-p.gap,p.height,ray.x,ray.h)
    coords(behind,ray.x,ray.h,ray.centre,ray.target)
    eye.setAttribute('transform',`translate(${pair(-p.gap,p.height)})`)
    point.setAttribute('cx',String(x(ray.x)))
    point.setAttribute('cy',String(y(ray.h)))
    if(graphic.dataset.blocked!==String(ray.blocked)){
      graphic.dataset.blocked=String(ray.blocked)
      output.textContent=ray.blocked?'Rim blocks the center of the flag':'Clear view to the center of the flag'
    }
    link.href=walkFromSight(p,night)
    paint()
  }
  const input=()=>set(adjust(height.valueAsNumber,gap.valueAsNumber))
  height.addEventListener('input',input,{signal})
  gap.addEventListener('input',input,{signal})
  chosen.forEach((btn,i)=>btn.addEventListener('click',()=>set({...p,height:presets[i][1]}),{signal}))
  const reset=()=>{lens(false);set({...baseline})}
  $('[data-ray=reset]',root).addEventListener('click',reset,{signal})
  const share=async()=>{
    const text=await shareView(sightLink(p,night,detail))
    if(signal.aborted)return
    const notice=$('.ray-notice',root)
    notice.textContent=text||'Sightline link copied'
    notice.hidden=false
    clearTimeout(timer)
    timer=window.setTimeout(()=>notice.hidden=true,2900)
  }
  let timer=0
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
  $('[data-ray=share]',root).addEventListener('click',share,{signal})
  root.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
    if(e.key==='0')reset()
    if(e.key.toLowerCase()==='l')void share()
  },{signal})
  // Cursor motion tracks the side view. Right approaches the rim.
  let drag:{id:number,u:number,v:number,start:Sight}|undefined
  viewport.addEventListener('pointerdown',e=>{
    if(drag||e.button!==0||(e.target as Element).closest('button,a'))return
    drag={id:e.pointerId,u:e.clientX,v:e.clientY,start:p}
    viewport.setPointerCapture(drag.id)
  },{signal})
  viewport.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return
    const {start,u,v}=drag
    set(adjust(start.height+(v-e.clientY)*2/viewport.clientHeight,start.gap+(u-e.clientX)*3/viewport.clientWidth))
  },{signal})
  viewport.addEventListener('lostpointercapture',()=>drag=undefined,{signal})
  set(p)
  return (aspect:number)=>sightCamera(p,aspect,detail)
}
/** Use Walk's real bay, shaders and worker. While the camera is moving
 * draw at interactive quality, then let the image resolve once at rest. */
export async function start(root:HTMLDialogElement,signal:AbortSignal,hash:string,night:boolean){
  const view=$('.ray-view',root)
  const shade=$('.ray-load',root)
  const stage=takeStage($<HTMLCanvasElement>('canvas',view),night)
  const {canvas}=stage
  const life=stage.controller.signal
  let world:LiveWorld,zone:District,delivered=false,failed=false
  let frame=0,waiting=false,changed=0,dirty=false,upgrade=0
  function stop(){
    clearTimeout(upgrade)
    cancelAnimationFrame(frame)
    observer.disconnect()
    zone?.pause()
  }
  function fail(error:unknown){
    if(signal.aborted||failed)return
    console.warn('The live sightline is unavailable',error)
    failed=true
    stop()
    releaseStage(stage,false)
    shade.textContent='3D view unavailable. The section still follows your controls.'
    shade.hidden=false
    $('.ray-roam',view).hidden=true
  }
  function wake(){
    if(!signal.aborted&&!failed&&!frame&&world&&zone&&!document.hidden)frame=requestAnimationFrame(draw)
  }
  function paint(){
    dirty=true
    changed=performance.now()
    wake()
  }
  const read=controls(root,signal,hash,night,paint)
  function draw(now:number){
    frame=0
    if(signal.aborted||failed||document.hidden)return
    try{
      const width=view.clientWidth,height=view.clientHeight
      if(!width||!height)return
      const still=delivered&&now-changed>(world.cpu?335:170)
      if(waiting&&world.ready()){
        delivered=true
        shade.hidden=true
        waiting=false
      }
      if(dirty||still&&view.dataset.frame!=='still'){
        if(!world.software&&!world.ready()){wake();return}
        world.resize(width,height,still?1:world.cpu?.32:world.compact?.71:.91,still,!delivered)
        world.draw(zone,read(width/height))
        world.sent()
        dirty=false
        waiting=!delivered
        view.dataset.frame=still?'still':'motion'
      }
      if(waiting||!still)wake()
    }catch(error){fail(error)}
  }
  const observer=new ResizeObserver(paint)
  observer.observe(view)
  function improve(){
    if(!zone||zone.detailed||saveData()||document.hidden||failed||signal.aborted)return
    clearTimeout(upgrade)
    upgrade=window.setTimeout(()=>{
      void zone.upgrade().then(()=>{
        if(signal.aborted||failed)return
        canvas.dataset.detail='full'
        paint()
      },()=>{ /* The lightweight model remains fully interactive. */ })
    },320)
  }
  signal.addEventListener('abort',()=>{
    stop()
    if(!failed)releaseStage(stage,delivered)
  },{once:true})
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      clearTimeout(upgrade)
      zone?.pause()
    }else if(!failed){paint();improve()}
  },{signal})
  stage.lost=()=>fail(new Error('Renderer lost'))
  try{
    world=stage.world??=await prepare(canvas,life,onLoss(stage))
    if(signal.aborted||failed)return
    zone=await world.load('bay',true,night)
    if(signal.aborted||failed)return
    canvas.dataset.detail=zone.detailed?'full':'quick'
    paint()
    improve()
  }catch(error){fail(error)}
}
