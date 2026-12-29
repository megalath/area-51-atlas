import { clamp,delta,view,type Pose } from '../space.ts'
import type { Stop } from '../route.ts'
import { around,onFoot,type Arrival } from './lens.ts'

/** Keep walking angles here, even while the view is a cube at the closest
 * photographic stop. A shared walking point is still checked against the
 * collision plan by Walker.restore before it can affect a real position. */
export function lookout(id:Stop,home:Pose,arrival:Arrival,w:number,h:number){
  const values=arrival.point?.split(',').map(Number)
  const saved=values?.length===7&&values.every(Number.isFinite)&&
    Math.abs(values[2])<=360&&values[3]>=-85&&values[3]<=86&&values[4]>=.82&&values[4]<=2.73
  const pose=arrival.pose?onFoot(id,arrival.pose,w,h):
    saved?{yaw:delta(values[2]),pitch:values[3],zoom:values[4]}:{yaw:home.yaw,pitch:home.pitch,zoom:home.zoom}
  let moved=false
  function aim(dx:number,dy:number,scale=1){
    if(dx||dy||scale!==1)moved=true
    pose.yaw=delta(pose.yaw+dx/pose.zoom)
    pose.pitch=clamp(pose.pitch+dy/pose.zoom,-85,86)
    pose.zoom=clamp(pose.zoom*scale,.82,2.73)
  }
  return {
    aim,
    frame:(width:number,height:number)=>view(around(id,pose,width,height),width,height),
    // A preview may be signalled twice, once before the first draw and
    // again if the user was still turning as the canvas became available.
    carry(to:Pose){
      if(!moved)return false
      Object.assign(to,pose)
      moved=false
      return true
    },
  }
}
