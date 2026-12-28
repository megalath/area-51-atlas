import { Check, Link2 } from 'lucide'
import { $, icon } from '../ui'
import { shareView } from '../sharing'

export function shareControl(root:HTMLElement,signal:AbortSignal,bookmark:()=>string){
  const button=$<HTMLButtonElement>('.studio-share',root)
  const status=$('.studio-copied',root)
  button.disabled=false
  let timer=0
  const copy=async()=>{
    const result=await shareView(bookmark())
    if(signal.aborted)return
    if(!result)button.innerHTML=icon(Check,19)
    status.textContent=result||'View link copied'
    clearTimeout(timer)
    timer=window.setTimeout(()=>{
      button.innerHTML=icon(Link2,19)
      status.textContent=''
    },2800)
  }
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
  button.addEventListener('click',copy,{signal})
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.defaultPrevented||e.key.toLowerCase()!=='l')return
    e.preventDefault()
    void copy()
  },{signal})
}
