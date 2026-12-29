import {evidence} from './evidence.ts'
import {filmLink,ring,scenes,type Scene} from './filmRoute.ts'

/** Pair testimony with the filmmaker's account of the reconstruction.
 * These are interview timestamps. The movie has its own separate index. */
export const reviewLink='#s4/review'
type Exchange={ref:'VR26'|'D24'|'CR26'|'LV26',at:string,href:string}
export function interview(ref:'VR26'|'D24'|'CR26',seconds:number):Exchange{
  const url=new URL(evidence[ref].url)
  url.searchParams.set('t',seconds+'s')
  const hours=Math.floor(seconds/3600)
  const minutes=String(Math.floor(seconds/60)%60)
  const clock=(hours?hours+':'+minutes.padStart(2,'0'):minutes)+':'+String(seconds%60).padStart(2,'0')
  return {ref,at:clock,href:url.href}
}
export function basement(fragment:string):Exchange{
  return {ref:'LV26',at:'Transcript',href:evidence.LV26.url+'#:~:text='+encodeURIComponent(fragment).replaceAll('-','%2D')}
}
type Pair={scene:Scene,title:string,detail:string,lazar:Exchange,director:Exchange,view?:string}
const bob=(t:number)=>interview('CR26',t)
const luigi=(t:number)=>interview('D24',t)
export const reviews:Pair[]=[
  {scene:'hangar',title:'The first headset visit',
    detail:'Lazar describes correcting the digital set in goggles. Vendittelli remembers his first reaction in Las Vegas.',
    lazar:interview('VR26',234),director:luigi(2392)},
  {scene:'entry',title:'From bus to hand scanner',
    detail:'Lazar remembers the turn, the small door and the guard’s desk. Vendittelli describes what came next beyond the scanner.',
    lazar:bob(1495),director:luigi(5192)},
  {scene:'infirmary',title:'The nurse’s room',
    detail:'Lazar recognized the exam room on screen. Vendittelli places it down a short hall on the right.',
    lazar:bob(2289),director:luigi(5218)},
  {scene:'first',title:'The open hangar',
    detail:'Lazar recalls the bus stopping at the raised door. Vendittelli describes how Lazar reacted when he saw that light again in the headset.',
    lazar:bob(3610),director:luigi(2539)},
  {scene:'exit',title:'What replaced the cabinet?',
    detail:'Lazar remembers stepping straight into the hangar. The director explains why the cabinet in his first draft had to go.',
    lazar:bob(3952),director:basement('door that led right into the hangar')},
  {scene:'desks',title:'Where the desks belonged',
    detail:'Lazar recalls correcting a desk and remembering a whiteboard. Vendittelli describes turning two desks to face each other.',
    lazar:bob(2352),director:basement('two desks pointed at each other')},
  {scene:'crown',title:'An uncertain bump on the ring',
    detail:'Lazar rates the match to his memory and singles out a detail he could not place. Vendittelli explains what he measured up to the tip.',
    lazar:bob(3875),director:luigi(1811),view:filmLink('crown',ring.pose,false,undefined,ring.id)},
  {scene:'flag',title:'A reversed flag',
    detail:'Lazar recalls seeing a sticker near the opening. The director estimates its size. Compare the view above the rail with the landing.',
    lazar:bob(3655),director:luigi(4774)},
  {scene:'boarding',title:'Measuring the gap',
    detail:'Lazar remembers having to crawl inside. Vendittelli describes how a sliding patio door helped them estimate the opening.',
    lazar:bob(3709),director:luigi(1637)},
  {scene:'lamps',title:'Why the cabin was so dark',
    detail:'Lazar says the portable lamps lit only what they pointed at. Vendittelli describes the stands. Start here with just the eight bulbs.',
    lazar:bob(598),director:luigi(4416),view:filmLink('lamps',scenes.lamps.pose,false,'tripods')},
  {scene:'arch',title:'Looking through a wall',
    detail:'Lazar likens the surface to a shower door. Vendittelli describes a hollow arch. Try the view before the writing appeared.',
    lazar:bob(5015),director:basement('that archway superstructure'),view:filmLink('arch',scenes.arch.pose,false,'clear')},
  {scene:'cells',title:'A look below the floor',
    detail:'Lazar recalls looking down toward the emitters. The director places a honeycomb opening on the left as you enter.',
    lazar:bob(3720),director:luigi(4307),view:filmLink('cells',scenes.cells.pose,false,'fold')},
]
export const reviewTarget=(entry:Pair)=>entry.view??filmLink(entry.scene)
