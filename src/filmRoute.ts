import {clamp,delta,type Pose} from './space.ts'
import {evening} from './links.ts'
import type {Stop} from './route.ts'

export const studies={tripods:'cabin',cabinet:'lab',lean:'hatch'} as const satisfies Record<string,Stop>
export type Study=keyof typeof studies
export type Panel='arch'|'clear'|'blue'|'fold'

/** Local camera poses, shared by the route, the film chapter and the
 * printed links. Direction is relative to each station's forward face. */
const shot=(id:Stop,yaw:number,pitch:number,zoom:number,night=false)=>({id,pose:{yaw,pitch,zoom},night,study:undefined as Study|undefined,panel:undefined as Panel|undefined})
export const aisle=shot('coach',0,-4,1)
export const hall=shot('passage',0,-1,1)
export const ring=shot('hatch',.6,10.1,3.64)
export const landing=shot('hatch',-65.5,-41.66,2.35)
export const scenes={
  hangar:shot('hangar',0,-4,1,true),
  hillside:shot('papoose',1,5,1.2),
  shutter:shot('court',-4,-2,1.19,true),
  partition:shot('hatch',-80,-3.6,2.4,true),
  bus:shot('rider',0,-8,1.05),
  entry:shot('entry',0,2,1.27),
  reader:shot('corridor',-23,-16,1.6),
  infirmary:shot('medical',7,-16,1.08),
  briefing:shot('briefing',1,-32,1.62),
  first:shot('threshold',3,3.5,1.28),
  crane:shot('hangar',0,13.7,3.25),
  exit:shot('lab',-49,-5,1.34),
  desks:shot('lab',-136,-16,1.24),
  bays:shot('bays',0,1.9,2.54),
  crown:shot('gallery',-2.5,-6,2.18),
  stairs:shot('stairs',12,10,1.97),
  flag:{...shot('hatch',-86.75,-61.75,3.4),study:'lean' as Study|undefined},
  boarding:shot('hatch',-1,-16.4,1.27),
  lamps:shot('cabin',-26,-13,1.32),
  tube:shot('reactor',-22,-19,1.33),
  seats:shot('seat',0,-9,1.13),
  arch:shot('cabin',20,-4,2.08),
  block:shot('cabin',-69,-30,2.21),
  cells:shot('reactor',26,-23,2.14),
  cylinders:shot('lower',2,-6,1.06),
}
export type Scene=keyof typeof scenes
// Each detail stays at the staff bus stop. The ordinary pose link also
// works when the viewer pans or zooms a little before sharing.
export const entryAngles={
  doorway:scenes.entry.pose,
  housing:{yaw:1.8,pitch:13.87,zoom:3.68},
  parked:{yaw:105,pitch:-4.18,zoom:.84},
}
export function entryAngle(pose:Pose):keyof typeof entryAngles{
  if(Math.abs(delta(pose.yaw-entryAngles.parked.yaw))<62)return 'parked'
  if(pose.zoom>2&&pose.pitch>7&&Math.abs(delta(pose.yaw-entryAngles.housing.yaw))<14)return 'housing'
  return 'doorway'
}
// Some comparisons stand at a second station, with all six views and
// the same walking exit as visitors entering that station directly.
export const secondView:Partial<Record<Scene,{slug:string,view:ReturnType<typeof shot>}>>={
  bus:{slug:'aisle',view:aisle},
  reader:{slug:'hall',view:hall},
  crown:{slug:'ring',view:ring},
}
export const studyFor=(key:Scene)=>key==='lamps'?'tripods':key==='exit'?'cabinet':key==='flag'?'lean':undefined
export const filmOrder=Object.keys(scenes) as Scene[]
export const columns=5,rows=Math.ceil(filmOrder.length/columns)
export const isFilm=(hash:string)=>hash==='#s4'||hash.startsWith('#s4/')
export function sceneTarget(key:Scene){
  const {id,pose:{yaw,pitch,zoom},night}=scenes[key]
  return id+'@'+[yaw,pitch,zoom].join(',')+(night?',night':'')
}
function panelFor(key:Scene,value?:string):Panel|undefined{
  if(key==='arch'&&(value==='arch'||value==='clear'||value==='blue'))return value
  if(key==='cells'&&value==='fold')return value
}
export function readFilm(hash:string){
  const [body,coords,extra]=hash.slice(4).split('@')
  const name:Scene=Object.hasOwn(scenes,body)?body as Scene:'hangar'
  const home=scenes[name]
  const initial={...home,pose:{...home.pose},name}
  if(!coords||extra!==undefined||body!==name||coords.length>62)return initial
  const [y,p,z,light,...rest]=coords.split(',')
  const study=studyFor(name)===light?studyFor(name):undefined
  const other=secondView[name]
  const alternate=other&&(light===other.slug||evening(other.view.id)&&light===other.slug+'-night')
  const panel=panelFor(name,light)
  if(rest.length||(!alternate&&!study&&!panel&&light!=='night'&&light!=='day')||[y,p,z].some(v=>!v||!Number.isFinite(+v)))return initial
  if(alternate)initial.id=other.view.id
  initial.pose={yaw:delta(+y),pitch:clamp(+p,-89.9,89.9),zoom:clamp(+z,.73,3.7)}
  initial.study=study
  initial.panel=panel
  initial.night=alternate?light.endsWith('-night'):light==='night'&&evening(home.id)
  return initial
}
export function filmLink(key:Scene,pose?:Pose,night=false,study?:Study|Panel,id?:Stop){
  const base='#s4/'+key
  if(!pose)return base
  let suffix=night?'night':'day'
  const other=secondView[key]
  if(other&&id===other.view.id)suffix=other.slug+(night&&evening(id)?'-night':'')
  if(study&&(studyFor(key)===study||panelFor(key,study)))suffix=study
  return base+'@'+[delta(pose.yaw),pose.pitch,pose.zoom].map(v=>Math.round(v*100)/100).join(',')+','+suffix
}
/** A location can have several notes. Prefer the boarding angle at the
 * hatch and the arch comparison if the arch is already active. */
export function filmAt(id:Stop,night=false,arch=false){
  if(id==='hangar')return '#s4'
  if(id===hall.id)return filmLink('reader',hall.pose,false,undefined,id)
  if(id===aisle.id)return filmLink('bus',aisle.pose,false,undefined,id)
  if(id==='cabin'&&arch)return filmLink('arch',scenes.arch.pose,false,'arch')
  const key=id==='hatch'?(night?'partition':'boarding'):filmOrder.find(k=>scenes[k].id===id)
  if(!key)return night&&evening(id)?'#s4':undefined
  return night&&evening(id)&&!scenes[key].night?filmLink(key,scenes[key].pose,true):filmLink(key)
}
