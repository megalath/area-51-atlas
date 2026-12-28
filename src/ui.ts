import { asset } from './assets'
import type { IconNode } from 'lucide'
import { faces, type Face } from './space'
import { type Stop,sites } from './route'

export const $ = <T extends HTMLElement=HTMLElement>(q:string,root:ParentNode=document) => root.querySelector<T>(q)!
export const $$ = <T extends HTMLElement=HTMLElement>(q:string,root:ParentNode=document) => [...root.querySelectorAll<T>(q)]
export function icon(data:IconNode, size=20, weight=1.8) {
  const tags=data.map(([name,attrs])=>'<'+name+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>')
  return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+weight+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+tags.join('')+'</svg>'
}
export function tool(action:string,label:string,shape:IconNode,extra='',size=19) {
  return `<button class="round glass ${extra}" data-act="${action}" aria-label="${label}" data-tooltip="${label}">${icon(shape,size)}</button>`
}
export function thumbnail(id:Stop){
  return has(id,'still') ? `<img draggable="false" alt="" src="${path(id,'card.webp')}" decoding="async">` : `<span class="pending">${sites[id].title}</span>`
}

type Detail={faces:string,arrival:boolean,atlas:boolean,depth:boolean,still:boolean}
export type Catalog=Record<string,Detail>
export const path=(id:string,file:string)=>asset(`./tour/${id}/${file}`)
let catalog:Catalog={}
export async function readCatalog() {
  const response=await fetch(asset('./tour/catalog.json'),{cache:'no-cache'})
  if(!response.ok) throw new Error('The list of locations was unavailable.')
  catalog=await response.json()
}
export const has=(id:string,k:keyof Detail)=>Boolean(catalog[id]?.[k])
export const available=(id:string,face:Face)=>catalog[id]?.faces.includes(face)
export const complete=(id:string)=>faces.every(f=>available(id,f))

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
