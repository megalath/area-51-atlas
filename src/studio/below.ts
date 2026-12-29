import {BookOpen,Footprints,Pause,RotateCcw} from 'lucide'
import {clamp} from '../space'
import { $, $$, icon, reduced } from '../ui'
import type {Sound} from '../sound'
import {shareControl} from './share'
import {approach,belowLink,elevation,readBelow,rim,sightline,type Sightline} from './sightline'
import './below.css'

const ui=`<div class="contrast"></div>
  <div class="under-controls">
    <div class="under-distance">
      <div class="mono">To center</div>
      <strong>47.6 ft</strong>
      <span class="under-phase">On the apron</span>
    </div>
    <div class="under-trip">
      <p class="under-caption"></p>
      <div class="under-transport glass">
        <button class="round" data-b="move" aria-label="Walk to center">${icon(Footprints,18)}</button>
        <div class="under-track track">
          <input type="range" min="0" max="${approach}" step="0.01" value="0" aria-label="Walk from apron to center">
          <div class="under-stops"><button data-stop="${approach}">Apron</button>
          <button data-stop="${rim}" style="left:${100*(1-rim/approach)}%">Rim</button>
          <button data-stop="0">Center</button></div>
        </div>
      </div>
    </div>
    <div class="under-options">
      <button class="under-source glass" data-act="flight-notes" aria-label="Flight notes">${icon(BookOpen,16)}</button>
      <div class="mono">Visibility</div>
      <div class="switcher glass" role="group" aria-label="Compare the view">
        <button data-hull="account" aria-pressed="true">2026 account</button>
        <button data-hull="solid" aria-pressed="false">Show hull</button>
      </div>
    </div>
  </div>`

/** A side elevation preserves the same path and controls in a browser that
 * cannot create a WebGL context. The sightline always ends at the rim height. */
async function diagram(el:HTMLElement){
  const {default:curves}=await import('../profile.json')
  const hull=[...curves.top.slice().reverse().map(([x,y])=>[-x,y]),...curves.top,
    ...curves.belly.slice().reverse(),...curves.belly.map(([x,y])=>[-x,y])]
  el.classList.add('below-diagram','loaded')
  el.insertAdjacentHTML('beforeend',`<div class="under-plan"><svg viewBox="-10 -17 27 20" aria-label="Side elevation of the disc and observer">
    <g stroke="#afc7d3" fill="none" stroke-width=".046">
      <path d="M-10 0H17" />
      <path d="M0 -16V0 M${rim} -9V0" opacity=".56" stroke-dasharray=".19 .24"/>
      <path id="under-shell" transform="translate(0 -${elevation})" d="M${hull.map(([x,y])=>x+' '+(-y)).join('L')}Z" fill="#5a788a"/>
      <path id="look-ray" stroke="#ff905e" stroke-width=".075" stroke-dasharray=".2 .13"/>
      <g id="observer" stroke="#ff905e" stroke-width=".12" stroke-linecap="round">
        <circle cy="-1.63" r=".15" fill="#ff905e"/>
        <path d="M0 -1.3V-.7L-.28 0M0 -.7L.29 0M-.25 -.68L0 -1.25L.29 -.68"/>
      </g>
      <circle cx="0" r=".13" fill="#afc7d3"/>
    </g></svg><span class="mono">Side view · WebGL unavailable</span></div>`)
  const observer=$('#observer',el),path=$('#look-ray',el),shell=$('#under-shell',el)
  return (s:Sightline)=>{
    observer.setAttribute('transform','translate('+s.distance+' 0)')
    path.setAttribute('d','M'+s.distance+' -1.65L0 -'+(elevation+1.872))
    shell.style.opacity=String(s.visibility)
  }
}

