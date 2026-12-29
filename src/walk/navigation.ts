import { deckLayout,entryAngle } from '../deck.ts'
import { asset } from '../assets.ts'
import { clamp, smooth, type Vector } from '../space.ts'

import type { Level } from './sets.ts'
export type { Level } from './sets.ts'
export type Point={x:number,y:number}
export const range=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.y-a.y)
export const approach=(n:number,low:number,high:number)=>smooth(clamp((n-low)/(high-low),0,1))
const c=Math.cos(-entryAngle),s=Math.sin(-entryAngle)
export function local({x,y}:Point){return {u:x*c-y*s,v:x*s+y*c}}
export function world(u:number,v:number):Point{return{x:u*c+v*s,y:-u*s+v*c}}
export const gravityHatch=world(deckLayout.hatch[0],deckLayout.hatch[1])

/** The floor is continuous for avatar movement even on the nine steel treads.
 * Eye clearance automatically follows the arch and the lowered passage. */
export function footing(level:Level,p:Point){
  const {x,y}=p
  if(level==='gallery')return {floor:4.564,height:1.626,inside:0}
  if(level==='work'||level==='bays')return {floor:0,height:1.604,inside:0}
  if(level==='entry')return {floor:0,height:1.603,inside:0}
  if(level==='coach')return {floor:.983,height:1.515,inside:0}
  if(level==='oxcart'||level==='angel')return {floor:0,height:1.64,inside:0}
  if(level==='groom'){
    const ramp=Math.abs(x+10.235)<.586&&y<-1.97
    const step=.092*(1-approach(Math.abs(y+8.02),.048,.54))*(1-approach(Math.abs(x+10.235),.13,.55))
    const floor=step+(ramp?2.591*clamp((y+7.52)/3.76,0,1):0)
    return {floor,height:1.609,inside:0}
  }
  if(level==='lower'){
    const r=Math.hypot(x,y)
    return {floor:.081+approach(r,1.39,3.44)*.379,height:1.014-.35*approach(r,1.36,3.32),inside:1}
  }
  const {u,v}=local(p)
  const r=Math.hypot(x,y)
  if(r<3.61||(u>2.271&&u<11.218&&Math.abs(v)<.633)){
    const roof=approach(u,4.42,7.98)
    const h=clamp((11.085-u)/2.276,0,1)
    const crouch=1.093+.148*(1-approach(r,1.5,2.85))
    return {floor:1.82*h,height:crouch+(.56*roof),inside:1-approach(u,3.48,6.52)}
  }
  const stand=1-clamp((Math.abs(x)-1.139)/1.25,0,1)
  const ramp=1-clamp((Math.abs(y+15.63)-.815)/1.174,0,1)
  const drop=.217*clamp((-x-23.39)/28.9,0,1)
  return {floor:.879*Math.min(stand,ramp)-drop,height:1.661,inside:0}
}

export function eye(level:Level,p:Point,duck=0,bob=0){
  const {floor,height,inside}=footing(level,p)
  const z=floor+height*(1-.37*duck)+bob
  return {pos:[p.x,p.y,z] as Vector,inside}
}

const unitCircle=Array.from({length:20},(_,k)=>[Math.cos(Math.PI*k/10),Math.sin(Math.PI*k/10)])

/** A signed-integer-free row mask. Edge tests, the small floor plan and the
 * walking route all use this same grid, pre-expanded by shoulder clearance. */
