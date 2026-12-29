import { $, $$, icon, tool, reduced } from './ui'
import { asset } from './assets'
import lean from '../tools/studio/lean.json' with {type:'json'}
import { checkInPath,isSight } from './links'
import { X, EyeOff, Link2, Ruler, Compass, Keyboard, Headphones, CircleHelp, ImageOff, Volume2, Move, ChevronRight, ArrowUpRight } from 'lucide'
import type { Sound } from './sound'
import type { Tour } from './tour'
import {isStop,type Stop} from './route'
import type { Arrival,Inspection } from './walk/lens'
import { preloadStudio, preloadWalk } from './preload'
import './panels.css'

const keycaps=(keys:string)=>keys.split(' ').map(k=>`<kbd>${k}</kbd>`).join('')
const rows=[
  ['Look around','← ↑ ↓ →'],['Step forward or back','W S'],['Zoom','+ −'],['Reset view','0'],
  ['Locations','M'],['Free walk','G'],['Sport Model','C'],['Research','R'],['Location notes','I'],
  ['Ambient sound','V'],['Full screen','F'],['Hide controls','H'],['Copy view link','L'],
  ['Guided tour','T'],['Measure distance','Shift M'],['Tour help','?'],['Close panel','Esc'],
]
function help(){
  const system=matchMedia('(prefers-reduced-motion: reduce)').matches
  return `<section class="notebook help-book">
    <div class="cover-line">
      <span class="strap mono">${icon(CircleHelp,15)} Visitor guide</span>
      ${tool('close','Return to tour',X,'dismiss')}
    </div>
    <div class="read-scroller">
      <div class="book-pad">
        <h2 id="panel-title">Tour controls</h2>
        <p>Drag or swipe for a full 360° view. Use the white arrows to move. Select a plus sign to inspect a detail, or an orange arrow to try an interaction. Choose After dark by the location number to change the lighting in and around the hangar.</p>
        <ul class="help-list">
          <li>${icon(Move)} <span>Select Walk to explore any location on foot. Use the keyboard or tap the floor to move. Choose Places to visit another era.</span></li>
          <li>${icon(Move)} <span>Pinch or scroll to zoom. Double-click to look closer at a point.</span></li>
          <li>${icon(Ruler)} <span>Measure a straight line between two points in the reconstruction. Select surfaces or aim with the arrows and press Space. Backspace removes a point.</span></li>
          <li>${icon(Compass)} <span>Tap the compass to reset. North follows each modeled scene. The maps are illustrated layouts.</span></li>
          <li>${icon(Headphones)} <span>Guided tour follows nine stops in just under three minutes. Select the title to jump to a chapter. Drag to look around as you listen.</span></li>
          <li>${icon(Volume2)} <span>Enable sound to hear the lake bed, hangar and craft. All the sounds are original effects.</span></li>
          <li>${icon(EyeOff)} <span>For a clear view, hide the controls. Tap the panorama to bring them back.</span></li>
        </ul>
        <div class="guide-actions"><button data-act="hide">${icon(EyeOff,16)} Hide controls</button>
          <button data-act="measure">${icon(Ruler,17)} Measure distance</button>
          <button data-act="copy">${icon(Link2,17)}<span>Copy view link</span></button></div>
        <div role="status" class="link-status"></div>
        <label class="motion-setting">${icon(ImageOff,18)} <span>Reduce motion${system?'<small>Set by your device</small>':''}</span>
          <input type="checkbox" name="motion" role="switch" ${reduced()?'checked':''} ${system?'disabled':''}>
        </label>
        <details class="key-map" ${matchMedia('(pointer: fine)').matches?'open':''}>
          <summary>${icon(Keyboard,18)} Keyboard shortcuts ${icon(ChevronRight,16)}</summary>
          ${rows.map(([name,keys])=>`<div>${name}<span>${keycaps(keys)}</span></div>`).join('')}
        </details>
        <a class="credits-link" target="_blank" rel="noopener noreferrer" href="${asset('./credits.html')}">Credits &amp; licenses ${icon(ArrowUpRight,15)}</a>
      </div>
    </div>
  </section>`
}

export function restorePreferences(){
  try{ if(localStorage.getItem('atlas-reduced')==='true')document.documentElement.dataset.motion='reduce' }catch{}
}

