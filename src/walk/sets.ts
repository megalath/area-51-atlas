import type { Stop } from '../route'

export const scenes={bay:0,work:1,groom:2,angel:3,oxcart:4,coach:5} as const
export type Area=keyof typeof scenes
export type Level=Area|'lower'|'gallery'

export function setFor(level:Level):Area{
  return level==='lower'||level==='gallery'?'bay':level
}
export function arrivalSet(station:Stop):Area{
  switch(station){
    case 'briefing':case 'lab':case 'cylinder':case 'corridor':case 'passage':return 'work'
    case 'groom':case 'ramp':return 'groom'
    case 'coach':case 'driver':return 'coach'
    case 'angel':case 'oxcart':return station
    default:return 'bay'
  }
}
export const hasCharts=(area:Area)=>area==='work'||area==='bay'
export function backdrop(area:Area){
  return area==='bay'?'basin':area==='work'?undefined:area+'-sky'
}
