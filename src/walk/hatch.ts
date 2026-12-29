import { clamp,delta,rad,smooth } from '../space.ts'
import { eye,gravityHatch as center,range,type Plan,type Point } from './navigation.ts'
import type { CameraState } from './world.ts'

/** The deck mask reserves the hole even when the cells are closed. Approach
 * from the visitor's side to keep walking paths short around the chairs. */
export function edge(plan:Plan,from?:Point){
  if(from&&range(from,center)<.72)return {...from}
  const yaw=from?Math.atan2(from.x-center.x,from.y-center.y):-103*rad
  const at=(a:number)=>({x:center.x+.533*Math.sin(a),y:center.y+.533*Math.cos(a)})
  for(const d of [0,30,-30,60,-60,90,-90,120,-120,150,-150,180]){
    const p=at(yaw+d*rad)
    if(plan.free(p.x,p.y))return p
  }
}

export function lookDown(p:Point){
  const yaw=Math.atan2(center.x-p.x,center.y-p.y)/rad
  const pitch=Math.atan2(1.81-eye('bay',p).pos[2],range(p,center))/rad
  return {yaw,pitch}
}

/** The transfer is an exhibit camera move, not a claim about how the
 * reported occupants changed decks. Pass the narrow throat vertically.
 * Both directions follow the same curve with continuous eye position. */
export function through(from:CameraState,to:CameraState,elapsed:number):CameraState{
  const down=from.pos[2]>to.pos[2]
  const [top,bottom]=down?[from,to]:[to,from]
  const t=down?elapsed:1-elapsed
  const step=(a:number,b:number)=>smooth(clamp((t-a)/(b-a),0,1))
  const reach=step(0,.357),drop=step(.18,.812),exit=step(.672,1)
  const lift=step(.45,1)
  const turn=step(.26,.973)
  const pitch=top.pitch+(-79-top.pitch)*step(0,.364)+(bottom.pitch+79)*lift
  const component=(axis:0|1,origin:number)=>origin+(top.pos[axis]-origin)*(1-reach)+(bottom.pos[axis]-origin)*exit
  return {
    ...to,
    grid:1,
    pos:[component(0,center.x),component(1,center.y),top.pos[2]+(bottom.pos[2]-top.pos[2])*drop],
    yaw:delta(top.yaw+delta(bottom.yaw-top.yaw)*turn),pitch,
    zoom:top.zoom+(bottom.zoom-top.zoom)*step(.04,.75),
  }
}
