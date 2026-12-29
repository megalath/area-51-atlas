import './style.css'
import type { Guide } from './guide'
import type { Ruler } from './measure'
import { Tour } from './tour'
import { Sound } from './sound'
import { HUD } from './hud'
import { isStop, order, sites, type Stop } from './route'
import { $, readCatalog, saveData, toast } from './ui'
import { bookmark, current, isGuide, sharedPanel, studioLink } from './links'
import { shareView } from './sharing'
import { Panels, restorePreferences } from './panels'
import { type Pose } from './space'
import type { Inspection } from './walk/lens'

// Start the catalog in parallel with the rendering context and UI.
const firstCatalog=readCatalog()
function entry(){
  const hash=location.hash
  if(hash.startsWith('#measure/'))return current('#'+hash.slice(9).split('~')[0])
  if(hash.startsWith('#walk/'))return current('#'+hash.slice(6).split('@')[0])
  if(isGuide(hash)){
    const first=hash.slice(7).split(/[@~]/)[0]
    return current('#'+(isStop(first)?first:'papoose'))
  }
  return current(hash)
}
let ruler:Ruler|undefined
let rulerEpoch=0
let guide:Guide|undefined
let guideEpoch=0
restorePreferences()
const hud=new HUD()
const sound=new Sound()
const tour=new Tour({
  render:v=>{if(ruler)ruler.update(v);else hud.update(v)},
  prepareNearby:id=>{
    // Request nearby views once the first base has arrived. A slow WebGL
    // setup can take long enough to finish the nearby stops in the background.
    if(saveData()||document.hidden||panels.open||isGuide(location.hash))return
    for(const key of suggestions(id))tour.preload(key)
  },
  place:(id,push)=>{
    hud.set(id,tour.arch)
    if(push&&current(location.hash).id!==id)history.pushState(null,'','#'+id)
    sound.mix(sites[id].audio)
  },
  interact:()=>{hud.used();guide?.manual()},
  measuring:()=>!!ruler,
  tap:(x,y)=>{if(ruler)ruler.select(x,y);else if(!guide&&hud.focus())hud.clean()},
  action:to=>void action(to),
  active:()=>!panels.open&&!panels.pending&&!guide?.menuOpen,
},studioLink(location.hash)?undefined:entry().id)
const panels=new Panels(tour,sound,(id,inspect)=>void travel(id,inspect?.pose,true,inspect))
const info=$('#tour')

let anticipated=0
function destination(key?:string){
  if(key==='board') return 'cabin'
  if(key==='home') return 'hangar'
  if(isStop(key)) return key
}
function suggestions(id:Stop){
  const i=order.indexOf(id)
  const {next,back,pins}=sites[id]
  const linked=pins.filter(pin=>Math.abs(pin.yaw)<52).map(pin=>destination(pin.to))
  const queue=new Set([next,...linked,back,order[i+1],order[i-1],order[i+2],order[i-2]])
  const warm:Stop[]=[]
  for(const key of queue){
    if(!key||key===id)continue
    warm.push(key)
    if(warm.length>=5)break
  }
  return warm
}
function nearby(id:Stop){
  if(saveData()||document.hidden||panels.open||panels.pending||guide)return
  const warm=suggestions(id)
  // Avoid filling all of a mobile connection's request slots with guesses.
  // At most two small panorama requests share bandwidth with this scene.
  const current=()=>id===tour.id&&!document.hidden&&!panels.open&&!panels.pending&&!tour.busy&&!guide&&!saveData()
  const started=performance.now()
  let cursor=0
  async function queueOne(){
    while(current()&&cursor<warm.length)await tour.preload(warm[cursor++])
  }
  void Promise.all([queueOne(),queueOne()]).then(()=>{
    if(!current())return
    anticipated=window.setTimeout(async()=>{
      for(const key of warm.slice(0,3)){
        if(!current())return
        await tour.arrival(key,'low')
      }
    },Math.max(0,800-(performance.now()-started)))
  })
}

