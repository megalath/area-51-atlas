import { rad } from '../space'
import { world,type Plan } from './navigation'
import { exitDoors,labDoor,labEntries,order,places } from './places'
import type { Walker } from './walker'

/** Trace the actual floor mask, keeping north up. The window follows the
 * viewer. A second scale fits the smaller cabin. */
export class Radar{
  private cache=new WeakMap<Plan,HTMLCanvasElement>()
  private ctx:CanvasRenderingContext2D
  constructor(canvas:HTMLCanvasElement){
    canvas.width=canvas.height=304
    // Keep grid and line sizes in the same coordinates at any pixel ratio.
    this.ctx=canvas.getContext('2d',{willReadFrequently:true})!
    this.ctx.scale(canvas.width/380,canvas.width/380)
  }
  private layer(plan:Plan){
    const stored=this.cache.get(plan)
    if(stored)return stored
    const map=document.createElement('canvas')
    map.width=plan.w
    map.height=plan.h
    const ctx=map.getContext('2d',{willReadFrequently:true})!
    ctx.fillStyle='#536166'
    const {runs}=plan
    for(let i=0;i<runs.length;i+=3){
      ctx.fillRect(runs[i+1],plan.h-runs[i]-1,runs[i+2]-runs[i+1],1)
    }
    this.cache.set(plan,map)
    return map
  }
  update(walker:Walker){
    const c=this.ctx
    const center=190
    const {point:p,plan,level,trail}=walker
    const deck=walker.camera.inside
    const size=level==='entry'?10.7:level==='coach'?6.8:level==='work'?10.23:level==='gallery'?18.3:20.5-15.54*deck
    const pixels=center/size
    const x=(w:number)=>center+pixels*(w-p.x)
    const y=(w:number)=>center-pixels*(w-p.y)
    const disk=(a:number,b:number,r:number,fill?:string,stroke?:string)=>{
      c.beginPath()
      c.arc(a,b,r,0,2*Math.PI)
      if(fill){c.fillStyle=fill;c.fill()}
      if(stroke){c.strokeStyle=stroke;c.stroke()}
    }
    c.clearRect(0,0,2*center,2*center)
    c.fillStyle='#0c151bed'
    c.fillRect(0,0,center*2,center*2)
    const tile=pixels*plan.unit
    c.drawImage(this.layer(plan),x(plan.x)-tile*.5,y(plan.y)-tile*(plan.h-.5),tile*plan.w,tile*plan.h)
    c.lineWidth=1.4
    const grid=level==='coach'?.5:level==='work'||level==='entry'?1:deck>.5?.5:2.5
    c.beginPath()
    for(let a=0;a<2;a++){
      const val=a===0?p.x:p.y
      for(let i=Math.floor((val-size)/grid);i<=(val+size)/grid;i++){
        if(a===0){c.moveTo(x(i*grid),0);c.lineTo(x(i*grid),center*2)}
        else{c.moveTo(0,y(i*grid));c.lineTo(center*2,y(i*grid))}
      }
    }
    c.strokeStyle='#ffffff12';c.stroke()
    c.lineWidth=2.5
    if(level==='bay'||level==='bays'){
      if(level==='bay'&&deck<.62){
        disk(x(0),y(0),7.925*pixels,undefined,'#a4b4bc90')
        disk(x(0),y(0),3.96*pixels,undefined,'#c8dbe499')
        c.strokeStyle='#ff8e53'
        c.beginPath();c.moveTo(center,center)
        const a=world(7.92,0),b=world(11.113,0)
        c.moveTo(x(a.x),y(a.y));c.lineTo(x(b.x),y(b.y));c.stroke()
      }
      c.fillStyle='#fb4a42d2'
      for(const n of [20.86,21.18,43.21])c.fillRect(x(-4.5),y(-n),9*pixels,2)
    }
    if(level==='bays'){
      c.fillStyle='#ffd2a5'
      c.fillRect(x(places.bays.find.x-.56),y(17.37),1.12*pixels,4)
    }
    if(level==='work'||level==='bay'){
      c.fillStyle='#ffd2a5'
      for(const n of exitDoors)c.fillRect(x(level==='work'?17.22:16.21),y(n+.544),4,1.084*pixels)
      if(level==='work'){
        for(const n of labEntries)c.fillRect(x(16.88),y(n+.588),4,1.176*pixels)
        c.fillRect(x(labDoor.work.x-.588),y(-1.61),1.176*pixels,4)
      }else c.fillRect(x(labDoor.bay.x-.56),y(17.37),1.12*pixels,4)
    }
    for(const id of order){
      const {find,level:room}=places[id]
      if(room!==level)continue
      disk(x(find.x),y(find.y),4.8,'#f2f3ed','#233137')
    }
    if(trail.length){
      c.beginPath();c.moveTo(center,center)
      for(const g of trail)c.lineTo(x(g.x),y(g.y))
      c.strokeStyle='#ff9957';c.lineWidth=4.62;c.lineJoin='round';c.stroke()
      const goal=trail[trail.length-1]
      disk(x(goal.x),y(goal.y),8.35,'#ff8440','#fff')
    }
    c.save()
    c.translate(center,center)
    c.rotate(walker.yaw*rad)
    const gradient=c.createRadialGradient(0,0,3,0,0,135)
    gradient.addColorStop(0,'#ffb77cc9')
    gradient.addColorStop(1,'#ffac6500')
    c.fillStyle=gradient
    c.beginPath();c.moveTo(0,0)
    const half=.807/walker.zoom
    c.arc(0,0,136,-Math.PI/2-half,-Math.PI/2+half)
    c.fill()
    c.beginPath();c.moveTo(0,-20);c.lineTo(13,12);c.lineTo(0,8);c.lineTo(-13,12);c.closePath()
    c.lineWidth=3;c.strokeStyle='#fff';c.fillStyle='#ff6e29';c.fill();c.stroke()
    c.restore()
    c.lineWidth=2;disk(center,center,center-9,undefined,'#ffffff52')
    disk(center,center,center*.62,undefined,'#ffffff25')
    c.font='600 25px IBM,monospace';c.textAlign='center';c.fillStyle='#fff'
    c.shadowColor='#051118';c.shadowBlur=5
    c.fillText('N',center,39)
    c.shadowBlur=0
  }
}
