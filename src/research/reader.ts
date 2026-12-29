import { filmAt,filmOrder } from '../filmRoute'
import { asset } from '../assets'
import { shareView } from '../sharing'
import { citedIn, readResearch, sourceLink, sectionLink, type Reading } from './links'
import { $, $$, icon, tool, path, available, has, thumbnail } from '../ui'
import { X, Check, ArrowUpRight, ArrowRight, ArrowLeft, BookOpen, BookMarked, Download, Search, ChevronDown,
  ExternalLink, PanelTopOpen, Library, Box, Ruler, FileText, MapPin, Link2, PlaneTakeoff, Footprints, FileJson, Layers, Undo2 } from 'lucide'
import { evidence, groups, keys, checked, type Key } from '../evidence'
import { sites, numberOf, two, type Stop } from '../route'
import { facility, craft, conflicts, meanings, type Field, type Topic, type Guide } from './specs'
import { reading, scope } from './method'
import { chapter } from './plans'
import { profile } from './profile'
import './reader.css'

const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const coverImage=(id:Stop)=>has(id,'still')?`<img src="${path(id,has(id,'fit')?'fit.webp':available(id,'f')?'f.webp':'card.webp')}" alt="">`:''
const tabNames=['Facility','Sport Model','Sources'] as const
const credits=(refs:Key[])=>`<div class="citations">${refs.map(k=>`<button data-cite="${k}" aria-haspopup="dialog" aria-label="Source ${k} · ${esc(evidence[k].title)}">${k}</button>`).join('')}</div>`
const byline=(k:Key)=>`<span class="src-number">${k}</span><span class="ref-by">${esc(evidence[k].by)}</span>`
const visit=(id:Stop)=>`<button class="visit" data-act="${id}">${icon(MapPin,15)} ${sites[id].title} ${icon(ArrowUpRight,15)}</button>`
const badge=(name:string)=>`<span class="origin" data-from="${name}"><i></i>${name}</span>`
const pdf=(g:Guide)=>`<a class="download" download="area-51-atlas-${g.slug}.pdf" href="${asset('./specs/'+g.slug+'.pdf')}" aria-label="Download ${esc(g.title)} as PDF">${icon(Download,16)}<span>Download PDF</span></a>`
const register=()=>`<a class="download" download="area-51-atlas-sources.json" href="${asset('./specs/evidence.json')}" aria-label="Download the evidence register as JSON">${icon(FileJson,16)}<span>Download JSON</span></a>`

const copyLink=(link:string,what:string)=>
  `<button class="reading-link" data-reading="${link}" aria-label="Copy ${what} link" title="Copy ${what} link">${icon(Link2,16)}<span role="status">Copy link</span></button>`

async function share(button:HTMLElement){
  const saved=await shareView(button.dataset.reading!)
  if(!button.isConnected)return
  const label=$('span',button)
  label.textContent=saved||'Copied'
  button.querySelector('svg')!.outerHTML=icon(saved?Link2:Check,16)
  window.setTimeout(()=>{
    label.textContent='Copy link'
    button.querySelector('svg')!.outerHTML=icon(Link2,16)
  },2600)
}

function context(k:Key,expand:boolean){
  const uses=citedIn(k)
  if(!uses.length)return ''
  return `<details class="used-in"${expand?' open':''}>
    <summary>Cited in ${uses.length===1?'one section':uses.length+' sections'}</summary>
    ${uses.map(({tab,page,book,topic})=>`<button data-book="${tab}" data-page="${page}">
      <span>${book.title}</span> ${topic.name} ${icon(ArrowUpRight,15)}
    </button>`).join('')}
  </details>`
}

