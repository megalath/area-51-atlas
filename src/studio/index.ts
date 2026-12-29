import {
  ArrowUpRight, Box, Cuboid, Layers3, Orbit, PlaneTakeoff, Split,
  Ruler, X, Plus, Minus, RotateCcw, Tags, BookOpen, Move3d, Hand,
  Focus, Footprints, Volume2, VolumeX, ChevronRight, Info, Play, SkipBack, Video, Link2,
} from 'lucide'
import { $, $$, icon, tool } from '../ui'
import type { Sound } from '../sound'
import { baseline, widths, diameter, length } from '../diameters'
import { fallback } from './plate'
import { modes, readModel, modelLink, readFlight, type Mode, type Orbit as CameraOrbit, type ModelView, type Cylinder } from './links'
import { shareControl } from './share'
import { accounts } from './flightPath'
import './studio.css'

export {modes,type Mode}
export type Inspection = {
  set:(mode:Mode,saved?:ModelView)=>void, spin:(x:number,y:number)=>void,
  orbit?:()=>CameraOrbit,
  blocks?:(removed:boolean,instant?:boolean)=>void,
  focusBlocks?:(show:boolean)=>void,
  emitter?:(state?:Cylinder)=>void,
  zoom:(scale:number)=>void, reset:()=>void, measure:(on:boolean,index:number)=>void,
}
const glyphs=[Cuboid,Split,Layers3]
const topics=[
  {label:'Seamless hull',title:'An unbroken surface',action:'rim',next:'Go to the rim',
    body:'Lazar recalled dull aluminum, no visible fasteners and a surface cool to the touch. The alloy, polish and exact curve seen here are choices for this reconstruction.'},
  {label:'Crown panels',title:'Six black patches',action:'gallery',next:'Look down from the gallery',
    body:'Lazar compared these areas to windows, though he said he could see no view through them. Their number, shape and spacing here follow our interpretation of his drawings.'},
  {label:'Entry',title:'A missing hatch',action:'hatch',next:'Look inside',
    body:'The reported opening wraps over the widest part of the rim. The cover had already been removed when Lazar says he saw it. The connecting passage is inferred.'},
  {label:'Reactor',title:'A dome on a plate',action:'reactor',next:'Inspect the assembly',
    body:'This 18-inch square base follows a correction Lazar made in December 1989. A later illustrated account gives 24 inches. His claim that this device generated gravity is unsubstantiated.'},
  {label:'Emitters',title:'Three suspended cylinders',action:'lower',next:'Look below the floor',
    body:'Lazar described dark, hollow cylinders under the three low blocks. He estimated each at two feet across by four feet long. The tilt and number of exterior plates are our interpretation.'},
  {label:'Main deck',title:'A room with rounded edges',action:'cabin',next:'Step onto the deck',
    body:'Three small seats, three low blocks and a central post occupy the middle level. Lazar recalled a pewter finish and a curved wall that could become transparent.'},
  {label:'Upper level',title:'Contents unknown',action:'craft-guide',next:'Read the craft specification',
    body:'Lazar said he never entered this compartment. The model shows only the envelope above the cabin ceiling. There is no reliable account of what might be inside.'},
  {label:'Seats',title:'Small, low-backed seats',action:'seat',next:'Try the view from a seat',
    body:'All three face the same arch. From two seats you can see past the tube. From the third it blocks the view. Try them in Walk. Lazar later questioned whether the forms were seats at all.'},
  {label:'1997 inspection',title:'One block removed?',action:'craft-guide',next:'Read the craft specification',
    body:'Lazar recalled one missing amplifier and three emitters below. Vendittelli describes a jagged cut. We chose the block and imagined the edge. Compare both states up close.'},
  {label:'Emitter section',title:'What was inside?',action:'lower',next:'See all three',
    body:'In 1997 Lazar recalled dark plates outside. In 2026 he described copper-colored plates inside a hollow shell. The director says he first drew a solid cylinder. The plate layout here is our own.'},
] as const

