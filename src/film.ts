import {ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronDown, Clapperboard, Clock3, Crosshair, Eye, Grid2X2, Footprints, Link2, Moon, ScanLine, Sun, X} from 'lucide'
import {checkInPath,sharedPanel} from './links'
import {passages,passageLink,timesLink} from './filmTimes'
import {basement,interview,reviewLink,reviews,reviewTarget} from './review'
import {evidence,type Key} from './evidence'
import {aisle,hall,landing,ring,entryAngle,entryAngles,secondView,columns,rows,filmLink,filmOrder,readFilm,scenes,type Scene,type Study,type Panel} from './filmRoute'
import {sites,two,type Stop} from './route'
import type {Tour} from './tour'
import {delta,type View} from './space'
import {makeInk,placeInk} from './markings'
import {$,$$,available,icon,source,toast,saveData,warmCard,has} from './ui'
import {asset} from './assets'
import {shareView} from './sharing'
import './film.css'

type IndexTab='grid'|'review'|'times'
type Excursion='walk'|'model'|'below'
type Note={title:string,copy:string,ref:Key,credit:string}
const hasShutter=(key:Scene)=>key==='hangar'||key==='shutter'||key==='first'
const notes:Record<Scene,Note>={
  hangar:{
    title:'Through Lazar’s eyes',
    copy:`“It’s exactly what I saw. It’s perfect.” Lazar rated S4: The Bob Lazar Story <a href="${evidence.FC1.url}" target="_blank" rel="noopener noreferrer">9.8 out of 10</a> after more than three years of work with director Luigi Vendittelli. <a href="${reviewLink}" data-review-index>Compare their accounts</a>.`,
    ref:'VR26',credit:'Lazar · 6:01',
  },
  hillside:{
    title:'Above the dry lake',
    copy:'Vendittelli says Lazar approved the base, the hillside and the lake before the artists finished the brush and rocks. Here the distant ridges use USGS elevations. We designed the near slope and doors.',
    ref:'BC26',credit:'Vendittelli · 24:12',
  },
  shutter:{
    title:'Light beneath the shutter',
    copy:'A strip of light spills onto the apron in the public S4 preview. We lowered the shutter and lit the sill to explore that effect. Switch to daylight to see the opening at full height.',
    ref:'FILM',credit:'Project Gravitaur preview',
  },
  partition:{
    title:'A door within a door',
    copy:'Look just below the yellow stripe. Vendittelli says Lazar pointed out a pedestrian door built into the sliding panel. Hangar specialists suggested the X braces above it.',
    ref:'LV26',credit:'The director on the doors',
  },
  bus:{
    title:'A view through the front',
    copy:'In 2026 Lazar recalled riding up front, by the bar. With the windows painted over, he could see the road but missed the hangar doors as the bus went past. Switch seats to compare an earlier account.',
    ref:'CR26',credit:'Lazar on the bus · 23:46',
  },
  entry:{
    title:'Around the corner',
    copy:`Lazar <a href="${interview('CR26',1495).href}" target="_blank" rel="noopener noreferrer">recalls a plain door</a> in a cut in the hill. Look just above it. In an early preview he described a camera looking down at him from a small white housing. In Walk, go inside to find the guard’s desk.`,
    ref:'D24',credit:'Lazar in the preview · 11:02',
  },
  reader:{
    title:'A badge at the door',
    copy:'Lazar remembered a plain door in the hillside, a guard’s desk and a reader that released his badge when he put his hand on the glass. Try the simulated check-in, then follow the hall to the nurse.',
    ref:'CR26',credit:'Lazar · 29:13',
  },
  infirmary:{
    title:'A visit to the nurse',
    copy:'Asked about the film, Lazar said, “The infirmary was just like that.” He also recalled a translucent brownish-yellow drink. Look on the tray. The furnishings and layout here are our own.',
    ref:'CR26',credit:'Lazar on the infirmary · 38:09',
  },
  briefing:{
    title:'A stack of blue folders',
    copy:'Lazar remembered Dennis handing him project summaries in blue folders. He was less certain whether he saw the nurse first. We put all 121 folders on one table. The open page is our illustration.',
    ref:'CR26',credit:'Lazar · 40:50',
  },
  first:{
    title:'The day the door stood open',
    copy:'On one visit, Lazar says, the bus stopped in front of an open hangar. He walked in, touched the hull and assumed the military had built it. He was unsure which day this happened.',
    ref:'GSP26',credit:'Lazar on the first sighting · 14:21',
  },
  crane:{
    title:'Ten tons overhead',
    copy:'Above the disc, the bridge carries a 10 TON sign. Lazar gave the crane’s rating as 20,000 pounds in 1991. The same figure appears in S4. The rating tells us how much the crane could lift. The craft’s weight remains unknown.',
    ref:'S4TX',credit:'S4 transcript · crane',
  },
  exit:{
    title:'A cabinet or a door?',
    copy:'The first draft had a cabinet here. During a review, Lazar remembered a door straight to the hangar and the panel to its left. In Walk, you can go through this door.',
    ref:'LV26',credit:'The director on the lab',
  },
  desks:{
    title:'Two desks, face to face',
    copy:'Vendittelli says Lazar corrected the placement of two facing desks. He also recalls off-white walls and equipment that looked new. The desk lamps, computer and papers are our choices.',
    ref:'LV26',credit:'The director on the desks',
  },
  bays:{
    title:'An empty bay',
    copy:`The film shows the disc hovering out. Lazar says that when he was called over, <a href="${evidence.CR87.url}" target="_blank" rel="noopener noreferrer">“the craft was already outside.”</a> He could see other craft through the open partitions. Choose Walk to follow his sightline to the red lines.`,
    ref:'GSP26',credit:'Lazar · 14:52',
  },
  crown:{
    title:'Above the dark ring',
    copy:'The film calls the dark band an insulation ring and the panels above it planar arrays. Lazar gives a height of 16 feet. Vendittelli gives 16½ feet including the tip. We used the shorter figure for the crown and the taller one for the tip.',
    ref:'D24',credit:'Vendittelli · 30:11',
  },
  stairs:{
    title:'Where was 41?',
    copy:'Lazar described equipment marked 41. John Andrews recorded a yellow work stand with that number. The S4 preview shows a circled 41 on the wall.',
    ref:'A90',credit:'Andrews’s 1990 notes',
  },
  flag:{
    title:'A sticker on the rim',
    copy:'Just left of the opening, look for a small flag with the stars on the right. The film describes a little over a handspan. Vendittelli puts it at seven inches wide. Try changing your eye height on the hangar floor to see when the rim cuts it off.',
    ref:'D24',credit:'Vendittelli · 1:19:34',
  },
  boarding:{
    title:'A crawl through the hull',
    copy:'Lazar recalled climbing the stairs and crawling inside. Only near the center could he stand up. Follow the orange cord into the cabin. He remembered ordinary extension cords running to the portable lights.',
    ref:'CR26',credit:'Lazar on boarding · 1:01:49',
  },
  lamps:{
    title:'Light from below',
    copy:'Two short stands hold four halogen lamps each, aimed upward. Vendittelli says the filmmakers added light for some shots. We added fill light to make the seats easier to see.',
    ref:'LV26',credit:'The director on the lighting',
  },
  tube:{
    title:'From dome to ceiling',
    copy:'Follow the tube down to its flared foot. Vendittelli describes a three-inch tube over a dome set into the deck. We used that width and estimated the shape of the flare.',
    ref:'LV26',credit:'The director on the central tube',
  },
  seats:{
    title:'One seat facing a pipe',
    copy:'The interview describes three shapes like seats. Two face a clear stretch of wall. From the third, the tube divides the view. Try Walk to switch seats. Their placement and purpose are uncertain.',
    ref:'AA26',credit:'American Alchemy interview',
  },
  arch:{
    title:'The arch facing the seats',
    copy:'Lazar says two people were working near the arch when part of it went clear. Vendittelli recalls him describing a hollow structure about two inches thick. Choose Hazy to look through it.',
    ref:'LV26',credit:'The director on the arches',
  },
  block:{
    title:'The missing block',
    copy:'Lazar says a crew cut out an amplifier. Vendittelli remembers asking about the edge and learning it was jagged. The rounded block beside the lamp is still in place here. Open Cut edge to try removing it.',
    ref:'J26',credit:'Lazar · 17:07',
  },
  cells:{
    title:'A honeycomb in the floor',
    copy:'To the left as he entered, Lazar recalls a small patch of cells flush with the floor. Press Fold to watch the cover gather at one side. We chose the cell size and the way the pieces move.',
    ref:'D24',credit:'Vendittelli · 1:11:47',
  },
  cylinders:{
    title:'Inside the lower level',
    copy:'Vendittelli first modeled a solid cylinder. Lazar remembers a hollow one with small copper-colored plates inside. Choose Cylinder to compare the two versions and see how far the pipe extends.',
    ref:'J26',credit:'Lazar · 1:40:24',
  },
}

