import {Crosshair,Link2,Maximize2,Ruler as Scale,Undo2,X} from 'lucide'
import { $, $$, icon, load, path, toast } from '../ui'
import type {Tour} from '../tour'
import { sites } from '../route'
import { clamp, project, ray, spherical, type View } from '../space'
import { columns, distance, frame, inFrame, lengthLabel, pick, readRays, rows, rulerLink, type Mark } from './geometry'
import './ruler.css'

function markup(name:string){
  return `<div class="ruler-heading">
    <div class="ruler-title glass">${icon(Scale,18)}<div><span class="mono">Model ruler</span><strong>${name}</strong></div></div>
    <button class="round glass" data-act="end-ruler" aria-label="Close ruler" data-tooltip="Return to tour">${icon(X,19)}</button>
  </div>
  <svg class="ruler-line" aria-hidden="true"><path/><path/></svg>
  <i class="anchor" aria-hidden="true" hidden></i><i class="anchor b" aria-hidden="true" hidden></i>
  <i class="sight" aria-hidden="true">${icon(Crosshair,27,1.3)}</i>
  <div class="ruler-dock">
    <div class="ruler-tip">Select a surface in the panorama. Drag to look around.</div>
    <div class="ruler-card glass">
      <div class="reading" role="status" aria-live="polite" aria-atomic="true">
        <div class="mono">Reconstruction only</div>
        <output>Loading scale…</output>
      </div>
      <div class="ruler-actions">
        <button class="round" aria-label="Undo point" data-tooltip="Undo point" disabled>${icon(Undo2,18)}</button>
        <button class="round" aria-label="Fit points" data-tooltip="Fit points" disabled>${icon(Maximize2,17)}</button>
        <button data-act="copy" class="round" aria-label="Copy measurement link" data-tooltip="Copy link" disabled>${icon(Link2,18)}</button>
      </div>
    </div>
  </div>`
}

export class Ruler{
  private root=document.createElement('section')
  private life=new AbortController()
  private marks:Mark[]=[]
  private depth?:Uint8ClampedArray
  private dots:HTMLElement[]
  private line:SVGPathElement[]
  private controls:HTMLButtonElement[]
  private tip:HTMLElement
  private output:HTMLElement
  private caption:HTMLElement
  private tour:Tour

  constructor(tour:Tour,link:string){
    this.tour=tour
    const el=this.root
    el.id='ruler'
    el.ariaLabel='Measure two points on the reconstruction'
    el.innerHTML=markup(sites[tour.id].title)
    this.dots=$$('.anchor',el)
    this.line=Array.from(el.querySelectorAll<SVGPathElement>('.ruler-line path'))
    this.controls=$$<HTMLButtonElement>('.ruler-actions button',el)
    this.tip=$('.ruler-tip',el)
    this.output=$('output',el)
    this.caption=$('.reading .mono',el)
    $('#tour').append(el)
    document.body.classList.add('measuring')
    const viewport=tour.viewport
    viewport.setAttribute('aria-describedby','ruler')
    viewport.focus({preventScroll:true})
    const {signal}=this.life
    this.controls[0].onclick=()=>this.undo()
    this.controls[1].onclick=()=>{
      tour.stopLook()
      void tour.look(frame(tour.v,this.marks))
      viewport.focus({preventScroll:true})
    }
    viewport.addEventListener('pointermove',e=>{
      if(e.pointerType!=='touch'&&e.buttons===0)this.hover(e.clientX,e.clientY)
    },{signal})
    viewport.addEventListener('pointerleave',()=>this.update(tour.v),{signal})
    viewport.addEventListener('pointerdown',()=>{delete el.dataset.key;this.update(tour.v)},{signal})
    this.dots.forEach((dot,index)=>{
      let pointer=-1
      const drag=(e:PointerEvent)=>{
        if(pointer!==e.pointerId||!this.depth)return
        const v=tour.v
        const point=pick(this.depth,spherical(ray(v,clamp(e.clientX,5,v.width-5),clamp(e.clientY,5,v.height-5))))
        if(!point)return
        this.marks[index]=point
        this.show()
      }
      dot.addEventListener('pointerdown',e=>{
        if(e.button!==0||!e.isPrimary)return
        e.preventDefault()
        pointer=e.pointerId
        dot.setPointerCapture(pointer)
        dot.classList.add('held')
        tour.stopLook()
      },{signal})
      dot.addEventListener('pointermove',drag,{signal})
      dot.addEventListener('lostpointercapture',()=>{
        pointer=-1
        dot.classList.remove('held')
        this.save()
      },{signal})
    })
    // Keep the depth texture completely off the ordinary navigation path.
    this.read(link).catch(()=>{
      if(signal.aborted)return
      this.output.textContent='Scale unavailable'
      this.tip.textContent='Close the ruler and try again.'
    })
  }

