import atlas from '../tools/studio/atlas.json' with {type:'json'}

/** Bearings turn clockwise, with zero along the forward axis of a cube.
 * Coordinates in this file are local right / up / forward. */
export const rad = Math.PI / 180
export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
export const wrap = (angle: number) => ((angle % 360) + 360) % 360
export const delta = (angle: number) => wrap(angle + 180) - 180
export const smooth = (v: number) => v * v * (3 - 2 * v)
export type Vector = [number, number, number]
export type Pose = { yaw: number, pitch: number, zoom: number }
export type View = Pose & {
  width: number, height: number, tanX: number, tanY: number,
  right: Vector, up: Vector, forward: Vector, offset: Vector
}
export function direction(yaw: number, pitch: number): Vector {
  const cp = Math.cos(pitch * rad)
  return [Math.sin(yaw * rad)*cp, Math.sin(pitch * rad), Math.cos(yaw * rad)*cp]
}
export function view(pose: Pose, width: number, height: number, offset: Vector = [0,0,0]): View {
  const { yaw, pitch, zoom } = pose
  const aspect = width/height
  const base = aspect > 1.67 ? Math.min(1.32, .61*aspect) : Math.max(.66, (aspect - .6)*.326 + .67)
  const tanX = base / zoom
  return {
    width, height, ...pose, tanX, tanY: tanX / aspect, offset,
    right: direction(yaw+90,0),
    up: direction(yaw,pitch+90),
    forward: direction(yaw,pitch),
  }
}
export function dot(a: Vector,b: Vector) {
  return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
}
export function project(camera: View, point: Vector) {
  const z = dot(camera.forward, point)
  if (z <= 0) return null
  const x = dot(camera.right,point) / z / camera.tanX
  const y = dot(camera.up,point) / z / camera.tanY
  return { x:(1+x)*.5*camera.width, y:(1-y)*.5*camera.height }
}
export function ray(camera: View, x: number, y: number): Vector {
  const h = (x*2/camera.width - 1)*camera.tanX
  const v = (1-y*2/camera.height)*camera.tanY
  return camera.forward.map((a,k) => a+camera.right[k]*h+camera.up[k]*v) as Vector
}
export function spherical(v: Vector) {
  return { yaw: Math.atan2(v[0],v[2])/rad, pitch: Math.atan2(v[1], Math.hypot(v[0],v[2]))/rad }
}
// The forward plate spans nine cells, the remaining five use one each.
// Independent guard bands keep WebP chroma filtering inside each face.
export const {front,side,guard}=atlas
export const pitch=side+guard*2,atlasWidth=pitch*5,atlasHeight=pitch*3
export function region(i:number){
  return i?{x:(3+Math.floor((i-1)/3))*pitch+guard,y:(i-1)%3*pitch+guard,n:side}:{x:guard,y:guard,n:front}
}
export const faces = ['f','r','b','l','u','d'] as const
export type Face = typeof faces[number]
export const axes: Vector[] = [[0,0,1],[1,0,0],[0,0,-1],[-1,0,0],[0,1,0],[0,-1,0]]
/** Texture coordinates in [-1,1], shared by the depth picker and detail
 * selection. Keep the axes paired with tools/studio/capture.py. */
export function faceFor(d:Vector){
  const [x,y,z]=d,ax=Math.abs(x),ay=Math.abs(y),az=Math.abs(z)
  if(az>=ay&&az>=ax)return z>0?[0,x/z,-y/z]:[2,x/z,y/z]
  if(ax>=ay)return x>0?[1,-z/x,-y/x]:[3,-z/x,y/x]
  return y>0?[4,x/y,z/y]:[5,-x/y,z/y]
}
export type Crop=readonly [left:number,top:number,span:number]
export type Formats={fit?:number,inset?:{face:Face,uv:Crop}}
export type Resolution='full'|'fit'|'detail'
export function resolution(camera:View,face:Face,formats:Formats|undefined,density:number):Resolution{
  if(!formats)return 'full'
  if(camera.zoom>1.3&&formats.inset?.face===face){
    // A perspective rectangle maps to a convex quadrilateral on one
    // cube face. Keep all four corners inside the feathered border.
    const [x,y,span]=formats.inset.uv
    const margin=.036*span
    let covered=true
    for(let k=0;k<4&&covered;k++){
      const [i,s,t]=faceFor(ray(camera,k&1?camera.width:0,k&2?camera.height:0))
      const u=(1+s)*.5-x,v=(1+t)*.5-y
      covered=faces[i]===face&&Math.min(u,v,span-u,span-v)>margin
    }
    if(covered)return 'detail'
  }
  if(face==='f'&&formats.fit){
    const scale=Math.min(density,2,Math.sqrt(5_000_000/(camera.width*camera.height)))
    if(camera.width*scale/camera.tanX<=formats.fit*.97)return 'fit'
  }
  return 'full'
}
export function visible(camera: View) {
  // The front face of the frustum can span several adjacent cube faces.
  const ids = new Set<number>()
  for (let i = 0; i <= 6; i++) {
    for (let j = 0; j <= 4; j++) {
      const d = ray(camera,camera.width*i/6,camera.height*j/4)
      let best=0
      for (let k=1;k<6;k++) if (dot(d,axes[k])>dot(d,axes[best])) best=k
      ids.add(best)
    }
  }
  return [...ids].sort((a,b)=>dot(camera.forward,axes[b])-dot(camera.forward,axes[a]))
}
