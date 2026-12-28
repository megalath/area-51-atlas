import { Pause, Play, RotateCcw } from 'lucide'
import { $, $$, available, icon, load, path, reduced } from '../ui'
import { duration, flight, lens, align, angles, type Account, type Angle, type DrawFlight } from './flightPath'
import type { Sound } from '../sound'
import { flightLink, type FlightView } from './links'
import { shareControl } from './share'
import curves from '../profile.json' with {type:'json'}

function diagram(el:HTMLElement):DrawFlight{
  el.classList.add('diagram')
  const hull=[...curves.top.slice().reverse().map(([x,y])=>[-x,y]),...curves.top,
    ...curves.belly.slice().reverse(),...curves.belly.map(([x,y])=>[-x,y])]
  el.insertAdjacentHTML('beforeend',`<div class="sketch-shadow"></div><div class="sketch-craft">
    <svg viewBox="-8 -5.4 16 5.4" aria-hidden="true">
      <defs><linearGradient id="aluminum" x1=".45" x2=".45" y1="0" y2="1">
        <stop stop-color="#abb9c3"/><stop offset=".2" stop-color="#495969"/>
        <stop offset=".31" stop-color="#c9d6db"/><stop offset=".58" stop-color="#637d92"/>
        <stop offset=".61" stop-color="#bec6ca"/><stop offset=".63" stop-color="#272c33"/><stop offset="1" stop-color="#765c44"/>
      </linearGradient></defs>
      <path d="M${hull.map(([x,y])=>x+' '+(-y)).join('L')}Z" fill="url(#aluminum)"/>
      <path d="M-2.7 -4L2.7 -4M0 -4.8V-5.26" stroke="#161a1b" stroke-width=".057"/>
      <path d="M-1.72 -4.57h.48l-.1 .41H-1.95zM.24 -4.57H1l.04 .41H.24Z" fill="#0f141a"/>
    </svg>
  </div>`)
  const shadow=$('.sketch-shadow',el),shape=$('.sketch-craft',el)
  return (frame,v)=>{
    const {height,hiss}=frame
    const {w,horizon,eye}=v
    const {x,roll,scale:k}=align(frame,v)
    shape.style.transformOrigin='center'
    shape.style.rotate=-roll+'rad'
    shape.style.width=16*k+'px'
    shadow.style.width=14*k+'px'
    shadow.style.height=.96*k+'px'
    shadow.style.opacity=(.81-.048*height).toFixed(3)
    shape.style.left=shadow.style.left=w/2+x*k+'px'
    shape.style.top=horizon-(5.4+height-eye)*k+'px'
    shadow.style.top=horizon+(eye-.51)*k+'px'
    shape.style.filter='drop-shadow(0 3px 8px rgba(82,166,255,'+hiss.toFixed(3)+'))'
  }
}

