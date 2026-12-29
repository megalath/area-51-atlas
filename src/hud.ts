import {
  Map, BookOpen, Box, Footprints, Mouse, Hand, ChevronLeft, ChevronRight, VolumeX,
  CircleHelp, Maximize, MapPin, Info, ArrowUpRight, Plus, Minus, Eye,
  Volume2, Minimize, Headphones, Ruler, Link2, Moon, Sun, type IconNode,
} from 'lucide'
import { sweep } from './systems'
import { filmAt } from './filmRoute'
import { $, $$, icon, thumbnail, tool, source } from './ui'
import { type Pin, type Stop, order, sites, isStop, bearing, numberOf, two } from './route'
import { positions, type Box as Bounds } from './markers'
import { type View, direction, delta } from './space'

function compass(){
  const marks=Array.from({length:36},(_,i)=>{
    return `<path d="M43 5v${i%3===0?5:2.3}" transform="rotate(${10*i},43,43)" stroke-opacity="${i%3===0?.8:.54}"/>`
  })
  return `<button id="compass" class="glass" data-act="reset" aria-label="Reset view" data-tooltip="Reset view">
    <svg viewBox="0 0 86 86" width="86" height="86" aria-hidden="true">
      <g stroke="currentColor" stroke-width=".95">${marks.join('')}</g>
      <g text-anchor="middle" fill="currentColor" font-size="9" font-weight="600">
        <text x="43" y="19">N</text><text x="69.5" y="46">E</text>
        <text x="43" y="73">S</text><text x="16.5" y="46">W</text>
      </g>
      <g id="needle">
        <path d="M43 19 49.5 43H36.5Z" fill="var(--accent)"/>
        <path d="M43 67 49.5 43H36.5Z" fill="#fafbf8"/>
        <path d="M43 19 49.5 43 43 67Z" fill="#000" opacity=".22"/>
        <circle cx="43" cy="43" r="2.9" fill="#242421" stroke="white" stroke-width="1.1"/>
      </g>
    </svg>
  </button>`
}
function tab(name:string,text:string,shape:IconNode) {
  return `<button data-act="${name}" aria-haspopup="dialog" aria-label="${text}">${icon(shape,18)}<span>${text}</span></button>`
}
function arrows(id:Stop,night:boolean){
  const i=order.indexOf(id)
  const item=(n:number)=>order[(i+n+order.length)%order.length]
  const jump=(forward:boolean)=>{
    const dest=item(forward?1:-1)
    return `<button data-act="${dest}" aria-label="${forward?'Next':'Previous'} location" data-tooltip="${sites[dest].title}" class="turn">${icon(forward?ChevronRight:ChevronLeft,21,2.25)}</button>`
  }
  return jump(false)+[-2,-1,0,1,2].map(n=>{
    const target=item(n)
    return `<button data-act="${target}" class="shot" data-offset="${n}" aria-label="${sites[target].title}" data-tooltip="${sites[target].title}"${n===0?' aria-current="location"':''}>${thumbnail(target,false,night)}</button>`
  }).join('')+jump(true)
}

function marker(pin:Pin,active:boolean){
  const {to,mode}=pin
  const text=to==='arch'&&active?'Close arch':pin.text||(isStop(to)?sites[to].title:'')
  const el=document.createElement('button')
  el.type='button'
  el.hidden=true
  el.className='marker '+mode
  el.dataset.act=to
  el.ariaLabel=text
  if(mode==='step'){
    el.innerHTML=`<svg viewBox="0 0 82 42" fill="none" aria-hidden="true">
      <ellipse cx="41" cy="23" rx="37.5" ry="15.4" fill="#111618" fill-opacity=".24" stroke="white" stroke-opacity=".91" stroke-width="1.8"/>
      <path d="m18.5 27 22.5-14 22.5 14-7.6 2.1L41 20.8 26.1 29Z" fill="white"/>
    </svg>`
    el.dataset.tooltip=text
  }else if(mode==='tag'){
    el.innerHTML=`<span class="target">${icon(Plus,14,2.6)}</span>
      <svg class="trace" width="58" height="56" viewBox="0 0 58 56" fill="none"><path d="M57 55 27 1H0" stroke="white" stroke-opacity=".82" stroke-width="1.25"/></svg>
      <span class="name glass">${text}</span>`
  }else if(mode==='note'){
    el.innerHTML=`<span class="target">${icon(Plus,14,2.8)}</span>`
    el.dataset.tooltip=text
  }else{
    el.innerHTML=`<span class="action glass"><i>${icon(ArrowUpRight,18,2.4)}</i>${text}</span>`
  }
  return el
}

