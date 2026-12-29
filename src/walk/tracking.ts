import { Matrix4 } from 'three'
import { clamp, delta, rad } from '../space.ts'
import { footing } from './navigation.ts'
import { input, type Walker } from './walker.ts'
import type { Landmark } from './places.ts'

// Keep the sequence continuous across the stand, hatch, seats and lower deck.
// Doorways spanning two sets use discrete moves rather than camera animation.
export const circuit:Landmark[]=[
  'papoose','court','threshold','hangar','rim','stairs','hatch','cabin','seat','reactor','lower',
  'gallery','annex','fluted','thin','bays','lines','corridor','passage','medical','briefing','lab','cylinder',
  'angel','oxcart','groom','ramp','coach','rider','driver','entry',
]
export function step(from:Landmark,amount:number){
  return circuit[(circuit.indexOf(from)+amount+circuit.length)%circuit.length]
}
const stick=(a:number)=>Math.sign(a)*clamp((Math.abs(a)-.18)/.82,0,1)
export function sticks(sources:Iterable<Pick<XRInputSource,'gamepad'|'handedness'>>){
  let x=0,y=0,turn=0
  for(const source of sources){
    const axes=source.gamepad?.axes
    if(!axes||axes.length<2)continue
    const i=axes.length>=4?2:0
    if(source.handedness==='right')turn=axes[i]
    else{x=stick(axes[i]);y=-stick(axes[i+1])}
  }
  return {x,y,turn}
}
export type Sticks=ReturnType<typeof sticks>

// XR space is right-handed, Y up and -Z forward. The exhibit is also
// right-handed, with Z up and +Y forward. One metre is one scene unit.
// Only the head centre is constrained. Use this one rigid transform for
// both eyes to preserve IPD, headset roll and asymmetric projection.
export class Tracking{
  body=new Matrix4()
  private initialHeight?:number
  private heading=0
  private latched=false
  private lastX=0
  private lastZ=0
  private leanX=0
  private leanY=0
  reset(){this.initialHeight=undefined}
  update(walker:Walker,head:ArrayLike<number>,control:Sticks,seconds:number,floorSpace:boolean){
    const x=head[12],y=head[13],z=head[14]
    // Heading becomes indeterminate when looking straight up or down.
    const yaw=Math.hypot(head[8],head[10])<.001?(walker.yaw-this.heading):Math.atan2(-head[8],head[10])/rad
    if(this.initialHeight===undefined){
      this.initialHeight=y
      this.lastX=x;this.lastZ=z
      this.leanX=this.leanY=0
      this.heading=delta(walker.yaw-yaw)
    }
    if(Math.abs(control.turn)<.3)this.latched=false
    if(!this.latched&&Math.abs(control.turn)>.72){
      this.heading=delta(this.heading+Math.sign(control.turn)*30)
      this.latched=true
    }
    walker.yaw=delta(this.heading+yaw)
    walker.pitch=Math.asin(clamp(-head[9],-1,1))/rad
    const c=Math.cos(this.heading*rad),s=Math.sin(this.heading*rad)
    const dx=x-this.lastX,dz=z-this.lastZ
    this.lastX=x;this.lastZ=z
    // A tracking reset should never send the visitor across the room.
    if(Math.hypot(dx,dz)<.75){
      const right=c*dx-s*dz,forward=-s*dx-c*dz
      if(walker.seat){
        this.leanX=clamp(this.leanX+right,-.21,.21)
        this.leanY=clamp(this.leanY+forward,-.21,.21)
      }else walker.plan.move(walker.point,right,forward)
    }
    const keys=input()
    // A missed frame may advance the arch effect, but must never cause
    // a large unexpected jump with a thumbstick held.
    const dt=clamp(seconds,0,.25),speed=.71*Math.min(1,.051/Math.max(.001,dt))
    keys.forward=speed*control.y
    keys.right=speed*control.x
    walker.tick(keys,dt,false,true)
    const state=walker.camera
    const {floor,height}=footing(walker.level,walker.point)
    if(walker.seat){
      state.pos[0]+=this.leanX
      state.pos[1]+=this.leanY
    }
    if(walker.seat||walker.low||!floorSpace){
      state.pos[2]+=clamp(y-this.initialHeight,-.46,.19)
    }else{
      // Keep true standing height in the open. The same automatic crouch
      // as Walk protects the eye position in the narrow hatch and decks.
      const ceiling=walker.level==='bay'||walker.level==='lower'?height+clamp((height-1.36)*1.5,0,.47):walker.level==='coach'?1.74:2.15
      state.pos[2]=floor+clamp(y,.22,ceiling)
    }
    const [px,py,pz]=state.pos
    this.body.set(c,0,-s,px-c*x+s*z, -s,0,-c,py+s*x+c*z, 0,1,0,pz-y, 0,0,0,1)
    return state
  }
}
