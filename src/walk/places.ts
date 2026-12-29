import { heading, seated, deckLayout } from '../deck.ts'
import { type Stop } from '../route.ts'
import stops from '../../tools/studio/stops.json' with { type:'json' }
import { type Point,type Level,local,range,gravityHatch,world } from './navigation.ts'

export const order=[
  'angel','oxcart','groom','ramp','coach','driver','papoose','court','threshold','hangar','rim','gallery','annex','fluted','thin',
  'corridor','passage','lab','cylinder','briefing','stairs','hatch','cabin','seat','reactor','lower',
] as const
export type Landmark=typeof order[number]
export type Seat='seat'|'briefing'|'driver'
export type Survey={find:Point,station:Stop,level:Level,title:string,yaw:number,pitch:number,sit?:Seat}
type Dest=Partial<Survey>
function mark(station:Stop,level:Level,title:string,opts:Dest={}):Survey{
  const {pos,bearing,pitch}=stops[station]
  return {station,level,title,find:{x:pos[0],y:pos[1]},yaw:bearing,pitch,...opts}
}
export const places:Record<Landmark,Survey>={
  angel:mark('angel','angel','U-2 · Dry lake'),
  oxcart:mark('oxcart','oxcart','A-12 · OXCART'),
  groom:mark('groom','groom','Flight line'),
  ramp:mark('ramp','groom','Passenger stairs'),
  coach:mark('coach','coach','Shuttle bus'),
  driver:mark('driver','coach','Driver’s seat',{sit:'driver'}),
  papoose:mark('papoose','bay','Papoose Lake'),
  court:mark('court','bay','Papoose apron'),
  threshold:mark('threshold','bay','Hangar doors'),
  hangar:mark('hangar','bay','Hangar 01'),
  rim:mark('rim','bay','Outer rim'),
  gallery:mark('gallery','gallery','Upper walkway'),
  annex:mark('annex','bay','Red lines'),
  fluted:mark('annex','bay','Fluted disc',{find:{x:-7.75,y:-26.174},yaw:111,pitch:4}),
  thin:mark('annex','bay','Upright disc',{find:{x:4.74,y:-43.36},yaw:-160.76,pitch:17.2}),
  corridor:mark('corridor','work','Hand reader'),
  passage:mark('passage','work','Corridor'),
  lab:mark('lab','work','Reactor bench',{pitch:-17}),
  cylinder:mark('cylinder','work','Cylinder bench',{pitch:-15}),
  briefing:mark('briefing','work','Briefing room',{sit:'briefing'}),
  stairs:mark('stairs','bay','Stand 41',{find:world(11.712,0),yaw:-54,pitch:11.4}),
  hatch:mark('hatch','bay','Entry hatch'),
  cabin:mark('cabin','bay','Main deck'),
  seat:mark('seat','bay','At seat height',{sit:'seat',find:seated(2),yaw:heading}),
  reactor:mark('reactor','bay','Waveguide'),
  lower:mark('lower','lower','Lower level'),
}
export function landing(id:Stop):Landmark{
  return id
}

export function name(level:Level,p:Point){
  if(level==='angel')return 'U-2 · Dry lake'
  if(level==='oxcart')return 'A-12 · OXCART'
  if(level==='groom')return Math.abs(p.x+10.235)<.64&&p.y>-7.5&&p.y<-1.95?'Passenger stairs':'Flight line'
  if(level==='coach')return p.x<-.4?'Driver’s seat':'Shuttle bus'
  if(level==='lower')return 'Lower level'
  if(level==='gallery')return 'Upper walkway'
  if(level==='work')return p.x>20.64?p.y>0?'Briefing room':'Propulsion lab':p.y<-10.44?'Check-in':'S-4 corridor'
  if(p.x<-42.6)return 'Papoose Lake'
  if(p.x<-16.84)return 'Papoose apron'
  if(p.y<-43.21)return 'Hangar 03'
  if(p.y<-20.85)return 'Hangar 02'
  if(p.y<-17.9)return 'Red lines'
  const {u,v}=local(p)
  if(Math.hypot(p.x,p.y)<3.61)return 'Main deck'
  if(u>2.271&&u<12.081&&Math.abs(v)<.69)return u>7.93?'Stand 41':'Entry hatch'
  return 'Hangar 01'
}

export const exitDoors=[-7.09,4.65,13.37]
// Vendittelli describes a second exit from the workroom. These two door
// landings connect separate sets across a compressed section of the plan.
export const labDoor={
  work:{x:22.105,y:-3.514},
  bay:{x:14.83,y:exitDoors[0]},
} as const
export type Cue={label:string,do:string,detail?:number}
export const stools=deckLayout.stationAngles.map((_,i)=>seated(i))
export const reader={x:18.41,y:-11.79}

