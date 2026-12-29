import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
import {region,atlasWidth,atlasHeight,front,side,guard,view,ray,resolution,spherical} from '../src/space.ts'
import {faceFor} from '../src/measure/geometry.ts'
import {scenes,ring,entryAngles} from '../src/filmRoute.ts'
import {CameraMesh} from '../src/walk/cpuMesh.ts'
import {decode} from '../src/walk/codec.ts'
import {Walker} from '../src/walk/walker.ts'
import {MotionBudget} from '../src/walk/resolution.ts'
import {Plan} from '../src/walk/navigation.ts'

const file=path=>readFileSync(new URL('../'+path,import.meta.url))
const asset=name=>file('public/walk/'+name)
const binary=name=>Uint8Array.from(asset(name)).buffer
function moduleAt(path){
  const value=new WebAssembly.Module(file(path))
  assert.deepEqual(WebAssembly.Module.imports(value),[])
  return value
}

test('The panorama sampler agrees with measurement rays on all six faces and on mobile',()=>{
  const api=new WebAssembly.Instance(moduleAt('tools/panorama/sampler.wasm')).exports
  const {memory}=api
  const camera=Number(api.__heap_base.value)
  const data=camera+64,output=data+atlasWidth*atlasHeight*4
  memory.grow(Math.ceil((output+600000)/65536))
  const pixels=new Uint32Array(memory.buffer,data,atlasWidth*atlasHeight)
  for(let i=0;i<6;i++){
    const {x,y,n}=region(i)
    for(let row=0;row<n;row++)for(let col=0;col<n;col++){
      const red=Math.round(255*(col+.5)/n)
      const green=Math.round(255*(row+.5)/n)
      pixels[(y+row)*atlasWidth+x+col]=0xff000000|((i+1)<<16)|(green<<8)|red
    }
  }
  api.start(data,front,side,guard)
  for(const [width,height] of [[291,158],[148,284]]){
    const frame=new Uint8ClampedArray(memory.buffer,output,4*width*height)
    const visited=new Set()
    for(const [yaw,pitch] of [[0,0],[81,8],[-115,-19],[176,-4],[18,81],[-20,-84],[48,-31]]){
      const look=view({yaw,pitch,zoom:1.12},width,height)
      new Float32Array(memory.buffer,camera,9).set([...look.forward,...look.right,...look.up])
      api.draw(output,width,height,camera,look.tanX,look.tanY,0,0)
      for(let j=0;j<height;j+=13)for(let i=0;i<width;i+=17){
        const [face,u,v]=faceFor(ray(look,i+.5,j+.5))
        const p=(width*j+i)*4
        visited.add(face)
        assert.equal(frame[p+2],face+1)
        assert.equal(frame[p+3],255)
        assert.ok(Math.abs(frame[p]-(u+1)*127.5)<1.65)
        assert.ok(Math.abs(frame[p+1]-(v+1)*127.5)<1.65)
      }
    }
    assert.equal(visited.size,6)
  }
})

test('A close-up follows the same bearings as its parent face and yields to the full plate during a pan',()=>{
  const api=new WebAssembly.Instance(moduleAt('tools/panorama/sampler.wasm')).exports
  const {memory}=api
  const camera=Number(api.__heap_base.value),data=camera+64
  const n=64,block=data+atlasWidth*atlasHeight*4,output=block+n*n*4
  memory.grow(Math.ceil((output+64)/65536))
  const base=new Uint32Array(memory.buffer,data,atlasWidth*atlasHeight)
  base.fill(0xff20bb88)
  api.start(data,front,side,guard)
  const tile=new Uint32Array(memory.buffer,block,n*n)
  for(let i=0;i<n*n;i++)tile[i]=0xff000000|((i%n)*4+2)|(((i>>6)*4+2)<<8)
  const sample=(u,v)=>{
    const look=view({...spherical([u*2-1,1-v*2,1]),zoom:3},1,1)
    new Float32Array(memory.buffer,camera,9).set([...look.forward,...look.right,...look.up])
    api.draw(output,1,1,camera,1,1,0,0)
    return [...new Uint8Array(memory.buffer,output,4)]
  }
  api.tile(0,block,n,0,.25,.125,.5)
  assert.deepEqual(sample(.375,.5),[64,192,0,255])
  assert.deepEqual(sample(.18,.5),[136,187,32,255])
  const seam=sample(.258,.5)
  assert.ok(seam[0]>10&&seam[0]<125)
  api.tile(0,block,n,0,0,0,1)
  assert.deepEqual(sample(.375,.5),[96,128,0,255])
})

