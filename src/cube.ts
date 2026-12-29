import { atlasHeight,atlasWidth,region,visible,type View } from './space'
import { path } from './ui'

const transform=[
  'rotateY(0deg)','rotateY(-90deg)','rotateY(180deg)',
  'rotateY(90deg)','rotateX(-90deg)','rotateX(90deg)',
]

/** Use the decoded images at once. Shared projection with the two canvas
 * renderers keeps the horizon stationary as the sharper tiles arrive. */
export function stage(v:View,atlas:string,front?:string){
  const element=document.createElement('div')
  element.setAttribute('aria-hidden','true')
  element.className='panorama'
  const cube=document.createElement('div')
  cube.className='cube'
  element.append(cube)
  const faces=new Map<number,HTMLElement>()
  const high=new Map<number,string>()
  function aim(look:View){
    for(const side of visible(look))if(!faces.has(side))add(side)
    const distance=look.width/(2*look.tanX)
    element.style.perspective=distance+'px'
    cube.style.transform='translateZ('+distance+'px) rotateX('+look.pitch+'deg) rotateY('+look.yaw+'deg)'
  }
  function add(side:number){
    const holder=document.createElement('div')
    holder.className='cube-face'
    holder.style.transform=transform[side]+' translateZ(-512px)'
    const base=new Image()
    base.alt=''
    base.src=atlas
    const {x,y,n}=region(side)
    base.style.width=100*atlasWidth/n+'%'
    base.style.height=100*atlasHeight/n+'%'
    base.style.left=-100*x/n+'%'
    base.style.top=-100*y/n+'%'
    holder.append(base)
    faces.set(side,holder)
    cube.append(holder)
    if(high.has(side))tile(side,high.get(side)!)
  }
  function tile(i:number,url:string){
    const holder=faces.get(i)
    if(!holder){high.set(i,url);return}
    const pic=new Image()
    pic.alt=''
    pic.src=url
    pic.style.width='100%'
    if(holder.children.length>1)holder.lastChild!.replaceWith(pic)
    else holder.append(pic)
  }
  aim(v)
  if(front)tile(0,front)
  return {element,aim,tile}
}

export function opening(id:string,v:View,arch=false){
  return stage(v,path(id,'index.webp'),arch&&id==='cabin'?path('arch','f.webp'):undefined).element
}
