import { asset } from './assets'
import type { Stop } from './route'
import {arrivalSet,backdrop,hasCharts,lightingSet} from './walk/sets'
import { saveData } from './ui'
import { discardWalk,waitingWalk } from './walk/standby'

/** Start the binary requests before loading Three.js and creating a graphics
 * context. The browser hands these responses directly to fetch and FileLoader. */
function hint(path:string,as:'image'|'fetch',signal:AbortSignal){
  if(document.documentElement.hasAttribute('data-portable'))return
  const link=document.createElement('link')
  link.rel='preload'
  link.as=as
  if(as==='fetch')link.crossOrigin='anonymous'
  link.href=asset(path)
  document.head.append(link)
  signal.addEventListener('abort',()=>link.remove(),{once:true})
}

export function preloadStudio(flight:boolean,signal:AbortSignal,below=false){
  discardWalk()
  if(saveData()||document.hidden)return
  hint('./model/'+(flight?'flight':'sport')+'.bin','fetch',signal)
  hint('./model/'+(flight?'outdoors':'bay')+'-specular.webp','image',signal)
  if(below)hint('./model/dusk.webp','image',signal)
}

// Keep the first requests independent of JS parsing and GPU creation. A
// Response body belongs to one reader. Hand it over only once, and drop
// abandoned entries when the user closes the panel or switches modes.
const primed=new Map<string,Promise<Response>>()
export function walkAsset(name:string,signal:AbortSignal,background=false) {
  const pending=primed.get(name)
  if(pending){
    primed.delete(name)
    return pending
  }
  // A newly requested room must take priority over optional upgrades.
  return fetch(asset('./walk/'+name),{signal,priority:background?'low':'auto'})
}

export function preloadWalk(id:Stop,signal:AbortSignal,night=false){
  if(waitingWalk(night)||saveData()||document.hidden||document.documentElement.hasAttribute('data-portable'))return
  const area=arrivalSet(id)
  const set=lightingSet(area,night)
  const sky=backdrop(area,night)
  const maps=['grain-quick','floor-quick','tuff-quick',set+'-light-quick',area+'-props-quick',set+'-irradiance-quick']
  if(sky)maps.push(sky+'-quick')
  if(hasCharts(area))maps.push(set+'-contacts')
  for(const f of [set+'-quick.bin','film.bin',...maps.map(k=>k+'.webp')]){
    // Let the controls and camera module reach the browser first.
    const task=fetch(asset('./walk/'+f),{signal,priority:'low'})
    primed.set(f,task)
    const clear=()=>{if(primed.get(f)===task)primed.delete(f)}
    task.catch(clear)
    signal.addEventListener('abort',clear,{once:true})
  }
}
