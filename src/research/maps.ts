import { $, $$, icon, tool, thumbnail } from '../ui'
import { X, CircleCheck, ChevronRight, LocateFixed, Map, List, ArrowUpRight, PlaneTakeoff, Box, Footprints } from 'lucide'
import { order, sites, numberOf, bearing, type Stop } from '../route'
import type { Tour } from '../tour'
import { diagram, chapters, chapter, chapterIds, type Chapter } from './plans'
import './maps.css'

function layout(tour:Tour){
  const count=order.filter(id=>tour.visited(id)).length
  return `<section class="map-book notebook">
    <div class="book-header">
      <h2 id="panel-title">Locations</h2>
      <nav class="book-switch" aria-label="Tour areas">
        ${chapterIds.map(id=>`<button data-chapter="${id}" ${id===chapter(tour.id)?'autofocus':''}>${chapters[id].name}</button>`).join('')}
      </nav>
      <div class="header-end">
        <span class="progress-label">${icon(Footprints,17)} ${count} of ${order.length} visited</span>
        ${tool('close','Return to tour',X,'dismiss')}
      </div>
    </div>
    <div class="map-content">
      <div class="plan-toolbar">
        <span class="progress-label">${icon(Footprints,16)} ${count} of ${order.length} visited</span>
        <button data-toggle="plan">${icon(Map,15)} Show plan</button>
      </div>
      <div class="route-column"><nav aria-label="Locations in this area" class="route-list read-scroller"></nav><div class="route-next"></div></div>
      <div class="blueprint"></div>
      <div class="plan-preview" aria-live="polite"></div>
    </div>
  </section>`
}
function list(tour:Tour,id:Stop){
  const current=tour.id===id
  const done=tour.visited(id)
  return `<button class="station" data-act="${id}" ${current?'aria-current="location"':''}>
    <span class="mono">${numberOf(id)}</span>
    ${thumbnail(id)}
    <span class="station-text"><b>${sites[id].title}</b>
    <small>${current?'You are here':sites[id].era}</small></span>
    <span class="station-symbol ${done?'seen':''}">${icon(current?LocateFixed:done?CircleCheck:ChevronRight,17)}</span>
    ${done&&!current?'<span class="sr-only">Visited</span>':''}
  </button>`
}
function dot(tour:Tour,id:Stop,[x,y]:number[]){
  const here=id===tour.id
  return `<button data-act="${id}" aria-label="${sites[id].title}" ${here?'aria-current="location"':''}
    style="--x:${x/7.6}%;--y:${y/6.06}%;--direction:${(here?tour.pose.yaw:0)+bearing(id)}deg"
    class="dot${tour.visited(id)?' seen':''}${x<150?' near-left':x>570?' near-right':''}">
    <span>${numberOf(id)}</span><b>${sites[id].title}</b></button>`
}
function plan(c:Chapter,tour:Tour){
  const {title,caption,points}=chapters[c]
  return `<div class="sheet-label mono"><i></i>${title}</div>
    <div class="plan-map">
      ${diagram(c)}
      ${Object.entries(points).map(([id,pt])=>dot(tour,id as Stop,pt)).join('')}
    </div>
    <span class="map-key">${caption}</span>
  `
}

export function locations(root:HTMLDialogElement,tour:Tour,open:()=>void,signal:AbortSignal){
  root.innerHTML=layout(tour)
  const content=$('.map-content',root)
  const rows=$('.route-list',root)
  const graph=$('.blueprint',root)
  const footer=$('.route-next',root)
  const toggle=$('[data-toggle]',root)
  const preview=$('.plan-preview',root)
  function previewStation(id:Stop){
    const button=$('.dot[data-act="'+id+'"]',graph)
    for(const dot of $$('.dot',graph))dot.classList.toggle('selected',dot===button)
    preview.innerHTML=list(tour,id)
    $('.station-symbol',preview).innerHTML=icon(ArrowUpRight,20)
  }
  graph.addEventListener('click',e=>{
    const dot=(e.target as Element).closest<HTMLElement>('.dot')
    if(!dot||!preview.offsetWidth||dot.classList.contains('selected'))return
    e.stopPropagation()
    previewStation(dot.dataset.act as Stop)
  })
  function focusCurrent() {
    const here=$('[aria-current]',rows)
    if(here)here.scrollIntoView({block:'nearest',behavior:'instant'})
    else rows.scrollTop=0
  }
  let warmTimer=0,version=0
  function visibleStops(){
    const ticket=++version
    clearTimeout(warmTimer)
    warmTimer=window.setTimeout(async()=>{
      // A phone has no hover state. Use the visible list after scrolling
      // has stopped, requesting one small base at a time while it is open.
      const box=rows.getBoundingClientRect()
      if(!box.width||!box.height)return
      const choices=$$('.station:not([aria-current])',rows).filter(row=>{
        const rect=row.getBoundingClientRect()
        return rect.top>=box.top-1&&rect.bottom<=box.bottom+1
      })
      for(const button of choices.slice(0,5)){
        if(signal.aborted||ticket!==version||!root.open||tour.busy)break
        await tour.preload(button.dataset.act!)
      }
    },190)
  }
  rows.addEventListener('scroll',visibleStops,{passive:true,signal})
  signal.addEventListener('abort',()=>clearTimeout(warmTimer),{once:true})
  function select(c:Chapter){
    const ids=Object.keys(chapters[c].points) as Stop[]
    rows.innerHTML=ids.map(id=>list(tour,id)).join('')
    graph.innerHTML=plan(c,tour)
    previewStation(ids.includes(tour.id)?tour.id:ids[0])
    const next=c==='airfield'?'s4':c==='s4'?'sport':'airfield'
    const link=c==='sport'?['model',Box,'Explore 3D model'] as const:c==='s4'?['flight',PlaneTakeoff,'Test flight'] as const:null
    footer.innerHTML=`
      ${link?`<button data-act="${link[0]}">${icon(link[1],17)} ${link[2]} ${icon(ArrowUpRight,16)}</button>`:''}
      <button data-change="${next}">Next area <b>${chapters[next].name}</b>${icon(ChevronRight,16)}</button>`
    for(const b of $$('[data-chapter]',root))b.ariaPressed=String(b.dataset.chapter===c)
    focusCurrent()
    visibleStops()
  }
  toggle.onclick=()=>{
    const show=content.classList.toggle('plan-open')
    toggle.innerHTML=show?icon(List,16)+' Show list':icon(Map,16)+' Show plan'
    focusCurrent()
    visibleStops()
  }
  content.addEventListener('pointerover',e=>{
    const id=(e.target as Element).closest<HTMLElement>('.dot,.station')?.dataset.act
    for(const b of $$('.dot,.station',content))b.classList.toggle('highlight',b.dataset.act===id)
  })
  content.addEventListener('pointerleave',()=>$$('.highlight',content).forEach(b=>b.classList.remove('highlight')))
  root.addEventListener('click',e=>{
    const button=(e.target as Element).closest<HTMLElement>('[data-chapter],[data-change]')
    const name=button?.dataset.chapter||button?.dataset.change
    if(!name)return
    select(name as Chapter)
    if(button?.dataset.change)$(`[data-chapter="${name}"]`,root).focus()
  },{signal})
  select(chapter(tour.id))
  open()
  focusCurrent()
}
