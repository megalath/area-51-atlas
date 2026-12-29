import {
  ArrowLeft,ArrowRight, ArrowUpRight, BadgeCheck, ChevronRight, CircleHelp, Crosshair, DoorOpen, Eye, EyeOff,
  Flashlight, Footprints, Hand, Link2, Map, MapPin, Maximize, Moon, Mouse, MousePointer2, Orbit,
  RotateCw, ScanLine, Sun, Volume2, VolumeX, X, type IconNode,
} from 'lucide'
import { $, $$, has, icon, miniature, path, source, saveData, thumbnail, tool } from '../ui'
import { stage } from '../cube'
import { lookout } from './lookout'
import type { Arrival } from './lens'
import type { Sound } from '../sound'
import type { Walker } from './walker'
import { order,places,workStation,type Landmark } from './places'
import { range } from './navigation'
import { Radar } from './radar'

const button=(name:string,label:string,shape:IconNode,extra='')=>
  `<button data-w="${name}" class="round glass ${extra}" aria-label="${label}" data-tooltip="${label}">${icon(shape,19)}</button>`
const touch=()=>matchMedia('(pointer:coarse)').matches
const guide=[
  ['Move around','W A S D'],['Look around','← ↑ ↓ →'],['Walk faster','Shift'],['Use nearby object','E'],
  ['Crouch','C'],['Flashlight','F'],['Hangar lighting','N'],['Sound','V'],['Places','M'],['Copy walking view','L'],['Hide controls','H'],['Mouse capture','P'],['Return to tour','Esc'],
]

export function layout(sound:Sound){
  return `<section class="roam" aria-labelledby="panel-title">
    <canvas tabindex="0" class="walk-view" aria-label="First-person view. Walk with W A S D and turn with the arrow keys."></canvas>
    <div class="walk-shade"></div>
    <div class="walk-top">
      <div class="walk-back">
        <button data-act="close" class="round glass" aria-label="Exit walk" data-tooltip="Exit walk">${icon(ArrowLeft,20)}</button>
        <div><p class="mono">${icon(Footprints,14)}Free walk</p><h2 id="panel-title">S-4</h2></div>
      </div>
      <div class="walk-actions">
        ${button('lighting','Evening · N',Moon)}
        ${button('light','Flashlight · F',Flashlight)}
        ${tool('audio',sound.enabled?'Mute sound':'Enable sound',sound.enabled?Volume2:VolumeX)}
        ${button('capture','Capture mouse · P',Crosshair)}
        ${button('controls','Walking controls',CircleHelp)}
        ${tool('full','Full screen',Maximize)}
      </div>
    </div>
    <div class="roam-heading" aria-hidden="true">
      <div></div><b></b><i></i>
    </div>
    <span aria-hidden="true" class="cross-dot"></span>
    <button class="walk-overview glass" data-w="destinations" aria-label="Open walking map">
      <canvas class="mini-map"></canvas><span>${icon(MapPin,14)} Places</span>
    </button>
    <div class="stick" aria-label="Joystick" role="group">
      ${[0,90,180,270].map(a=>`<i style="--angle:${a}deg">${icon(ChevronRight,17)}</i>`).join('')}
      <span></span>
    </div>
    <div class="walk-next">
      <div class="vicinity"></div>
      <nav class="walk-switch glass" aria-label="Walking tools">
        <button data-w="destinations">${icon(Map,17)} Places</button>
        <button data-w="panorama">${icon(Orbit,18)} <span>360° view</span></button>
        <button data-w="share" aria-label="Copy walking view link" data-tooltip="Copy walking view link · L">${icon(Link2,17)}</button>
        <button data-w="quiet" aria-label="Hide controls" data-tooltip="Hide controls · H">${icon(EyeOff,17)}</button>
      </nav>
    </div>
    <button class="walk-reminder" data-w="controls" aria-label="Show movement controls">
      <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move</span>
      <span>${icon(Mouse,16)} Drag to look · Click to walk</span>
    </button>
    <span class="walk-tip">Drag to look · Tap to walk</span>
    ${button('quiet','Show controls',Eye,'bring-back')}
    <div class="walk-toast glass" role="status"></div>
    <div class="walk-veil" aria-hidden="true"></div>
    <div class="walk-pending" role="status"><span></span><b></b></div>
    <div class="local-sheet" hidden></div>
  </section>`
}