export class Plan{
  readonly x:number
  readonly y:number
  readonly unit:number
  readonly w:number
  readonly h:number
  private floor:Uint8Array
  readonly runs:Uint16Array
  constructor(raw:ArrayBuffer){
    if(raw.byteLength<20||(raw.byteLength-20)%6)throw new Error('Invalid floor plan')
    const [x,y,unit,w,h]=new Float32Array(raw,0,5)
    if(!Number.isInteger(w)||!Number.isInteger(h)||w*h>8e6||w<2||h<2||!Number.isFinite(x+y)||!(unit>.006&&unit<.3))throw new Error('Invalid grid')
    this.x=x
    this.y=y
    this.w=w
    this.h=h
    this.unit=Math.round(unit*1e5)/1e5
    this.floor=new Uint8Array(w*h)
    const runs=this.runs=new Uint16Array(raw,20)
    for(let i=0;i<runs.length;i+=3){
      const row=runs[i],a=runs[i+1],b=runs[i+2]
      if(row>=h||b>w||b<=a)throw new Error('Invalid cell')
      this.floor.fill(1,row*w+a,row*w+b)
    }
  }
  free(x:number,y:number){
    const i=Math.round((x-this.x)/this.unit)
    const j=Math.round((y-this.y)/this.unit)
    return i>=0&&i<this.w&&j>=0&&j<this.h&&this.floor[j*this.w+i]===1
  }
  clear(a:Point,b:Point){
    // Walk exact cell boundaries. Fixed-distance samples can skip the tip
    // of an occupied cell, stranding the avatar between two grid points.
    const x0=(a.x-this.x)/this.unit,y0=(a.y-this.y)/this.unit
    const x1=(b.x-this.x)/this.unit,y1=(b.y-this.y)/this.unit
    let i=Math.round(x0),j=Math.round(y0)
    const u=Math.round(x1),v=Math.round(y1)
    if(!this.free(a.x,a.y)||!this.free(b.x,b.y))return false
    const sx=Math.sign(u-i),sy=Math.sign(v-j)
    const dx=sx?1/Math.abs(x1-x0):Infinity,dy=sy?1/Math.abs(y1-y0):Infinity
    let tx=sx?Math.abs(i+.5*sx-x0)*dx:Infinity
    let ty=sy?Math.abs(j+.5*sy-y0)*dy:Infinity
    while(i!==u||j!==v){
      if(i!==u&&j!==v&&Math.abs(tx-ty)<1e-9){
        if(!this.floor[j*this.w+i+sx]||!this.floor[(j+sy)*this.w+i])return false
        i+=sx;j+=sy;tx+=dx;ty+=dy
      }else if(i!==u&&(tx<ty||j===v)){
        i+=sx;tx+=dx
      }else{
        j+=sy;ty+=dy
      }
      if(!this.floor[j*this.w+i])return false
    }
    return true
  }
  /** Snap to the nearest open cell. Prefer a few centimetres of extra clearance. */
  nearest(p:Point,limit=1.4,margin=.063){
    const {x,y}=p
    let best=Infinity,choice:Point|null=null
    const u=this.unit
    for(let j=0;j<=Math.ceil(limit/u);j++){
      if(j*u>best)break
      for(let i=-j;i<=j;i++){
        for(let k=0;k<(j?4:1);k++){
          const dx=(k<2?i:k===2?-j:j)*u
          const dy=(k<2?k?-j:j:i)*u
          const px=x+dx,py=y+dy
          if(!this.free(px,py))continue
          const d=Math.hypot(dx,dy)
          if(d>limit||d>=best)continue
          const ok=!margin||this.free(px+margin,py)&&this.free(px-margin,py)&&this.free(px,py+margin)&&this.free(px,py-margin)
          const score=d+(ok?0:.31)
          if(score<best){best=score;choice={x:px,y:py}}
        }
      }
    }
    return choice
  }
  /** Sweep in sub-cell increments. Project the remaining motion onto a
   * sampled wall tangent when the direct route is blocked. */
  move(p:Point,dx:number,dy:number){
    const distance=Math.hypot(dx,dy)
    if(distance<.000001)return 0
    const startX=p.x,startY=p.y
    const n=Math.ceil(distance/(this.unit*.622))
    const ax=dx/n,ay=dy/n
    for(let i=0;i<n;i++){
      if(this.free(p.x+ax,p.y+ay)){p.x+=ax;p.y+=ay;continue}
      let x=0,y=0
      const probe=Math.min(.092,this.unit*3.1)
      for(const [a,b] of unitCircle){
        if(!this.free(p.x+probe*a,p.y+probe*b)){x+=a;y+=b}
      }
      const gain=(x*ax+y*ay)/Math.max(.001,x*x+y*y)
      const sx=ax-x*gain,sy=ay-y*gain
      if(sx*sx+sy*sy<.016*(ax*ax+ay*ay))break
      if(this.free(p.x+sx,p.y+sy)){p.x+=sx;p.y+=sy;continue}
      if(Math.abs(ax)>.000001&&this.free(p.x+ax,p.y)){p.x+=ax;continue}
      if(Math.abs(ay)>.000001&&this.free(p.x,p.y+ay)){p.y+=ay;continue}
      break
    }
    return Math.hypot(startX-p.x,startY-p.y)
  }

