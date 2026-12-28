import {profile} from '../research/profile'
import type {Inspection,Mode} from './index'
import { $ } from '../ui'

export function fallback(el:HTMLElement):Inspection{
  el.classList.add('loaded','static')
  el.insertAdjacentHTML('beforeend','<div class="plate"><div></div><span class="mono">Profile drawing · WebGL unavailable</span></div>')
  const image=$('.plate div',el)
  function set(mode:Mode,index?:number){
    el.dataset.layer=mode
    image.innerHTML=profile(mode,el.classList.contains('metric'),false,index)
  }
  set('Exterior')
  return {
    set(mode,shared){set(mode,shared?.measure)}, measure(on,i){set(on?'Exterior':el.dataset.layer as Mode,i)},
    reset(){set('Exterior')},zoom(){},spin(){},
  }
}
