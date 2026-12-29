import {
  Headphones, X, ChevronDown, Volume2, VolumeX, Captions, SkipForward, SkipBack,
  Play, Pause, RotateCcw, Box, BookOpen, Check, Link2, type IconNode,
} from 'lucide'
import { $, $$, icon, thumbnail } from '../ui'
import { sites, two } from '../route'
import { chapters, clock, duration, starts } from './chapters'

function button(id:string,title:string,shape:IconNode){
  return `<button type="button" data-guide="${id}" aria-label="${title}" data-tooltip="${title}">${icon(shape)}</button>`
}

function markup(){
  return `
  <div class="guide-heading">
    <div class="guide-title">
      <div class="mono">${icon(Headphones,15)} Guided tour <span></span></div>
      <button data-guide="chapters" aria-label="Choose a chapter" aria-controls="chapter-list" aria-expanded="false">
        <strong></strong> ${icon(ChevronDown,21)}
      </button>
    </div>
    <div class="guide-exit-tools">
      <button type="button" class="glass round" data-guide="link" aria-label="Copy guided tour link at this time" data-tooltip="Copy link from here">${icon(Link2,19)}</button>
      <button type="button" class="glass" data-guide="exit" aria-label="Exit guided tour"><span>Exit tour</span> ${icon(X,19)}</button>
    </div>
  </div>
  <nav id="chapter-list" class="glass" aria-label="Chapters of Inside S-4" hidden>
    ${chapters.map(({id},i)=>`<button type="button" data-index="${i}">
      ${thumbnail(id)}<b>${sites[id].title}</b><span>${clock(starts[i])}</span>
    </button>`).join('')}
  </nav>
  <div class="guide-foot">
    <div class="guide-intro" hidden>
      <div class="mono">9 stops · ${clock(Math.round(duration))}</div>
      <h2>Inside S-4</h2>
      <p>Follow Bob Lazar’s account from the edge of Papoose Lake to the craft’s lower deck.</p>
    </div>
    <p class="guide-line" aria-live="off"><span></span></p>
    <div class="guide-end" hidden>
      <div class="mono">Tour complete</div>
      <div>
        <button class="glass" data-guide="model">${icon(Box,18)} Open cutaway</button>
        <button class="glass" data-guide="research">${icon(BookOpen,18)} Research</button>
      </div>
    </div>
    <div class="guide-player glass" role="group" aria-label="Narration">
      ${button('previous','Previous chapter',SkipBack)}
      ${button('play','Play tour',Play)}
      ${button('next','Next chapter',SkipForward)}
      <div class="guide-progress">
        <span class="guide-time">0:00</span>
        <div class="guide-track">
          <div class="guide-meter"><div></div>${starts.slice(1).map(sec=>`<i style="left:${100*sec/duration}%"></i>`).join('')}</div>
          <input type="range" aria-label="Seek in guided tour" min="0" max="${duration}" step="0.1" value="0">
        </div>
        <span>${clock(Math.round(duration))}</span>
      </div>
      ${button('mute','Mute narration',Volume2)}
      ${button('captions','Captions',Captions)}
    </div>
    <span class="guide-note" role="status"></span>
  </div>`
}

export class Controls{
  root=document.createElement('section')
  menu:HTMLElement
  slider:HTMLInputElement
  private track:HTMLElement
  private time:HTMLElement
  private text:HTMLElement
  private note:HTMLElement
  private delay=0
  private previous=''
  button(key:string){return $<HTMLButtonElement>('[data-guide="'+key+'"]',this.root)}
  constructor(){
    this.root.id='guide'
    this.root.ariaLabel='Inside S-4, guided tour'
    this.root.innerHTML=markup()
    this.menu=$('#chapter-list',this.root)
    this.slider=$('input',this.root)
    this.time=$('.guide-time',this.root)
    this.track=$('.guide-track',this.root)
    this.text=$('.guide-line span',this.root)
    this.note=$('.guide-note',this.root)
    this.button('captions').ariaPressed='true'
    document.body.append(this.root)
  }
  report(message:string,ms=3800){
    clearTimeout(this.delay)
    this.note.textContent=message
    this.delay=window.setTimeout(()=>this.note.textContent='',ms)
  }
  private symbol(key:string,label:string,shape:IconNode){
    const control=this.button(key)
    if(control.ariaLabel===label)return
    control.ariaLabel=control.dataset.tooltip=label
    control.innerHTML=icon(shape)
  }
  copied(at:number){
    const control=this.button('link')
    control.innerHTML=icon(Check)
    this.report(at?'Tour link copied · '+clock(at):'Guided tour link copied')
    window.setTimeout(()=>control.innerHTML=icon(Link2,19),2600)
  }
  setChapter(i:number){
    this.root.dataset.chapter=chapters[i].id
    $('.guide-title strong',this.root).textContent=sites[chapters[i].id].title
    $('.guide-title .mono span',this.root).textContent=two(i+1)+' / '+two(chapters.length)
    $$('button',this.menu).forEach((item,n)=>item.ariaCurrent=n===i?'step':null)
    this.button('previous').disabled=i===0
    this.button('next').disabled=i===chapters.length-1
  }
  showMenu(on:boolean){
    this.menu.hidden=!on
    this.button('chapters').ariaExpanded=String(on)
    if(on){
      const item=$('[aria-current="step"]',this.menu)
      item.focus()
      item.scrollIntoView({block:'nearest'})
    }
  }
  intro(on:boolean){
    $('.guide-intro',this.root).hidden=!on
  }
  running(play:boolean,end=false){
    if(play||end)this.intro(false)
    this.symbol('play',end?'Replay tour':play?'Pause tour':'Play tour',end?RotateCcw:play?Pause:Play)
    $('.guide-end',this.root).hidden=!end
    this.root.dataset.playback=end?'ended':play?'playing':'paused'
  }
  volume(muted:boolean){
    this.symbol('mute',muted?'Unmute narration':'Mute narration',muted?VolumeX:Volume2)
  }
  update(at:number,line:string,preview=false){
    this.track.style.setProperty('--position',100*at/duration+'%')
    if(!preview)this.slider.value=String(at)
    const t=clock(at>=duration?Math.round(duration):at)
    if(t!==this.previous){
      this.previous=t
      this.time.textContent=t
      this.slider.ariaValueText=t+' of '+clock(Math.round(duration))
    }
    if(this.text.textContent!==line)this.text.textContent=line
  }
  dispose(){
    clearTimeout(this.delay)
    this.root.remove()
  }
}
