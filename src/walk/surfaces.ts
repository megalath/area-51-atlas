import { walkAsset } from '../preload'
import {
  BufferAttribute, BufferGeometry, Data3DTexture, DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter,
  Mesh, RepeatWrapping, RGBAFormat, Scene, Texture, Vector2, Vector3, Vector4, RawShaderMaterial,
  DoubleSide, GLSL3, type WebGLRenderer,
} from 'three'
import { decode, type Layout, type Section, type Paint, type Chunk } from './codec'
import { vertex, fragment } from './shaders'

import { scenes,backdrop,hasCharts,type Area } from './sets'

// Per-material shader functions. Ordinary equipment, enamel and metal use zero.
function treatment({name,slot}:Paint) {
  if(slot!==undefined)return 5
  if(name.startsWith('Scuffed stripe')||name==='Red floor line')return 2
  const codes:Record<string,number>={
    'Worn epoxy':1,'Unpolished silver':3,'Cast pewter':4,'Polished pewter':4,'Darkened pewter':4,
    'Black panels':6,'Arch · inactive':7,'Honeycomb':8,'Worn speckled linoleum':10,
    'Stonework':9,'Tuff outcrop':9,'Shadowed outcrop':9,'Hardpan':14,'Tracks':14,'Scree':14,'Apron':15,
    'Dusty road':16,'Flatland':16,'Alkali flat':17,'Blowing sand':17,'Runway':18,'Ramp slabs':18,'Blacktop':18,
    'Pewter finish':11,'Damaged finish':11, 'Waveguide':4,'Dark ring':6,
    'Canton':12,'Stripe':12,'Off-white':12,'Bench top':13,'Mat':13,
  }
  return codes[name]||0
}

function table(mats:Paint[]){
  const data=new Float32Array(256*4*2)
  for(const [i,m] of mats.entries()){
    data.set([...m.color,m.power],4*i)
    data.set([m.metal,m.rough,treatment(m),m.slot??-1],256*4+4*i)
  }
  const t=new DataTexture(data,256,2,RGBAFormat,FloatType)
  t.needsUpdate=true
  return t
}

function surface(chunk:Chunk){
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(chunk.positions,3))
  g.setAttribute('corner',new BufferAttribute(chunk.data,4))
  g.setAttribute('incoming',new BufferAttribute(chunk.light,4))
  g.setAttribute('texCoord',new BufferAttribute(chunk.uv,2))
  g.setIndex(new BufferAttribute(chunk.index,1))
  g.userData.normal=g.index
  g.userData.reduced=new BufferAttribute(chunk.preview,1)
  g.computeBoundingSphere()
  return g
}

async function read(name:string,signal:AbortSignal,background=false){
  const response=await walkAsset(name,signal,background)
  if(!response.ok)throw new Error('Missing surface '+name)
  return response
}
async function texture(name:string,signal:AbortSignal,mipmap:boolean,background=false){
  const blob=await (await read(name+'.webp',signal,background)).blob()
  const image=await createImageBitmap(blob,{colorSpaceConversion:'none'})
  if(signal.aborted){image.close();throw signal.reason}
  const t=new Texture(image)
  signal.addEventListener('abort',()=>{t.dispose();image.close()},{once:true})
  t.flipY=false
  t.generateMipmaps=mipmap
  t.minFilter=mipmap?LinearMipmapLinearFilter:LinearFilter
  t.magFilter=LinearFilter
  t.needsUpdate=true
  return t
}

async function film(signal:AbortSignal){
  const bytes=new Uint8Array(await (await read('film.bin',signal)).arrayBuffer())
  if(bytes.length!==32**3*3)throw new Error('Bad display LUT')
  const rgba=new Uint8Array(32**3*4)
  for(let i=0;i<32**3;i++){
    rgba[4*i]=bytes[3*i]
    rgba[4*i+1]=bytes[3*i+1]
    rgba[4*i+2]=bytes[3*i+2]
    rgba[4*i+3]=255
  }
  const lut=new Data3DTexture(rgba,32,32,32)
  lut.minFilter=lut.magFilter=LinearFilter
  lut.generateMipmaps=false
  lut.needsUpdate=true
  signal.addEventListener('abort',()=>lut.dispose(),{once:true})
  return lut
}

export async function common(renderer:WebGLRenderer,signal:AbortSignal){
  async function maps(quick:boolean){
    const suffix=quick?'-quick':''
    const [ground,grain,tuff]=await Promise.all(['floor','grain','tuff'].map(k=>texture(k+suffix,signal,true,!quick)))
    tuff.wrapS=tuff.wrapT=grain.wrapS=grain.wrapT=ground.wrapS=ground.wrapT=RepeatWrapping
    ground.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8)
    return {ground,grain,tuff}
  }
  const [first,lut]=await Promise.all([maps(true),film(signal)])
  let detailed:ReturnType<typeof maps>|undefined
  function full(){
    if(!detailed){
      detailed=maps(false)
      detailed.catch(()=>{detailed=undefined})
    }
    return detailed
  }
  return {...first,lut,full}
}

