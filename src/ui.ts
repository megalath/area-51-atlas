import { asset } from './assets'
import type { IconNode } from 'lucide'
import { faces,atlasWidth,atlasHeight,front,guard,type Face,type Formats } from './space'
import { type Stop,sites } from './route'
import { panoramaId } from './links'

export const $ = <T extends HTMLElement=HTMLElement>(q:string,root:ParentNode=document) => root.querySelector<T>(q)!
export const $$ = <T extends HTMLElement=HTMLElement>(q:string,root:ParentNode=document) => [...root.querySelectorAll<T>(q)]
export function icon(data:IconNode, size=20, weight=1.8) {
  const tags=data.map(([name,attrs])=>'<'+name+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>')
  return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+weight+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+tags.join('')+'</svg>'
}
export function tool(action:string,label:string,shape:IconNode,extra='',size=19) {
  return `<button class="round glass ${extra}" data-act="${action}" aria-label="${label}" data-tooltip="${label}">${icon(shape,size)}</button>`
}
const previews=new Map<string,HTMLImageElement>()
export function thumbnail(stop:Stop,background=false,night=false){
  const id=source(stop,night)
  if(!has(id,'still'))return '<span class="pending">'+sites[stop].title+'</span>'
  const [left,top,right,bottom]=catalog[id].crop||[.04,.216,.96,.81]
  const w=front*(right-left),h=front*(bottom-top)
  const percent=(value:number)=>+(100*value).toFixed(3)+'%'
  const crop='width:'+percent(atlasWidth/w)+';height:'+percent(atlasHeight/h)+';left:'+percent(-(guard+left*front)/w)+';top:'+percent(-(guard+top*front)/h)
  return `<span class="thumbnail"><img data-small="${id}" ${background?'loading="lazy" fetchpriority="low"':''} draggable="false" alt="" src="${path(id,'card.webp')}" decoding="async" style="${crop}"></span>`
}
// Store detached image elements so old panels and their listeners can be
// reclaimed. The browser shares the decoded pixels with the visible crop.
document.addEventListener('load',event=>{
  const image=event.target
  if(!(image instanceof HTMLImageElement))return
  const id=image.dataset.small
  if(!id||previews.has(id)||image.naturalWidth!==640)return
  const copy=new Image()
  copy.src=image.src
  previews.set(id,copy)
},true)

export function miniature(id:string){
  const image=previews.get(id)
  if(image?.complete&&image.naturalWidth)return image
}
/** A collection thumbnail is already a complete miniature cube. On a
 * jump to a distant stop race it against the regular panorama. Reuse
 * cards already warming and avoid another request if the base has a lead. */
export function arrivalCard(id:string,cold:boolean){
  const cached=miniature(id)
  if(cached)return Promise.resolve(cached)
  if(document.hidden||saveData()||document.documentElement.hasAttribute('data-portable'))return
  if(cold)warmCard(id,true)
  const card=previews.get(id)
  if(!card)return
  card.fetchPriority='high'
  return card.decode().then(()=>card)
}
export function warmCard(id:string,selected=false){
  if(previews.has(id)||!has(id,'still')||saveData()||document.hidden)return
  const image=new Image()
  image.decoding='async'
  image.fetchPriority=selected?'high':'low'
  image.src=path(id,'card.webp')
  previews.set(id,image)
  image.onerror=()=>{if(previews.get(id)===image)previews.delete(id)}
}

type Detail=Formats&{faces:string,full:boolean,atlas:boolean,depth:boolean,still:boolean,crop?:number[]}
export type Catalog=Record<string,Detail>
export const path=(id:string,file:string)=>asset(`./tour/${id}/${file}`)
let catalog:Catalog={}
export async function readCatalog() {
  const response=await fetch(asset('./tour/catalog.json'),{cache:'no-cache'})
  if(!response.ok) throw new Error('The list of locations was unavailable.')
  catalog=await response.json()
}
export const has=(id:string,k:keyof Detail)=>Boolean(catalog[id]?.[k])
export const formats=(id:string):Formats|undefined=>catalog[id]
export const available=(id:string,face:Face)=>catalog[id]?.faces.includes(face)
export const complete=(id:string)=>faces.every(f=>available(id,f))
export function source(stop:string,night:boolean){
  const id=panoramaId(stop,night)
  return id!==stop&&has(id,'atlas')?id:stop
}

const status=$('.status')
let message=0
export function toast(text:string,duration=2600) {
  status.textContent=text
  status.classList.add('show')
  clearTimeout(message)
  message=window.setTimeout(()=>status.classList.remove('show'),duration)
}
const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
export function reduced() {
  return motion.matches || document.documentElement.dataset.motion==='reduce'
}
export const saveData=() => (navigator as Navigator & {connection?: {saveData:boolean}}).connection?.saveData===true

export function load(url:string,priority:'high'|'auto'|'low'='auto') {
  const img=new Image()
  img.decoding='async'
  img.fetchPriority=priority
  img.src=url
  return img.decode().then(()=>img)
}

export function ease(x:number) {return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}
export function animate(duration:number, frame:(t:number)=>boolean|void) {
  return new Promise<void>(resolve=>{
    if(!duration || reduced() || document.hidden){frame(1); resolve(); return}
    const start=performance.now()
    function tick(now:number){
      const x=Math.min(1,Math.max(0,(now-start)/duration))
      if(frame(x)===false||x===1) resolve()
      else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}