const brand=(flight:boolean,soundOn:boolean,below=false)=>`<div class="studio-heading">
  <div class="title-block"><div class="mono">${below?'2026 account':flight?'Illustrated account':'3D reconstruction'}</div>
  <h2 id="panel-title">${below?'From Below':flight?'Test Flight':'Sport Model'}</h2></div>
  <nav class="switcher glass" aria-label="Sport Model views">
    <button data-act="model" aria-label="3D model" ${flight?'':'aria-current="page"'}>${icon(Box,17)}<span>3D model</span></button>
    <button data-act="flight" aria-label="Test flight" ${flight&&!below?'aria-current="page"':''}>${icon(PlaneTakeoff,18)}<span>Test flight</span></button>
    ${flight?`<button data-act="below" aria-label="Walk below" ${below?'aria-current="page"':''}>${icon(Footprints,17)}<span>Walk below</span></button>`:''}
  </nav>
  <div class="studio-actions">${flight?`<button class="pill plain story" data-act="flight-notes">${icon(BookOpen,16)} Flight notes</button>
    <button data-act="audio" aria-pressed="${soundOn}" aria-label="${soundOn?'Mute sound':'Enable sound'}" class="round glass">${icon(soundOn?Volume2:VolumeX,18)}</button>`:`<button class="pill plain" data-act="board">Enter craft ${icon(ArrowUpRight,17)}</button>`}
    <button disabled type="button" class="studio-share round glass" aria-label="Copy ${flight?'flight':'model'} view link" data-tooltip="Copy view link · L">${icon(Link2,19)}</button>
    ${tool('close','Return to tour',X,'dismiss',21)}</div>
  <span class="studio-copied" role="status"></span>
</div>`

function study(){
  const touch=matchMedia('(pointer:coarse)').matches
  return `<div class="model-guides" aria-label="Model details" role="group">
    ${topics.slice(0,8).map(({label},i)=>`<button data-detail="${i}" aria-label="${label}" class="part" hidden><i></i><span>${label}</span></button>`).join('')}
    <svg class="dimensions" aria-hidden="true" hidden></svg>
    <span class="dim width" hidden></span><span class="dim height" hidden></span>
  </div>
  <aside class="model-info glass" hidden></aside>
  <nav class="compares glass" aria-label="Compare reported diameters at a fixed height" hidden>
    ${widths.map(({source,short},i)=>`<button data-width="${i}" aria-pressed="${i===baseline}"><b>${diameter(i,false)}</b><span>${source}</span><small aria-hidden="true">${short}</small></button>`).join('')}
  </nav>
  <div class="model-tools">
    <button data-view="labels" aria-label="Show labels" data-tooltip="Labels" aria-pressed="true" class="round glass">${icon(Tags,18)}</button>
    <button data-view="ruler" aria-label="Show measurements" data-tooltip="Measurements" aria-pressed="false" class="round glass">${icon(Ruler,18)}</button>
    <button data-view="reset" aria-label="Reset model view" data-tooltip="Reset view" class="round glass">${icon(RotateCcw,18)}</button>
  </div>
  <div class="block-options glass" role="group" aria-label="Compare the 1997 inspection">
    <button data-blocks="3" aria-pressed="true">Three blocks</button>
    <button data-blocks="2" aria-pressed="false">One removed</button>
    <button data-view="block-toggle" aria-label="Inspect block up close" aria-pressed="false" data-tooltip="Inspect block up close">${icon(Focus,16)}</button>
    <button data-detail="8" aria-label="About the 1997 inspection" aria-expanded="false" data-tooltip="1997 account">${icon(Info,16)}</button>
  </div>
  <div class="emitter-options block-options glass" role="group" aria-label="Compare emitter sections">
    <button data-cylinder="shell">Shell</button>
    <button data-cylinder="solid">First draft</button>
    <button data-cylinder="bore">Hollow</button>
    <button data-view="whole" aria-label="Show whole model" data-tooltip="Show whole model">${icon(Focus,16)}</button>
    <button data-detail="9" aria-label="About the emitter section" aria-expanded="false" data-tooltip="Sources">${icon(Info,16)}</button>
  </div>
  <div class="study-bottom">
    <div class="readouts">
      <button data-view="units" aria-label="Switch between feet and metres" data-tooltip="Change units">
        <span class="measure"><small class="mono">Diameter</small><b id="diameter">52 ft</b></span>
        <span class="measure"><small class="mono">Crown height</small><b id="height">16 ft</b></span>
      </button>
      <button class="quiet-link" data-act="craft-guide">${icon(BookOpen,15)} <span>Dimensions &amp; sources</span>${icon(ChevronRight,14)}</button>
    </div>
    <div class="model-rail">
      <p class="orbit-hint">${icon(touch?Hand:Orbit,16)} ${touch?'Swipe to rotate · Pinch to zoom':'Drag to orbit · Scroll to zoom'}</p>
      <nav class="switcher glass" aria-label="Model layers">
        ${modes.map((m,i)=>`<button data-mode="${m}" aria-pressed="${i===0}">${icon(glyphs[i],17)}${m}</button>`).join('')}
      </nav>
    </div>
    <div class="model-controls">
      <button class="mobile-board" data-act="board">Enter craft ${icon(ArrowUpRight,16)}</button>
      <div class="glass zooms">
        <button data-view="in" aria-label="Zoom in" class="round">${icon(Plus)}</button>
        <button data-view="out" aria-label="Zoom out" class="round">${icon(Minus)}</button>
      </div>
    </div>
  </div>`
}