/** A short list of local actions for either the E key or the touch button. */
export function nearby(level:Level,p:Point,arch:boolean,seat?:Seat,folded=false):Cue[]{
  if(seat)return [{label:'Stand up',do:'stand'},...(seat==='seat'?[{label:'Next seat',do:'next-seat'},{label:arch?'Close arch':'Activate arch',do:'arch'}]:[])]
  if(level==='angel')return [{label:'Next decade · A-12',do:'goto-oxcart'}]
  if(level==='oxcart')return [{label:'To the flight line',do:'goto-groom'}]
  if(level==='groom'){
    if(range(p,places.ramp.find)<1.29)return [{label:'Walk down to apron',do:'walk-apron'}]
    if(range(p,{x:-23.1,y:-18.12})<3.7)return [{label:'Board shuttle',do:'goto-coach'}]
    return [{label:'Climb passenger stairs',do:'walk-ramp'},{label:'Board shuttle',do:'goto-coach'}]
  }
  if(level==='coach'){
    const exit={label:'To Papoose Lake',do:'goto-papoose'}
    if(p.y>2.12)return [{label:'Sit at the wheel',do:'driver'},exit]
    return [{label:'Walk down aisle',do:'walk-aisle'},exit]
  }
  if(level==='lower')return [{label:'Return to deck',do:'ascend'}]
  if(level==='gallery')return [{label:'Hangar floor',do:'floor'}]
  const {x,y}=p
  const door=exitDoors.findIndex(n=>Math.abs(n-y)<1.62)
  if(level==='work'){
    if(range(p,reader)<2.29)return [{label:'Check in',do:'reader'}]
    if(x<19.1&&door>=0)return [{label:'Enter hangar',do:'door',detail:door}]
    if(x>20.85&&y>0&&range(p,places.briefing.find)<1.64)return [{label:'Sit at table',do:'briefing'}]
    if(x>20.85&&y<0){
      if(x<22.84&&Math.abs(y-labDoor.work.y)<1.196)return [{label:'Enter hangar',do:'lab-door'}]
      const exit={label:'To hangar door',do:'find-lab-door'}
      if(range(p,places.lab.find)<1.47)return [{label:'Inspect reactor',do:'inspect-lab'},exit]
      if(range(p,places.cylinder.find)<1.612)return [{label:'Inspect cylinder',do:'inspect-cylinder'},exit]
      return [exit]
    }
    return []
  }
  if(x<-42.6)return [{label:'Walk to apron',do:'walk-court'}]
  if(x<-22&&y>16.3)return [{label:'Board shuttle',do:'goto-coach'},{label:'Walk to doors',do:'walk-doors'}]
  if(x<-23)return [{label:'Walk to doors',do:'walk-doors'}]
  if(x<-13.9&&y>-14.66&&y<13.8)return [{label:'Walk into hangar',do:'walk-hangar'}]
  if(x>13.94&&door>=0){
    const corridor={label:'Enter corridor',do:'door',detail:door}
    return door===0?[{label:'Enter lab',do:'lab-door'},corridor]:[corridor]
  }
  if(x>13.2&&Math.abs(y)<16.28)return [{label:'Upper walkway',do:'gallery'}]
  if(y<-19.245&&y>-22.73)return [{label:'About the red lines',do:'boundary'}]
  const {u,v}=local(p)
  if(Math.hypot(x,y)<3.67){
    const choices:Cue[]=[]
    const distance=range(p,gravityHatch)
    if(distance<1.492||range(p,places.reactor.find)<.66){
      if(folded&&distance<=.75){
        return [{label:'Descend',do:'down'},{label:'Close floor hatch',do:'honeycomb'}]
      }
      choices.push({label:folded?'To floor hatch':'Open floor hatch',do:'honeycomb'})
    }
    const index=stools.reduce((idx,c,i)=>range(p,c)<range(p,stools[idx])?i:idx,0)
    if(range(p,stools[index])<1.22)choices.push({label:'Take a seat',do:'sit',detail:index})
    choices.push({label:arch?'Close arch':'Activate arch',do:'arch'})
    if(u>.29&&Math.abs(v)<1.92)choices.push({label:'Leave craft',do:'exit-hull'})
    return choices
  }
  if(u>3.04&&u<14.64&&Math.abs(v)<2.471){
    return u<8.025&&Math.abs(v)<.631?[{label:'Enter cabin',do:'board'},{label:'Leave craft',do:'exit-hull'}]:
      [{label:'Climb aboard',do:'board'}]
  }
  if(y>-17.9&&x>-1&&x<9.7&&y<-9.1)return [{label:'Walk to stand 41',do:'walk-stand'}]
  return []
}
