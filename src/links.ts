import { isStop, type Stop } from './route.ts'
import { clamp, delta, type Pose } from './space.ts'

export function current(hash:string):{id:Stop,pose?:Pose,arch?:true}{
  const [site,raw]=hash.replace(/^#\/?/,'').split('@')
  const id=isStop(site)?site:'hangar'
  if(!raw||id!==site)return {id}
  const parts=raw.split(',')
  const arch=id==='cabin'&&parts[3]==='arch'&&parts.length===4
  if(arch)parts.pop()
  const values=parts.map(n=>n===''?NaN:Number(n))
  if(values.length!==3||!values.every(Number.isFinite))return {id}
  return {id,...(arch?{arch:true as const}:{}),pose:{yaw:delta(values[0]),pitch:clamp(values[1],-89.9,89.9),zoom:clamp(values[2],.73,3.7)}}
}
export function bookmark(id:Stop,p:Pose,arch=false){
  return '#'+id+'@'+[delta(p.yaw),p.pitch,p.zoom].map(n=>Math.round(n*100)/100).join(',')+(arch&&id==='cabin'?',arch':'')
}
export const isGuide=(hash:string)=>hash==='#guide'||hash.startsWith('#guide/')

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
  return panel==='flight'||panel==='below'||panel==='model'
}