export class Panels{
  el=$<HTMLDialogElement>('#panel')
  private controller?:AbortController
  private displayed?:AbortController
  private child?:HTMLDialogElement
  inspection?:Inspection
  get open(){return this.el.open}
  // A different panel may still be importing when the native dialog sends
  // the previous panel's queued close event.
  get pending(){return !!this.controller&&!this.controller.signal.aborted&&this.controller!==this.displayed}
  constructor(public tour:Tour, public sound:Sound,private go:(id:Stop,inspect?:Inspection)=>void){
    this.el.addEventListener('click',e=>{if(e.target===this.el)this.close()})
    this.el.addEventListener('close',()=>{
      if(this.open)return
      // Native dialog close events are queued. A new view can already be
      // importing after Escape. Retire only the view that was on screen.
      this.displayed?.abort()
      this.displayed=undefined
      this.el.replaceChildren()
      if(this.tour.ready)this.tour.request()
    })
  }
  dismiss(){if(this.child?.open)this.child.close();else this.close()}
  close(){
    this.controller?.abort()
    this.child?.close()
    if(this.open)this.el.close()
  }
  private secondary(){
    const layer=this.child=document.createElement('dialog')
    layer.className='overlay'
    document.body.append(layer)
    const controller=new AbortController()
    layer.addEventListener('keydown',e=>e.stopPropagation())
    layer.addEventListener('click',e=>{if(e.target===layer)layer.close()})
    layer.addEventListener('close',()=>{
      controller.abort()
      layer.remove()
      if(this.child===layer)delete this.child
    },{once:true})
    this.controller?.signal.addEventListener('abort',()=>layer.close(),{once:true})
    const player=$('[data-key=play]',this.el)
    if(player?.ariaLabel==='Pause')player.click()
    return {root:layer,signal:controller.signal}
  }
  private primary(){
    if(this.child?.open)this.child.close()
    this.controller?.abort()
    const {signal}=this.controller=new AbortController()
    return {root:this.el,signal}
  }
  async show(key:string,link?:string,fromFilm=false){
    const nested=this.open&&['flight-notes','craft-guide','facility-guide','more'].includes(key)
    const {root,signal}=nested?this.secondary():this.primary()
    if(!nested)this.tour.suspendDetails()
    const open=()=>{
      if(!nested)this.displayed=this.controller
      root.className=(nested?'overlay ':'')+(key==='compare'?'model':key)
      root.setAttribute('aria-labelledby',nested?'sub-title':'panel-title')
      if(fromFilm){
        const close=root.querySelector<HTMLElement>('[data-act=close]')
        if(close)close.ariaLabel=close.dataset.tooltip='Return to S4 film notes'
      }
      if(!root.open)root.showModal()
      else root.querySelector<HTMLElement>('button, canvas')?.focus({preventScroll:true})
    }
    try{
      if(key==='walk'){
        const night=link?link.endsWith(',night'):this.tour.night
        // A film note can open an exhibit at a different station,
        // including a badge or sightline from the time index.
        const destination=link?.match(/^#walk\/([^@/]+)/)?.[1]
        const id=destination&&isStop(destination)?destination:this.tour.id
        preloadWalk(id,signal,night)
        if(link&&isSight(link)){
          const {layout,start}=await import('./walk/sight')
          if(signal.aborted)return
          root.innerHTML=layout(night)
          if(fromFilm){
            // Keep the exact slide and camera. Let modified clicks open
            // the same destinations as ordinary deep links in a new tab.
            $('.ray-back',root).addEventListener('click',e=>{
              if(e.shiftKey||e.metaKey||e.altKey||e.ctrlKey||e.button!==0)return
              e.preventDefault()
              this.close()
            },{signal})
            const roam=$<HTMLAnchorElement>('.ray-roam',root)
            roam.addEventListener('click',e=>{
              if(e.shiftKey||e.metaKey||e.altKey||e.ctrlKey||e.button!==0)return
              e.preventDefault()
              void this.show('walk',roam.hash,true)
            },{signal})
          }
          open()
          await start(root,signal,link,night)
          return
        }
        const module=import('./walk')
        const {layout,start}=await module
        if(signal.aborted)return
        root.innerHTML=layout(this.sound)
        open()
        const {pose}=this.tour
        const home=this.tour.home()
        const arrival:Arrival=link===checkInPath?{checkIn:true}:{point:link?.split('@')[1]?.replace(/,night$/,''),night}
        if(!link&&this.tour.ready){
          // Keep authored starting angles at the stairs and the workbenches
          // until the visitor turns, zooms, or explicitly switches cameras.
          if(this.tour.study==='lean')arrival.point=[...lean.pos.slice(0,2),lean.bearing,lean.pitch,1,0,0].join(',')
          else if(this.inspection?.id===id)arrival.point=this.inspection.point
          if(arrival.point||Math.abs(pose.yaw-home.yaw)+Math.abs(pose.pitch-home.pitch)+Math.abs(pose.zoom-home.zoom)>.0001)
            arrival.pose={...pose}
          const panel=this.tour.panel
          arrival.arch=!!panel&&panel!=='fold'
          arrival.display=panel==='blue'||panel==='clear'?panel:undefined
          arrival.fold=panel==='fold'
        }
        await start(root,id,this.sound,signal,(station,inspect)=>{
          this.close()
          this.go(station,inspect)
        },arrival)
      }else if(key==='model'||key==='compare'||key==='flight'||key==='below'){
        const flight=key==='flight'||key==='below'
        // Fetch the selected renderer alongside the panel and binary model.
        const view=key==='below'?import('./studio/below3d'):flight?import('./studio/flight3d'):import('./studio/inspect')
        void view.catch(()=>{}) // start() handles any fallback if this fails
        preloadStudio(flight,signal,key==='below')
        const {layout,start}=await import('./studio')
        if(signal.aborted)return
        root.innerHTML=layout(flight,this.sound,key==='below')
        open()
        const id=this.tour.id
        const opening=['cylinder','lower'].includes(id)?'Exploded':['reactor','seat','cabin'].includes(id)?'Cutaway':'Exterior'
        await start(root,flight,this.sound,signal,opening,key==='compare',link)
      }else if(key==='map'){
        const {locations}=await import('./research/maps')
        if(!signal.aborted)locations(root,this.tour,open,signal)
      }else if(key==='help'){
        root.innerHTML=help()
        open()
        const input=$<HTMLInputElement>('[name=motion]',root)
        input.onchange=()=>{
          document.documentElement.dataset.motion=input.checked?'reduce':''
          try{localStorage.setItem('atlas-reduced',String(input.checked))}catch{}
        }
      }else{
        const {read}=await import('./research/reader')
        if(!signal.aborted)read(root,this.tour.id,key,nested,open,signal,link)
      }
    }catch(error){
      if(signal.aborted)return
      console.warn('Panel unavailable',error)
      root.innerHTML=`<section class="notebook lost-page"><h2 id="${nested?'sub-title':'panel-title'}">Couldn’t load this view</h2>
        <p>Check the connection and refresh the tour to try again.</p><div class="guide-actions"><button data-act="close">Go back</button></div></section>`
      open()
    }
  }
}
