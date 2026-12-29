import { walkAsset } from '../preload'
import { refinement } from './refinement'
import {
  BufferAttribute, BufferGeometry, Data3DTexture, DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter,
  Mesh, RepeatWrapping, RGBAFormat, Scene, Texture, Vector2, Vector3, Vector4, RawShaderMaterial,
  DoubleSide, GLSL3, type WebGLRenderer,
} from 'three'
import { decode, type MeshData, type Layout, type Section, type Paint, type Chunk } from './codec'
import { vertex, fragment } from './shaders'

import { scenes,backdrop,hasCharts,lightingSet,type Area } from './sets'

import { treatment } from './paint'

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
  const names=['floor','grain','tuff']
  function maps([ground,grain,tuff]:Texture[]){
    tuff.wrapS=tuff.wrapT=grain.wrapS=grain.wrapT=ground.wrapS=ground.wrapT=RepeatWrapping
    ground.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8)
    return {ground,grain,tuff}
  }
  const [first,lut]=await Promise.all([
    Promise.all(names.map(k=>texture(k+'-quick',signal,true))).then(maps),film(signal),
  ])
  const high=names.map(k=>refinement(signal,s=>texture(k,s,true,true)))
  const full=()=>Promise.all(high.map(file=>file.get())).then(maps)
  const pause=()=>high.forEach(file=>file.pause())
  return {...first,lut,full,pause}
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
    uShop:uniform(area==='work'),uSite:uniform(scenes[area]),uEvening:uniform(!!info.evening),
    uAtlas:uniform(new Vector2(...info.atlas)),
    uProbe:uniform(probes),
    uEye:uniform(new Vector3()),uAim:uniform(new Vector3()),
    uReflecting:uniform(false),
    uUseMirror:uniform(false),
    uTorch:uniform(0),uScreen:uniform(0),uInk:uniform(-2),uGrid:uniform(0),uInDeck:uniform(0),
  }
  const compile=(mask:boolean,fast=false)=>surfaceProgram(rgbe,mask,fast,uniforms)
  return {material:compile(false),clipped:compile(true),motion:compile(false,true),uniforms,paint}
}

export async function zone(area:Area,shared:Awaited<ReturnType<typeof common>>,rgbe:boolean,signal:AbortSignal,night=false){
  const file=lightingSet(area,night)
  const objects=new Map<Section,Mesh[]>()
  type Surface={key:Section,g:BufferGeometry}
  let active:Surface[]=[]
  let full:Surface[]|undefined
  const items:Mesh[]=[]
  const scene=new Scene()
  async function collect(base?:MeshData,life=signal){
    const response=await read(file+(base?'':'-quick')+'.bin',life,!!base)
    const data=await decode(await response.arrayBuffer(),life,base)
    const meshes=data.chunks.map(block=>({key:block.key,g:surface(block)}))
    return {...data,meshes}
  }
  const background=backdrop(area,night)
  const [first,light,ground,props,contacts,sky]=await Promise.all([
    collect(),texture(file+'-light-quick',signal,false),texture(file+'-irradiance-quick',signal,true),
    texture(area+'-props-quick',signal,true),hasCharts(area)?texture(file+'-contacts',signal,true):null,
    background?texture(background+'-quick',signal,true):null,
  ])
  signal.throwIfAborted()
  let outdoor=sky
  if(outdoor)outdoor.wrapS=RepeatWrapping
  const {material,clipped,motion,uniforms,paint}=shade(first.meta,area,shared,light,ground,props,contacts??ground,rgbe)
  // Keep the compact, already uploaded buffers for motion. Swapping in all
  // vertices and then drawing only a subset used to re-upload a newly loaded
  // set while the visitor was trying to leave for the next destination.
  active=first.meshes
  for(const {key,g} of active){
    const item=new Mesh(g,material)
    const entries=objects.get(key)??[]
    entries.push(item)
    items.push(item)
    objects.set(key,entries)
    scene.add(item)
  }
  signal.addEventListener('abort',()=>{
    for(const {g} of first.meshes)g.dispose()
    if(full)for(const {g} of full)g.dispose()
    scene.clear()
    objects.clear()
    material.dispose()
    clipped.dispose()
    motion.dispose()
    paint.dispose()
  },{once:true})
  const show=(parts:Section[],visible:boolean)=>{
    for(const part of parts)for(const obj of objects.get(part)??[])obj.visible=visible
  }
  // In stereo the seats and centre column are often within arm’s reach.
  // Use the full interior here without also drawing a high-detail mountain,
  // roof or workshop behind it. Both meshes share the same material table.
  const near=(key:Section)=>key==='inside'||key==='arch'||key==='below'||key==='passage'
  let cabin:Surface[]|undefined
  const detail=(low:boolean,close=false)=>{
    if(low&&close&&full&&!cabin)cabin=full.map((part,i)=>near(part.key)?part:first.meshes[i])
    const next=!low&&full?full:close&&cabin?cabin:first.meshes
    if(active===next)return
    for(let i=0;i<items.length;i++)items[i].geometry=next[i].g
    active=next
  }
  function stereo(opaque?:RawShaderMaterial,opening?:RawShaderMaterial){
    // Only the outer hull and the arch can be transparent. Allow early
    // depth rejection everywhere else, including the equipment behind it.
    for(const [key,meshes] of objects){
      const use=opening&&(key==='arch'||key==='shell')?opening:opaque??material
      for(const mesh of meshes){
        mesh.material=use
        mesh.renderOrder=opaque&&(near(key)||key==='grid')?-1:0
      }
    }
  }
  const fine=refinement(signal,s=>collect(first,s))
  const detailedMap=(name:string,mipmap=true)=>refinement(signal,s=>texture(name,s,mipmap,true))
  const atlas=detailedMap(area+'-props')
  const lighting=detailedMap(file+'-light',false)
  const irradianceMap=detailedMap(file+'-irradiance')
  const skyMap=background?detailedMap(background):undefined
  let detailed=false
  function pause(){
    if(detailed)return
    fine.pause()
    atlas.pause()
    lighting.pause()
    irradianceMap.pause()
    skyMap?.pause()
    shared.pause()
  }
  async function upgrade(){
    if(detailed)return
    const [detail,maps,props,light,map,sky]=await Promise.all([
      fine.get(),shared.full(),atlas.get(),lighting.get(),irradianceMap.get(),skyMap?.get(),
    ])
    signal.throwIfAborted()
    full=detail.meshes
    if(sky){sky.wrapS=RepeatWrapping;outdoor=sky}
    uniforms.uRef.value=light
    uniforms.uMap.value=map
    uniforms.uTex.value=props
    uniforms.uGrain.value=maps.grain
    uniforms.uFloor.value=maps.ground
    uniforms.uRock.value=maps.tuff
    detailed=true
  }
  return {area,scene,evening:first.meta.evening,get sky(){return outdoor},uniforms,show,clipped,motion,detail,stereo,upgrade,pause,get detailed(){return detailed}}
}