function controls(){
  return `<p class="walk-copy">Drag to look around. ${touch()?'Move with the thumbstick or tap the floor.':'Use the keys or click the floor to walk there.'} You’ll crouch automatically in low passages.</p>
    <div class="walk-list">
      <div>${icon(Footprints)} Follow the rolling stairs at the rim to board the Sport Model.</div>
      <div>${icon(DoorOpen)} Approach a door marked LAB to enter the corridor. A prompt appears when you’re close.</div>
      <div>${icon(touch()?Hand:MousePointer2)} ${touch()?'Pinch to zoom in.':'Scroll to zoom in. Press P to look with the mouse without dragging.'}</div>
    </div>
    <p class="walk-copy">The U-2 and A-12 flew at Groom Lake. Their surroundings here are illustrative. The shuttle and S-4 rooms interpret Bob Lazar’s unverified account.</p>
    ${touch()?'':`<div class="walk-keys">${guide.map(([label,keys])=>`<div><span>${label}</span><b>${keys.split(' ').map(k=>`<kbd>${k}</kbd>`).join('')}</b></div>`).join('')}</div>`}
    <button class="walk-return" data-w="resume">Resume walk ${icon(ArrowRight,17)}</button>`
}

function info(){
  return `<p class="walk-copy">Lazar described red lines between bays and said his view of the neighboring discs was fleeting. He recalled a fluted shape and a thin disc resting on edge, with a hole near the rim.</p>
    <p class="walk-copy">The artist’s interpretation continues beyond this point. The profiles, damage, dimensions and rooms are conjectural. You can explore both bays.</p>
    <button class="walk-return" data-w="resume">Continue ${icon(ArrowRight,17)}</button>`
}

export function closest(walker:Walker):Landmark{
  if(walker.level==='work')return workStation(walker.point)
  let found:Landmark='hangar'
  let d=Infinity
  for(const id of order){
    const item=places[id]
    if(walker.level!==item.level)continue
    const distance=range(item.find,walker.point)
    if(distance<d){found=id;d=distance}
  }
  return found
}

function placesList(walker:Walker){
  const near=closest(walker)
  const sections:Partial<Record<Landmark,string>>={
    angel:'Groom Lake · Flight tests',groom:'Flight line & shuttle',entry:'Papoose & hangar 01',
    fluted:'Other bays · interpretation',bays:'Before the test · interpretation',corridor:'Corridor & workrooms',stairs:'Boarding',cabin:'Inside the Sport Model',
  }
  return `<p class="walk-copy">Pick a starting point, then explore on foot.</p>
    <div class="walk-listing">${order.map(id=>{
      const {title,station}=places[id]
      const group=sections[id]
      const special=id==='fluted'||id==='thin'
      return `${group?`<h4 class="mono">${group}</h4>`:''}
        <button data-w="goto-${id}" ${id===near?'aria-current="location"':''}>
          ${special?`<span class="disc-mark ${id}">${icon(Orbit,24)}</span>`:thumbnail(id==='lines'?'annex':station,true)}
          <span>${title}</span>${id===near?icon(MapPin,16):icon(ArrowUpRight,16)}
        </button>`
    }).join('')}</div>`
}

