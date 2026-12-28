import { asset } from '../assets'
import {
  ACESFilmicToneMapping, CompressedCubeTexture, DataUtils, LinearMipmapLinearFilter,
  HalfFloatType, Mesh, Object3D, PerspectiveCamera,
  Scene, WebGLRenderer, type Material, type Texture, type MeshStandardMaterial,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { load, $ } from '../ui'

/** The convolution runs once in the offline lighting studio. One log-RGB
 * WebP carries six mips per face, including the diffuse 8 px level. */
export async function lightMap(outdoors:boolean){
  const url=asset('./model/'+(outdoors?'outdoors':'bay')+'-specular.webp')
  const image=await load(url,'high')
  const canvas=document.createElement('canvas')
  const {width,height}=image
  if(width!==1152||height!==512)throw new Error('Unexpected studio probe dimensions')
  canvas.width=width
  canvas.height=height
  const ctx=canvas.getContext('2d')!
  ctx.drawImage(image,0,0)
  const rgba=ctx.getImageData(0,0,width,height).data
  const linear=new Uint16Array(256)
  for(let i=0;i<256;i++)linear[i]=DataUtils.toHalfFloat(Math.max(0,2**(i/255*16-9)-.002))
  const faces=Array.from({length:6},(_,side)=>{
    const mipmaps=Array.from({length:6},(_,level)=>{
      const w=256>>level
      const x=(level?768:0)+(side%3)*w
      const y=(level?512-4*w:0)+Math.floor(side/3)*w
      const data=new Uint16Array(w*w*4)
      for(let j=0,k=0;j<w;j++){
        let p=4*((y+j)*width+x)
        for(let i=0;i<w;i++,k+=4,p+=4){
          data[k]=linear[rgba[p]]
          data[k+1]=linear[rgba[p+1]]
          data[k+2]=linear[rgba[p+2]]
          data[k+3]=0x3c00
        }
      }
      return {width:w,height:w,data}
    })
    return {width:256,height:256,mipmaps}
  })
  // Three accepts an explicit mip chain per face in the default RGBA format.
  const tex=new CompressedCubeTexture(faces,undefined,HalfFloatType)
  tex.minFilter=LinearMipmapLinearFilter
  tex.isPMREMTexture=true
  tex.needsUpdate=true
  return tex
}

export async function loadReplica(outdoors:boolean){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const data=await loader.loadAsync(asset('./model/'+(outdoors?'flight':'sport')+'.glb'))
  const group=data.scene
  // Give each section its own materials so the section plane can be selective.
  const copies=new Set<Material>()
  for(const child of group.children){
    child.traverse(o=>{
      if(!(o instanceof Mesh))return
      const mat=o.material as MeshStandardMaterial
      if(copies.has(mat))o.material=mat.clone()
      copies.add(mat)
    })
  }
  return group
}

export function recycle(root:Object3D){
  const materials=new Set<Material>()
  const textures=new Set<Texture>()
  root.traverse(o=>{
    const mesh=o as Mesh
    if(!mesh.geometry)return
    mesh.geometry.dispose()
    const mats=mesh.material
    for(const m of Array.isArray(mats)?mats:[mats])if(m)materials.add(m)
  })
  for(const m of materials){
    for(const field of Object.values(m))if(field?.isTexture)textures.add(field)
    m.dispose()
  }
  for(const t of textures)t.dispose()
}

export class Stage{
  canvas:HTMLCanvasElement
  scene=new Scene()
  camera=new PerspectiveCamera(32,1,.08,270)
  renderer:WebGLRenderer
  disposed=false
  current=0
  render=(now:number)=>{}
  observer:ResizeObserver
  get width(){return this.canvas.clientWidth}
  get height(){return this.canvas.clientHeight}
  constructor(public root:HTMLElement,signal:AbortSignal,onLoss:()=>void){
    this.canvas=$<HTMLCanvasElement>('.stage',root)
    const options={alpha:true,antialias:true,powerPreference:'high-performance' as const}
    const context=this.canvas.getContext('webgl2',options) as WebGL2RenderingContext | null
    if(!context)throw new Error('WebGL 2 unavailable')
    this.renderer=new WebGLRenderer({canvas:this.canvas,context,...options})
    this.renderer.toneMapping=ACESFilmicToneMapping
    this.renderer.toneMappingExposure=1.08
    this.renderer.localClippingEnabled=true
    this.canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault()
      if(!this.disposed)onLoss()
    },{signal})
    this.observer=new ResizeObserver(()=>this.size())
    this.observer.observe(this.canvas)
    this.size()
    signal.addEventListener('abort',()=>this.destroy(),{once:true})
  }
  size(){
    const {width:w,height:h}=this
    if(!w||!h||this.disposed)return
    this.camera.aspect=w/h
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(4_300_000/(w*h))))
    this.renderer.setSize(w,h,false)
    this.schedule()
  }
  schedule(){
    if(this.disposed||this.current)return
    this.current=requestAnimationFrame(now=>{
      this.current=0
      if(!this.disposed)this.render(now)
    })
  }
  async fill(outdoors:boolean){
    const [model,map]=await Promise.all([loadReplica(outdoors),lightMap(outdoors).catch(()=>null)])
    if(this.disposed){
      recycle(model)
      map?.dispose()
      return null
    }
    this.scene.environment=map
    this.scene.add(model)
    return model
  }
  draw(){
    this.renderer.render(this.scene,this.camera)
    this.root.classList.add('loaded')
  }
  destroy(){
    if(this.disposed)return
    this.disposed=true
    if(this.current)cancelAnimationFrame(this.current)
    this.observer.disconnect()
    recycle(this.scene)
    this.scene.environment?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
