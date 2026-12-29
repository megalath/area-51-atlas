/** One reusable WebGL canvas. UI, audio, input and simulation are session-local.
 * Only the current set stays in memory during a brief stop in the panoramas.
 * Keep the imports type-only so the web viewer can ask about a previous visit
 * without loading Three.js. */
import type { LiveWorld } from './renderer'
import type { Level,Plan } from './navigation'

export interface Stage{
  canvas:HTMLCanvasElement
  controller:AbortController
  plans:Map<Level,Promise<Plan>>
  world?:LiveWorld
  lost?:()=>void
}

let idle:Stage|undefined
let timer=0

function hidden(){
  if(document.hidden)discardWalk()
}
function detach(){
  const old=idle
  idle=undefined
  clearTimeout(timer)
  document.removeEventListener('visibilitychange',hidden)
  window.removeEventListener('pagehide',discardWalk)
  return old
}
export function discardWalk(){
  detach()?.controller.abort()
}
export function waitingWalk(night=false){
  if(idle&&(idle.canvas.dataset.lighting==='night')!==night)discardWalk()
  return !!idle
}

// A long-lived graphics callback must not capture a prior panel or walker.
export function onLoss(stage:Stage){return ()=>stage.lost?.()}

export function takeStage(canvas:HTMLCanvasElement,night=false):Stage{
  const cached=waitingWalk(night)?detach():undefined
  canvas.dataset.lighting=night?'night':'day'
  if(!cached)return {canvas,controller:new AbortController(),plans:new Map()}
  cached.canvas.classList.remove('held')
  cached.canvas.tabIndex=canvas.tabIndex
  cached.canvas.ariaLabel=canvas.ariaLabel
  delete cached.canvas.dataset.landmark
  delete cached.canvas.dataset.detail
  canvas.replaceWith(cached.canvas)
  return cached
}

export function releaseStage(stage:Stage,complete:boolean){
  stage.lost=undefined
  const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory
  if(!complete||!stage.world||document.hidden||(memory!==undefined&&memory<4)){
    stage.controller.abort()
    return
  }
  discardWalk()
  stage.world.rest()
  idle=stage
  stage.lost=discardWalk
  timer=window.setTimeout(discardWalk,45_000)
  document.addEventListener('visibilitychange',hidden)
  window.addEventListener('pagehide',discardWalk)
}
