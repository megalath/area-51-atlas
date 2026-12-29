import {checkInPath,sightPath} from './links.ts'
import type {Scene} from './filmRoute.ts'

/** Finding aids for owners of the film. They reference the public CUES
 * commentary. The walk's stations and the film have different orders. */
type Passage={at:string,scene:Scene,title:string,detail:string,href?:string}
export const timesLink='#s4/times'
export const passages:Passage[]=[
  {at:'20:03',scene:'reader',title:'The hand reader',detail:'Look at the pins on the glass.'},
  {at:'20:57',scene:'reader',title:'The blue stripes',detail:'Turn over the badge and try the reader.',href:checkInPath},
  {at:'37:37',scene:'hillside',title:'The hillside',detail:'Compare the width of the first door with its neighbors.'},
  {at:'42:45',scene:'stairs',title:'The reversed flag',detail:'Change your eye height at the stairs.',href:sightPath+'1.78,1.8'},
  {at:'47:04',scene:'hangar',title:'How wide was it?',detail:'Compare 52 ft 9 in with the other accounts.',href:'#model/52.75ft'},
  {at:'49:16',scene:'hangar',title:'Above the crown',detail:'Orbit the model to see the projecting tip.',href:'#model/exterior@-24,11,20~plain'},
  {at:'53:18',scene:'tube',title:'The post above the dome',detail:'Trace the tube from the deck to the ceiling.'},
  {at:'53:43',scene:'seats',title:'The obstructed seat',detail:'Look straight ahead from the third seat.'},
  {at:'56:18',scene:'block',title:'The cut-out amplifier',detail:'Compare the intact block and the rough edge.'},
  {at:'57:52',scene:'cylinders',title:'A hollow cylinder',detail:'Look inside for the copper-colored plates.'},
  {at:'1:02:34',scene:'bays',title:'A glimpse through the bays',detail:'Follow the line of open partitions.'},
  {at:'1:05:30',scene:'first',title:'Beneath the hull',detail:'Compare a clear view with the reported effect.',href:'#flight/below@14.5,account'},
]
export const passageLink=({href,scene}:Passage)=>href||'#s4/'+scene
