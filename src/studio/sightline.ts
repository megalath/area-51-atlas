import {clamp,smooth} from '../space.ts'
import {flight} from './flightPath.ts'

export type BelowView={distance:number,solid:boolean}
export const approach=14.5
export const rim=7.9248
export const elevation=flight(7.38,'2026').height
export const belowLink=({distance,solid}:BelowView)=>
  '#flight/below@'+Math.round(clamp(distance,0,approach)*100)/100+(solid?',hull':',account')

export function readBelow(hash:string):BelowView{
  const found=/^#flight\/below@(\d{1,2}(?:\.\d{1,3})?),(account|hull)$/.exec(hash)
  if(!found||Number(found[1])>approach)return {distance:approach,solid:false}
  return {distance:Number(found[1]),solid:found[2]==='hull'}
}

/** The walk illustrates the 2026 description of seeing sky directly below
 * an otherwise visible disc. We have no observation of a transition width.
 * The short dissolve and the camera motion are editorial choices. */
export function sightline(w:number,h:number,position:BelowView){
  const distance=clamp(position.distance,0,approach)
  const advance=approach-distance
  const height=1.65+.00742*distance
  const visibility=position.solid?1:smooth(clamp((distance-.46)/2.75,0,1))
  const t=distance/approach
  const rise=elevation+1.872-height
  const pitch=Math.atan2(rise,distance)-.168*t*t*t
  // Project the two edges of the rim. Keep both in the usable area as the
  // observer approaches the disc, including on a short portrait display.
  const compact=w<=811&&h>550
  const inset=clamp(.0335*w,22,66)
  const top=h<=550?60:compact?(w<=735?137:94):inset+68
  const bottom=h<=550?(w>532?104:170):compact?246:inset+(w>1270?127:146)
  const shift=(bottom-top)*.5*(1-t*t)
  const near=Math.tan(Math.atan2(rise,distance-rim)-pitch)
  const far=Math.tan(pitch-Math.atan2(rise,distance+rim))
  const half=h*.5
  const clearance=Math.min((half-top-shift)/near,(half-bottom+shift)/Math.max(.01,far))
  const ideal=Math.min(w*(.505+.222*t*t),h*(.386+.178*t*t))
  const focus=Math.max(h*(.175+.075*t),Math.min(ideal,clearance*.966))
  const fov=360/Math.PI*Math.atan(h*.5/focus)
  return {distance,advance,height,visibility,pitch,shift,focus,fov,tanX:w*.5/focus,tanY:h*.5/focus}
}
export type Sightline=ReturnType<typeof sightline>
