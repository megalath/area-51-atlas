import {clamp,smooth,rad} from '../space.ts'
import poses from '../../tools/studio/stops.json' with {type:'json'}

export const duration=23
export const phases = [
  [0,'At rest'],[.45,'Lift'],[6.5,'Hover'],[8.6,'Move left'],[11.8,'Move right'],[15.2,'Return'],[17.2,'Descent'],[22.6,'Touchdown'],
] as const
export const accounts={'1989':'20–30 ft','2019':'5–10 ft or less','2026':'Silent lift'} as const
export type Account=keyof typeof accounts
export const angles={test:'Lake bed',witness:'Inside hangar',flank:'South apron'} as const
export type Angle=keyof typeof angles

/** A timing model for the exhibition. No positions come from flight telemetry. */
export function flight(seconds:number,year:Account){
  const t=clamp(seconds,0,duration)
  const from=(start:number,end:number)=>smooth(clamp((t-start)/(end-start),0,1))
  const rise=from(.45,6.5)
  const settle=from(6.5,6.91)-from(6.91,7.91)
  const height=9.38*(rise-from(17.2,22.6))-.116*settle
  const side=-4.35*from(8.6,11.8)+8.7*from(11.8,15.2)-4.35*from(15.2,17.2)
  // A shallow inclination leads the lateral motion, as described on tape 2.
  // The angles are illustrative. Tilt about the disc's middle rather than its base.
  const bank=rad*(2.12*(from(8.04,9.3)-from(10.47,11.83))
    -3.26*(from(11.45,12.72)-from(13.96,15.24))
    +2.13*(from(14.91,15.87)-from(16.15,17.44)))
  const feet=height/.3048
  // The 2026 interview describes a silent lift with a glow, without a
  // cutoff altitude. Reuse the 2019 light timing to isolate the sound.
  const glow=from(.08,.71)*(1-(year==='1989'?smooth(clamp((feet-20)/10,0,1)):smooth(clamp((feet-5)/5,0,1))))*Number(t<6.5)
  const phase=phases.filter(([k])=>t>=k).at(-1)![1]
  const hiss=year==='2026'?0:glow
  return {feet,height,side,bank,glow,hiss,t,phase}
}
export type Moment=ReturnType<typeof flight>

/** All views use an identical point on the apron. Blender XY and elevation are metres.
 * Lens distance is in CSS pixels. The backdrop has a 90 degree vertical field. */
export function lens(w:number,h:number,angle:Angle) {
  const {pos:[x,y,z],bearing}=poses[angle]
  const a=bearing*rad
  const alignment=(bearing-poses.test.bearing)*rad
  const dx=-41.49-x,dy=-.155-y
  const range=dx*Math.sin(a)+dy*Math.cos(a)
  const anchor=dx*Math.cos(a)-dy*Math.sin(a)
  const eye=z+.154
  const focus=Math.max(.613*h,Math.min(.0357*h*range,w*range*.0373))
  const horizon=h*.5+focus*5.69/range
  return {w,h,focus,horizon,range,eye,anchor,alignment,angle}
}
export type Lens=ReturnType<typeof lens>

export function align(frame:Moment,lens:Lens){
  const {anchor,alignment,range}=lens
  const {bank,side,height}=frame
  const c=Math.cos(alignment),s=Math.sin(alignment)
  const x=anchor+side*c, z=-side*s
  return {x,z,scale:lens.focus/(range-z),height,roll:bank*c}
}
export type DrawFlight=(frame:Moment,setup:Lens)=>void
