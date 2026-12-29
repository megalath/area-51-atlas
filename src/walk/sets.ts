import type { Stop } from '../route'

// Numeric values select the lighting model in the WebGL and WASM renderers.
export const scenes={bay:0,bays:0,work:1,groom:2,angel:3,entry:3,oxcart:4,coach:5} as const
export type Area=keyof typeof scenes
export type Level=Area|'lower'|'gallery'

export function setFor(level:Level):Area{
  return level==='lower'||level==='gallery'?'bay':level
}
export function arrivalSet(station:Stop):Area{
  switch(station){
    case 'briefing':case 'medical':case 'lab':case 'cylinder':case 'corridor':case 'passage':return 'work'
    case 'groom':case 'ramp':return 'groom'
    case 'coach':case 'rider':case 'driver':return 'coach'
    case 'entry':case 'bays':case 'angel':case 'oxcart':return station
    default:return 'bay'
  }
}
export const hasCharts=(area:Area)=>area==='work'||area==='bay'
// One floor plan, two independent bakes. The workrooms and other
// sets stay unchanged. Props and navigation always use the area ID.
export const lightingSet=(area:Area,night=false)=>night&&area==='bay'?'evening':area
export function backdrop(area:Area,night=false){
  if(area==='bay'&&night)return 'evening-sky'
  return area==='bay'||area==='entry'?'basin':area==='work'||area==='bays'?undefined:area+'-sky'
}
