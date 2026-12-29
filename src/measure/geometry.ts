import {clamp, delta, direction, dot, project, spherical, view, type Pose, type Vector, type View} from '../space.ts'
import {bookmark} from '../links.ts'
import type {Stop} from '../route.ts'

/** The depth image uses the same camera and crop as the six panorama faces.
 * Each R,G pair encodes log2(radial metres) with 12 fractional bits. */
export const side=193, columns=side*3, rows=side*2
const mid=(side-1)/2
type Aim={yaw:number,pitch:number}
export type Mark={aim:Aim,point:Vector,edge:boolean}
export type Depth=Uint8Array|Uint8ClampedArray

/** Convert a ray to one cube face and its texture coordinates in [-1,1].
 * Keep the orientation paired with src/raster.ts and tools/studio/capture.py. */
export function faceFor(d:Vector){
  const [x,y,z]=d,ax=Math.abs(x),ay=Math.abs(y),az=Math.abs(z)
  if(az>=ay&&az>=ax)return z>0?[0,x/z,-y/z]:[2,x/z,y/z]
  if(ax>=ay)return x>0?[1,-z/x,-y/x]:[3,-z/x,y/x]
  return y>0?[4,x/y,z/y]:[5,-x/y,z/y]
}
const angle=(n:number)=>Math.round(n*10000)/10000
export function pick(rgba:Depth,aim:Aim):Mark|undefined{
  if(rgba.length!==columns*rows*4||!Number.isFinite(aim.yaw+aim.pitch)||Math.abs(aim.pitch)>90)return
  // Quantise the direction once so a link samples the very same texels.
  aim={yaw:angle(delta(aim.yaw)),pitch:angle(aim.pitch)}
  const d=direction(aim.yaw,aim.pitch)
  const [face,u,v]=faceFor(d)
  const x=clamp(mid+u*side/2,0,side-1),y=clamp(mid+v*side/2,0,side-1)
  const left=Math.min(Math.floor(x),side-2),top=Math.min(Math.floor(y),side-2)
  const start=(face%3)*side+Math.floor(face/3)*side*columns
  function depth(i:number,j:number){
    const offset=4*(start+j*columns+i)
    const encoded=rgba[offset]*256+rgba[offset+1]
    return Math.pow(2,encoded/4096-5)
  }
  const center=depth(Math.round(x),Math.round(y))
  // Distant sky, background painting and invalid Z values have no usable scale.
  if(center<.05||center>180)return
  let edge=false,weights=0,inverse=0
  for(let j=top;j<=top+1;j++)for(let i=left;i<=left+1;i++){
    const z=depth(i,j)
    // Never interpolate across the silhouette of a chair or the rim of the disc.
    if(Math.abs(z-center)>Math.max(.045,.047*center)){edge=true;continue}
    const w=(1-Math.abs(i-x))*(1-Math.abs(j-y))
    const axis=Math.hypot(1,2*(i-mid)/side,2*(j-mid)/side)
    // Inverse axial depth varies linearly on a plane in image space.
    inverse+=axis*w/z
    weights+=w
  }
  if(!weights||!inverse)return
  const radius=weights/inverse*Math.hypot(1,u,v)
  return {aim,edge,point:d.map(v=>v*radius) as Vector}
}
export const distance=(a:Mark,b:Mark)=>Math.hypot(...a.point.map((x,i)=>x-b.point[i]))
export function lengthLabel(m:number){
  if(m<.01)return ['< 1 cm','< 0.4 in']
  const inches=m/.0254
  const imperial=inches<12?Number(inches.toFixed(1))+' in'
    :Math.floor(Math.round(inches)/12)+' ft'+(Math.round(inches)%12?' '+Math.round(inches)%12+' in':'')
  const metric=m<1?Math.round(m*100)+' cm':Number(m.toFixed(m<10?2:1))+' m'
  return [metric,imperial]
}
export function rulerLink(id:Stop,pose:Pose,arch:boolean,marks:Mark[]){
  const data=marks.flatMap(({aim})=>[aim.yaw,aim.pitch]).join(',')
  return '#measure/'+bookmark(id,pose,arch).slice(1)+(data?'~'+data:'')
}
export function readRays(hash:string):Aim[]{
  if(!hash.startsWith('#measure/')||hash.length>132)return []
  const [,data,extra]=hash.split('~')
  if(!data||extra!==undefined)return []
  const a=data.split(',')
  if((a.length!==2&&a.length!==4)||a.some(n=>!/^[-]?\d{1,3}(\.\d{1,5})?$/.test(n)))return []
  const result:Aim[]=[]
  for(let i=0;i<a.length;i+=2){
    if(Math.abs(+a[i])>180||Math.abs(+a[i+1])>90)return []
    result.push({yaw:+a[i],pitch:+a[i+1]})
  }
  return result
}
export function inFrame(camera:View,mark:Mark){
  const p=project(camera,mark.point)
  return p&&p.x>16&&p.x<camera.width-16&&p.y>64&&p.y<camera.height-94
}
/** A phone opening a widescreen measurement may not see its endpoints.
 * Center the bisector, including pairs that straddle ±180 degrees. */
export function frame(camera:View,marks:Mark[]):Pose{
  const a=marks[0]?.aim,b=marks[1]?.aim??a
  const {width,height,yaw,pitch,zoom}=camera
  if(!a)return {yaw,pitch,zoom}
  const first=direction(a.yaw,a.pitch),last=direction(b.yaw,b.pitch)
  const center=first.map((v,i)=>v+last[i]) as Vector
  if(dot(center,center)<1e-6)return {...a,zoom:.73}
  const pose={...spherical(center),zoom}
  const centered=view(pose,width,height)
  for(const mark of marks){
    const p=project(centered,mark.point)
    if(!p){pose.zoom=.73;break}
    const factor=Math.max(Math.abs(2*p.x/width-1)/.8,Math.abs(2*p.y/height-1)/clamp(1-210/height,.36,.81))
    if(factor>1)pose.zoom=Math.max(.73,Math.min(pose.zoom,zoom/factor))
  }
  return pose
}