// All walking sets use this same shader and feed it different uniforms.
// This also lets the renderer link it while the first mesh is downloading.
export function surfaceProgram(rgbe:boolean,mask:boolean,fast=false,uniforms:Record<string,{value:unknown}>={}){
  return new RawShaderMaterial({
    uniforms,glslVersion:GLSL3,side:DoubleSide,
    vertexShader:vertex,fragmentShader:fragment,
    defines:{ENCODED:rgbe?1:0,MASK:mask?1:0,MOVING:fast?1:0},
  })
}
const uniform=<T>(value:T)=>({value})
function shade(info:Layout,area:Area,shared:Awaited<ReturnType<typeof common>>,light:Texture,ground:Texture,props:Texture,contacts:Texture,rgbe:boolean){
  const probes=Array.from({length:7},(_,i)=>new Vector3(...(info.probes[i]??[0,0,0])))
  const paint=table(info.materials)
  const uniforms={
    uTex:uniform(props),uContact:uniform(contacts),uMap:uniform(ground),uRef:uniform(light),uGrain:uniform(shared.grain),uRock:uniform(shared.tuff),
    uFloor:uniform(shared.ground),uLights:uniform(paint),
    uMirror:uniform<Texture>(light),
    uViewport:uniform(new Vector2()),
    uBounds:uniform(new Vector4(...info.bounds)),
    uShop:uniform(area==='work'),uSite:uniform(scenes[area]),
    uAtlas:uniform(new Vector2(...info.atlas)),
    uProbe:uniform(probes),
    uEye:uniform(new Vector3()),uAim:uniform(new Vector3()),
    uReflecting:uniform(false),
    uUseMirror:uniform(false),
    uTorch:uniform(0),uScreen:uniform(0),uInDeck:uniform(0),
  }
  const compile=(mask:boolean,fast=false)=>surfaceProgram(rgbe,mask,fast,uniforms)
  return {material:compile(false),clipped:compile(true),motion:compile(false,true),uniforms,paint}
}

export async function zone(area:Area,shared:Awaited<ReturnType<typeof common>>,rgbe:boolean,signal:AbortSignal){
  const objects=new Map<Section,Mesh[]>()
  type Surface={key:Section,g:BufferGeometry}
  const surfaces:Surface[]=[]
  const scene=new Scene()
  async function collect(quick:boolean){
    const response=await read(area+(quick?'-quick':'')+'.bin',signal,!quick)
    const meshes:Surface[]=[]
    const meta=await decode(await response.arrayBuffer(),block=>{
      meshes.push({key:block.key,g:surface(block)})
    },signal)
    return {meta,meshes}
  }
  function reset(){
    for(const {g} of surfaces){
      // Both index attributes may have been uploaded.
      g.setIndex(g.userData.normal)
      g.setAttribute('unusedIndex',g.userData.reduced)
      g.dispose()
    }
    surfaces.length=0
    scene.clear()
    objects.clear()
  }
  signal.addEventListener('abort',reset,{once:true})
  const background=backdrop(area)
  const [first,light,ground,props,contacts,sky]=await Promise.all([
    collect(true),texture(area+'-light',signal,false),texture(area+'-irradiance',signal,true),
    texture(area+'-props-quick',signal,true),hasCharts(area)?texture(area+'-contacts',signal,true):null,
    background?texture(background,signal,true):null,
  ])
  signal.throwIfAborted()
  if(sky)sky.wrapS=RepeatWrapping
  const {material,clipped,motion,uniforms,paint}=shade(first.meta,area,shared,light,ground,props,contacts??ground,rgbe)
  let simplified=false
  function populate(meshes:Surface[]){
    simplified=false
    surfaces.push(...meshes)
    for(const {key,g} of surfaces){
      const item=new Mesh(g,material)
      const entries=objects.get(key)??[]
      entries.push(item)
      objects.set(key,entries)
      scene.add(item)
    }
  }
  populate(first.meshes)
  first.meshes.length=0
  signal.addEventListener('abort',()=>{material.dispose();clipped.dispose();motion.dispose();paint.dispose()},{once:true})
  const show=(parts:Section[],visible:boolean)=>{
    for(const part of parts)for(const obj of objects.get(part)??[])obj.visible=visible
  }
  const detail=(low:boolean)=>{
    if(low===simplified)return
    simplified=low
    for(const {g} of surfaces)g.setIndex(low?g.userData.reduced:g.userData.normal)
  }
  let detailed=false,upgrading:Promise<void>|undefined
  async function refine(){
    const [fine,maps,atlas]=await Promise.all([
      collect(false),shared.full(),texture(area+'-props',signal,true,true),
    ])
    signal.throwIfAborted()
    // Switch the complete set at once. The camera, route and lighting are shared.
    reset()
    uniforms.uTex.value=atlas
    uniforms.uGrain.value=maps.grain
    uniforms.uFloor.value=maps.ground
    uniforms.uRock.value=maps.tuff
    populate(fine.meshes)
    detailed=true
  }
  function upgrade(){
    if(!upgrading){
      upgrading=refine()
      upgrading.catch(()=>{upgrading=undefined})
    }
    return upgrading
  }
  return {area,scene,sky,uniforms,show,clipped,motion,detail,upgrade,get detailed(){return detailed}}
}