function reader(){
  return `<p class="walk-copy">Lazar said a slot dispensed his badge after the scan. This exhibit uses a drawing of a hand. It collects no biometric data.</p>
  <button class="scan-plate" data-w="scan" aria-label="Run simulated hand scan">
    <svg viewBox="0 0 272 217" class="scan-hand" fill="none" stroke-linejoin="round" stroke-width="2">
      <path d="M94 213C93 179 64 154 54 136L32 105C24 89 40 82 53 96L82 124C84 124 85 120 85 114L70 43C69 26 87 23 92 39L106 96L106 19C107 4 126 4 128 19L132 90L143 17C146 3 165 8 164 23L158 95L178 40C184 24 204 31 198 49L182 115C175 148 172 162 161 179L157 213" fill="currentColor" fill-opacity=".15" stroke="currentColor"/>
      ${[[75,126],[99,77],[134,67],[167,87],[191,112]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="currentColor" stroke="#091218"/>`).join('')}
    </svg>
    <span></span><b class="mono">${icon(ScanLine,19)} Simulate scan</b>
  </button>
  <div class="scan-result" hidden>
    <div class="reader-mouth" aria-hidden="true"></div>
    <button class="turn-badge" data-w="flip-badge" aria-pressed="false" aria-label="Turn over exhibit badge">
      <span class="badge-paper" aria-hidden="true">
        <span class="pass-front">
          <span class="pass-lines"></span><em>ATLAS</em>
          <strong>VISITOR</strong><small>Exhibit</small>
          <b><i>★</i> S-4</b>
        </span>
        <span class="pass-reverse"><em>Area 51 Atlas</em><small>Exhibit</small></span>
      </span>
      <span class="badge-turn">${icon(RotateCw,15)} <span>View reverse</span></span>
    </button>
    <p>${icon(BadgeCheck,19)} Check-in complete</p>
    <button class="walk-return" data-w="follow-medical">Walk to the infirmary ${icon(ArrowRight,17)}</button>
    <button class="walk-return" data-w="follow-lab">Walk to the lab ${icon(ArrowRight,17)}</button>
  </div>`
}

export class Overlay{
  el:HTMLElement
  pad:HTMLElement
  sheet:HTMLElement
  private radar:Radar
  private toastTimer=0
  private stillTimer=0
  preview?:{camera:ReturnType<typeof lookout>,cube:ReturnType<typeof stage>}
  turn(dx=0,dy=0,scale=1){
    if(!this.preview)return
    const {camera,cube}=this.preview
    camera.aim(dx,dy,scale)
    cube.aim(camera.frame(this.root.clientWidth,this.root.clientHeight))
  }
  private last=''
  private mode=''
  private status=''
  private title=''
  private heading:HTMLElement
  private bearing=NaN
  private sheetSource?:HTMLElement
  constructor(private root:HTMLDialogElement,private signal:AbortSignal,private night=false){
    this.el=$('.roam',root)
    this.pad=$('.stick',root)
    this.sheet=$('.local-sheet',root)
    this.radar=new Radar($('.mini-map',root))
    this.lighting(night)
    this.heading=$('.roam-heading div',root)
    this.heading.innerHTML=Array.from({length:181},(_,i)=>{
      const a=(i+36)%72
      return `<i ${a%3?'':'class="major"'}>${a%9?'':`<span>${['N','NE','E','SE','S','SW','W','NW'][a/9]}</span>`}</i>`
    }).join('')
    signal.addEventListener('abort',()=>{
      clearTimeout(this.toastTimer)
      clearTimeout(this.stillTimer)
    },{once:true})
    if(!('requestPointerLock' in HTMLCanvasElement.prototype))$('[data-w=capture]',root).hidden=true
  }
  get paused(){return !this.sheet.hidden}
  lighting(night:boolean,pending=false){
    this.night=night
    const toggle=$('[data-w=lighting]',this.el)
    const label=pending?'Cancel lighting change':night?'Switch to daylight':'Switch to evening'
    toggle.ariaLabel=label
    toggle.dataset.tooltip=label+' · N'
    toggle.ariaBusy=String(pending)
    toggle.innerHTML=icon(pending?RotateCw:night?Sun:Moon,19)
  }
  get quiet(){return this.el.classList.contains('muted-hud')}
  hide(){
    const night=this.el.classList.toggle('muted-hud')
    if(!night) $('.walk-view',this.el).focus({preventScroll:true})
  }
  say(message:string,ms=3000){
    const toast=$('.walk-toast',this.el)
    toast.textContent=message
    toast.classList.add('shown')
    clearTimeout(this.toastTimer)
    this.toastTimer=window.setTimeout(()=>toast.classList.remove('shown'),ms)
  }
  loading(stop?:Landmark,arrival:Arrival={}){
    const cover=$('.walk-veil',this.el)
    this.el.classList.toggle('waiting',!!stop)
    this.el.setAttribute('aria-busy',String(!!stop))
    const note=$('.walk-pending b',this.el)
    clearTimeout(this.stillTimer)
    this.preview=undefined
    this.el.classList.remove('can-turn')
    if(!stop){
      note.textContent=''
      this.stillTimer=window.setTimeout(()=>cover.replaceChildren(),320)
      return
    }
    const {station,title,yaw,pitch}=places[stop]
    const file=source(station,this.night)
    const mini=miniature(file)
    const light=saveData()
    note.textContent='Preparing '+title
    cover.replaceChildren()
    if(!mini&&(light||!has(file,'atlas')))return
    const w=this.root.clientWidth,h=this.root.clientHeight
    const camera=lookout(station,{yaw,pitch,zoom:1},arrival,w,h)
    const arch=arrival.arch&&station==='cabin'&&!light
    const cube=stage(camera.frame(w,h),mini?.src||path(file,'index.webp'),arch?path('arch','f.webp'):undefined)
    cover.replaceChildren(cube.element)
    this.preview={camera,cube}
    this.el.classList.add('can-turn')
    note.textContent=title+' · Drag to look around'
  }
  update(walker:Walker,force=false,zone=walker.context){
    const name=walker.place
    if(this.title!==name){
      this.title=name
      $('#panel-title',this.root).textContent=name
    }
    if(this.quiet)return
    const heading=((walker.yaw%360)+360)%360
    if(Math.abs(heading-this.bearing)>.08||!Number.isFinite(this.bearing)||force){
      this.bearing=heading
      this.heading.style.transform='translate3d('+(-((heading/5+36)*12+6))+'px,0,0)'
      const screen=this.heading.nextElementSibling!
      const angle=String(Math.round(heading)%360).padStart(3,'0')+'°'
      if(screen.textContent!==angle)screen.textContent=angle
    }
    const cue=walker.autopilot?[{label:walker.crossing?'Skip transition':'Stop walking',do:'stop'}]:walker.actions
    const signature=cue.map(item=>item.label).join('-')
    if(force||this.last!==signature){
      this.last=signature
      $('.vicinity',this.el).innerHTML=cue.map(({label},i)=>`<button class="glass" data-w="action-${i}">
        ${i?'':`<kbd>E</kbd><i>${icon(ArrowUpRight,16,2.6)}</i>`}<span>${label}</span></button>`).join('')
    }
    const lighting=$('[data-w=lighting]',this.el)
    const hide=walker.level!=='gallery'&&(walker.level!=='bay'||zone==='deck')
    if(lighting.hidden!==hide)lighting.hidden=hide
    const lamp=$('[data-w=light]',this.el)
    if(lamp.ariaPressed!==String(walker.torch))lamp.ariaPressed=String(walker.torch)
    const coords=[walker.point.x.toFixed(2),walker.point.y.toFixed(2),heading.toFixed(1),walker.level,walker.trail.length,walker.zoom].join()
    if(force||this.status!==coords){
      this.status=coords
      this.radar.update(walker)
    }
  }
  popup(key:string,walker:Walker,custom?:{header:string,body:string}){
    const header=custom?custom.header:key==='destinations'?'Walking locations':key==='controls'?'How to walk':key==='boundary'?'Across the red lines':'Hand reader'
    this.mode=key
    this.sheetSource=(document.activeElement as HTMLElement)
    const body=custom?custom.body:key==='destinations'?placesList(walker):key==='controls'?controls():key==='boundary'?info():reader()
    this.sheet.innerHTML=`<div class="walk-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div class="drawer-header"><h3 id="drawer-title">${header}</h3>${button('resume','Back to walk',X)}</div>
      <div class="drawer-body">${body}</div>
    </div>`
    this.sheet.hidden=false
    for(const item of $$(':scope > *',this.el))item.inert=item!==this.sheet
    $('[data-w=resume]',this.sheet).focus({preventScroll:true})
    if(key==='destinations')$('[aria-current]',this.sheet)?.scrollIntoView({block:'nearest'})
  }
  flipBadge(){
    const card=$<HTMLButtonElement>('.turn-badge',this.sheet)
    const turned=card.ariaPressed!=='true'
    card.ariaPressed=String(turned)
    $('.badge-turn span',card).textContent=turned?'View front':'View reverse'
  }
  scan(){
    const plate=$<HTMLButtonElement>('.scan-plate',this.sheet)
    if(!plate||plate.disabled)return
    plate.disabled=true
    plate.classList.add('scanning')
    $('b',plate).textContent='Measuring'
    window.setTimeout(()=>{
      if(this.signal.aborted||!plate.isConnected||this.mode!=='reader')return
      plate.hidden=true
      $('.walk-copy',this.sheet).hidden=true
      $('.scan-result',this.sheet).hidden=false
      $('[data-w=follow-medical]',this.sheet).focus({preventScroll:true})
    },matchMedia('(prefers-reduced-motion:reduce)').matches?100:1520)
  }
  close(){
    if(this.sheet.hidden)return
    this.mode=''
    this.sheet.hidden=true
    this.sheet.replaceChildren()
    for(const item of $$(':scope > *',this.el))item.inert=false
    const focus=this.sheetSource
    if(focus?.isConnected&&this.el.contains(focus))focus.focus({preventScroll:true})
    else $('.walk-view',this.el).focus({preventScroll:true})
  }
  failed(){
    this.loading()
    this.el.classList.add('failed')
    this.el.innerHTML=`<div class="walk-fail glass"><h2 id="panel-title">Walking view unavailable</h2>
      <p>The 3D set could not load. You can retry or visit every stop in the panoramic tour.</p>
      <button class="walk-return" data-act="close">Return to the tour ${icon(ArrowRight,17)}</button>
      <button class="walk-retry" data-act="walk">Try again</button></div>`
    $('button',this.el).focus()
  }
}