export async function below(el:HTMLElement,sound:Sound,signal:AbortSignal,link?:string){
  const home=sound.track
  void sound.mix('playa')
  el.insertAdjacentHTML('beforeend',ui)
  const state=readBelow(link||'')
  const distance=$('.under-distance strong',el)
  const phase=$('.under-phase',el)
  const caption=$('.under-caption',el)
  const move=$('[data-b=move]',el)
  const range=$<HTMLInputElement>('.under-track input',el)
  const switches=$$('[data-hull]',el)
  const stage=$('.stage',el)
  const gpu=new AbortController()
  let render:((s:Sightline)=>void)|undefined
  let animation=0,prev=0,speed=0
  let dirty=true
  let drag:{pointer:number,start:number,y:number}|undefined

  function paint(){
    if(!render||!el.clientWidth||!el.clientHeight||signal.aborted)return
    const s=sightline(el.clientWidth,el.clientHeight,state)
    const feet=(s.distance/.3048).toFixed(1)+' ft'
    const label=s.distance>rim?'On the apron':s.distance>.46?'Under the disc':'At the center'
    const message=state.solid?'The reference view keeps the hull visible.':
      s.distance>rim?'Lazar said he walked under the hovering disc.':
      s.distance>.46?'He recalled the disc disappearing from sight directly overhead.':
      'He said he could see only sky. Try “Show hull” to compare.'
    if(distance.textContent!==feet)distance.textContent=feet
    if(phase.textContent!==label)phase.textContent=label
    if(caption.textContent!==message)caption.textContent=message
    el.dataset.sight=state.solid?'solid':s.visibility===0?'sky':'account'
    range.value=String(s.advance)
    range.style.setProperty('--complete',100*s.advance/approach+'%')
    range.setAttribute('aria-valuetext',feet+' to center. '+label)
    for(const button of switches)button.ariaPressed=String(state.solid===(button.dataset.hull==='solid'))
    render(s)
  }
  function refresh(){
    dirty=true
    if(!animation&&!signal.aborted&&!document.hidden)animation=requestAnimationFrame(tick)
  }
  function button(){
    const back=state.distance<.001
    move.ariaLabel=speed?'Pause':back?'Walk back to apron':'Walk to center'
    move.title=move.ariaLabel
    move.innerHTML=icon(speed?Pause:back?RotateCcw:Footprints,19)
  }
  function play(value:number){
    speed=value
    prev=0
    button()
    refresh()
  }
  function toggle(){
    play(speed?0:state.distance<.001?2:-2)
  }
  function place(d:number){
    state.distance=clamp(d,0,approach)
    play(0)
  }
  function tick(now:number){
    animation=0
    if(document.hidden||signal.aborted)return
    if(speed&&prev){
      state.distance=clamp(state.distance+speed*Math.min(.25,(now-prev)*.001),0,approach)
      if(state.distance===0||state.distance===approach){speed=0;button()}
    }
    prev=now
    if(dirty||speed)paint()
    dirty=false
    if(speed)refresh()
  }
  const resize=new ResizeObserver(refresh)
  resize.observe(el)
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(animation)
    gpu.abort()
    resize.disconnect()
    void sound.mix(home)
  },{once:true})
  let backup:Promise<void>|undefined
  function fallback(){
    if(signal.aborted)return
    backup??=diagram(el).then(draw=>{
      if(signal.aborted)return
      gpu.abort()
      render=draw
      refresh()
    })
    return backup
  }
  try{
    const {overhead}=await import('./below3d')
    if(signal.aborted)return
    const draw=await overhead(el,gpu.signal,fallback)
    if(!gpu.signal.aborted)render=draw
  }catch{await fallback()}
  if(signal.aborted)return
  if(backup)await backup
  if(signal.aborted||!render)return
  paint()
  shareControl(el,signal,()=>belowLink(state))
  move.addEventListener('click',toggle,{signal})
  for(const button of $$('[data-stop]',el))button.addEventListener('click',()=>place(Number(button.dataset.stop)),{signal})
  for(const button of switches)button.addEventListener('click',()=>{
    state.solid=button.dataset.hull==='solid'
    refresh()
  },{signal})
  range.addEventListener('input',()=>place(approach-range.valueAsNumber),{signal})
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    stage.setPointerCapture(e.pointerId)
    drag={pointer:e.pointerId,y:e.clientY,start:state.distance}
  },{signal})
  stage.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.pointer||Math.abs(e.clientY-drag.y)<3)return
    place(drag.start+(e.clientY-drag.y)*approach/(el.clientHeight*.52))
  },{signal})
  stage.addEventListener('lostpointercapture',()=>{drag=undefined},{signal})
  stage.addEventListener('wheel',e=>{
    e.preventDefault()
    place(state.distance+clamp(e.deltaY*(e.deltaMode===1?14:1)*.009,-2,2))
  },{signal,passive:false})
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented||document.querySelector('dialog.overlay[open]'))return
    const key=e.key.toLowerCase()
    if(key===' '&&!(e.target instanceof HTMLButtonElement)){
      e.preventDefault()
      if(!e.repeat)toggle()
    }else if(['w','s','arrowleft','arrowdown','arrowright','arrowup','home','end'].includes(key)){
      e.preventDefault()
      if(key==='home'||key==='end')place(key==='home'?approach:0)
      else place(state.distance+(['w','arrowright','arrowup'].includes(key)?-1:1)*(e.shiftKey?1:.25))
    }
  },{signal})
  document.addEventListener('visibilitychange',()=>{
    prev=0
    if(!document.hidden)refresh()
  },{signal})
  for(const b of $$('[data-act=flight-notes]',el))b.addEventListener('click',()=>play(0),{signal})
  play(link||reduced()?0:-2)
}