  /** A* on a coarser grid with a line test on every link. Shortcuts are also
   * validated at full resolution. No teleport across a railing or wall. */
  path(start:Point,end:Point):Point[]{
    if(!this.free(start.x,start.y)||!this.free(end.x,end.y))return []
    if(this.clear(start,end))return [end]
    const stride=Math.max(1,Math.round(.122/this.unit))
    const side=this.unit*stride
    const w=Math.ceil(this.w/stride),h=Math.ceil(this.h/stride)
    const best=new Float32Array(w*h).fill(Infinity)
    const parent=new Int32Array(w*h).fill(-1)
    const closed=new Uint8Array(w*h)
    const point=(p:number)=>({x:this.x+p%w*side,y:this.y+Math.floor(p/w)*side})
    const heap:number[]=[]
    const costs:number[]=[]
    function push(p:number,f:number){
      let i=heap.length
      while(i>0){
        const up=(i-1)>>1
        if(costs[up]<=f)break
        costs[i]=costs[up]
        heap[i]=heap[up]
        i=up
      }
      heap[i]=p
      costs[i]=f
    }
    function pop(){
      const at=heap[0],last=heap.pop()!,cost=costs.pop()!
      const length=heap.length
      let i=0
      while(i*2+1<length){
        let j=i*2+1
        if(j+1<length&&costs[j+1]<costs[j])j++
        if(costs[j]>=cost)break
        heap[i]=heap[j]
        costs[i]=costs[j]
        i=j
      }
      if(length){heap[i]=last;costs[i]=cost}
      return at
    }
    const initial=Math.round((start.y-this.y)/side)*w+Math.round((start.x-this.x)/side)
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const k=initial+j*w+i
      const p=point(k)
      if(k<0||k>=w*h||!this.clear(start,p))continue
      best[k]=range(p,start)
      push(k,best[k]+range(p,end))
    }
    const steps=[-w,w,1,-1,-w-1,-w+1,w-1,w+1]
    const diagonal=side*Math.SQRT2
    while(heap.length){
      const k=pop()
      if(closed[k])continue
      closed[k]=1
      const p=point(k)
      if(range(p,end)<side*2.2&&this.clear(p,end)){
        const trace=[end,p]
        for(let i=parent[k];i!==-1;i=parent[i])trace.push(point(i))
        const result:Point[]=[]
        let anchor=start
        for(let i=trace.length-1;i>=0;){
          let j=i-1
          // Greedy, local smoothing avoids quadratic visibility work.
          for(;j>=0;j--)if(!this.clear(anchor,trace[j]))break
          anchor=trace[j+1]
          result.push(anchor)
          i=j
        }
        return result
      }
      for(let i=0;i<8;i++){
        const g=best[k]+(i<4?side:diagonal)
        const neighbor=k+steps[i]
        if(neighbor<0||neighbor>=w*h||closed[neighbor]||g+.00001>=best[neighbor])continue
        const q=point(neighbor)
        if(!this.free(q.x,q.y)||Math.abs(q.x-p.x)>side*1.5||!this.clear(p,q))continue
        parent[neighbor]=k
        best[neighbor]=g
        push(neighbor,g+range(q,end)*1.034)
      }
    }
    return []
  }
}

export async function loadPlan(level:Level,signal:AbortSignal){
  if(level==='gallery'){
    const buf=new ArrayBuffer(20+6*820)
    new Float32Array(buf,0,5).set([14.716,-16.38,.04,28,820])
    const runs=new Uint16Array(buf,20)
    for(let i=0;i<820;i++)runs.set([i,0,28],i*3)
    return new Plan(buf)
  }
  const res=await fetch(asset('./walk/'+level+'-nav.bin'),{signal})
  if(!res.ok)throw new Error('Missing route '+level)
  return new Plan(await res.arrayBuffer())
}