function explain(root:HTMLElement,v:string|undefined) {
  const detail=$('.model-info',root)
  detail.hidden=v===undefined
  for(const p of $$('[data-detail]',root))p.ariaExpanded=String(v===p.dataset.detail)
  if(!v)return
  const {title,action,body,next}=topics[+v]
  detail.innerHTML=`<button class="round" aria-label="Dismiss annotation" data-view="dismiss">${icon(X,18)}</button>
    <div class="mono">${v==='8'?'1997 interview · 2:12:17':v==='9'?'1997 interview · 1:46:11':'Reconstruction note'}</div>
    <h3>${title}</h3><p>${body}</p>
    ${v==='4'?'<div class="block-study"><button class="quiet-link" data-view="bore">Inspect a cylinder '+icon(Move3d,16)+'</button><button class="quiet-link" data-act="lower">See below '+icon(ArrowUpRight,16)+'</button></div>':
      v==='9'?'<div class="block-study"><a class="quiet-link" href="#research/sources/B97">1997 '+icon(BookOpen,15)+'</a><a class="quiet-link" href="#research/sources/J26">2026 '+icon(BookOpen,15)+'</a><a class="quiet-link" href="#research/sources/LV26">Director '+icon(BookOpen,15)+'</a></div>':
      v==='8'?'<div class="block-study"><button class="quiet-link" data-view="focus-blocks">Inspect block '+icon(Move3d,16)+'</button><a class="quiet-link" href="#research/sources/B97">Lazar '+icon(BookOpen,15)+'</a><a class="quiet-link" href="#research/sources/LV26">Director '+icon(BookOpen,15)+'</a></div>':
      '<button class="quiet-link" data-act="'+action+'">'+next+icon(ArrowUpRight,16)+'</button>'}`
}