export async function test(el:HTMLElement,sound:Sound,signal:AbortSignal,onError:()=>void,saved?:FlightView){
  const home=sound.track
  void sound.mix('playa')
  const timeline=$<HTMLInputElement>('.transport input',el)
  const clock=$('#position',el)
  const play=$('[data-key="play"]',el)
  const yearBtns=$$('[data-year]',el)
  const phase=$('#phase',el)
  const readout=$('#elevation',el)
  const angle=$('[data-angle]',el)
  const cutoff=$('#cutoff',el)
  const backdrop=$('.flight-bg',el)
  const positions=(Object.keys(angles) as Angle[]).filter(k=>k==='test'||available(k,'f'))
  const nextView=()=>positions[(positions.indexOf(view)+1)%positions.length]
  angle.hidden=positions.length<2
  let present:DrawFlight|undefined
  let view:Angle='test',year:Account=saved?.year??'2019'
  let t=saved?.time??0,prev=0,request=0,lastLoad=0,aspect=1
  const automatic=!saved&&!reduced()
  let speed=automatic
  let gpu:AbortController|undefined
  function setAngle(name:Angle){
    const stamp=++lastLoad
    return load(path(name,'f.webp'),'high').catch(()=>load(path(name,'small.webp'),'high')).then(bg=>{
      if(signal.aborted||lastLoad!==stamp)return
      view=name
      angle.dataset.angle=view
      $('span',angle).textContent=angles[name]
      angle.ariaLabel=angles[name]+'. Change view to '+angles[nextView()]
      angle.title=angle.ariaLabel
      aspect=bg.naturalWidth/bg.naturalHeight
      backdrop.style.overflow=''
      backdrop.replaceChildren(bg)
      update()
    })
  }
  function update(){
    if(signal.aborted||!present)return
    const v=lens(el.clientWidth,el.clientHeight,view)
    const {focus,horizon}=v
    backdrop.style.height=focus*2+'px'
    backdrop.style.width=focus*2*aspect+'px'
    backdrop.style.top=horizon-focus+'px'
    const frame=flight(t,year)
    present(frame,v)
    phase.textContent=frame.phase
    readout.textContent=frame.feet.toFixed(1)+' ft'
    sound.hiss(speed?frame.hiss:0)
    timeline.value=String(t)
    timeline.style.setProperty('--complete',100*t/duration+'%')
    timeline.setAttribute('aria-valuetext',Math.floor(t)+' seconds, '+frame.phase+', '+frame.feet.toFixed(1)+' feet')
    clock.textContent='0:'+String(Math.floor(t)).padStart(2,'0')
    el.classList.toggle('charged',frame.hiss>.04)
    el.classList.add('loaded')
  }
  function tick(now:number){
    if(signal.aborted||!speed||document.hidden)return
    if(prev)t=Math.min(duration,t+Math.min(1,Math.max(0,(now-prev)*.001)))
    prev=now
    update()
    if(t<duration)request=requestAnimationFrame(tick)
    else setPlaying(false)
  }
  function setPlaying(on:boolean){
    cancelAnimationFrame(request)
    if(t===duration&&on)t=0
    speed=on
    play.innerHTML=icon(speed?Pause:t===duration?RotateCcw:Play,18,2.3)
    play.ariaLabel=speed?'Pause':t===duration?'Replay':'Play'
    prev=0
    if(on)request=requestAnimationFrame(tick)
    else sound.hiss(0)
  }
  function seek(to:number){
    t=Math.min(duration,Math.max(0,to))
    setPlaying(false)
    update()
  }
  const chosen=saved?.angle??'test'
  const ready=setAngle(positions.includes(chosen)?chosen:'test')
  const observer=new ResizeObserver(()=>update())
  observer.observe(el)
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(request)
    observer.disconnect()
    gpu?.abort()
    sound.hiss(0)
    void sound.mix(home)
  },{once:true})
  function fallback(){
    if(signal.aborted||el.classList.contains('diagram'))return
    gpu?.abort()
    present=diagram(el)
    update()
  }
  const graphics=async()=>{
    try{
      const {pilot}=await import('./flight3d')
      if(signal.aborted)return
      gpu=new AbortController()
      const view=await pilot(el,gpu.signal,fallback)
      if(!gpu.signal.aborted)present=view
    }catch{fallback()}
  }
  try{await Promise.all([ready,graphics()])}
  catch{onError();return}
  if(signal.aborted||!present)return
  function selectAccount(value:Account){
    year=value
    for(const b of yearBtns)b.ariaPressed=String(b.dataset.year===year)
    cutoff.textContent=year==='1989'?'20–30 ft':'5–10 ft or less'
    update()
  }
  selectAccount(year)
  setPlaying(automatic)
  shareControl(el,signal,()=>flightLink({angle:view,year,time:t}))
  play.addEventListener('click',()=>setPlaying(!speed),{signal})
  timeline.addEventListener('input',()=>seek(timeline.valueAsNumber),{signal})
  $('[data-key="reset"]',el).addEventListener('click',()=>seek(0),{signal})
  for(const cue of $$('[data-time]',el))cue.addEventListener('click',()=>seek(Number(cue.dataset.time)),{signal})
  for(const btn of yearBtns)btn.addEventListener('click',()=>selectAccount(btn.dataset.year as Account),{signal})
  angle.addEventListener('click',()=>{
    if(angle.ariaBusy==='true')return
    angle.setAttribute('aria-busy','true')
    const target=nextView()
    void setAngle(target).catch(()=>{
      positions.splice(positions.indexOf(target),1)
      angle.hidden=positions.length<2
    }).finally(()=>angle.removeAttribute('aria-busy'))
  },{signal})
  $('.stage',el).addEventListener('click',()=>setPlaying(!speed),{signal})
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return
    if(e.code==='Space'&&!(e.target instanceof HTMLButtonElement)){
      e.preventDefault()
      if(!e.repeat)setPlaying(!speed)
    }else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      seek(t+(e.key==='ArrowLeft'?-.5:.5))
    }
  },{signal})
  document.addEventListener('visibilitychange',()=>{
    if(!speed)return
    if(!document.hidden)setPlaying(true)
    else{cancelAnimationFrame(request);sound.hiss(0)}
  },{signal})
}