function record(k:Key,audit=false,expand=false){
  const {title,by,locator,url,use,group}=evidence[k]
  return `<article class="record" data-record="${k}">
    <div class="ref-meta"><span class="src-number">${k}</span>${group}${copyLink(sourceLink(k),'source '+k)}</div>
    <h4><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)} ${icon(ExternalLink,16)}</a></h4>
    <div class="ref-by">${esc(by)}</div>
    <p>${esc(use)}</p>
    <div class="locator">${icon(BookMarked,16)}<span>${esc(locator)}</span></div>
    <a class="visit" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open ${new URL(url).hostname.replace(/^www\./,'')} ${icon(ArrowUpRight,16)}</a>
    ${audit?context(k,expand):''}
  </article>`
}
function cite(root:HTMLDialogElement,k:Key){
  const credit=document.createElement('dialog')
  credit.className='credit'
  credit.setAttribute('aria-label','Source '+k)
  credit.innerHTML=`<div class="notebook">
    <div class="cover-line"><div class="strap mono">${icon(Library,16)} Source note</div>
      <button aria-label="Back to reading" class="round dismiss glass" autofocus>${icon(X,18)}</button>
    </div>
    <div class="read-scroller">${record(k)}</div>
  </div>`
  root.append(credit)
  credit.addEventListener('click',e=>{
    e.stopPropagation()
    const copy=(e.target as Element).closest<HTMLElement>('[data-reading]')
    if(copy)void share(copy)
    else if(e.target===credit||(e.target as Element).closest('.dismiss'))credit.close()
  })
  credit.addEventListener('keydown',e=>e.stopPropagation())
  credit.addEventListener('close',()=>credit.remove(),{once:true})
  credit.showModal()
}
function panelTop(title:string,nested:boolean){
  return `<div class="cover-line">
    <div class="strap mono">${icon(BookOpen,16)}${title}</div>
    ${tool('close',nested?'Back':'Return to tour',X,'dismiss')}
  </div>`
}
function notes(id:Stop){
  const s=sites[id]
  const g=chapter(id)==='sport'?'craft-guide':'facility-guide'
  const actions=id==='hangar'||id==='hatch'?`<button class="white" data-act="board">Enter craft ${icon(ArrowUpRight,16)}</button>`:
    ['papoose','threshold','court'].includes(id)?`<button class="white" data-act="flight">${icon(PlaneTakeoff,16)} Test flight</button>`:
    ['cabin','seat','reactor','lower','rim','gallery','stairs','cylinder'].includes(id)?`<button class="white" data-act="model">${icon(Box,16)} 3D model</button>`:''
  return `<section class="notebook notes-book">
    ${panelTop('Location '+numberOf(id),false)}
    <div class="read-scroller">
      <div class="book-pad">
        <h2 id="panel-title">${s.title}</h2>
        <div class="note-meta">${badge(s.source)} <span>${s.era}</span></div>
        <p class="lead">${s.note}</p>
        <h3>Reconstruction notes</h3>
        <p>${s.interpretation}</p>
        <div class="guide-actions">${id==='stairs'?'<a class="visit" href="#walk/stairs@flag,1.78,1.8">'+icon(Footprints,16)+' Test the flag sightline</a>':''}${actions}<button data-act="${g}">${icon(FileText,16)} ${g==='craft-guide'?'Craft':'Facility'} specification</button>
          <button data-act="measure">${icon(Ruler,16)} Measure distance</button>
          <button data-act="copy">${icon(Link2,16)} Copy view link</button>
        </div>
        <div role="status" class="link-status"></div>
        ${filmAt(id)||['cylinder','annex','driver'].includes(id)?'<a class="film-link visit" href="#research/facility/film">'+icon(Layers,16)+' Inside the S4 reconstruction '+icon(ArrowUpRight,14)+'</a>':''}
        <h3>Sources</h3>
        <div class="ref-list">
          ${s.refs.map(k=>`<button data-cite="${k}" aria-haspopup="dialog">${byline(k)}${icon(PanelTopOpen,15)}</button>`).join('')}
        </div>
        <button data-act="${s.next}" class="next-site">
          ${thumbnail(s.next)}
          <span><small>Continue to</small>${sites[s.next].title}</span>${icon(ArrowRight,19)}
        </button>
      </div>
    </div>
  </section>`
}
function entry(f:Field){
  return `<article class="field">
    <div class="field-title"><h4>${f.feature}</h4><strong>${f.value}</strong>${badge(f.origin)}</div>
    <div class="field-body"><p>${f.detail}</p>${credits(f.refs)}
      ${f.view?`<a href="#${esc(f.view)}" class="field-view visit" aria-label="View ${esc(f.feature.toLowerCase())} in the tour">${icon(MapPin,15)} See in the tour ${icon(ArrowUpRight,14)}</a>`:''}
    </div>
  </article>`
}
function flightNotes(){
  const t=facility.topics.find(a=>a.id==='flight')!
  return `<section class="notebook notes-book flight-book">
    ${panelTop('Flight notes',true)}
    <div class="read-scroller"><div class="book-pad">
      <h2 id="sub-title">${t.name}</h2>
      <p class="lead">${t.lead}</p>
      ${t.fields.map(entry).join('')}
      <div class="guide-actions">
        <button class="white" data-act="close">${icon(Undo2,15)} Back to flight</button>
        ${document.querySelector('.under')?'':'<button data-act="below">'+icon(Footprints,16)+' Walk below</button>'}
        ${visit('papoose')}
      </div>
    </div></div>
  </section>`
}