test('A display-sized face is used only at sufficient density and a crop must cover the whole viewport',()=>{
  const formats={fit:1800,inset:{face:'f',uv:[.224,.078,.552]}}
  const standard=view(scenes.hangar.pose,1440,810)
  assert.equal(resolution(standard,'f',formats,1),'fit')
  assert.equal(resolution(standard,'f',formats,2),'full')
  assert.equal(resolution(standard,'r',formats,1),'full')
  const catalog=JSON.parse(file('public/tour/catalog.json'))
  for(const [name,pose] of [['hangar',scenes.crane.pose],['hatch',ring.pose],['entry',entryAngles.housing]]){
    if(!catalog[name].inset&&name==='entry'&&!process.env.ATLAS_RELEASE)continue
    for(const [w,h] of [[1360,816],[1920,1080],[390,844],[320,568]]){
      const camera=view(pose,w,h)
      assert.equal(resolution(camera,'f',catalog[name],2),'detail',name+' '+w)
      assert.equal(resolution(view({...pose,yaw:34},w,h),'f',catalog[name],2),'full')
    }
  }
})

async function pixels(file){
  const {data,info}=await sharp(asset(file+'.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  return {data,width:info.width,height:info.height}
}

test('A still can be interrupted and the next real camera pose has lighting, near occlusion and an operable arch',async()=>{
  const module=moduleAt('public/walk/draw.wasm')
  const base=await decode(binary('bay-quick.bin'))
  const scene=new CameraMesh(module,'bay',base.meta,asset('film.bin'))
  assert.throws(()=>scene.texture('light',{width:10,height:10,data:new Uint8Array()}),/surface/)
  scene.geometry(base)
  for(const [name,texture] of Object.entries({floor:'floor-quick',grain:'grain-quick',rock:'tuff-quick',light:'bay-light-quick',
    map:'bay-irradiance-quick',contact:'bay-contacts',props:'bay-props-quick',sky:'basin-quick'})){
    scene.texture(name,await pixels(texture))
  }
  const plan=new Plan(binary('bay-nav.bin'))
  const hangar=new Walker('hangar',plan).camera
  const deck=new Walker('cabin',plan).camera
  const frame=scene.render(hangar,570,328,true)
  assert.equal(frame.next().done,false)
  const draw=(pose,still=false)=>scene.draw(pose,279,169,still).slice()
  const first=draw(deck)
  assert.ok(first.every((v,i)=>i%4!==3||v===255),'opaque coverage')
  assert.deepEqual(first,draw(deck))
  scene.geometry(await decode(binary('bay.bin'),undefined,base),true)
  assert.deepEqual(draw(deck),first,'Refinement preserves the motion mesh')
  for(const [name,texture] of Object.entries({floor:'floor',grain:'grain',rock:'tuff',light:'bay-light',
    map:'bay-irradiance',props:'bay-props',sky:'basin'}))scene.texture(name,await pixels(texture))
  const solid=draw(deck,true)
  const open=draw({...deck,screen:1},true)
  const lamp=draw({...deck,torch:1},true)
  function changed(x,y){
    let n=0
    for(let i=0;i<x.length;i+=4)if(Math.abs(x[i+1]-y[i+1])>8)n++
    return n/(x.length/4)
  }
  const viewer=new Walker('reactor',plan)
  viewer.floorHatch(true)
  const stare=grid=>draw({...viewer.camera,grid},true)
  const closed=stare(0),half=stare(.46),folded=stare(1)
  assert.ok(changed(closed,half)>.008&&changed(half,folded)>.008,'A partial fold leaves real cells in frame')
  assert.ok(changed(closed,folded)<.145,'The rim and surrounding deck stay fixed')
  const window=changed(solid,open)
  assert.ok(window>.011&&window<.45,'Only the arch should reveal the outside')
  assert.ok(changed(solid,lamp)>.1,'Light reaches the objects inside the cabin')
  assert.ok(changed(solid,draw(hangar,true))>.65,'Camera position changes the visible world')
  assert.ok(changed(solid,first)<.55,'The same scene remains recognizable in motion')
  assert.throws(()=>scene.draw(hangar,0,8,true),/Incomplete frame/)
})
test('Adaptive motion follows sustained frame cost without reducing the final image or the arrival view',()=>{
  const budget=new MotionBudget()
  const start=budget.pixels
  const sizes=()=>[budget.size(1420,844,1,true),budget.size(1420,844,1,false,true)]
  const before=sizes()
  let t=100
  for(const cost of [16,22,78,24,20,23])budget.sample(t+=cost,cost)
  assert.equal(budget.pixels,start,'a single slow frame should not cost detail')
  for(let i=0;i<24;i++)budget.sample(t+=56,54)
  assert.ok(budget.pixels<start&&budget.pixels>=72000)
  assert.deepEqual(sizes(),before)
  assert.deepEqual(before[0],{w:1420,h:844})
  for(let i=0;i<100;i++)budget.sample(t+=18,12)
  assert.ok(budget.pixels>start)
  const phone=budget.size(390,844,3,false)
  assert.ok(phone.w>=330&&phone.h>750)
  const {w,h}=budget.size(3840,2160,2,true)
  assert.ok(w*h<1452000)
  assert.ok(Math.abs(w/h-16/9)<.003)
})