  private async read(link:string){
    const texture=await load(path(this.tour.plate,'z.png'),'high')
    if(this.life.signal.aborted)return
    if(texture.naturalWidth!==columns||texture.naturalHeight!==rows)throw Error('Depth dimensions')
    const canvas=document.createElement('canvas')
    canvas.width=columns
    canvas.height=rows
    const ctx=canvas.getContext('2d',{alpha:false})!
    ctx.drawImage(texture,0,0)
    this.depth=ctx.getImageData(0,0,columns,rows).data
    const aims=readRays(link)
    const points=aims.map(aim=>pick(this.depth!,aim))
    if(points.every(m=>!!m))this.marks=points
    else toast('A point no longer falls on a surface. Select two new points.')
    this.show()
    if(this.marks.some(m=>!inFrame(this.tour.v,m)))void this.tour.look(frame(this.tour.v,this.marks),0)
  }

  private show(){
    const count=this.marks.length
    const [undo,fit,share]=this.controls
    undo.disabled=fit.disabled=count===0
    share.disabled=count<2
    this.root.dataset.points=String(count)
    const warning=this.marks.some(m=>m.edge)
    this.caption.textContent=count<2?'Reconstruction only':warning?'Estimate near an edge':'Model estimate'
    if(count===2){
      const [m,ft]=lengthLabel(distance(this.marks[0],this.marks[1]))
      this.output.innerHTML=`≈ ${m} <span>${ft}</span>`
      this.tip.textContent=warning?'Depth changes at an edge. Drag either point to adjust.':'Straight line between surfaces. Drag a point to adjust.'
    }else{
      this.output.textContent=count?'Select second point':'Select first point'
      this.tip.textContent=count?'Drag to pan. Pinch or scroll to zoom.':'Select two visible surfaces. Drag to look around.'
    }
    this.update(this.tour.v)
  }
  private hover(x:number,y:number){
    if(!this.depth||this.marks.length!==1)return
    delete this.root.dataset.key
    this.paint(this.tour.v,{x,y})
  }
  private paint(v:View,ghost?:{x:number,y:number}){
    const [a,b]=this.marks.map(m=>project(v,m.point))
    const end=b||ghost
    const stroke=a&&end?`M${a.x},${a.y}L${end.x},${end.y}`:''
    this.root.classList.toggle('aiming',!!ghost)
    for(const line of this.line)line.setAttribute('d',stroke)
    for(const [i,p] of [a,end].entries()){
      const marker=this.dots[i]
      marker.hidden=!p||p.x<0||p.y<0||p.x>v.width||p.y>v.height
      if(p&&!marker.hidden)marker.style.transform=`translate3d(${p.x}px,${p.y}px,0)`
    }
  }
  update(v:View){
    this.paint(v,this.root.dataset.key&&this.marks.length===1?{x:v.width/2,y:v.height/2}:undefined)
  }
  select(x:number,y:number){
    if(!this.depth)return
    this.tour.stopLook()
    const point=pick(this.depth,spherical(ray(this.tour.v,x,y)))
    if(!point){toast('Choose a nearer surface in the model.');return}
    if(this.marks.length===2)this.marks=[]
    this.marks.push(point)
    this.show()
    this.save()
  }
  private undo(){
    if(!this.marks.length)return
    this.marks.pop()
    this.show()
    this.save()
    this.tour.viewport.focus({preventScroll:true})
  }
  key(e:KeyboardEvent){
    if(e.key==='Backspace'){e.preventDefault();if(!e.repeat)this.undo();return}
    if(e.target instanceof HTMLButtonElement)return
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key)){
      this.root.dataset.key='true'
      this.update(this.tour.v)
      if(e.key===' '||e.key==='Enter'){
        e.preventDefault()
        if(!e.repeat)this.select(this.tour.v.width/2,this.tour.v.height/2)
      }
    }
  }
  private save(){
    if(!this.life.signal.aborted&&location.hash.startsWith('#measure/'))
      history.replaceState(null,'',this.link())
  }
  link(){
    return rulerLink(this.tour.id,this.tour.pose,this.tour.arch,this.marks,this.tour.night)
  }
  dispose(){
    this.life.abort()
    this.root.remove()
    this.tour.viewport.removeAttribute('aria-describedby')
    document.body.classList.remove('measuring')
    this.tour.request()
  }
}
