import { DirectionalLight,HemisphereLight,Mesh,MeshBasicMaterial,MeshStandardMaterial,PointLight,Vector3,type PerspectiveCamera,type Scene,type Object3D } from 'three'
import { asset } from '../assets'
import { MotionBudget } from '../walk/resolution'
import Renderer from './worker?worker&inline'
import { sections } from './finish'
import { cameraFloats,stride } from './layout'
import type { Start,Frame,Result,Still } from './worker'

export type View=
  | {kind:'study',spread:number,cut:number,scale:number}
  | {kind:'flight',x:number,y:number,z:number,fade:number,alignment:number}
  | {kind:'below',visibility:number,advance:number}
type Part={mesh:Mesh,first:number,index:number}
type State={params:Float32Array,width:number,height:number}

function visible(item:Object3D):boolean{
  for(let o:Object3D|null=item;o;o=o.parent)if(!o.visible)return false
  return true
}
function pack(scene:Scene){
  // Decode the normalized accessors once. Keep the hierarchy, materials,
  // clip planes, camera and layer transforms in the common Three scene.
  const parts:Part[]=[],lights:(DirectionalLight|PointLight|HemisphereLight)[]=[]
  let points=0,count=0
  scene.traverse(mesh=>{
    if(mesh instanceof DirectionalLight||mesh instanceof PointLight||mesh instanceof HemisphereLight)lights.push(mesh)
    if(!(mesh instanceof Mesh)||!(mesh.material instanceof MeshStandardMaterial||mesh.material instanceof MeshBasicMaterial))return
    parts.push({mesh,first:points,index:count})
    points+=mesh.geometry.attributes.position.count
    count+=mesh.geometry.index?.count??mesh.geometry.attributes.position.count
  })
  if(parts.length>255||lights.length>7)throw new Error('Invalid inspection model')
  const vertices=new Float32Array(points*6),triangles=new Uint32Array(count)
  for(const {mesh,first,index} of parts){
    const {attributes:{position:p,normal:n},index:idx}=mesh.geometry
    for(let i=0,k=first*6;i<p.count;i++,k+=6){
      vertices[k]=p.getX(i)
      vertices[k+1]=p.getY(i)
      vertices[k+2]=p.getZ(i)
      vertices[k+3]=n?n.getX(i):0
      vertices[k+4]=n?n.getY(i):1
      vertices[k+5]=n?n.getZ(i):0
    }
    for(let j=0;j<(idx?.count??p.count);j++)triangles[index+j]=first+(idx?idx.getX(j):j)
  }
  return {parts,lights,vertices,triangles}
}
type Model=ReturnType<typeof pack>

const vector=new Vector3()
function pose({parts,lights}:Model,scene:Scene,camera:PerspectiveCamera,view:View,exposure:number){
  const data=new Float32Array(cameraFloats+parts.length*stride)
  const p=camera.projectionMatrix.elements
  data.set(camera.matrixWorld.elements)
  data.set([p[5],p[8],p[9],lights.length,Math.sin(scene.environmentRotation.y),Math.cos(scene.environmentRotation.y),scene.environmentIntensity,exposure],16)
  if(view.kind==='study')data.set([0,view.spread,view.cut,view.scale],24)
  if(view.kind==='flight')data.set([1,view.x,view.y,view.z,view.fade,Math.cos(view.alignment),Math.sin(view.alignment)],24)
  if(view.kind==='below')data.set([2,view.visibility,view.advance],24)
  let offset=32
  for(const light of lights){
    const type=light instanceof PointLight?1:light instanceof HemisphereLight?2:0
    const {color,intensity}=light
    const q=light.getWorldPosition(vector)
    if(light instanceof HemisphereLight){
      const {groundColor:c}=light
      q.set(c.r,c.g,c.b).multiplyScalar(intensity)
    }else if(type===0)q.normalize()
    data.set([type,q.x,q.y,q.z,intensity*color.r,intensity*color.g,intensity*color.b,light instanceof PointLight?light.distance:0],offset)
    offset+=8
  }
  offset=cameraFloats
  for(const {mesh,first,index} of parts){
    const m=mesh.material as MeshStandardMaterial
    const clip=m.clippingPlanes?.[0],part=sections.get(mesh)
    const code=part?.code??(m instanceof MeshBasicMaterial?8:9)
    const y=part?part.object.position.y-part.base:0
    data.set(mesh.matrixWorld.elements,offset)
    data.set([m.color.r,m.color.g,m.color.b,m.metalness??0,m.roughness??1,code,visible(mesh)?m.opacity:0,clip?1:0],offset+16)
    if(clip)data.set([clip.normal.x,clip.normal.y,clip.normal.z,clip.constant],offset+24)
    const n=mesh.geometry.attributes.position.count
    data.set([first,n,index,mesh.geometry.index?.count??n,y,m.emissiveIntensity??0,m.envMapIntensity??1,+m.polygonOffset],offset+28)
    offset+=stride
  }
  return data
}