function cover(g:Guide){
  const isCraft=g===craft
  return `<div class="feature-cover">
      ${coverImage(g.cover)}
      <div>
        <div class="strap mono">Specification ${g.number}</div>
        <h3>${g.title}</h3>
      </div>
    </div>
    <div class="reader-pad">
      <div class="overview-data">${g.metrics.map(m=>`<div><span>${m.name}</span><strong>${m.value}</strong></div>`).join('')}</div>
      <p class="intro">${g.summary}</p>
      <div class="guide-actions">
        <button data-topic="1" class="white">Read specification ${icon(ArrowRight,16)}</button>
        ${isCraft?`<button data-act="model">${icon(Box,16)} 3D model</button>`:visit(g.cover)}
        ${copyLink(sectionLink(g),'specification')}
      </div>
      <div class="glossary">
        <h4>Reading the evidence</h4>
        ${Object.entries(meanings).map(([name,value])=>`<div>${badge(name)} <span>${value}</span></div>`).join('')}
      </div>
      ${pdf(g)}
    </div>`
}
function leaf(g:Guide,t:Topic,n:number){
  const last=n===g.topics.length
  return `<div class="topic-heading">
      <div class="strap mono">${g.title} · ${two(n)} / ${two(g.topics.length)}</div>
      <h3>${t.name}</h3>
      <p class="intro">${t.lead}</p>
      <div class="guide-actions">${t.id==='film'?`<a class="visit" href="#s4">${icon(Layers,16)} Explore ${filmOrder.length} scenes ${icon(ArrowUpRight,14)}</a><a class="visit" href="#s4/review">${icon(BookOpen,16)} Compare interviews ${icon(ArrowUpRight,14)}</a>`:visit(t.stop)}${t.id==='scale'?`<button data-act="compare">${icon(Ruler,16)} Compare sizes</button>`:t.id==='flight'?`<button data-act="flight">${icon(PlaneTakeoff,16)} Test flight</button><button data-act="below">${icon(Footprints,16)} Walk below</button>`:g===craft?`<button data-act="model">${icon(Box,16)} 3D model</button>`:''}${copyLink(sectionLink(g,t),'section')}</div>
    </div>
    <div class="reader-pad">
      ${t.id==='scale'?`<div class="profile-art">${profile('Cutaway',false)}<p>Section through the atlas model · crown height excludes the tip</p></div>`:''}
      ${t.fields.map(entry).join('')}
      <div class="page-turn">
        <button data-topic="${n-1}" aria-label="Previous section">${icon(ArrowLeft,16)} Back</button>
        ${last?`<button data-to-audit>Source audit ${icon(ArrowRight,16)}</button>`:`<button data-topic="${n+1}">${g.topics[n].name} ${icon(ArrowRight,16)}</button>`}
      </div>
    </div>`
}
function contents(g:Guide){
  const labels=['Overview',...g.topics.map(t=>t.name)]
  return `<div class="book-outline">
      <div class="mono">Specification ${g.number}</div>
      <nav aria-label="In this specification" class="read-scroller">
        ${labels.map((name,i)=>`<button data-topic="${i}">${i?`<span class="mono">${two(i)}</span>`:icon(Layers,16)} ${name}</button>`).join('')}
      </nav>
      <div class="book-detail">
        ${pdf(g)}
        <span>Reviewed ${checked}</span>
      </div>
    </div>
    <div class="quick-topic"><label>${icon(BookOpen,16)}<select aria-label="Go to section">
      ${labels.map((name,i)=>`<option value="${i}">${i?two(i)+' · ':''}${name}</option>`).join('')}
    </select>${icon(ChevronDown,16)}</label>${pdf(g)}</div>
    <div class="reader-leaf read-scroller" aria-live="polite" tabindex="0"></div>`
}
function methods(){
  return `<div class="findings">
    <div class="method-line"><div class="strap mono">Research method</div>${copyLink('#research/method','method')}</div>
    <h3>How we checked</h3>
    <p class="intro">${scope}</p>
    ${reading.map(m=>`<section><h4>${m.name}</h4><p>${m.copy}</p>${credits(m.refs)}</section>`).join('')}
    <h3>Conflicting accounts</h3>
    ${conflicts.map(m=>`<section><h4>${m.title}</h4><p>${m.body}</p>${credits(m.refs)}</section>`).join('')}
    <button data-back-to-list class="visit">${icon(ArrowLeft,16)} Back to sources</button>
  </div>`
}
function sourceList(){
  return `<div class="book-outline">
      <div class="mono">Source audit</div>
      <nav aria-label="Filter by source type" class="read-scroller">
        ${['All sources',...groups].map((name,i)=>`<button data-group="${i}">${name}<span class="source-total">${keys.filter(k=>!i||evidence[k].group===name).length}</span></button>`).join('')}
        <button data-group="-1">${icon(BookOpen,16)} How we checked</button>
      </nav>
      <div class="book-detail">
        ${register()}
        <span>Reviewed ${checked}</span>
      </div>
    </div>
    <div class="reader-leaf audit">
      <div class="source-search">
        <label class="search">${icon(Search,17)}<input type="search" name="q" autocapitalize="none" aria-label="Search sources" placeholder="Search sources"></label>
        <button class="method-link" data-group="-1">How we checked ${icon(ArrowUpRight,15)}</button>
        <label class="mobile-filter">
          <select aria-label="Filter sources">
            ${['All sources',...groups].map((name,i)=>`<option value="${i}">${name}</option>`).join('')}
            <option value="-1">How we checked</option>
          </select>${icon(ChevronDown,16)}
        </label>
      </div>
      <div class="results read-scroller" tabindex="0"></div>
    </div>`
}
function book(nested:boolean){
  return `<section class="notebook archive">
    <div class="book-header">
      <h2 id="${nested?'sub-title':'panel-title'}">Research</h2>
      <nav class="book-switch" aria-label="Research sections">
        ${tabNames.map((name,i)=>`<button data-tab="${i}">${icon([BookOpen,Box,Library][i],16)}${name}</button>`).join('')}
      </nav>
      <div class="header-end">
        ${nested?`<button class="back-to" data-act="close">${icon(Undo2,15)} Go back</button>`:''}
        ${tool('close',nested?'Back':'Return to tour',X,'dismiss')}
      </div>
    </div>
    <div class="reader"></div>
  </section>`
}
function browse(root:HTMLDialogElement,initial:Reading,signal:AbortSignal){
  const {tab:start,source}=initial
  let single=source
  const target=$('.reader',root)
  const pages=[0,0]
  let tab=start
  if(start<2)pages[start]=initial.page
  let group=initial.method?-1:0,lastGroup=0,query=''
  const items=keys.map(k=>({id:k,index:[k,...Object.values(evidence[k])].join(' ').toLowerCase()}))
  function topic(page:number,focus=true){
    const guide=tab?craft:facility
    pages[tab]=page
    for(const el of $$('nav [data-topic]',target)){
      if(el.dataset.topic===String(page))el.setAttribute('aria-current','page')
      else el.removeAttribute('aria-current')
    }
    const panel=$('.reader-leaf',target)
    panel.innerHTML=page===0?cover(guide):leaf(guide,guide.topics[page-1],page)
    panel.scrollTop=0
    $<HTMLSelectElement>('select',target).value=String(page)
    if(focus)panel.focus({preventScroll:true})
  }
  function search(){
    const results=$('.results',target)
    if(single){
      results.innerHTML=`<button class="visit see-all" data-clear>${icon(ArrowLeft,16)} Browse all sources</button>${record(single,true,true)}`
      results.scrollTop=0
      return
    }
    const terms=query.toLowerCase().trim().split(/\s+/)
    const found=items.filter(x=>(group===0||evidence[x.id].group===groups[group-1])&&terms.every(term=>x.index.includes(term)))
    const meta=group>0?groups[group-1]:'Sources'
    results.innerHTML=group<0?methods():`
      <div class="search-title">
        <div class="strap mono" role="status">${found.length} / ${keys.length} entries</div>
        <h3>${meta}</h3>
        ${query||group?'':`<p>${scope}</p>`}
        <div class="audit-actions">
          <button data-group="-1">How we checked ${icon(ArrowUpRight,15)}</button>${register()}
        </div>
      </div>
      ${found.length?found.map(a=>record(a.id,true)).join(''):`
        <div class="no-results"><h4>No matching sources</h4><p>Try another name, date or subject.</p>
          <button data-clear class="visit">Clear the search and filters ${icon(X,16)}</button></div>`}`
    results.scrollTop=0
  }
  function filter(index:number,retain=false){
    if(!retain)single=undefined
    group=index
    if(index>=0)lastGroup=index
    const input=$<HTMLInputElement>('input',target)
    input.value=query
    for(const se of $$('nav [data-group]',target))se.ariaPressed=String(!single&&se.dataset.group===String(group))
    const toggle=$('.method-link',target)
    toggle.innerHTML=group<0?icon(ArrowLeft,15)+' Sources':'How we checked '+icon(ArrowUpRight,15)
    toggle.dataset.group=String(group<0?lastGroup:-1)
    const select=$<HTMLSelectElement>('select',target)
    select.querySelector('[data-pinned]')?.remove()
    if(single){
      const chosen=new Option('Source '+single,'pinned',true,true)
      chosen.disabled=true
      chosen.dataset.pinned=single
      select.prepend(chosen)
    }else select.value=String(index)
    search()
  }
  function section(index:number){
    tab=index
    for(const b of $$('[data-tab]',root))b.ariaPressed=String(b.dataset.tab===String(index))
    target.innerHTML=index===2?sourceList():contents(index===0?facility:craft)
    if(index===2){
      const input=$<HTMLInputElement>('input',target)
      input.oninput=()=>{query=input.value;if(single||group<0)filter(0);else search()}
      filter(group,true)
    }else topic(pages[index],false)
    const select=$<HTMLSelectElement>('select',target)
    select.onchange=()=>index===2?filter(+select.value):topic(+select.value,false)
  }
  root.addEventListener('click',e=>{
    const button=(e.target as Element).closest('button')
    if(!button)return
    const a=button.dataset
    if(a.book!==undefined){
      const book=Number(a.book)
      pages[book]=Number(a.page)
      section(book)
      $('.reader-leaf',target).focus({preventScroll:true})
    }
    if(a.topic!==undefined)topic(+a.topic)
    if(a.tab!==undefined)section(+a.tab)
    if(a.toAudit!==undefined){single=undefined;group=0;query='';section(2);$('[data-tab="2"]',root).focus()}
    if(a.group!==undefined)filter(+a.group)
    if(a.backToList!==undefined){filter(lastGroup);$<HTMLInputElement>('input',target).focus()}
    if(a.clear!==undefined){query='';filter(0);$<HTMLInputElement>('input',target).focus()}
  },{signal})
  section(start)
  $(`[data-tab="${start}"]`,root).setAttribute('autofocus','')
}

export function read(root:HTMLDialogElement,id:Stop,key:string,nested:boolean,open:()=>void,signal:AbortSignal,link?:string){
  if(key==='notes')root.innerHTML=notes(id)
  else if(key==='flight-notes')root.innerHTML=flightNotes()
  else{
    root.innerHTML=book(nested)
    const start=key==='craft-guide'||(key==='research'&&chapter(id)==='sport')?1:0
    browse(root,link?readResearch(link):{tab:start,page:0},signal)
  }
  root.addEventListener('click',e=>{
    const copy=(e.target as Element).closest<HTMLElement>('[data-reading]')
    if(copy)void share(copy)
    const button=(e.target as Element).closest<HTMLElement>('[data-cite]')
    if(button)cite(root,button.dataset.cite as Key)
  },{signal})
  open()
}
