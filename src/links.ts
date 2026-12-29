import { isStop, type Stop } from './route.ts'
import { clamp, delta, type Pose } from './space.ts'

import lighting from '../tools/studio/lighting.json' with {type:'json'}

export const evening=(id:string)=>Object.hasOwn(lighting,id)
export const panoramaId=(id:string,night:boolean)=>night&&evening(id)?'night-'+id:id

export function current(hash:string):{id:Stop,pose?:Pose,arch?:true,night?:true}{
  const [site,raw]=hash.replace(/^#\/?/,'').split('@')
  const id=isStop(site)?site:'hangar'
  if(!raw||id!==site)return {id}
  const parts=raw.split(',')
  const arch=id==='cabin'&&parts[3]==='arch'&&parts.length===4
  const night=evening(id)&&parts[3]==='night'&&parts.length===4
  if(arch||night)parts.pop()
  const values=parts.map(n=>n===''?NaN:Number(n))
  if(values.length!==3||!values.every(Number.isFinite))return {id}
  return {id,...(arch?{arch:true as const}:night?{night:true as const}:{}),pose:{yaw:delta(values[0]),pitch:clamp(values[1],-89.9,89.9),zoom:clamp(values[2],.73,3.7)}}
}
export function bookmark(id:Stop,p:Pose,arch=false,night=false){
  return '#'+id+'@'+[delta(p.yaw),p.pitch,p.zoom].map(n=>Math.round(n*100)/100).join(',')+(arch&&id==='cabin'?',arch':night&&evening(id)?',night':'')
}
export const isGuide=(hash:string)=>hash==='#guide'||hash.startsWith('#guide/')

export const checkInPath='#walk/corridor@reader'
export const sightPath='#walk/stairs@flag,'
export const isSight=(hash:string)=>hash.startsWith(sightPath)

export function sharedPanel(hash:string){
  if(hash.startsWith('#walk/'))return 'walk'
  if(hash==='#research'||hash.startsWith('#research/'))return 'research'
  if(hash==='#model'||hash.startsWith('#model/'))return 'model'
  if(hash==='#flight/below'||hash.startsWith('#flight/below@'))return 'below'
  if(hash==='#flight'||hash.startsWith('#flight/'))return 'flight'
}
/** A full-screen model owns the first frame. Panorama, walk and translucent
 * reading panels use the opening photograph while their controls load. */
export function studioLink(hash:string){
  const panel=sharedPanel(hash)
  return panel==='flight'||panel==='below'||panel==='model'||isSight(hash)
}