function controls(el:HTMLElement,viewer:Inspection,signal:AbortSignal,opening:Mode,compare:boolean,saved?:ModelView){
  const labels=$('[data-view="labels"]',el)
  const ruler=$('[data-view="ruler"]',el)
  let active:Mode='Exterior'
  let removed=false
  let cylinder:Cylinder|undefined
  function section(next?:Cylinder){
    cylinder=next
    if(next)el.dataset.emitter=next
    else delete el.dataset.emitter
    $('#panel-title',el).textContent=next?'Emitter':'Sport Model'
    for(const b of $$('[data-cylinder]',el))b.ariaPressed=String(next===b.dataset.cylinder)
    const height=$('#height',el)
    height.previousElementSibling!.textContent=next?'Length':'Crown height'
  }
  function compareBlocks(value:boolean,instant=false){
    removed=value
    for(const btn of $$('[data-blocks]',el))btn.ariaPressed=String(value===(btn.dataset.blocks==='2'))
    viewer.blocks?.(value,instant)
  }
  let selection=baseline
  const comparison=$('.compares',el)
  const options=$$('[data-width]',comparison)
  function readout(){
    const measuring=ruler.ariaPressed==='true'
    const metric=el.classList.contains('metric')
    if(!measuring)selection=baseline
    comparison.hidden=!measuring
    el.classList.toggle('measuring',measuring)
    for(const [i,opt] of options.entries()){
      opt.ariaPressed=String(i===selection)
      opt.ariaLabel=widths[i].source+', '+diameter(i,metric)
      $('b',opt).textContent=diameter(i,metric)
    }
    $('#diameter',el).textContent=cylinder?length(2,metric):diameter(selection,metric)
    $('#height',el).textContent=length(cylinder?4:16,metric)
    viewer.measure(measuring,selection)
  }
  function toggle(mode:'labels'|'ruler',force?:boolean){
    const show=force??(mode==='labels'?labels:ruler).ariaPressed!=='true'
    if(mode==='labels'||show)labels.ariaPressed=String(mode==='labels'&&show)
    if(mode==='ruler'||show)ruler.ariaPressed=String(mode==='ruler'&&show)
    el.classList.toggle('unmarked',labels.ariaPressed!=='true')
    if(ruler.ariaPressed==='true'){
      active='Exterior'
      if(cylinder)section()
      compareBlocks(false,true)
      for(const m of $$('[data-mode]',el))m.ariaPressed=String(m.dataset.mode===active)
    }
    readout()
  }
  function view(action:string){
    explain(el,undefined)
    if(action==='units'){
      el.classList.toggle('metric')
      readout()
    }else if(action==='bore'||action==='solid'||action==='shell'||action==='whole'){
      section(action==='whole'?undefined:action)
      viewer.emitter?.(cylinder)
      readout()
    }else if(action==='in')viewer.zoom(1.22)
    else if(action==='out')viewer.zoom(1/1.22)
    else if(action==='reset')viewer.reset()
    else if(action==='focus-blocks'||action==='block-toggle')viewer.focusBlocks?.(action==='focus-blocks'||!el.hasAttribute('data-block'))
    else if(action==='ruler'||action==='labels')toggle(action)
    else if(modes.includes(action as Mode)){
      active=action as Mode
      if(cylinder){section();readout()}
      if(active==='Exterior')compareBlocks(false,true)
      for(const m of $$('[data-mode]',el))m.ariaPressed=String(m.dataset.mode===active)
      if(ruler.ariaPressed==='true')toggle('labels',true)
      viewer.set(action as Mode)
    }
  }
  if(saved){
    active=saved.mode
    selection=saved.measure??baseline
    el.classList.toggle('metric',saved.metric)
    labels.ariaPressed=String(saved.labels)
    el.classList.toggle('unmarked',!saved.labels)
    ruler.ariaPressed=String(saved.measure!==undefined)
    for(const m of $$('[data-mode]',el))m.ariaPressed=String(m.dataset.mode===active)
    if(saved.cylinder)section(saved.cylinder)
    viewer.set(active,saved)
    compareBlocks(!!saved.removed,true)
    readout()
    if(saved.note!==undefined&&topics[saved.note])explain(el,String(saved.note))
  }else if(compare)toggle('ruler',true)
  else if(opening!=='Exterior')view(opening)
  shareControl(el,signal,()=>{
    const point=el.querySelector<HTMLElement>('[data-detail][aria-expanded=true]')?.dataset.detail
    return modelLink({
      mode:active,metric:el.classList.contains('metric'),labels:labels.ariaPressed==='true',
      measure:ruler.ariaPressed==='true'?selection:undefined,orbit:viewer.orbit?.(),
      block:el.hasAttribute('data-block')||undefined,cylinder,
      note:point===undefined?undefined:Number(point),removed:removed||undefined,
    })
  })
  el.addEventListener('click',e=>{
    const btn=(e.target as Element).closest<HTMLElement>('button')
    if(!btn)return
    const {mode,detail,view:action,width,blocks}=btn.dataset
    if(btn.dataset.cylinder)view(btn.dataset.cylinder)
    if(blocks)compareBlocks(blocks==='2')
    if(width!==undefined){
      selection=Number(width)
      readout()
    }
    if(detail)explain(el,btn.ariaExpanded==='true'?undefined:detail)
    if(mode||action)view(mode||action!)
  },{signal})
  $('.stage',el).addEventListener('pointerdown',()=>{
    explain(el,undefined)
    el.classList.add('orbiting')
  },{signal})
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    const pan:Record<string, [number,number]>={ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]}
    if(e.key in pan){
      e.preventDefault()
      viewer.spin(...pan[e.key])
      el.classList.add('orbiting')
    }else if(e.key==='+'||e.key==='=')view('in')
    else if(e.key==='-')view('out')
    else if(e.key==='0')view('reset')
    else if('123'.includes(e.key)&&e.key.length===1)view(modes[+e.key-1])
    else if(e.key==='Escape'&&!$('.model-info',el).hidden){
      e.preventDefault(); view('dismiss')
    }
  },{signal})
}

