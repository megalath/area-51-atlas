import './style.css'
import { Tour } from './tour'
import { Sound } from './sound'
import { HUD } from './hud'
import { isStop, order, sites, type Stop } from './route'
import { $, readCatalog, saveData, toast } from './ui'
import { bookmark, current } from './links'
import { Panels, restorePreferences } from './panels'
import { type Pose } from './space'

// Start the catalog in parallel with the rendering context and UI.
const firstCatalog=readCatalog()
const entry=()=>current(location.hash.replace(/^#walk\//,'#'))
restorePreferences()
const hud=new HUD()
const sound=new Sound()
const tour=new Tour({
  render:v=>hud.update(v),
  place:(id,push)=>{
    hud.set(id,tour.arch)
    if(push&&current(location.hash).id!==id)history.pushState(null,'','#'+id)
    sound.mix(sites[id].audio)
  },
  interact:()=>hud.used(),
  tap:()=>{if(hud.focus())hud.clean()},
  action:to=>void action(to),
  active:()=>!panels.open,
},entry().id)
const panels=new Panels(tour,sound,id=>void travel(id))
const info=$('#tour')

let anticipated=0
function destination(key?:string){
  if(key==='board') return 'cabin'
  if(key==='home') return 'hangar'
  if(isStop(key)) return key
}
function nearby(id:Stop){
  if(saveData()||document.hidden||panels.open)return
  const i=order.indexOf(id)
  const {next,back,pins}=sites[id]
  const linked=pins.filter(pin=>Math.abs(pin.yaw)<52).map(pin=>destination(pin.to))
  const queue=new Set([next,...linked,back,order[i+1],order[i-1],order[i+2],order[i-2]])
  const warm:Stop[]=[]
  for(const key of queue){
    if(!key||key===id)continue
    tour.preload(key)
    warm.push(key)
    if(warm.length>=5)break
  }
  // In the background, warm the front view of likely next stops. Skip
  // speculative work while someone is exploring another part of the atlas.
  anticipated=window.setTimeout(()=>{
    if(id!==tour.id||document.hidden||panels.open||tour.busy)return
    for(const key of warm.slice(0,3))tour.arrival(key,'low')
  },800)
}

async function travel(id:Stop,pose?:Pose,remember=true){
  clearTimeout(anticipated)
  panels.close()
  if(id===tour.id&&!pose&&tour.ready&&!tour.busy&&!tour.arch){
    await tour.look(tour.home(id))
    return
  }
  await tour.go(id,{pose,remember})
  if(!tour.busy&&id===tour.id)anticipated=window.setTimeout(()=>nearby(id),120)
}
function useLink(){
  const {id,pose}=current(location.hash)
  void travel(id,pose,false)
}

async function copy(){
  const url=new URL(location.href)
  url.hash=bookmark(tour.id,tour.pose)
  const feedback=(message:string)=>{
    const line=$('.link-status',panels.el)
    if(line&&panels.open)line.textContent=message
    else toast(message)
  }
  try{await navigator.clipboard.writeText(url.toString());feedback('View link copied')}
  catch{
    history.replaceState(null,'',url)
    feedback('View saved in the address bar')
  }
}
async function full(){
  try{
    if(document.body.classList.contains('wide'))document.body.classList.remove('wide')
    else if(document.fullscreenElement)await document.exitFullscreen()
    else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen()
    else document.body.classList.add('wide')
  } catch{
    document.body.classList.toggle('wide')
  }
  hud.fullscreen()
}
async function action(key:string) {
  hud.used()
  if(key==='close'){panels.dismiss();return}
  if(key==='audio'){
    await sound.toggle()
    hud.audio(sound.enabled)
    return
  }
  if(key==='full'){await full();return}
  if(key==='copy'){await copy();return}
  if(key==='hide'){
    panels.close()
    hud.clean()
    return
  }
  if(!tour.ready)return
  if(isStop(key)){await travel(key);return}
  switch(key){
    case 'home':await travel('hangar');break
    case 'in':tour.zoom(1.284);break
    case 'out':tour.zoom(1/1.284);break
    case 'reset':await tour.look(tour.home());break
    case 'arch':await tour.variant('arch');break
    case 'fold':await tour.variant('fold');break
    case 'board':await travel('cabin');break
    default:await panels.show(key)
  }
}

let intent=0
const loadModule:Record<string,()=>Promise<unknown>>={
  map:()=>import('./research/maps'),
  research:()=>import('./research/reader'),
  walk:()=>import('./walk'),
  model:()=>Promise.all([import('./studio'),import('./studio/inspect')]),
}
// A mouse or keyboard selection often precedes the click by a round trip.
function anticipate(e:Event){
  if(!tour.ready||saveData())return
  const control=(e.target as Element).closest<HTMLElement>('[data-act]')
  if(!control)return
  const action=control.dataset.act!
  window.clearTimeout(intent)
  if(Object.hasOwn(loadModule,action)){
    intent=window.setTimeout(()=>{
      if(control.matches(':hover,:focus-visible'))loadModule[action]().catch(()=>{})
    },150)
    return
  }
  const id=destination(action)
  if(id&&id!==tour.id)tour.preload(id,true)
}
for(const type of ['pointerover','focusin','pointerdown'])document.addEventListener(type,anticipate,{passive:true})

document.addEventListener('click',e=>{
  const control=(e.target as Element).closest<HTMLElement>('[data-act]')
  if(!control)return
  e.preventDefault()
  void action(control.dataset.act!)
})
document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
  if(e.key==='Escape'){
    if(panels.open)return
    if(hud.focus())hud.clean()
    else if(document.body.classList.contains('wide'))void full()
    return
  }
  if(panels.open)return
  const command:Record<string,string>={g:'walk',f:'full',m:'map',h:'hide',c:'model',r:'research',i:'notes','?':'help','0':'reset',v:'audio',l:'copy'}
  const key=command[e.key.toLowerCase()]
  if(key){e.preventDefault();void action(key)}
})
window.addEventListener('hashchange',useLink)

async function start(catalog=readCatalog()){
  try{
    await catalog
    const walk=location.hash.startsWith('#walk/')
    const {id,pose}=entry()
    if(walk)history.replaceState(null,'','#'+id)
    await travel(id,pose,false)
    if(walk&&tour.id===id&&!panels.open)await action('walk')
  }catch{
    info.insertAdjacentHTML('beforeend',`<div class="error glass" role="alert"><h1>View unavailable</h1><p>Check your connection and try again.</p><button id="retry">Retry</button></div>`)
    $('#retry').onclick=()=>{ $('.error').remove();void start() }
  }
}
void start(firstCatalog)