export async function rasterModule(signal:AbortSignal){
  const response=await fetch(asset('./model/view.wasm'),{signal,priority:'high'})
  if(!response.ok)throw new Error('Studio graphics unavailable')
  return WebAssembly.compile(await response.arrayBuffer())
}

export class Software{
  private worker=new Renderer({name:'Atlas · Sport Model'})
  private model?:Model
  private ctx:CanvasRenderingContext2D
  private budget=new MotionBudget()
  private id=0
  private frames=0
  private queued?:State
  private busy=false
  private disposed=false
  private began=0
  private timer=0
  toneMappingExposure=1.08
  probe?:Still
  sky?:Still
  constructor(private canvas:HTMLCanvasElement,private module:WebAssembly.Module,onLoss:()=>void,private ready:()=>void){
    this.ctx=canvas.getContext('2d')!
    canvas.dataset.engine='wasm'
    this.worker.onerror=()=>{if(!this.disposed)onLoss()}
    this.worker.onmessage=({data}:MessageEvent<Result>)=>{
      if(this.disposed)return
      if('error' in data){console.warn('3D model',data.error);onLoss();return}
      if(data.id!==this.id)return
      const {pixels,width:w,height:h,still}=data
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      this.ctx.putImageData(new ImageData(pixels,w,h),0,0)
      if(still)canvas.dataset.quality='still'
      canvas.dataset.frame=String(++this.frames)
      this.ready()
      if(!still){
        const now=performance.now()
        this.budget.sample(now,now-this.began)
        this.busy=false
        if(this.queued)this.send(this.queued,false)
      }
    }
  }
  private send(state:State,still:boolean){
    if(this.disposed)return
    this.queued=undefined
    this.busy=!still
    const {w,h}=this.budget.size(state.width,state.height,devicePixelRatio,still,!this.frames)
    const render:Frame={action:'draw',id:++this.id,params:state.params,width:w,height:h,still}
    this.began=performance.now()
    this.worker.postMessage(render)
  }
  draw(scene:Scene,camera:PerspectiveCamera,view:View){
    if(this.disposed)return
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    if(!this.model){
      const model=this.model=pack(scene)
      const {sky,probe}=this
      const message:Start={action:'open',count:model.parts.length,module:this.module,vertices:model.vertices,triangles:model.triangles,sky,probe}
      const buffers:Transferable[]=[model.vertices.buffer,model.triangles.buffer]
      if(probe)buffers.push(probe.pixels.buffer)
      if(sky)buffers.push(sky.pixels.buffer)
      this.worker.postMessage(message,buffers)
    }
    if(this.canvas.dataset.quality!=='moving')this.canvas.dataset.quality='moving'
    const params=pose(this.model,scene,camera,view,this.toneMappingExposure)
    const poseData={params,width:this.canvas.clientWidth,height:this.canvas.clientHeight}
    if(this.busy)this.queued=poseData
    else this.send(poseData,false)
    clearTimeout(this.timer)
    const polish=()=>{
      if(this.busy)this.timer=window.setTimeout(polish,50)
      else this.send(poseData,true)
    }
    this.timer=window.setTimeout(polish,110)
  }
  dispose(){
    this.disposed=true
    clearTimeout(this.timer)
    this.worker.terminate()
  }
}