export function layout(flight:boolean,sound:Sound,below=false){
  return `<section class="studio ${flight?'simulation':'inspection'}${below?' under':''}" aria-labelledby="panel-title">
    <canvas class="stage" tabindex="0" aria-label="${below?'View from the apron. Use W and S to walk underneath or step back.':flight?'Illustrated test flight':'Sport Model. Drag or use arrows to orbit. One, two or three changes layers.'}"></canvas>
    ${flight?'':'<div class="edge-contrast" aria-hidden="true"></div>'}
    <div class="load3d mono" role="status">${icon(Move3d,22)}Loading ${flight?'scene':'model'}</div>
    ${brand(flight,sound.enabled,below)}
    ${below?'':flight?player():study()}
  </section>`
}
function player(){
  return `<div class="flight-bg"></div><div class="contrast"></div>
  <section class="gauges" aria-label="Illustrative height above the apron">
    <div class="mono">Simulated height</div><strong id="elevation">0 ft</strong>
    <div class="phase"><i></i><span id="phase">At rest</span></div>
  </section>
  <section class="flight-settings">
    <div class="panel-rail">
      <div class="mono">Hiss cutoff</div>
      <nav class="switcher glass" aria-label="Compare the accounts">
        ${Object.keys(accounts).map(year=>`<button data-year="${year}" aria-pressed="${year==='2019'}">${year}</button>`).join('')}
      </nav>
      <div id="cutoff" aria-live="polite">${accounts[2019]}</div>
    </div>
    <button class="angle glass" data-angle="test" aria-label="Switch viewpoint">${icon(Video,16)}<span>Lake bed</span></button>
    <button class="small-notes glass" data-act="flight-notes" aria-label="Flight notes">${icon(BookOpen,17)}</button>
  </section>
  <div class="transport glass" role="group" aria-label="Flight playback">
    <button class="round" data-key="reset" aria-label="Back to start">${icon(SkipBack,17)}</button>
    <button class="round" data-key="play" aria-label="Play">${icon(Play,18)}</button>
    <output class="mono" id="position">0:00</output>
    <div class="track">
      <input type="range" min="0" step=".01" max="23" value="0" aria-label="Time in flight">
      <div id="cues">
        <button data-time="1.96" style="left:8%">Lift</button>
        <button data-time="7.38" style="left:32%">Hover</button>
        <button data-time="12.59" style="left:56%">Traverse</button>
        <button data-time="20" style="left:87%">Land</button>
      </div>
    </div>
    <span class="mono">0:23</span>
  </div>`
}

export async function start(el:HTMLElement,flight:boolean,sound:Sound,signal:AbortSignal,opening:Mode='Exterior',compare=false,link?:string){
  const root=$('.studio',el)
  const saved=link&&!flight?readModel(link):undefined
  let session:AbortController
  let alternate=false
  function init(){
    session?.abort()
    session=new AbortController()
    signal.addEventListener('abort',()=>session.abort(),{once:true})
    return session.signal
  }
  function backup(){
    if(signal.aborted||alternate)return
    alternate=true
    const alive=init()
    if(!flight)controls(root,fallback(root),alive,opening,compare,saved)
    else {
      root.classList.add('static')
      root.insertAdjacentHTML('beforeend','<div class="flight-error glass" role="alert">This scene could not load. <button data-act="flight">Try again</button></div>')
    }
  }
  try{
    const alive=init()
    if(root.classList.contains('under')){
      const {below}=await import('./below')
      if(!alive.aborted)await below(root,sound,alive,link)
    }else if(flight){
      const {test}=await import('./testFlight')
      if(!alive.aborted)await test(root,sound,alive,backup,link?readFlight(link):undefined)
    }else{
      const {inspect}=await import('./inspect')
      if(alive.aborted)return
      const viewer=await inspect(root,alive,backup)
      if(viewer&&!alive.aborted)controls(root,viewer,alive,opening,compare,saved)
    }
  }catch(error){
    if(signal.aborted)return
    console.warn('3D view switching to its illustrated version.',error)
    backup()
  }
}
