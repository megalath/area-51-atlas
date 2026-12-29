import { widths } from '../diameters.ts'
import { angles, duration, accounts, type Angle, type Account } from './flightPath.ts'

export const modes = ['Exterior','Cutaway','Exploded'] as const
export type Mode = typeof modes[number]
export type Cylinder='shell'|'solid'|'bore'
export type Orbit = [azimuth:number,elevation:number,distance:number]
export type ModelView = {
  mode:Mode,metric:boolean,labels:boolean,measure?:number,orbit?:Orbit,note?:number,removed?:true,block?:true,cylinder?:Cylinder,
}
export type FlightView = {angle:Angle,year:Account,time:number}

function orbitFrom(text:string,block=false,cylinder=false):Orbit|undefined{
  const raw=text.split(',')
  if(raw.length!==3||raw.some(s=>!/^[-]?\d{1,3}(?:\.\d{1,6})?$/.test(s)))return
  const [az,el,d]=raw.map(Number)
  if(Math.abs(az)>180||Math.abs(el)>88)return
  if(cylinder?d<1.55||d>11:block?el<8||d<1.24||d>6.4:d<10||d>72)return
  return [az,el,d]
}

export function modelLink({mode,metric,labels,measure,orbit,note,removed,block,cylinder}:ModelView){
  const target=measure===undefined?mode.toLowerCase():widths[measure].feet+'ft'
  const where=orbit?'@'+orbit.map(v=>Math.round(v*1000)/1000).join(','):''
  const detail=mode!=='Exterior'&&measure===undefined
  const flags=[metric?'m':'',!labels&&measure===undefined?'plain':'',note===undefined?'':'note'+note,
    removed&&detail?'1997':'',detail?(cylinder||(block?'block':'')):'']
  return '#model/'+target+where+flags.filter(Boolean).map(f=>'~'+f).join('')
}

export function readModel(hash:string):ModelView{
  const view:ModelView={mode:'Exterior',labels:true,metric:false}
  if(hash.length>126||!hash.startsWith('#model/'))return view
  const [body,...options]=hash.slice(7).split('~')
  const [what,coords,extra]=body.split('@')
  const mode=modes.find(m=>m.toLowerCase()===what)
  const measure=widths.findIndex(v=>v.feet+'ft'===what)
  if((!mode&&measure<0)||extra!==undefined)return view
  if(mode)view.mode=mode
  if(mode&&mode!=='Exterior'&&options.includes('1997'))view.removed=true
  if(mode&&mode!=='Exterior'){
    const part=options.find(f=>f==='shell'||f==='solid'||f==='bore')
    if(part)view.cylinder=part
    else if(options.includes('block'))view.block=true
  }
  if(measure>=0)view.measure=measure
  view.metric=options.includes('m')
  view.labels=measure<0&&!options.includes('plain')
  if(coords)view.orbit=orbitFrom(coords,view.block,!!view.cylinder)
  const note=options.find(s=>/^note\d{1,2}$/.test(s))
  if(note&&(view.labels||note==='note8'&&mode&&mode!=='Exterior'||note==='note9'&&view.cylinder))view.note=Number(note.slice(4))
  return view
}

export function flightLink({angle,year,time}:FlightView){
  return '#flight/'+angle+'@'+year+','+Math.round(time*100)/100
}

export function readFlight(hash:string):FlightView{
  const view:FlightView={angle:'test',year:'2019',time:0}
  if(hash.length>54||!hash.startsWith('#flight/'))return view
  const [name,data,extra]=hash.slice(8).split('@')
  if(!Object.hasOwn(angles,name)||extra!==undefined)return view
  view.angle=name as Angle
  if(data&&/^\d{4},\d{1,2}(\.\d{1,3})?$/.test(data)){
    const [year,time]=data.split(',')
    if(!Object.hasOwn(accounts,year))return view
    view.year=year as Account
    if(Number(time)<=duration)view.time=Number(time)
  }
  return view
}
