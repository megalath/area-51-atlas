import { asset } from './assets'
import type { Stop } from './route'
import { saveData } from './ui'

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

export function preloadStudio(flight:boolean,signal:AbortSignal){
  if(saveData()||document.hidden)return
  hint('./model/'+(flight?'flight':'sport')+'.glb','fetch',signal)
  hint('./model/'+(flight?'outdoors':'bay')+'-specular.webp','image',signal)
}

export function preloadWalk(id:Stop,signal:AbortSignal){
  if(saveData()||document.hidden)return
  const set=['briefing','lab','cylinder','corridor','passage'].includes(id)?'work':'bay'
  const maps=['grain-quick','floor-quick','tuff-quick','basin',
    set+'-light',set+'-props-quick',set+'-irradiance',set+'-contacts']
  for(const f of [set+'-quick.bin','film.bin',...maps.map(k=>k+'.webp')]){
    hint('./walk/'+f,'fetch',signal)
  }
}
