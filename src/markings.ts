import {dot,type Vector,type View} from './space'
import {deckLayout,deckRay} from './deck'

// Project one physical rectangle into the panorama. The homogeneous
// coordinates keep the writing attached while the eye turns or zooms.
// Y on the wall points up. CSS pixel rows run in the opposite direction.
const field=deckLayout.field
const at=(u:number,v:number)=>deckRay('cabin',field.x,field.y+(u/300-.5)*field.width,field.z+(.5-v/800)*field.height)
const start=at(0,0)
const change=(p:Vector)=>p.map((v,i)=>v-start[i]) as Vector
const dx=change(at(1,0)),dy=change(at(0,1))
export function placeInk(el:HTMLElement,v:View){
  const matrix=(p:Vector)=>{
    const z=dot(v.forward,p)
    return [(z+dot(v.right,p)/v.tanX)*v.width*.5,(z-dot(v.up,p)/v.tanY)*v.height*.5,0,z]
  }
  const z=dot(v.forward,start)
  el.hidden=z+Math.max(dot(v.forward,dx)*300,0)+Math.max(dot(v.forward,dy)*800,0)<=0
  if(el.hidden)return
  el.style.transform=`matrix3d(${[...matrix(dx),...matrix(dy),0,0,1,0,...matrix(start)].join(',')})`
}

/** Original abstract signs, shared with the surface shaders in Free Walk.
 * No alphabet, translation or film images are embedded in this layer. */
export function makeInk(parent:HTMLElement){
  const el=document.createElement('div')
  el.ariaHidden='true'
  el.className='arch-ink'
  const rows=[]
  for(let row=0;row<8;row++){
    const signs=[]
    for(let col=0;col<3;col++){
      const n=(col*3+row*7+col*row*3)%13
      if(n>10)continue
      const parts=[
        n%3===0?'<path d="M-24 11V-20H4"/>':'<ellipse cx="-9" cy="-6" rx="15" ry="15"/>',
        n%2?'<path d="M-18 24H16V14"/>':'<path d="M18 -26V24"/>',
        n>4?'<circle cx="21" cy="-12" r="5" fill="currentColor" stroke="none"/>':'',
        n===2||n===7?'<path d="M-9 9V22"/>':'',
      ]
      signs.push(`<g transform="translate(${50+col*100},0)">${parts.join('')}</g>`)
    }
    rows.push(`<g transform="translate(0,${750-row*100})"><g class="tilt">${signs.join('')}</g></g>`)
  }
  el.innerHTML=`<svg width="300" height="800" fill="none" stroke="currentColor" stroke-width="7.8" stroke-linecap="round" stroke-linejoin="round">${rows.join('')}</svg>`
  parent.prepend(el)
  return el
}
