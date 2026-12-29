import layout from '../tools/studio/deck.json' with { type:'json' }
import cameras from '../tools/studio/stops.json' with {type:'json'}
import { rad, type Vector } from './space.ts'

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

// These measurements mirror the local transforms in sport.py and cabin.py.
// The active surfaces remain attached to the scene through any pan or zoom.
const deck=1.82

export function deckRay(room:'cabin'|'reactor',x:number,y:number,z:number):Vector{
  const {pos,bearing}=cameras[room]
  const a=bearing*rad
  const angle=room==='cabin'?panelAngle:entryAngle
  const c=Math.cos(angle),s=Math.sin(angle)
  const u=x*c-y*s-pos[0],v=x*s+y*c-pos[1]
  return [u*Math.cos(a)-v*Math.sin(a),z+deck-pos[2],u*Math.sin(a)+v*Math.cos(a)]
}
