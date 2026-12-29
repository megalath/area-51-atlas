import { heading, seated, deckLayout } from '../deck.ts'
import { type Stop } from '../route.ts'
import stops from '../../tools/studio/stops.json' with { type:'json' }
import { type Point,type Level,local,range,gravityHatch,world } from './navigation.ts'

export const order=[
  'angel','oxcart','groom','ramp','coach','rider','driver','entry','papoose','court','threshold','hangar','rim','gallery','annex','fluted','thin','bays','lines',
  'corridor','passage','medical','lab','cylinder','briefing','stairs','hatch','cabin','seat','reactor','lower',
] as const
export type Landmark=typeof order[number]
export type Seat='seat'|'briefing'|'driver'|'rider'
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
  rider:mark('rider','coach','Front row',{sit:'rider'}),
  driver:mark('driver','coach','Driver’s seat',{sit:'driver'}),
  entry:mark('entry','entry','Staff entrance'),
  papoose:mark('papoose','bay','Papoose Lake'),
  court:mark('court','bay','Papoose apron'),
  threshold:mark('threshold','bay','Hangar doors'),
  hangar:mark('hangar','bay','Hangar 01'),
  rim:mark('rim','bay','Outer rim'),
  gallery:mark('gallery','gallery','Upper walkway'),
  annex:mark('annex','bay','Red lines'),
  fluted:mark('annex','bay','Fluted disc',{find:{x:-7.75,y:-26.174},yaw:111,pitch:4}),
  thin:mark('annex','bay','Upright disc',{find:{x:4.74,y:-43.36},yaw:-160.76,pitch:17.2}),
  bays:mark('bays','bays','Lab doorway'),
  lines:mark('bays','bays','Open partitions',{find:{x:-1.44,y:-19.78},yaw:162,pitch:2}),
  corridor:mark('corridor','work','Hand reader'),
  passage:mark('passage','work','Corridor'),
  medical:mark('medical','work','Infirmary',{yaw:81,pitch:-16.35}),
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

/** Choose the camera on this side of the wall, including along the
 * long corridor where a nearby seat could otherwise win by distance. */
export function workStation(p:Point):Landmark{
  if(p.y<-10.44)return 'corridor'
  if(p.x<16.84)return range(p,places.lab.find)<=range(p,places.cylinder.find)?'lab':'cylinder'
  if(p.x>20.74)return p.y>0?'briefing':'medical'
  return 'passage'
}
export function name(level:Level,p:Point){
  if(level==='entry')return 'Staff entrance'
  if(level==='angel')return 'U-2 · Dry lake'
  if(level==='oxcart')return 'A-12 · OXCART'
  if(level==='groom')return Math.abs(p.x+10.235)<.64&&p.y>-7.5&&p.y<-1.95?'Passenger stairs':'Flight line'
  if(level==='coach')return p.x<-.4?'Driver’s seat':p.x>.41&&p.y<1.92?'Front row':'Shuttle bus'
  if(level==='lower')return 'Lower level'
  if(level==='gallery')return 'Upper walkway'
  if(level==='work'){
    if(p.y< -14.67)return 'Guard desk'
    if(p.y<-10.44)return 'Check-in'
    if(p.x<16.84)return 'Propulsion lab'
    if(p.x>20.74)return p.y>0?'Briefing room':p.x<23.23?'Medical passage':'Infirmary'
    return 'S-4 corridor'
  }
  if(p.x<-42.6)return 'Papoose Lake'
  if(p.x<-16.84)return 'Papoose apron'
  if(p.y<-43.21)return 'Hangar 03'
  if(p.y<-20.85)return 'Hangar 02'
  if(p.y<-17.9)return 'Red lines'
  if(level==='bays')return p.y>13.7?'Lab doorway':'Before the test'
  const {u,v}=local(p)
  if(Math.hypot(p.x,p.y)<3.61)return 'Main deck'
  if(u>2.271&&u<12.081&&Math.abs(v)<.69)return u>7.93?'Stand 41':'Entry hatch'
  return 'Hangar 01'
}

