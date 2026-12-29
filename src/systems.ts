import { $, animate, ease } from './ui'
import { rad, project, type View, type Vector } from './space'
import { deckLayout, entryAngle, inGrid, panelAngle } from './deck'
import cameras from '../tools/studio/stops.json' with {type:'json'}

// These measurements mirror the local transforms in sport.py and cabin.py.
// The active surfaces remain attached to the scene through any pan or zoom.
const deck=1.82

function local(room:'cabin'|'reactor',x:number,y:number,z:number):Vector{
  const {pos,bearing}=cameras[room]
  const a=bearing*rad
  const angle=room==='cabin'?panelAngle:entryAngle
  const c=Math.cos(angle),s=Math.sin(angle)
  const u=x*c-y*s-pos[0],v=x*s+y*c-pos[1]
  return [u*Math.cos(a)-v*Math.sin(a),z+deck-pos[2],u*Math.sin(a)+v*Math.cos(a)]
}

const sym=deckLayout.symbols
const sides=[-1,1].map(s=>sym.y+s*sym.width*.448)
const scan=[-1,1].flatMap(t=>sides.map(y=>local('cabin',sym.x+.018,y,sym.z+t*sym.height*.464)))
export function sweep(v:View,panel:HTMLElement){
  const [a,b,c,d]=scan.map(pt=>project(v,pt))
  if(!a||!b||!c||!d||a.x<-200||a.x>v.width+200||a.y<0||c.y>v.height){panel.hidden=true;return}
  panel.hidden=false
  panel.style.width=Math.hypot(b.x-a.x,b.y-a.y)+'px'
  panel.style.height=Math.max(1.2,Math.hypot(c.x-a.x,c.y-a.y)*.032)+'px'
  panel.style.setProperty('--start',`translate(${a.x}px,${a.y}px) rotate(${Math.atan2(b.y-a.y,b.x-a.x)}rad)`)
  const ratio=Math.hypot(d.y-c.y,d.x-c.x)/Math.hypot(b.y-a.y,b.x-a.x)
  panel.style.setProperty('--end',`translate(${c.x}px,${c.y}px) rotate(${Math.atan2(d.y-c.y,d.x-c.x)}rad) scaleX(${ratio})`)
}

const {hatch,radius,cell:size}=deckLayout
const corners=Array.from({length:6},(_,i)=>[size*Math.cos(i*Math.PI/3),size*Math.sin(i*Math.PI/3)])
function cells(){
  const grid:number[][][]=[]
  for(let i=-11;i<=11;i++){
    for(let j=-10;j<=10;j++){
      const x=i*size*1.5,y=size*Math.sqrt(3)*(j+Math.abs(i%2)*.5)
      if(!inGrid(x,y))continue
      grid.push(corners.map(([dx,dy])=>[x+dx,y+dy]))
    }
  }
  return grid
}

/** Perspective projection of the folding cell walls. The camera pushes through the
 * opening only after the lattice reaches its side position. */
export async function collapse(view:()=>View,active:()=>boolean){
  const grid=cells()
  const layer=document.createElement('canvas')
  layer.className='collapse'
  layer.setAttribute('aria-hidden','true')
  $('#outgoing').before(layer)
  const p=layer.getContext('2d')!
  const res=Math.min(devicePixelRatio,2)
  try{
    await animate(814,t=>{
      if(!active())return false
      const v=view()
      const point=(x:number,y:number,z:number)=>project(v,local('reactor',hatch[0]+x,hatch[1]+y,z))
      const ring=Array.from({length:64},(_,i)=>point(radius*Math.cos(i*Math.PI/32),radius*Math.sin(i*Math.PI/32),-.007))
      if(ring.some(a=>!a)){layer.hidden=true;return}
      const xx=ring.map(a=>a!.x),yy=ring.map(a=>a!.y)
      const x0=Math.floor(Math.min(...xx)),y0=Math.floor(Math.min(...yy))
      const w=Math.ceil(Math.max(...xx)-x0),h=Math.ceil(Math.max(...yy)-y0)
      if(w>v.width*1.4||h>v.height*1.6||w<4||h<4){layer.hidden=true;return}
      layer.hidden=false
      layer.width=Math.round(res*w)
      layer.height=Math.round(res*h)
      layer.style.cssText=`left:${x0}px;top:${y0}px;width:${w}px;height:${h}px;opacity:${Math.min(1,(1-t)*7)}`
      p.setTransform(res,0,0,res,-x0*res,-y0*res)
      p.beginPath()
      for(const pt of ring)p.lineTo(pt!.x,pt!.y)
      p.closePath()
      p.clip()
      const fraction=1-.891*ease(t)
      const walls=new Path2D(),faces=new Path2D()
      for(const vertices of grid){
        const top=vertices.map(([x,y])=>point(-radius+(x+radius)*fraction,y,-.005))
        const down=vertices.map(([x,y])=>point(-radius+(x+radius)*fraction,y,-.071))
        if(top.some(a=>!a)||down.some(a=>!a))continue
        faces.moveTo(top[5]!.x,top[5]!.y)
        for(let i=0;i<6;i++){
          const j=(i+1)%6
          faces.lineTo(top[i]!.x,top[i]!.y)
          walls.moveTo(top[i]!.x,top[i]!.y)
          walls.lineTo(top[j]!.x,top[j]!.y)
          walls.lineTo(down[j]!.x,down[j]!.y)
          walls.lineTo(down[i]!.x,down[i]!.y)
          walls.closePath()
        }
      }
      p.fillStyle='#11191e'
      p.fill(walls)
      p.lineWidth=Math.max(.36,w*.0047*fraction**.28)
      p.strokeStyle='#51616a'
      p.stroke(faces)
    })
  }finally{layer.remove()}
}
