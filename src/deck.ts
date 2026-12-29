import layout from '../tools/studio/deck.json' with { type:'json' }
import { rad } from './space.ts'

/** Z up in the set. Local +X points out of the removed hatch. Visitors
 * entering see local +Y on their right. The active arch is directly ahead
 * of the seats. Its exact bearing and all positions are exhibit decisions. */
export const entryAngle=-36*rad
export const archAngle=layout.activeArch/layout.bays*2*Math.PI
export const heading=Math.round(90-(entryAngle+archAngle)/rad)
export const panelAngle=entryAngle+archAngle-Math.PI
export const back=[Math.cos(panelAngle),Math.sin(panelAngle)] as const
export const across=[-back[1],back[0]] as const

export function seated(index:number){
  const t=layout.stationAngles[index]*rad+entryAngle
  return {x:layout.seatRadius*Math.cos(t),y:layout.seatRadius*Math.sin(t)}
}

export function inGrid(u:number,v:number){
  return u*u+v*v<=(layout.radius+.018)**2&&!(u>layout.notch[0]&&Math.abs(v)<layout.notch[1])
}

export {layout as deckLayout}
