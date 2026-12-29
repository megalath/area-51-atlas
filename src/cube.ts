import { core, pitch, visible, type View } from './space'
import { path } from './ui'

const transform=[
  'rotateY(0deg)','rotateY(-90deg)','rotateY(180deg)',
  'rotateY(90deg)','rotateX(-90deg)','rotateX(90deg)',
]

/** Draw the same camera as the viewer using the assets already in flight.
 * The compositor can show it while the driver starts WebGL and compiles
 * shaders. There is no extra poster request or placeholder for another stop. */
export function opening(id:string,v:View,front:boolean,arch=false){
  const element=document.createElement('div')
  element.setAttribute('aria-hidden','true')
  element.className='panorama'
  const cube=document.createElement('div')
  cube.className='cube'
  element.append(cube)
  const distance=v.width/(2*v.tanX)
  element.style.perspective=distance+'px'
  cube.style.transform='translateZ('+distance+'px) rotateX('+v.pitch+'deg) rotateY('+v.yaw+'deg)'
  for(const side of visible(v)){
    const holder=document.createElement('div')
    holder.className='cube-face'
    holder.style.transform=transform[side]+' translateZ(-512px)'
    const base=new Image()
    base.alt=''
    base.src=path(id,'index.webp')
    // Use precisely the same view as the WebGL and CPU cameras. The edge
    // pixels continue into a guard band outside the clipped rectangle.
    const scale=pitch/core
    base.style.width=300*scale+'%'
    base.style.left=100*(.5-(side%3+.5)*scale)+'%'
    base.style.top=100*(.5-(Math.floor(side/3)+.5)*scale)+'%'
    holder.append(base)
    if(side===0&&front){
      const high=new Image()
      high.alt=''
      high.src=arch&&id==='cabin'?path('arch','f.webp'):path(id,'arrival.webp')
      high.style.width='100%'
      holder.append(high)
    }
    cube.append(holder)
  }
  return element
}