let panelLink=''
function forgetPanelLink(){
  if(panelLink&&location.hash===panelLink)history.replaceState(null,'','#'+tour.id)
  panelLink=''
}

async function travel(id:Stop,pose?:Pose,remember=true,inspect?:Inspection){
  closeRuler(false)
  panels.inspection=inspect
  forgetPanelLink()
  closeGuide(false)
  clearTimeout(anticipated)
  panels.close()
  if(id===tour.id&&!pose&&tour.ready&&!tour.busy&&!tour.arch){
    await tour.look(tour.home(id))
    return
  }
  if(inspect&&id===tour.id&&tour.ready&&!tour.busy){
    await tour.look(inspect.pose,0)
  }else await tour.go(id,{pose,remember,immediate:!!inspect})
  if(inspect&&inspect===panels.inspection&&id===tour.id&&!tour.busy){
    if(id==='cabin'&&inspect.arch!==tour.arch)await tour.variant('arch')
    if(inspect===panels.inspection&&tour.id===id&&!panels.open)
      history.replaceState(null,'',bookmark(id,tour.pose,tour.arch))
  }
  if(!tour.busy&&id===tour.id)anticipated=window.setTimeout(()=>nearby(id),120)
}
function closeGuide(update=true){
  guideEpoch++
  if(!guide)return
  guide.dispose()
  guide=undefined
  sound.duck(false)
  document.body.classList.remove('guiding')
  if(hud.focus())hud.clean()
  if(update){
    history.replaceState(null,'','#'+tour.id)
    $('[data-act="guide"]').focus({preventScroll:true})
    nearby(tour.id)
  }
}
async function playGuide(autoplay:boolean,link='#guide'){
  closeRuler(false)
  if(guide){guide.follow(link);return}
  panels.inspection=undefined
  clearTimeout(anticipated)
  const version=++guideEpoch
  panels.close()
  try{
    const {Guide}=await import('./guide')
    if(version!==guideEpoch||panels.open)return
    if(location.hash!==link)history.pushState(null,'',link)
    if(!hud.focus())hud.clean()
    document.body.classList.add('guiding')
    sound.duck(true)
    guide=new Guide(tour,mode=>{
      closeGuide()
      if(mode!=='exit')void action(mode)
    },autoplay,link)
  }catch{
    sound.duck(false)
    document.body.classList.remove('guiding')
    if(hud.focus())hud.clean()
    toast('Couldn’t open the guided tour. Please try again.')
  }
}
function closeRuler(update=true){
  ++rulerEpoch
  if(!ruler)return
  ruler.dispose()
  ruler=undefined
  if(update){
    history.replaceState(null,'',bookmark(tour.id,tour.pose,tour.arch))
    tour.viewport.focus({preventScroll:true})
    nearby(tour.id)
  }
}
async function measure(link=''){
  if(tour.busy||!tour.ready)return
  panels.close()
  clearTimeout(anticipated)
  closeGuide(false)
  closeRuler(false)
  if(hud.focus())hud.clean()
  tour.stopLook()
  const version=++rulerEpoch
  try{
    const {Ruler}=await import('./measure')
    if(version!==rulerEpoch||panels.open||guide||tour.busy)return
    ruler=new Ruler(tour,link)
    if(!link)history.pushState(null,'',ruler.link())
  }catch{
    toast('Couldn’t open the ruler. Please try again.')
  }
}
async function useLink(){
  const hash=location.hash
  if(isGuide(hash)&&tour.ready){await playGuide(false,hash);return}
  const panel=sharedPanel(hash)
  const {id,pose,arch}=entry()
  if(panel&&!tour.ready&&!tour.busy){
    panelLink=hash
    // Leave the panorama engine dormant until a visitor following a
    // direct link exits the scene or the reader.
    tour.id=id
    document.title='Area 51 Atlas — '+(panel==='model'?'Sport Model':panel==='flight'?'Test Flight':panel==='below'?'From Below':panel==='research'?'Research':sites[id].title)
    if(!studioLink(hash))tour.preview(id)
    await panels.show(panel,hash)
    return
  }
  const address=location.hash
  await travel(id,pose,false)
  if(location.hash!==address||tour.id!==id||tour.busy||panels.open)return
  if(isGuide(hash))await playGuide(false,hash)
  else if(panel){
    panelLink=hash
    await panels.show(panel,hash)
  }else{
    if(arch&&!tour.arch)await tour.variant('arch')
    if(hash.startsWith('#measure/')&&location.hash===hash)await measure(hash)
  }
}

