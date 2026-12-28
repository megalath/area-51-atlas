import type {Pin, Stop} from './route.ts'
import {sites} from './route.ts'
import {clamp, delta, project, type Vector, type View} from './space.ts'

export type Anchor={pin:Pin,dir:Vector}
export type Box={x:number,y:number,w:number,h:number}
export type Position={x:number,y:number,flip:boolean,compact:boolean}
const rectangle=(x:number,y:number,w:number,h:number):Box=>({x:x-w/2,y:y-h/2,w,h})
function hits(a:Box,b:Box){
  return a.x+a.w+6>b.x&&a.x<b.x+b.w+6&&a.y+a.h+6>b.y&&a.y<b.y+b.h+6
}
function priority({mode,to}:Pin,id:Stop) {
  return mode==='tag'?0:mode==='label'?1:to===sites[id].next?2:mode==='note'?3:4
}

/** Labels can move a little to clear the controls. A target dot stays on the
 * object it identifies. Give the guided route precedence in a crowded view. */
export function positions(id:Stop,anchors:Anchor[],v:View,blocked:Box[]=[],textWidth?:(i:number)=>number){
  const w=v.width,h=v.height
  const thin=h<=550,phone=w<=720&&!thin
  const top=thin?46:phone?108:Math.max(68,Math.min(40,h*.032)+41)
  const bottom=h-(thin?52:phone?153:91)
  const room=[...blocked]
  const layout:(Position|undefined)[]=new Array(anchors.length).fill(undefined)
  const free=(rect:Box)=>rect.x>=7&&rect.x+rect.w<=w-7&&rect.y>=top&&rect.y+rect.h<=bottom&&!room.some(e=>hits(e,rect))
  const order=anchors.map((_,i)=>i).sort((a,b)=>priority(anchors[a].pin,id)-priority(anchors[b].pin,id))
  for(const index of order){
    const {pin,dir}=anchors[index]
    const p=project(v,dir)
    if(!p||p.x<12||p.x>w-12||p.y<top||p.y>bottom)continue
    const {mode,to}=pin
    if(id==='hangar'&&to==='rim'&&Math.abs(delta(v.yaw))<19)continue
    if(phone&&id==='hangar'&&to==='stairs'&&p.y>h-189)continue
    const store=(rect:Box,flip=false,compact=false)=>{
      room.push(rect)
      layout[index]={x:rect.x+rect.w/2,y:rect.y+rect.h/2,flip,compact}
    }
    if(mode==='tag'){
      const dot=rectangle(p.x,p.y,44,44)
      if(!free(dot))continue
      const size=textWidth?.(index)??((pin.text?.length??0)*(phone||thin?6:7.3)+30)
      for(const flip of [false,true]){
        const cx=phone?p.x:p.x+(flip?1:-1)*((thin?32:65)+size*.5)
        const badge=rectangle(cx,p.y-(phone?72:thin?0:67),size,phone?30:34)
        if(free(badge)){
          room.push(badge)
          store(dot,flip)
          break
        }
      }
      if(!layout[index])store(dot,false,true)
    }else if(mode==='label'){
      const width=textWidth?.(index)??((pin.text?.length??0)*(phone?6.7:7.8)+(phone?52:65))
      const x=clamp(p.x,11+width*.5,w-11-width*.5)
      const y=clamp(p.y,top+23,bottom-24)
      for(const d of [0,-14,14,-28,28,-42,42,-55,55]){
        const rect=rectangle(x,y+d,width,phone?36:42)
        if(free(rect)){store(rect);break}
      }
    }else if(mode==='step'){
      const size=thin?56:phone?65:80
      for(const d of [0,14,-14,28,-28]){
        const rect=rectangle(p.x,p.y+d,size,50)
        if(free(rect)){store(rect);break}
      }
    }else{
      const dot=rectangle(p.x,p.y,44,44)
      if(free(dot))store(dot)
    }
  }
  return layout
}