// Open each director's remark in context. Readers without text
// fragment support still get the same interview.
const cue:Partial<Record<Scene,string>>={
  partition:'normal-sized doors in them',
  lamps:'big industrial tripod lights',
  tube:'pipe that is 3 inches in diameter',
}
// Source times point to the start of the relevant exchange in DEBRIEFED.
const times:Partial<Record<Scene,number>>={
  hangar:352,bus:1426,reader:1753,infirmary:2289,briefing:2450,first:3598,exit:3952,desks:2352,bays:3921,crown:3875,boarding:3709,lamps:609,arch:4474,
}
function hearLazar(key:Scene,at=times[key]){
  return interview('CR26',at!).href
}
function sourceLink(key:Scene,ref:Key,panel?:Panel){
  if(key==='arch'&&panel==='clear')return hearLazar(key,5015)
  if(ref==='D24'){
    const moment:Partial<Record<Scene,number>>={hangar:2501,first:2501,entry:662,flag:4774,cells:4307,reader:5192,crown:1811,boarding:1637}
    return interview('D24',moment[key]??1637).href
  }
  if(ref==='S4TX')return evidence.S4TX.url+'#:~:text='+encodeURIComponent(key==='crane'?'an overhead crane rated at 20,000 pounds':'half that archway turned an opaque blue')
  if(ref==='CR26'&&times[key])return hearLazar(key)
  if(ref==='VR26'||ref==='J26'){
    const url=new URL(evidence.VR26.url)
    url.searchParams.set('t',key==='block'?'1027s':key==='cylinders'?'6024s':'361s')
    return url.href
  }
  if(ref==='BC26')return evidence.BC26.url+'#:~:text=Bob%20gave%20us%20his%20stamp%20of%20approval'
  if(ref==='GSP26'){
    const url=new URL(evidence.GSP26.url)
    url.searchParams.set('t',key==='first'?'861s':'892s')
    return url.href
  }
  if(ref==='AA26')return evidence.AA26.url+'#:~:text=this%20guy%20here%20is%20staring%20at%20a%20pipe'
  if(ref==='T1')return evidence.T1.url+'#:~:text=we%20sat%20all%20the%20way%20in%20back'
  const target=evidence[ref].url
  const text=cue[key]
  if(ref==='LV26'){
    const review=reviews.find(item=>item.scene===key)
    if(review?.director.ref==='LV26')return review.director.href
    if(text)return basement(text).href
  }
  if(ref==='A90')return target.split('#')[0]+'#page=3'
  return target
}
const tile=(i:number,w:number,h:number)=>
  `<span class="scene-photo" style="background-position:${(i%w)*100/(w-1)}% ${Math.floor(i/w)*100/Math.max(1,h-1)}%" aria-hidden="true"></span>`