async function copy(){
  const fragment=ruler?.link()??bookmark(tour.id,tour.pose,tour.arch)
  const feedback=(message:string)=>{
    const line=$('.link-status',panels.el)
    if(line&&panels.open)line.textContent=message
    else toast(message)
  }
  feedback((await shareView(fragment))||(ruler?'Measurement link copied':'View link copied'))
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
  if(key==='measure'){if(ruler)closeRuler();else await measure();return}
  if(key==='end-ruler'){closeRuler();return}
  if(ruler&&!['in','out','reset'].includes(key))closeRuler()
  if(key==='hide'){
    panels.close()
    hud.clean()
    return
  }
  if(!tour.ready&&!panels.open)return
  if(isStop(key)){await travel(key);return}
  switch(key){
    case 'guide':await playGuide(true);break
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
  guide:()=>import('./guide'),
  measure:()=>import('./measure'),
  map:()=>import('./research/maps'),
  research:()=>import('./research/reader'),
  walk:()=>import('./walk'),
  flight:()=>Promise.all([import('./studio'),import('./studio/testFlight')]),
  below:()=>Promise.all([import('./studio'),import('./studio/below')]),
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
  if(e.altKey||e.metaKey||e.ctrlKey)return
  if(guide){
    if(e.key.toLowerCase()==='f'&&!e.repeat)void full()
    else guide.key(e)
    return
  }
  if(ruler){
    if(e.key==='Escape'){closeRuler();return}
    ruler.key(e)
  }
  if(e.repeat)return
  if(e.key==='Escape'){
    if(panels.open)return
    if(hud.focus())hud.clean()
    else if(document.body.classList.contains('wide'))void full()
    return
  }
  if(panels.open)return
  const command:Record<string,string>={t:'guide',g:'walk',f:'full',m:'map',h:'hide',c:'model',r:'research',i:'notes','?':'help','0':'reset',v:'audio',l:'copy'}
  const key=e.shiftKey&&e.key.toLowerCase()==='m'?'measure':command[e.key.toLowerCase()]
  if(key){e.preventDefault();void action(key)}
})
window.addEventListener('hashchange',useLink)
panels.el.addEventListener('close',()=>{
  if(panels.open||panels.pending)return
  forgetPanelLink()
  if(!tour.busy&&!tour.ready)void start(firstCatalog)
})

async function start(catalog=readCatalog()){
  const guided=isGuide(location.hash)
  const panel=sharedPanel(location.hash)
  // Keep the panorama controls out of the first frame of a guided link.
  if(location.hash.startsWith('#measure/'))void loadModule.measure().catch(()=>{})
  if(guided){
    document.body.classList.add('launching-guide')
    void loadModule.guide().catch(()=>{})
  }else if(panel){
    document.body.classList.add('launching-panel')
    void loadModule[panel]?.().catch(()=>{})
  }
  try{
    await catalog
    await useLink()
  }catch{
    info.insertAdjacentHTML('beforeend',`<div class="error glass" role="alert"><h1>View unavailable</h1><p>Check your connection and try again.</p><button id="retry">Retry</button></div>`)
    $('#retry').onclick=()=>{ $('.error').remove();void start() }
  }finally{
    document.body.classList.remove('launching-guide','launching-panel')
  }
}
void start(firstCatalog)
