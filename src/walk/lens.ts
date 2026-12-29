import { bearing,type Stop } from '../route.ts'
import { clamp,delta,type Pose,view } from '../space.ts'

export type Inspection={id:Stop,point:string,pose:Pose,arch:boolean,night?:boolean}
export type Arrival={checkIn?:boolean,point?:string,night?:boolean,pose?:Pose,arch?:boolean,display?:'blue'|'clear',fold?:boolean}

/** Walking uses a slightly narrower lens, particularly on phones. Convert
 * magnification as well as bearing when exchanging the two cameras. */
export const tangent=(aspect:number)=>clamp(.96/aspect,.536,.929)

function ratio(width:number,height:number){
  const panorama=view({yaw:0,pitch:0,zoom:1},width,height)
  return tangent(width/height)/panorama.tanY
}

export function onFoot(id:Stop,p:Pose,width:number,height:number):Pose{
  return {
    yaw:delta(bearing(id)+p.yaw),
    pitch:clamp(p.pitch,-85,86),
    zoom:clamp(p.zoom*ratio(width,height),.82,2.73),
  }
}

export function around(id:Stop,p:Pose,width:number,height:number):Pose{
  return {
    yaw:delta(p.yaw-bearing(id)),
    pitch:p.pitch,
    zoom:clamp(p.zoom/ratio(width,height),.73,3.7),
  }
}
