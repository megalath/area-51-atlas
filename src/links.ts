import { isStop, type Stop } from './route.ts'
import { clamp, delta, type Pose } from './space.ts'

export function current(hash:string):{id:Stop,pose?:Pose}{
  const [site,raw]=hash.replace(/^#\/?/,'').split('@')
  const id=isStop(site)?site:'hangar'
  if(!raw||id!==site)return {id}
  const values=raw.split(',').map(n=>n===''?NaN:Number(n))
  if(values.length!==3||!values.every(Number.isFinite))return {id}
  return {id, pose:{yaw:delta(values[0]),pitch:clamp(values[1],-89.9,89.9),zoom:clamp(values[2],.73,3.7)}}
}
export function bookmark(id:Stop,p:Pose){
  return '#'+id+'@'+[delta(p.yaw),p.pitch,p.zoom].map(n=>Math.round(n*100)/100).join(',')
}