export class HUD {
  private bar=document.createElement('span')
  private markers=$('#markers')
  private points:{el:HTMLButtonElement,pin:Pin,dir:ReturnType<typeof direction>}[]=[]
  private needle:SVGGElement
  private last?:Stop
  private night=false
  private safe:Bounds[]=[]
  private sizes:number[]=[]
  private bounds=''
  private measure(v:View){
    const key=[v.width,v.height,this.last,this.markers.dataset.arch].join()
    if(key===this.bounds)return
    this.bounds=key
    this.safe=$$('header,#location,#tools,#film').map(el=>{
      const {x,y,width:w,height:h}=el.getBoundingClientRect()
      return {x,y,w,h}
    })
    // Measure only after the place, font or breakpoint changes. No forced layout on a pan.
    for(const {el} of this.points){
      el.hidden=false
      el.classList.remove('compact')
    }
    this.sizes=this.points.map(({el})=>el.querySelector<HTMLElement>('.name,.action')?.offsetWidth||0)
  }
  constructor(){
    void document.fonts.ready.then(()=>{this.bounds=''})
    this.bar.className='sweep'
    this.bar.setAttribute('aria-hidden','true')
    $('#outgoing').before(this.bar)
    this.bar.hidden=true
    $('#sections').innerHTML=tab('map','Locations',Map)+tab('walk','Walk',Footprints)+tab('model','Sport Model',Box)+tab('research','Research',BookOpen)
    const guide=`<button class="round glass guide-start" data-act="guide" data-tooltip="Play guided tour · 2:52" aria-label="Play guided tour">${icon(Headphones,18)}<span>Guided tour</span></button>`
    $('.utilities').innerHTML=guide+tool('audio','Enable sound',VolumeX)+tool('help','Help & controls',CircleHelp)+tool('full','Full screen',Maximize)
    $('#tools').innerHTML=`<div class="zooms inspector-tools glass">${tool('measure','Measure distance',Ruler,'',18)}${tool('copy','Copy view link',Link2,'',18)}</div>`+compass()+`<div class="zooms glass">${tool('in','Zoom in',Plus,'',20)}${tool('out','Zoom out',Minus,'',20)}</div>`
    const touch=matchMedia('(pointer:coarse)').matches
    $('.hint').innerHTML=icon(touch?Hand:Mouse,16,1.65)+(touch?'Swipe to look around':'Drag to look around')
    $('#focusbar').innerHTML=tool('hide','Show controls',Eye)
    this.needle=document.getElementById('needle')! as unknown as SVGGElement
    document.addEventListener('fullscreenchange',()=>this.fullscreen())
  }
  set(id:Stop,arch=false,night=false,film=false){
    const tour=$('#tour')
    tour.dataset.lighting=source(id,night)!==id?'night':'day'
    tour.dataset.place=id
    document.body.classList.add('ready')
    if(film){
      // The film has its own controls. Leave the ordinary carousel out
      // of this update so it cannot compete for five invisible photos.
      this.last=undefined
      if(arch)this.markers.dataset.arch='true'
      else delete this.markers.dataset.arch
      return
    }
    const {title,region,pins}=sites[id]
    document.title='Area 51 Atlas — '+title
    if(id!==this.last||night!==this.night||arch!==(this.markers.dataset.arch==='true')){
      const film=filmAt(id,night,arch)
      const available=id!==source(id,true)
      const shift=available?`<button class="light-switch glass" data-act="lighting" aria-label="Night lighting" aria-pressed="${night}" data-tooltip="${night?'Switch to daylight':'See the bay after dark'}">${icon(night?Sun:Moon,15)}<b>${night?'Daylight':'After dark'}</b></button>`:''
      const focus=document.activeElement?.getAttribute('data-act')==='lighting'
      $('#location').innerHTML=`<div class="count-line"><div class="place-count mono"><i></i>Location ${numberOf(id)} <span>/ ${two(order.length)}</span></div>${shift}</div>
        <div class="place-title"><h1>${title}</h1><button data-act="notes" aria-label="About this location" data-tooltip="Location notes">${icon(Info,20)}</button></div>
        <div class="region">${icon(MapPin,16)}<span>${region}</span>${film?`<a class="scene-start" href="${film}" aria-label="S4 film notes"><span>S4<span> film</span> notes</span>${icon(ArrowUpRight,13)}</a>`:''}</div>`
      if(focus)$('#location .light-switch')?.focus({preventScroll:true})
      $('#film').innerHTML=arrows(id,night)
      this.night=night
      this.last=id
      this.bounds=''
    }
    this.points=pins.map(pin=>({el:marker(pin,arch),pin,dir:direction(pin.yaw,pin.pitch)}))
    this.markers.replaceChildren(...this.points.map(v=>v.el))
    if(arch)this.markers.dataset.arch='true'
    else delete this.markers.dataset.arch
  }
  update(v:View){
    if(this.markers.dataset.arch==='true')sweep(v,this.bar)
    else this.bar.hidden=true
    if(!this.last)return
    const angle=delta(bearing(this.last)+v.yaw)
    this.needle.setAttribute('transform',`rotate(${angle},43,43)`)
    this.measure(v)
    const layout=positions(this.last,this.points,v,this.safe,i=>this.sizes[i])
    for(const [i,{el}] of this.points.entries()){
      const spot=layout[i]
      el.hidden=!spot
      if(!spot)continue
      el.classList.toggle('flip',spot.flip)
      el.classList.toggle('compact',spot.compact)
      el.style.transform='translate3d('+spot.x.toFixed(1)+'px,'+spot.y.toFixed(1)+'px,0) translate(-50%,-50%)'
    }
    const plus=$<HTMLButtonElement>('[data-act="in"]'),minus=$<HTMLButtonElement>('[data-act="out"]')
    plus.disabled=v.zoom>=3.698
    minus.disabled=v.zoom<=.732
  }
  fullscreen(){
    const on=!!document.fullscreenElement||document.body.classList.contains('wide')
    for(const el of $$('[data-act="full"]')){
      el.innerHTML=icon(on?Minimize:Maximize,19)
      el.ariaLabel=el.dataset.tooltip=on?'Exit full screen':'Full screen'
    }
  }
  audio(on:boolean){
    $$<HTMLButtonElement>('[data-act="audio"]').forEach(el=>{
      el.innerHTML=icon(on?Volume2:VolumeX,19)
      el.ariaPressed=String(on)
      el.ariaLabel=el.dataset.tooltip=on?'Mute sound':'Enable sound'
    })
  }
  clean(){
    document.body.classList.toggle('quiet')
    const hidden=document.body.classList.contains('quiet')
    for(const el of $$('header, #markers, #tools, #location, #strip'))el.inert=hidden
    if(hidden)$('#viewport').focus({preventScroll:true})
  }
  focus(){return document.body.classList.contains('quiet')}
  used(){document.body.classList.add('used')}
}
