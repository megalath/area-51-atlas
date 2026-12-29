import profile from './rim.json' with {type:'json'}
import {clamp,rad} from '../space.ts'
import {tangent} from './lens.ts'
import {sightPath} from '../links.ts'
import type {CameraState} from './world'

/** The reconstructed shell and sticker come from the very same Blender
 * functions that made the walkable disc. Dimensions are in metres here.
 * This is a section through the middle of the sticker. It makes no claim
 * about recognition of a flag or Lazar's original viewing position. */
const {near,angle,rim,depth,lift,width}=profile
export const radius=rim[rim.length-1][0]
export const nearEdge=radius-near
export const farEdge=nearEdge+depth
export const section=rim.map(([r,top,bottom])=>[radius-r,top,bottom]).reverse()
const centre=(nearEdge+farEdge)/2
function surface(x:number){
  const i=section.findIndex(v=>v[0]>=x)
  if(i<=0)return section[0][1]
  const [xa,za]=section[i-1],[xb,zb]=section[i]
  return za+(zb-za)*(x-xa)/(xb-xa)
}
const target=surface(centre)+lift
export const flagLine=section.filter(p=>p[0]>=nearEdge-1e-6&&p[0]<=farEdge+1e-6)
  .map(([x,h])=>[x,h+lift])
export const baseline={height:1.78,gap:1.8}
export const limits={height:[.9,2.12],gap:[.35,2.52]} as const
export type Sight=typeof baseline
export function readSight(hash:string):Sight{
  const parts=hash.match(/^#walk\/stairs@flag,(\d(?:\.\d{1,3})?),(\d(?:\.\d{1,3})?)(?:,detail)?(?:,night)?$/)
  return parts?adjust(+parts[1],+parts[2]):{...baseline}
}
export const adjust=(height:number,gap:number)=>({
  height:Math.round(clamp(height,...limits.height)*100)/100,
  gap:Math.round(clamp(gap,...limits.gap)*100)/100,
})
export const sightLink=({height,gap}:Sight=baseline,night=false,detail=false)=>
  sightPath+height+','+gap+(detail?',detail':'')+(night?',night':'')

/** A ray clears the lip only when it stays above *every* point nearer
 * to the eye. Test the central stripe and find the first obstruction.
 * The few millimetres of lift on the decal match the rendered mesh. */
export function trace({height,gap}:Sight){
  const slope=(target-height)/(centre+gap)
  let x=0,h=height+slope*gap
  // A ray below the very front edge first goes through the lower shell.
  const low=h<section[0][1]
  let previous=h-section[0][1]
  for(const [u,top,bottom] of section){
    if(u>centre)break
    const b=height+slope*(gap+u)
    const diff=b-(low?bottom:top)
    if(low?diff>=0:diff<=0){
      const t=previous===diff?0:previous/(previous-diff)
      return {blocked:true,x:x+(u-x)*t,h:h+(b-h)*t,centre,target}
    }
    x=u;h=b;previous=diff
  }
  return {blocked:false,x:centre,h:target,centre,target}
}

/** The camera moves along a clear strip of floor. Adjust the lens for a
 * portrait viewport and keep the top shell in view at short distances. */
export function sightCamera({height,gap}:Sight,aspect:number,detail=false):CameraState{
  const d=radius+gap,offset=centre+gap
  const pitch=Math.atan2(target-height,offset)/rad
  const size=Math.min(.97,tangent(aspect)*aspect)
  const span=2*size*Math.hypot(offset,target-height)/width
  const zoom=detail?clamp(span*.56,1.1,9):clamp(span*.27,.82,2.73)
  return {
    pos:[Math.cos(angle)*d,Math.sin(angle)*d,height],yaw:-90-angle/rad,
    pitch,zoom,inside:0,grid:0,torch:0,fade:0,screen:0,
  }
}

/** Free Walk has two physical stances. Keep the floor point and aim, and
 * choose the closest stance when leaving the independent camera rig. */
export function walkFromSight(p:Sight,night=false){
  const low=p.height<1.354
  const cam=sightCamera({...p,height:low?1.661*.63:1.661},1.6)
  const [x,y]=cam.pos
  const values=[x,y,cam.yaw,cam.pitch,Math.min(1.55,cam.zoom),low?2:0,0]
  return '#walk/stairs@'+values.map(n=>Math.round(n*1000)/1000).join(',')+(night?',night':'')
}
