import { clamp,delta,rad,smooth,type Vector } from '../space.ts'
import { edge,lookDown,through } from './hatch.ts'
import { eye,footing,gravityHatch,local,range,world,type Level,type Plan,type Point } from './navigation.ts'
import { name,stools,places,nearby,type Landmark,type Seat } from './places.ts'
import stops from '../../tools/studio/stops.json' with {type:'json'}
import type { CameraState } from './renderer'
import type { Stop } from '../route.ts'
import { around,onFoot,type Arrival,type Inspection } from './lens.ts'

export type Directions={forward:number,right:number,turn:number,lift:number,sprint:boolean}
const relax=(n:number,t:number,amount:number)=>Math.abs(n-t)<.0005?t:t+(n-t)*Math.exp(-amount)
export function input(){
  return {forward:0,right:0,turn:0,lift:0,sprint:false}
}

/** Avatar state has no rendering dependency. Controls, click-to-walk and
 * guided approaches all move on the very same footprint. */
export class Walker{
  point:Point={x:0,y:0}
  yaw=0
  pitch=0
  zoom=1
  torch=false
  open=false
  folded=false
  private compression=0
  private returnPoint?:Point
  private transfer?:{from:CameraState,elapsed:number}
  low=false
  seat?:Seat
  private standAt?:Point
  private lamp=0
  private crouch=0
  private screen=0
  private display?:Arrival['display']
  private tilt=0
  private bob=0
  private pace=0
  private target?:{yaw:number,pitch:number,arrived?:()=>void}
  private following=false
  trail:Point[]=[]
  private rotation=0
  level:Level
  plan:Plan
  onStep?:(surface:'grate'|'sand'|'deck'|'concrete',loudness:number)=>void
  constructor(id:Landmark,plan:Plan){
    this.level=places[id].level
    this.plan=plan
    this.jump(id,plan)
  }
  get place(){return name(this.level,this.point)}
  get actions(){return nearby(this.level,this.point,this.open,this.seat,this.folded)}
  get crossing(){return !!this.transfer}
  get autopilot(){return !!(this.trail.length||this.target||this.transfer)}
  get camera():CameraState{
    const result=eye(this.level,this.point,this.crouch,this.bob)
    if(this.seat)result.pos[2]=this.seat==='seat'?2.82:stops[this.seat].pos[2]
    const camera={...result,yaw:this.yaw,pitch:this.pitch,zoom:this.zoom,torch:this.lamp,
      screen:result.inside>.2?Math.min(this.screen,this.display==='clear'?.982:1):0,
      cloudy:this.display==='clear'||this.display==='blue',
      ink:this.display==='blue'?-.287*Math.cos(this.tilt*Math.PI/3.2):undefined,
      grid:smooth(this.compression),fade:0}
    return this.transfer?through(this.transfer.from,camera,this.transfer.elapsed):camera
  }
  get context(){
    if(this.level!=='bay'&&this.level!=='lower')return ['groom','angel','coach','entry'].includes(this.level)?'playa':'hangar'
    return this.camera.inside>.48?'deck':this.point.x<-17?'playa':'hangar'
  }
  /** Store only a position in the fictional set and view controls. For a
   * seated visitor keep the last safe standing position as the exit point. */
  bookmark(near:Landmark){
    const seat=this.seat
    const station=seat??places[near].station
    const p=seat&&this.standAt?this.standAt:this.point
    const index=!seat?0:seat==='seat'?1+stools.findIndex(s=>range(s,this.point)<.001):1
    const floor=this.folded&&this.level==='bay'&&Math.hypot(p.x,p.y)<3.61
    const display=station==='cabin'||station==='seat'||station==='reactor'?this.display:undefined
    const flags=Number(this.torch)+2*Number(this.low)+4*Number(this.open)+8*Number(floor)+
      (display==='blue'?16:display==='clear'?32:0)
    const view=[p.x,p.y,delta(this.yaw),this.pitch,this.zoom,flags,index]
    return '#walk/'+station+'@'+view.map(v=>Math.round(v*1000)/1000).join(',')
  }
  inspect(near:Landmark,width:number,height:number):Inspection{
    const id=this.seat??places[near].station
    return {
      id,point:this.bookmark(near).split('@')[1],arch:id==='cabin'&&this.open,
      pose:around(id,this,width,height),
    }
  }
  arrive(id:Stop,arrival:Arrival,width:number,height:number){
    const {point,pose,arch}=arrival
    const valid=!point||this.restore(id,point)
    if(pose){
      const aim=onFoot(id,pose,width,height)
      this.yaw=aim.yaw
      this.pitch=aim.pitch
      this.zoom=aim.zoom
    }
    if(id==='cabin'&&arch!==undefined){
      this.open=arch
      this.screen=+arch
      if(arrival.display||!point)this.display=arrival.display
      this.tilt=0
    }
    if(id==='reactor'&&arrival.fold){this.folded=true;this.compression=1}
    return valid
  }
  restore(id:Landmark,raw:string){
    if(raw.length>106||places[id].level!==this.level)return false
    const data=raw.split(',')
    if(data.length!==7||data.some(s=>!/^[-]?\d+(?:\.\d+)?$/.test(s)))return false
    const [ox,oy,bearing,pitch,zoom,flags,chair]=data.map(Number)
    // Earlier links used the workroom on the far side of the corridor.
    // Transform only the superseded coordinates for those three stops.
    const lab=(id==='lab'||id==='cylinder')&&ox>20.7&&ox<28.6&&oy<-.9&&oy>-9.85
    const nurse=id==='medical'&&ox>20.7&&ox<26.28&&oy>7.4&&oy<12
    const x=lab?17.735+oy:nurse?ox+2.46:ox
    const y=lab?19.25-ox:nurse?oy-15.8:oy
    const yaw=lab?delta(bearing+90):bearing
    const seat=places[id].sit
    if(!Number.isFinite(x+y+yaw+pitch+zoom)||Math.abs(bearing)>360||pitch< -85||pitch>86||zoom<.82||zoom>2.73)return false
    if(!Number.isInteger(flags)||flags<0||flags>47||!Number.isInteger(chair)||chair<0||chair>(seat==='seat'?3:seat?1:0))return false
    if((flags&48)&&id!=='cabin'&&id!=='reactor'&&id!=='seat')return false
    if((flags&8)&&(this.level!=='bay'||Math.hypot(x,y)>3.612))return false
    // A bookmark cannot move a viewer through a wall or outside the
    // walkable floor. Allow one grid cell of tolerance for rounding.
    const point=this.plan.nearest({x,y},this.plan.unit*1.5,0)
    if(!point)return false
    this.clear()
    this.point=point
    this.seat=undefined
    if(chair&&seat)this.sit(seat,chair-1)
    this.yaw=delta(yaw)
    this.pitch=pitch
    this.zoom=zoom
    this.torch=!!(flags&1)
    this.low=!!(flags&2)
    this.open=!!(flags&4)
    this.display=flags&16?'blue':flags&32?'clear':undefined
    this.tilt=0
    this.folded=this.level==='lower'||!!(flags&8)
    this.compression=+this.folded
    this.lamp=+this.torch
    this.crouch=+this.low
    this.screen=+this.open
    return true
  }
  jump(id:Landmark,plan:Plan,at?:Point,look?:number){
    this.clear()
    const place=places[id]
    const p=at??place.find
    const point=plan.nearest(p,2.25)
    if(!point)throw new Error('The selected position is unavailable')
    this.point=point
    this.level=place.level
    this.folded=this.level==='lower'
    this.compression=+this.folded
    this.plan=plan
    this.yaw=look??place.yaw
    this.pitch=at?0:place.pitch
    this.zoom=1
    this.seat=undefined
    this.low=false
    this.crouch=0
    this.bob=0
    this.pace=0
    if(place.sit&&!at)this.sit(place.sit,place.sit==='seat'?2:0)
  }
  floorHatch(steady=false){
    const near=range(this.point,gravityHatch)<.75
    if(this.folded&&near){this.folded=false;return true}
    const p=edge(this.plan,this.point)
    if(!p)return false
    const aim=lookDown(p)
    const arrived=()=>{this.folded=true}
    this.zoom=1
    if(steady){
      this.clear()
      this.point=p
      this.yaw=aim.yaw
      this.pitch=aim.pitch
      this.compression=1
      arrived()
      return true
    }
    return this.route(p,{...aim,arrived})
  }
  /** Return from elsewhere in the lower chamber along the collision plan
   * before going up. A manual input cancels the pending arrival action. */
  approachExit(arrived:()=>void,steady=false){
    if(steady||range(this.point,gravityHatch)<1.42&&this.plan.clear(this.point,gravityHatch)){
      arrived()
      return true
    }
    const {find,yaw,pitch}=places.lower
    return this.route(find,{yaw,pitch,arrived})
  }
  changeDeck(plan:Plan,steady=false){
    const from=this.camera
    const down=this.level==='bay'
    if(down){
      this.returnPoint={...this.point}
      this.jump('lower',plan)
    }else{
      const p=edge(plan,this.returnPoint)
      if(!p)throw new Error('No open floor beside the hatch')
      this.jump('reactor',plan,p)
      const {yaw,pitch}=lookDown(this.point)
      this.yaw=yaw;this.pitch=pitch
    }
    this.folded=true
    this.compression=1
    if(!steady)this.transfer={from,elapsed:0}
  }
  sit(seat:Seat,index=0){
    this.clear()
    this.standAt=this.point
    this.seat=seat
    this.point=seat==='seat'?{...stools[index]}:{...places[seat].find}
    this.yaw=places[seat].yaw
    this.pitch=seat==='seat'?-19.1:places[seat].pitch
    this.zoom=1
  }
  nextSeat(){
    if(this.seat!=='seat')return
    const i=(stools.findIndex(p=>range(this.point,p)<.001)+1)%stools.length
    // Stand back up beside the new seat on real walkable floor. Preserve
    // existing chair numbers so old shared viewpoints still resolve.
    const exit=this.plan.nearest(stools[i],1.3)
    if(!exit)return
    this.point=exit
    this.sit('seat',i)
    return i
  }
  rise(){
    if(!this.seat)return
    this.point=this.standAt!
    this.seat=undefined
    this.pitch=0
  }
  clear(){
    this.transfer=undefined
    this.following=false
    this.target=undefined
    this.trail=[]
    this.rotation=0
  }
  aim(dx:number,dy:number){
    this.transfer=undefined
    this.following=false
    this.target=undefined
    this.yaw=delta(this.yaw+dx)
    this.pitch=clamp(this.pitch+dy,-85,86)
  }
  /** Return a point on the floor under the pointer. Walk over the same
   * height field that the eye uses, then stop at the first safe position. */
  pick(ray:Vector){
    const {pos}=this.camera
    const length=Math.hypot(ray[0],ray[1])
    if(length<.0005)return null
    const m=ray[2]/length
    const cap=this.level==='lower'||this.camera.inside>.9?5.4:12.2
    if(m>=.14)return null
    const dir={x:ray[0]/length,y:ray[1]/length}
    const at=(d:number)=>({x:pos[0]+dir.x*d,y:pos[1]+dir.y*d})
    let distance=0
    for(let d=.34;d<=cap;d+=.062){
      if(pos[2]+m*d<=footing(this.level,at(d)).floor){distance=d;break}
    }
    if(!distance&&m>-.048)return null
    const stop=distance||Math.min(5.21,cap)
    for(let d=stop;d>.38;d-=.162){
      const p=at(d)
      if(this.plan.free(p.x,p.y))return p
    }
    return null
  }
  route(point:Point,orient?:{yaw:number,pitch:number,arrived?:()=>void}){
    this.rise()
    const end=this.plan.nearest(point,.59,.027)
    if(!end)return false
    const trace=this.plan.path(this.point,end)
    if(!trace.length)return false
    this.clear()
    this.target=orient
    this.following=!!orient
    this.trail=trace
    return true
  }
  walkTo(id:Landmark){
    const d=places[id]
    return d.level===this.level&&this.route(d.find,{yaw:d.yaw,pitch:d.pitch})
  }
  private auto(seconds:number,speed:number){
    let moved=0
    while(this.trail.length&&seconds>0){
      const goal=this.trail[0]
      const distance=range(this.point,goal)
      if(distance<=.001){this.point={...goal};this.trail.shift();continue}
      const yaw=Math.atan2(goal.x-this.point.x,goal.y-this.point.y)/rad
      let rate=speed
      if(this.following){
        const u=local(this.point).u
        const amount=Math.abs(delta(yaw-this.yaw))
        const left=delta(yaw-this.yaw)
        const turn=clamp(left*(1-Math.exp(-seconds*6.5)),-seconds*152,seconds*152)
        this.yaw=delta(this.yaw+turn)
        const climbing=this.level==='groom'&&this.place==='Passenger stairs'
        const grade=climbing?(goal.y>this.point.y?11:-22):this.level==='bay'&&u>7.88&&u<12.1?6:-5
        this.pitch=relax(this.pitch,grade,seconds*3.61)
        rate*=clamp(1-amount/135,.072,1)
      }
      const step=Math.min(distance,seconds*rate)
      const t=step/distance
      const q={x:this.point.x+(goal.x-this.point.x)*t,y:this.point.y+(goal.y-this.point.y)*t}
      if(!this.plan.clear(this.point,q)){
        // Numerical rounding at a corner can put a smooth segment a few
        // micrometres into a blocked cell. Replan from the last safe point.
        const end=this.trail.at(-1)!
        this.trail=this.plan.path(this.point,end)
        if(!this.trail.length)this.clear()
        break
      }
      this.point=q
      moved+=step
      seconds-=step/rate
      if(t>=1)this.trail.shift()
    }
    return moved
  }
  tick(controls:Directions,seconds:number,steady=false,levelHead=false){
    let change=0
    const {forward,right,turn,lift,sprint}=controls
    const walking=!!(forward||right)
    if(this.transfer){
      this.transfer.elapsed+=seconds/1.64
      if(steady||this.transfer.elapsed>=1||turn||lift||walking)this.transfer=undefined
      change++
    }
    if(walking){this.clear();this.rise()}
    if(turn||lift){this.aim(turn*seconds*96/this.zoom,lift*seconds*69/this.zoom);change++}
    const {inside}=this.camera
    const narrow=this.level==='coach'||this.place==='Passenger stairs'
    const speed=(sprint?4.18:this.autopilot?2.72:1.973)*(this.low?.52:1)*(narrow?.579:1-.515*inside)
    let moved=0
    if(walking){
      const k=seconds*speed/Math.max(1,Math.hypot(forward,right))
      const c=Math.cos(this.yaw*rad)*k,s=Math.sin(this.yaw*rad)*k
      moved=this.plan.move(this.point,c*right+s*forward,c*forward-s*right)
    }else if(this.trail.length){
      moved=this.auto(seconds,speed)
    }else if(this.target){
      const {yaw,pitch,arrived}=this.target
      const q=delta(yaw-this.yaw)
      this.yaw=delta(this.yaw+clamp(q*(1-Math.exp(-seconds*7.2)),-162*seconds,162*seconds))
      this.pitch=relax(this.pitch,pitch,6*seconds)
      this.rotation+=seconds
      if((Math.abs(q)<.143&&Math.abs(pitch-this.pitch)<.19)||this.rotation>2.2){
        this.yaw=yaw;this.pitch=pitch
        this.clear()
        arrived?.()
      }
      change++
    }
    if(moved>.0001){
      change++
      const prev=Math.floor(this.pace)
      this.pace+=moved/(inside>.41?.483:.687)
      if(Math.floor(this.pace)>prev){
        const zone=this.place
        const surface=inside>.48?'deck':
          zone==='Stand 41'||zone==='Passenger stairs'||this.level==='gallery'||this.level==='coach'?'grate':
          this.level==='angel'||this.level==='entry'||(this.level==='bay'&&this.point.x<-16.7)?'sand':'concrete'
        this.onStep?.(surface,sprint?1:this.low?.38:.73)
      }
    }
    const amp=moved>.0001&&!steady&&!levelHead?.019*(1-.4*inside):0
    const amount=steady?Infinity:seconds
    const bob=relax(this.bob,amp*Math.sin(this.pace*2*Math.PI),amount*15)
    const crouch=relax(this.crouch,+this.low,amount*12)
    const lamp=relax(this.lamp,+this.torch,amount*26)
    if(this.compression!==+this.folded){
      this.compression=clamp(this.compression+(this.folded?1:-1)*amount/.76,0,1)
      change++
    }
    const screen=relax(this.screen,+this.open,amount*7)
    // One slow cycle on opening. Let a stationary camera return to
    // full-resolution idle without continually rendering the room.
    if(!this.open)this.tilt=0
    else if(this.display==='blue'&&inside>.2&&screen>=.998&&this.tilt<6.4){
      const before=Math.floor(this.tilt*20)
      this.tilt=steady?6.4:Math.min(6.4,this.tilt+seconds)
      if(before!==Math.floor(this.tilt*20))change++
    }
    if(bob!==this.bob||crouch!==this.crouch||lamp!==this.lamp||screen!==this.screen)change++
    this.bob=bob;this.crouch=crouch;this.lamp=lamp;this.screen=screen
    return change>0
  }
}

export const ladderExit=world(11.712,0)