const photo=(key:Scene)=>tile(filmOrder.indexOf(key),columns,rows)
const button=(cmd:string,label:string,shape:Parameters<typeof icon>[0],extra='')=>
  `<button class="round glass ${extra}" data-scene="${cmd}" aria-label="${label}" data-tooltip="${label}">${icon(shape,18)}</button>`

/** The notes sit over the real panorama. An edited view can be shared,
 * relit, or used as the entry camera for continuous walking. */
export class Film{
  private el=document.createElement('section')
  private controller=new AbortController()
  private key:Scene='hangar'
  private atEntry:keyof typeof entryAngles='doorway'
  private seq=0
  private idle=0
  private arrived=0
  private pending=false
  private shown=true
  private menu:HTMLDialogElement
  private tab:IndexTab='grid'
  private fromTime?:number
  private ink?:HTMLElement
  draw(v:View){
    if(this.ink)placeInk(this.ink,v)
  }
  private writing(){
    if(this.key==='arch'&&this.tour.panel==='blue'){
      this.ink??=makeInk(this.el)
      this.draw(this.tour.v)
    }else{
      this.ink?.remove()
      this.ink=undefined
    }
  }
  get menuOpen(){return this.menu.open}
  private tour:Tour
  constructor(tour:Tour,private exit:()=>void,private explore:(key:Excursion,link?:string)=>void){
    this.tour=tour
    const el=this.el
    el.id='scene-notes'
    el.style.setProperty('--sheet-size',`${columns*100}% ${rows*100}%`)
    el.style.setProperty('--miniatures','url("'+new URL(asset('./tour/film-small.webp'),document.baseURI).href+'")')
    el.style.setProperty('--stills','url("'+new URL(asset('./tour/film.webp'),document.baseURI).href+'")')
    el.setAttribute('aria-label','S4 film notes')
    const {signal}=this.controller
    el.innerHTML=`
      <div class="scene-head">
        <button class="scene-wordmark" aria-label="Browse all S4 scenes" data-scene="menu" aria-haspopup="dialog" aria-controls="scene-index">
          ${icon(Clapperboard,22)}<b>S4</b><i></i>Film notes ${icon(ChevronDown,17)}
        </button>
        <div class="scene-tools">
          <button class="glass scene-walk" data-scene="walk" aria-label="Walk from here">${icon(Footprints,17)}<span>Walk from here</span></button>
          ${button('light','Change lighting',Sun)}
          ${button('reset','Focus on this detail',Crosshair)}
          ${button('share','Copy scene link',Link2)}
          ${button('close','Return to 360° tour',X)}
        </div>
      </div>
      <div class="scene-editions glass" role="group" aria-label="Compare locations of the number 41" hidden>
        <button data-scene="stand">${icon(Sun,15)}1990 notes</button>
        <button data-scene="wall">${icon(Moon,15)}S4 preview</button>
      </div>
      <div class="scene-editions glass" role="group" aria-label="Compare light inside the cabin" hidden>
        <button data-scene="fill">${icon(Sun,15)}With fill light</button>
        <button data-scene="tripods">${icon(Moon,15)}Tripods only</button>
      </div>
      <div class="scene-editions glass" role="group" aria-label="Compare passenger views" hidden>
        <button data-scene="aisle">Rear aisle</button>
        <button data-scene="rail">Front row</button>
      </div>
      <div class="scene-editions glass" role="group" aria-label="Compare the lab before and after review" hidden>
        <button data-scene="cabinet">First draft</button>
        <button data-scene="door">After review</button>
      </div>
      <div class="scene-editions glass" role="group" aria-label="Compare stages of the arch" hidden>
        <button data-scene="opaque">Opaque</button>
        <button data-scene="clear">Hazy</button>
        <button data-scene="blue">S4</button>
        <button data-scene="writing">Drawing</button>
      </div>
      <div class="scene-editions glass" role="group" aria-label="Compare the floor opening" hidden>
        <button data-scene="intact">Closed</button>
        <button data-scene="fold">Fold</button>
      </div>
      <div class="scene-editions glass" role="group" aria-label="Follow the route into S-4" hidden>
        <button data-scene="scanner">Hand reader</button>
        <button data-scene="hall">Through the doors</button>
      </div>
      <div class="scene-editions glass" role="group" aria-label="Compare two hangar reviews" hidden>
        <button data-scene="lowered">${icon(Moon,15)}Lowered</button>
        <button data-scene="raised">${icon(Sun,15)}Daylight</button>
      </div>
      <div class="scene-editions glass" role="group" aria-label="Compare views from the stairs" hidden>
        <button data-scene="railpost">Landing</button>
        <button data-scene="lean">Lean in</button>
      </div>
      <div class="scene-editions glass" role="group" aria-label="Compare views of the crown" hidden>
        <button data-scene="tip">Height</button>
        <button data-scene="ring">Black ring</button>
      </div>
      <div class="scene-editions glass" role="group" aria-label="Look around the staff entrance" hidden>
        <button data-scene="doorway">Door</button>
        <button data-scene="housing">Camera</button>
        <button data-scene="parked">Bus</button>
      </div>
      <div class="scene-foot">
        <div class="scene-caption" aria-live="polite" aria-atomic="true"></div>
        <div class="scene-nav">
          ${button('prev','Previous scene',ArrowLeft)}
          <button class="scene-next glass" data-scene="next"></button>
        </div>
        <nav class="scene-track" aria-label="Scenes">
          ${filmOrder.map((key,i)=>`<button data-scene="${key}" aria-label="${i+1}. ${notes[key].title}" data-tooltip="${notes[key].title}"><i></i></button>`).join('')}
        </nav>
      </div>
      ${button('show','Show film notes',Eye,'scene-show')}
      <dialog id="scene-index" aria-labelledby="scene-index-title">
        <div class="scene-index-head">
          <h2 id="scene-index-title">S4 film notes</h2>
          <div class="scene-index-switch" role="group" aria-label="Browse S4 by">
            <button data-scene="grid" aria-controls="scene-grid" aria-pressed="true">${icon(Grid2X2,15)}Scenes</button>
            <button data-scene="review" aria-controls="scene-review" aria-pressed="false">${icon(BookOpen,15)}Interviews</button>
            <button data-scene="times" aria-controls="scene-times" aria-pressed="false">${icon(Clock3,16)}Film times</button>
          </div>
          ${button('dismiss','Close scenes',X)}
        </div>
        <div id="scene-grid"><div class="scene-list">
          ${filmOrder.map((name,i)=>`<button data-scene="${name}" aria-label="${i+1}. ${notes[name].title}">
            ${photo(name)}
            <span><small class="mono">${two(i+1)}</small>${notes[name].title}</span>
          </button>`).join('')}
        </div>
        <p>Our reconstruction draws on public footage and interviews. Lazar reviewed the film. This tour was built independently.</p></div>
        <div id="scene-review" hidden></div>
        <div id="scene-times" hidden>
          <div class="scene-time-lead">
            <p>Find a detail in your copy of <em>S4: The Bob Lazar Story</em>, then open our reconstruction. Times are approximate and follow a <a href="${evidence.CUES.url}" target="_blank" rel="noopener noreferrer">public index</a> of the 114-minute film.</p>
            <button data-scene="copy-times" class="glass" aria-live="polite">${icon(Link2,16)}Copy index link</button>
          </div>
          <ol>${passages.map((item,i)=>`<li>
            <a href="${passageLink(item)}" data-time="${i}">
              <span class="time-code mono">${item.at}</span>
              <span><b>${item.title}</b><small>${item.detail}</small></span>
              ${icon(ArrowUpRight,17)}
            </a>
          </li>`).join('')}</ol>
        </div>
      </dialog>`
    const menu=this.menu=$<HTMLDialogElement>('#scene-index',el)
    // A short dwell prevents skimming across the grid from downloading
    // every room. Preload just the 360° preview until the visitor commits.
    let intent=0
    const aim=(event:Event)=>{
      clearTimeout(intent)
      const target=(event.target as HTMLElement).closest<HTMLElement>('[data-scene],[data-time],[data-review]')
      if(!target||this.pending||saveData()||document.hidden)return
      const {scene,time,review}=target.dataset
      const cue=time!==undefined?passages[Number(time)]:undefined
      const key=review!==undefined?reviews[Number(review)]?.scene:cue&&!cue.href?cue.scene:scene
      if(!key||!Object.hasOwn(scenes,key)||key===this.key)return
      intent=window.setTimeout(()=>{
        if(!target.isConnected||this.pending||this.key===key||!target.getClientRects().length)return
        const {id,night,study}=review!==undefined?readFilm(reviewTarget(reviews[Number(review)])):scenes[key as Scene]
        void this.tour.preload(study&&has(study,'atlas')?study:id,false,night)
      },105)
    }
    el.addEventListener('pointerover',aim,{signal})
    el.addEventListener('focusin',aim,{signal})
    el.addEventListener('pointerleave',()=>clearTimeout(intent),{signal})
    signal.addEventListener('abort',()=>clearTimeout(intent),{once:true})
    menu.addEventListener('click',e=>{
      if(e.target!==menu)return
      const rect=menu.getBoundingClientRect()
      if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)menu.close()
    },{signal})
    menu.addEventListener('close',()=>{
      if((location.hash===timesLink||location.hash===reviewLink)&&!menu.open&&this.fromTime===undefined)
        history.replaceState(null,'',filmLink(this.key))
    },{signal})
    document.body.classList.add('reading-scenes')
    $('#tour').append(el)
    el.addEventListener('click',e=>{
      // Stay on the current camera while trying an interactive detail. New
      // tabs and copied anchors still open as ordinary, independent visits.
      const link=(e.target as Element).closest<HTMLAnchorElement>('a.scene-flag,a[data-time],a[data-review],a[data-review-index]')
      if(link&&!e.metaKey&&!e.altKey&&!e.shiftKey&&!e.ctrlKey&&e.button===0){
        if(link.hasAttribute('data-review-index')){
          e.preventDefault()
          this.index('review')
          return
        }
        const item=link.dataset.review
        if(item!==undefined){
          e.preventDefault()
          const entry=reviews[Number(item)]
          menu.close()
          this.visit(entry.scene,reviewTarget(entry))
          return
        }
        const time=link.dataset.time
        const kind=sharedPanel(link.hash)
        if(time!==undefined&&!kind){
          e.preventDefault()
          menu.close()
          this.visit(passages[Number(time)].scene)
          return
        }
        if(kind==='walk'||kind==='model'||kind==='below'){
          // If the background is still loading, leave the regular deep link
          // active so the destination can take priority over the panorama.
          if(this.pending)return
          e.preventDefault()
          if(time!==undefined){
            this.fromTime=Number(time)
            menu.close()
          }
          this.inspect(kind,link.hash)
          return
        }
      }
      const target=(e.target as Element).closest<HTMLElement>('button[data-scene]')
      if(!target)return
      const key=target.dataset.scene!
      switch(key){
        case 'close':this.exit();break
        case 'menu':this.index();break
        case 'dismiss':menu.close();break
        case 'grid':case 'times':case 'review':this.index(key);break
        case 'copy-times':case 'copy-review':void this.copyIndex(target,key==='copy-times'?timesLink:reviewLink);break
        case 'walk':this.inspect('walk');break
        case 'next':this.move(1);break
        case 'prev':this.move(-1);break
        case 'show':this.toggle();break
        case 'reset':this.reset();break
        case 'share':void this.share();break
        case 'light':this.relight();break
        case 'lowered':case 'wall':if(!this.tour.night)this.relight();break
        case 'raised':case 'stand':if(this.tour.night)this.relight();break
        case 'doorway':case 'housing':case 'parked':
          if(this.key==='entry'&&!this.pending)this.visit('entry',filmLink('entry',entryAngles[key]))
          break
        case 'railpost':case 'lean':{
          if(!this.pending&&this.key==='flag'){
            const next=key==='lean'?scenes.flag:landing
            if(next.study!==this.tour.study)this.visit('flag',filmLink('flag',next.pose,false,next.study))
          }
          break
        }
        case 'scanner':case 'hall':case 'aisle':case 'rail':case 'tip':case 'ring':{
          const other=secondView[this.key]
          if(!this.pending&&other){
            const next=key===other.slug?other.view:scenes[this.key]
            if(next.id!==this.tour.id)this.visit(this.key,filmLink(this.key,next.pose,this.tour.night,undefined,next.id))
          }
          break
        }
        case 'intact':case 'fold':{
          const panel=key==='fold'?'fold':undefined
          if(!this.pending&&this.key==='cells'&&this.tour.panel!==panel)
            this.visit('cells',filmLink('cells',this.tour.pose,false,panel))
          break
        }
        case 'opaque':case 'clear':case 'blue':case 'writing':{
          const panel=key==='writing'?'arch':key==='opaque'?undefined:key
          if(!this.pending&&this.key==='arch'&&this.tour.panel!==panel)
            this.visit('arch',filmLink('arch',this.tour.pose,false,panel))
          break
        }
        case 'tripods':case 'fill':case 'cabinet':case 'door':{
          const name=key==='tripods'||key==='fill'?'lamps':'exit'
          const choice=key==='tripods'||key==='cabinet'?key:undefined
          if(!this.pending&&this.key===name&&choice!==this.tour.study)
            this.visit(name,filmLink(name,this.tour.pose,false,choice))
          break
        }
        default:if(Object.hasOwn(scenes,key)){
          if(menu.open)menu.close()
          this.visit(key as Scene)
        }
      }
    },{signal})
  }
  private inspect(key:Excursion,link?:string){
    if(this.pending||this.el.hidden)return
    clearTimeout(this.idle)
    this.el.hidden=true
    this.explore(key,link)
  }
  resume(){
    if(!this.el.hidden)return
    this.el.hidden=false
    if(this.fromTime!==undefined){
      this.index('times',this.fromTime)
      this.fromTime=undefined
    }else this.tour.viewport.focus({preventScroll:true})
  }
  toggle(){
    this.shown=!this.shown
    this.el.classList.toggle('reading-clear',!this.shown)
  }
  private async copyIndex(target:HTMLElement,link:string){
    const message=await shareView(link)
    if(this.controller.signal.aborted)return
    target.innerHTML=icon(message?Link2:Check,16)+(message||'Index link copied')
  }
  private review(){
    const section=$('#scene-review',this.menu)
    if(section.childElementCount)return
    const height=Math.ceil(reviews.length/2)
    section.style.setProperty('--interview-rows',height*100+'%')
    section.style.setProperty('--interviews','url("'+new URL(asset('./tour/interviews.webp'),document.baseURI).href+'")')
    const speaker=(name:string,quote:typeof reviews[number]['lazar'],title:string)=>
      `<a href="${quote.href}" aria-label="${name}, ${quote.at} · ${title}" target="_blank" rel="noopener noreferrer">${name} <span>${quote.at}</span>${icon(ArrowUpRight,14)}</a>`
    section.innerHTML=`<div class="scene-time-lead">
      <p>Bob Lazar and director Luigi Vendittelli describe how they revised the set. Pick a view to explore our reconstruction, or select a name to jump to the interview.</p>
      <button data-scene="copy-review" class="glass" aria-live="polite"></button>
    </div>
    <ol>${reviews.map((item,i)=>`<li>
      <a data-review="${i}" href="${reviewTarget(item)}">${tile(i,2,height)}
        <span><b>${item.title}</b><small>${item.detail}</small></span>${icon(ArrowRight,16)}
      </a>
      <div>${speaker('Lazar',item.lazar,item.title)}${speaker('Vendittelli',item.director,item.title)}</div>
    </li>`).join('')}</ol>`
  }
  private index(tab:IndexTab=this.tab,mark?:number){
    if(!this.shown)this.toggle()
    const menu=this.menu
    const opened=menu.open
    this.tab=tab
    if(tab==='review')this.review()
    for(const key of ['grid','times','review']){
      $('#scene-'+key,menu).hidden=key!==tab
      $('[data-scene='+key+']',menu).ariaPressed=String(key===tab)
    }
    if(tab!=='grid'){
      const button=$('[data-scene=copy-'+tab+']',menu)
      button.innerHTML=icon(Link2,16)+(tab==='review'?'Copy interview guide':'Copy index link')
    }
    for(const [i,link] of $$('a[data-review]',menu).entries()){
      if(reviews[i].scene===this.key)link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    }
    const at=mark??passages.findIndex(item=>!item.href&&this.key===item.scene)
    for(const [i,a] of $$('a[data-time]',menu).entries()){
      if(i===at)a.setAttribute('aria-current','location')
      else a.removeAttribute('aria-current')
    }
    if(!opened)menu.showModal()
    const current=tab==='review'?$('a[data-review][aria-current]',menu):
      tab==='times'?$('[data-time="'+at+'"]',menu):$('.scene-list button[aria-current]',menu)
    if(!opened)(current||$('[data-scene='+tab+']',menu)).focus({preventScroll:true})
    if(!opened&&current)current.scrollIntoView({block:'nearest'})
    else menu.scrollTop=0
  }
  private move(by:number){
    const n=filmOrder.indexOf(this.key)+by
    if(n>=filmOrder.length){this.exit();return}
    if(n>=0)this.visit(filmOrder[n])
  }
  private reset(){
    const other=secondView[this.key]?.view
    const home=other&&other.id===this.tour.id?other:this.key==='flag'&&!this.tour.study?landing:scenes[this.key]
    if(!this.pending)void this.tour.look(this.key==='entry'?{...entryAngles[this.atEntry]}:{...home.pose})
  }
  private visit(key:Scene,hash=filmLink(key)){
    history.replaceState(null,'',hash)
    void this.follow(hash)
  }
  private relight(){
    if(this.pending||source(this.tour.id,true)===this.tour.id)return
    this.visit(this.key,filmLink(this.key,this.tour.pose,!this.tour.night,undefined,this.tour.id))
  }
  private async share(){
    if(this.pending)return
    const message=await shareView(filmLink(this.key,this.tour.pose,this.tour.night,this.tour.panel??this.tour.study,this.tour.id))
    if(!this.controller.signal.aborted)toast(message||'Scene link copied')
  }
  keydown(e:KeyboardEvent){
    const key=e.key.toLowerCase()
    if(this.menuOpen){
      if(key==='m')this.menu.close()
      return
    }
    if(key==='w'||key==='s'){e.stopPropagation();e.preventDefault()}
    if(e.repeat)return
    if(key==='escape')this.exit()
    if(key==='m')this.index()
    if(key==='l')void this.share()
    if(key==='0')this.reset()
    if(key==='h')this.toggle()
    if(key==='g')this.inspect('walk')
    if(key==='w'||key==='s'){
      this.tour.viewport.focus({preventScroll:true})
      this.move(key==='w'?1:-1)
    }
  }
  private caption(id:Stop,requestedNight:boolean,study?:Study,panel?:Panel){
    const {key,el}=this
    const hasNight=source(id,true)!==id
    const night=requestedNight&&hasNight
    const atRing=key==='crown'&&id===ring.id
    const camera=key==='entry'&&this.atEntry==='housing',parked=key==='entry'&&this.atEntry==='parked'
    const title=camera?'The white housing':parked?'The turn past the hangars':
      key==='first'&&night?'Just inside the shutter':key==='shutter'&&!night?'The outer opening':atRing?'As he remembered it':id===hall.id?'Through the double doors':key==='hangar'&&hasNight&&!night?'When the door went up':notes[key].title
    const compare=key==='stairs'
    const {ref,credit,copy}=compare&&night?{
      ref:'FILM' as Key,credit:'See the S4 preview',
      copy:'Look through the dark rails. A circle surrounds 41 high on the far wall, as in the public preview. The wall placement is our estimate. Both the wall and the equipment could have carried this mark.'
    }:key==='hangar'&&hasNight&&!night?{
      ref:'D24' as Key,credit:'Vendittelli · 41:41',
      copy:`Vendittelli says he showed Lazar the closed hangar first. When he opened it to daylight in a later headset session, <a href="${interview('D24',2539).href}" target="_blank" rel="noopener noreferrer">Lazar went quiet</a> and asked for a minute. Here you can switch between the two from the same spot.`
    }:key==='first'&&night?{
      ref:'D24' as Key,credit:'Vendittelli · 41:41',
      copy:'Vendittelli says the main shutter was usually down when Lazar worked here. Turn around to see the shutter behind you. We left enough clearance to walk under it. Switch to daylight to see how the opening changes the light on the hull.'
    }:key==='shutter'&&!night?{
      ref:'CR26' as Key,credit:'Lazar · 1:00:10',
      copy:'Lazar recalls the bus stopping at the open bay on one visit. The other eight hillside doors extend to the right in our layout. Turn back toward the lake to see the route across the apron.'
    }:camera?{
      ref:'D24' as Key,credit:'Lazar in the preview · 11:36',
      copy:'In the preview Lazar describes a camera above the small door in a white housing, pointing down at the visitors. We chose a fixed box camera with a metal sunshield. The bracket and wiring are our own.'
    }:parked?{
      ref:'CR26' as Key,credit:'Lazar · 24:55',
      copy:'Lazar recalls the bus passing the hangars and turning the corner. The JFI archive describes the bus door facing the steel entrance. We chose the space between the two. Turn back toward the hill or enter Walk.'
    }:atRing?{
      ref:'CR26' as Key,credit:'Lazar · 1:04:35',
      copy:'Asked how closely the film’s craft matched his memory, Lazar said, “But from what I remember, that is 100%.” He recalled going over it repeatedly with Vendittelli. One detail he was unsure of was an extra bump on the black ring. We left it smooth.'
    }:key==='flag'&&!study?{
      ...notes.flag,copy:'At the top step the rail sits between you and the sticker. Lazar recalls placing a hand beside it as he bent to enter. Try the flag sightline to see how the rim blocks the view from the floor.'
    }:id===hall.id?{
      ref:'D24' as Key,credit:'Vendittelli · 1:26:32',
      copy:'The director puts two doors to the propulsion lab on the left, then a hangar entrance. The short hall on the right leads to the nurse. The briefing room comes next on that side. Try Walk to trace either route.'
    }:panel==='clear'?{
      ref:'CR26' as Key,credit:'Lazar · 1:23:35',
      copy:'Lazar compared the milky surface to a shower door. He could make out people beyond it but couldn’t tell who they were. We kept the yellow stairs visible through the arch and softened the edges of the treads. The degree of haze is our estimate.'
    }:panel==='blue'?{
      ...notes.arch,ref:'S4TX' as Key,credit:'S4 transcript · arch',
      copy:'The film describes half the arch turning opaque blue. Black symbols appear and slowly tilt. We chose the right half and drew our own marks. Select Drawing to compare the narrower strip in the archive.'
    }:panel==='fold'?{
      ...notes.cells,ref:'B97' as Key,credit:'Lazar · 2:10:36',
      copy:'Lazar described pushing at a notch to fold the cells sideways, then leaning through to look below. We modeled a two-foot opening from the archived description. The next view takes you inside the lower deck.'
    }:panel==='arch'?{
      ...notes.arch,ref:'WR' as Key,credit:'JFI · archived drawing',copy:'In the JFI account, a narrow blue strip runs down the right side and a light travels along rows of slanted writing. We drew new loops and dots for this study. Select S4 to see the half-blue arch described in the film.'
    }:study==='cabinet'?{
      ...notes.exit,copy:'Before Lazar reviewed the room, Vendittelli says he filled this space with a cabinet. This steel cabinet is our stand-in. Choose After review to see what Lazar asked him to change.'
    }:study==='tripods'?{
      ...notes.lamps,copy:'We turned off our extra lights and kept the exposure fixed. The same eight lamps point upward, yet the seats fade into shadow. Lamp power, surface finish and light entering the hatch are estimates.'
    }:key==='bus'&&id===aisle.id?{
      ref:'T1' as Key,credit:'Lazar on the bus · Tape 1',
      copy:'The early interviews place Lazar and Dennis at the back. He said he could still see around a standing guard. This camera looks up the aisle from the rear half. The accounts may describe different rides.'
    }:notes[key]
    const [stairs,cabin,bus,lab,arch,cells,entry,shutter,rim,crown,arrival]=$$('.scene-editions',el)
    arrival.hidden=key!=='entry'
    for(const b of $$('button',arrival))b.ariaPressed=String(b.dataset.scene===this.atEntry)
    crown.hidden=key!=='crown'
    $('[data-scene=tip]',crown).ariaPressed=String(!atRing)
    $('[data-scene=ring]',crown).ariaPressed=String(atRing)
    rim.hidden=key!=='flag'||!has('lean','atlas')
    $('[data-scene=lean]',rim).ariaPressed=String(study==='lean')
    $('[data-scene=railpost]',rim).ariaPressed=String(study!=='lean')
    shutter.hidden=!hasShutter(key)||!hasNight
    $('[data-scene=lowered]',shutter).ariaPressed=String(night)
    $('[data-scene=raised]',shutter).ariaPressed=String(!night)
    arch.hidden=key!=='arch'||!available('arch','f')
    $('[data-scene=clear]',arch).hidden=!available('clear','f')
    $('[data-scene=blue]',arch).hidden=!available('blue','f')
    for(const [i,key] of ['opaque','clear','blue','writing'].entries())$('[data-scene='+key+']',arch).ariaPressed=String([undefined,'clear','blue','arch'][i]===panel)
    cells.hidden=key!=='cells'||!available('fold','f')
    $('[data-scene=intact]',cells).ariaPressed=String(panel!=='fold')
    $('[data-scene=fold]',cells).ariaPressed=String(panel==='fold')
    lab.hidden=key!=='exit'||!has('cabinet','atlas')
    $('[data-scene=cabinet]',lab).ariaPressed=String(study==='cabinet')
    $('[data-scene=door]',lab).ariaPressed=String(study!=='cabinet')
    entry.hidden=key!=='reader'
    $('[data-scene=hall]',entry).ariaPressed=String(id===hall.id)
    $('[data-scene=scanner]',entry).ariaPressed=String(id===scenes.reader.id)
    bus.hidden=key!=='bus'
    $('[data-scene=aisle]',bus).ariaPressed=String(id===aisle.id)
    $('[data-scene=rail]',bus).ariaPressed=String(id===scenes.bus.id)
    stairs.hidden=!compare||!hasNight
    cabin.hidden=key!=='lamps'||!has('tripods','atlas')
    $('[data-scene=fill]',el).ariaPressed=String(study!=='tripods')
    $('[data-scene=tripods]',el).ariaPressed=String(study==='tripods')
    if(compare){
      $('[data-scene=stand]',el).ariaPressed=String(!night)
      $('[data-scene=wall]',el).ariaPressed=String(night)
    }
    const direct=camera?interview('D24',696).href:parked?hearLazar(key,1495):
      key==='shutter'&&!night?hearLazar(key,3610):sourceLink(key,ref,panel)
    const i=filmOrder.indexOf(key),next=filmOrder[i+1]
    const also=(ref==='LV26'||ref==='GSP26'||ref==='VR26')&&times[key]
    const light=$<HTMLButtonElement>('[data-scene=light]',el)
    light.hidden=compare||!shutter.hidden||!rim.hidden||!hasNight
    light.ariaLabel=light.dataset.tooltip=night?'Switch to daylight':'See after dark'
    light.innerHTML=icon(night?Sun:Moon,18)
    $<HTMLButtonElement>('[data-scene=prev]',el).disabled=i===0
    const forward=$<HTMLButtonElement>('.scene-next',el)
    forward.ariaLabel=next?'Next scene · '+notes[next].title:'Explore the 360° tour'
    forward.innerHTML=next?`${photo(next)}<span><small class="mono">Next scene</small>${notes[next].title}</span>${icon(ArrowRight,19)}`:
      `<span>Explore the 360° tour</span>${icon(Check,19)}`
    const cue=passages.find(item=>!item.href&&item.scene===key)
    const timing=cue?`<button data-scene="times" class="scene-time" aria-label="Find this in S4 around ${cue.at}" aria-haspopup="dialog">${icon(Clock3,13)}${cue.at}</button>`:''
    $('.scene-caption',el).innerHTML=`<div class="mono"><b>${two(i+1)} <span>/ ${two(filmOrder.length)}</span></b><i></i>${sites[id].title}${timing}</div>
       <h2>${title}</h2><p>${copy}</p>
       <div class="scene-refs"><a href="${direct}" target="_blank" rel="noopener noreferrer">${also&&ref==='LV26'?'Vendittelli':credit}${icon(ArrowUpRight,14)}</a>
       ${also?`<a class="scene-flag" href="${hearLazar(key)}" target="_blank" rel="noopener noreferrer">${ref==='VR26'?'VR review · 5:52':ref==='GSP26'?'DEBRIEFED':'Bob Lazar'}${icon(ArrowUpRight,14)}</a>`:''}
       ${key==='cylinders'?`<a class="scene-flag" href="#model/exploded@-32,-26,5.4~bore">${icon(Crosshair,16)} Cylinder</a>`:''}
       ${key==='block'?`<a class="scene-flag" href="#model/cutaway@-24,32,2.53~1997~block">${icon(Crosshair,16)} Cut edge</a>`:''}
       ${key==='reader'?`<a class="scene-flag" href="${checkInPath}">${icon(ScanLine,16)} Check in</a>`:''}
       ${key==='crown'?`<a class="scene-flag" href="#model/52.75ft">${icon(Crosshair,16)} Dimensions</a>`:''}
       ${compare||key==='flag'?`<a class="scene-flag" href="#walk/stairs@flag,1.78,1.8${night?',night':''}">${icon(Eye,16)} Flag sightline</a>`:''}</div>`
    for(const list of ['.scene-track','.scene-list']){
      for(const [j,b] of $$(list+' button',el).entries()){
        b.classList.toggle('seen',j<i)
        if(i===j)b.setAttribute('aria-current','step')
        else b.removeAttribute('aria-current')
      }
    }
  }
  async follow(hash:string){
    if(this.menuOpen)this.menu.close()
    const target=readFilm(hash),seq=++this.seq
    const {name,id,night}=target
    const pose=target.study==='lean'&&!has('lean','atlas')?landing.pose:target.pose
    const study=target.study&&has(target.study,'atlas')?target.study:undefined
    const panel=target.panel&&available(target.panel,'f')?target.panel:undefined
    const previous=this.key
    this.key=name
    this.atEntry=name==='entry'?entryAngle(pose):'doorway'
    this.pending=true
    clearTimeout(this.idle)
    delete this.el.dataset.scene
    this.el.setAttribute('aria-busy','true')
    const alternate=name==='arch'||name==='cells'
    const comparing=alternate&&previous===name
    if(panel!=='blue'){this.ink?.remove();this.ink=undefined}
    if(!comparing)this.caption(id,night,study,panel)
    if(hash===timesLink)this.index('times')
    if(hash===reviewLink)this.index('review')
    const tour=this.tour
    if(tour.ready&&!tour.busy&&tour.id===id&&tour.night===night&&(!tour.panel||alternate)&&study===tour.study){
      // A link rounds each coordinate to two decimal places. Switching
      // states at this bearing needs no trip back to the same camera.
      if(Math.abs(delta(tour.pose.yaw-pose.yaw))<.00501&&Math.abs(tour.pose.pitch-pose.pitch)<.00501&&
        Math.abs(tour.pose.zoom-pose.zoom)<.00501)tour.stopLook()
      else await tour.look(pose,performance.now()-this.arrived<1200?164:300)
    }else await tour.go(id,{pose,night,remember:false,study,front:panel})
    if(this.seq!==seq)return
    if(alternate&&tour.id===id&&tour.ready&&tour.panel!==panel){
      await tour.variant((panel??tour.panel)!,true)
      if(this.seq!==seq)return
    }
    this.pending=false
    this.el.removeAttribute('aria-busy')
    if(tour.id!==id||!tour.ready||tour.study!==study||tour.panel!==panel||night!==tour.night){
      this.key=previous
      this.el.dataset.scene=previous
      this.writing()
      this.caption(tour.id,tour.night,tour.study,tour.panel)
      history.replaceState(null,'',filmLink(previous,tour.pose,tour.night,tour.panel??tour.study,tour.id))
      return
    }
    if(comparing)this.caption(id,night,study,panel)
    this.writing()
    this.arrived=performance.now()
    this.el.dataset.scene=name
    document.title='S4 · '+notes[name].title+' — Area 51 Atlas'
    const next=scenes[filmOrder[filmOrder.indexOf(name)+1]]
    const forward=next&&(next.study&&has(next.study,'atlas')?next.study:next.id)
    if(forward&&!this.menuOpen)warmCard(source(forward,next.night))
    // Give the current photograph a paint before using any spare network
    // capacity for comparisons. Rapid steps cancel the entire pending batch.
    this.idle=window.setTimeout(()=>{
      if(this.seq!==seq||saveData()||document.hidden||this.el.hidden||this.menuOpen)return
      if(name==='arch')tour.prepareView(panel==='clear'?'blue':panel==='blue'?'arch':'clear')
      if(name==='cells'&&!panel)tour.prepareView('fold')
      if(name==='stairs'||hasShutter(name))void tour.preloadView(id,pose,!night)
      if(name==='flag'&&has('lean','atlas')){
        const other=study?landing:scenes.flag
        void tour.preloadView(other.study??other.id,other.pose,false)
      }
      const other=secondView[name]?.view
      if(other){
        const alt=id===other.id?scenes[name]:other
        void tour.preloadView(alt.id,alt.pose,night)
      }
      if(name==='lamps'||name==='exit'){
        const alt=study?id:name==='lamps'?'tripods':'cabinet'
        if(has(alt,'atlas'))void tour.preloadView(alt,pose,false)
      }
      if(forward)void tour.preloadView(forward,next.pose,next.night)
    },155)
  }
  dispose(){
    this.seq++
    clearTimeout(this.idle)
    if(this.menuOpen)this.menu.close()
    this.controller.abort()
    this.el.remove()
    document.body.classList.remove('reading-scenes')
    document.title='Area 51 Atlas — '+sites[this.tour.id].title
  }
}