export const exitDoors=[4.65,13.37]
export const labEntries=[-8.05,-2.8]
// D24 distinguishes the lab's own hangar door from the corridor route.
// Both sets use a fixed eye at the same wicket, facing the far partition.
export const labDoor={
  work:{x:14.221,y:-2.855},
  bay:{...places.bays.find},
} as const
export type Cue={label:string,do:string,detail?:number}
export const stools=deckLayout.stationAngles.map((_,i)=>seated(i))
// The door and the desk use separate sets because their lighting differs.
export const staffDoor={outside:{x:-2.543,y:.162},inside:{x:19.017,y:-17.257}}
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
    if(p.y>.64&&p.y<=2.12)return [{label:'Sit in front',do:'rider'},{label:'Walk down aisle',do:'walk-aisle'}]
    if(p.y>2.12)return [{label:'Sit at the wheel',do:'driver'},exit]
    return [{label:'Walk down aisle',do:'walk-aisle'},{label:'Staff entrance',do:'goto-entry'}]
  }
  if(level==='entry'){
    const exterior=range(p,{x:-1.584,y:staffDoor.outside.y})<1.59?
      {label:'Go inside',do:'staff-door'}:{label:'Walk to the door',do:'approach-entry'}
    const bus=range(p,{x:-5.736,y:.061})<2.24
    return [exterior,bus?{label:'Board shuttle',do:'goto-coach'}:{label:'Lake view',do:'goto-papoose'}]
  }
  if(level==='lower')return [{label:'Return to deck',do:'ascend'}]
  if(level==='gallery')return [{label:'Hangar floor',do:'floor'}]
  const {x,y}=p
  const door=exitDoors.findIndex(n=>Math.abs(n-y)<1.62)
  if(level==='work'){
    if(y< -14.67)return [{label:'Walk to reader',do:'walk-reader'},{label:'Back outside',do:'staff-door'}]
    if(range(p,reader)<2.29)return [{label:'Check in',do:'reader'}]
    if(x>=16.84&&x<19.1&&door>=0)return [{label:'Enter hangar',do:'door',detail:door}]
    if(x>20.78&&y<0)return [{label:'Walk to the lab',do:'follow-lab'},{label:'Briefing room',do:'follow-briefing'}]
    if(x>20.85&&y>0&&range(p,places.briefing.find)<1.64)return [{label:'Sit at table',do:'briefing'}]
    if(x<16.84){
      if(y>-3.52&&Math.abs(x-labDoor.work.x)<1.12)return [{label:'Enter hangar',do:'lab-door'},{label:'Before the test',do:'goto-bays'}]
      const exit={label:'To hangar door',do:'find-lab-door'}
      if(range(p,places.lab.find)<1.47)return [{label:'Inspect reactor',do:'inspect-lab'},exit]
      if(range(p,places.cylinder.find)<1.612)return [{label:'Inspect cylinder',do:'inspect-cylinder'},exit]
      return [exit]
    }
    if(y>=-10.44&&y<.1)return [{label:'Walk to the lab',do:'follow-lab'},{label:'Infirmary',do:'follow-medical'}]
    if(y>.1&&x<20.85)return [{label:'Briefing room',do:'follow-briefing'},{label:'Walk to the lab',do:'follow-lab'}]
    return []
  }
  if(level==='bays'){
    if(y>=-18.72){
      const lab=range(p,places.bays.find)<2.5?{label:'Enter lab',do:'lab-door'}:{label:'Back to doorway',do:'to-doorway'}
      return [{label:'Walk to red lines',do:'to-lines'},lab]
    }
    if(y>-22.73)return [{label:'About the red lines',do:'boundary'},{label:'Fluted disc',do:'to-fluted'}]
    if(y>-40)return [{label:'Upright disc',do:'to-thin'},{label:'Back to red lines',do:'to-lines'}]
    return [{label:'Back to red lines',do:'to-lines'}]
  }
  if(x<-42.6)return [{label:'Walk to apron',do:'walk-court'}]
  if(x<-22&&y>16.3)return [{label:'Board shuttle',do:'goto-coach'},{label:'Walk to doors',do:'walk-doors'}]
  if(x<-23)return [{label:'Walk to doors',do:'walk-doors'}]
  if(x<-13.9&&y>-14.66&&y<13.8)return [{label:'Walk into hangar',do:'walk-hangar'}]
  if(range(p,labDoor.bay)<2.38)return [{label:'Enter lab',do:'lab-door'},{label:'Enter corridor',do:'door',detail:0}]
  if(x>13.94&&door>=0)return [{label:'Enter corridor',do:'door',detail:door}]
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
