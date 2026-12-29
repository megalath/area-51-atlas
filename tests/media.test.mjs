import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {NodeIO, getBounds} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {gunzipSync} from 'node:zlib'
import {MeshoptDecoder} from 'meshoptimizer'
import {columns,rows} from '../src/filmRoute.ts'
import {reviews} from '../src/review.ts'
import {order,sites} from '../src/route.ts'
import {faces,atlasWidth,atlasHeight} from '../src/space.ts'
import lighting from '../tools/studio/lighting.json' with {type:'json'}
import cameras from '../tools/studio/stops.json' with {type:'json'}
import {angles} from '../src/studio/flightPath.ts'
import catalog from '../public/tour/catalog.json' with {type:'json'}
const file=(path)=>readFileSync(new URL('../public/'+path,import.meta.url))
function webp(path){
  const b=file(path)
  assert.equal(b.toString('ascii',0,4),'RIFF',path)
  assert.equal(b.readUInt32LE(4)+8,b.length,path)
  assert.equal(b.toString('ascii',8,16),'WEBPVP8 ',path)
  return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383]
}
const tour=(id,f)=>webp('tour/'+id+'/'+f+'.webp')
test('Each alternative saves at least a quarter of its parent and keeps the original aspect or texel density',()=>{
  for(const [id,{fit,inset}] of Object.entries(catalog)){
    const size=f=>file('tour/'+id+'/'+f+'.webp').length
    if(fit){
      assert.deepEqual(tour(id,'fit'),[fit,fit])
      assert.ok(tour(id,'f')[0]>fit)
      assert.ok(size('fit')<size('f')*.75,id)
    }
    if(inset){
      const {face,uv:[x,y,span]}=inset
      const [w]=tour(id,face)
      assert.ok(x>=0&&y>=0&&span>0&&Math.max(x,y)+span<=1.00001,id)
      const n=Math.round(span*w)
      assert.deepEqual(tour(id,'detail'),[n,n])
      assert.ok(size('detail')<size(face)*.75,id)
    }
  }
})
test('The film, next-view and interview sheets fit the correct cameras and transfer budgets',()=>{
  assert.deepEqual(webp('tour/film.webp'),[264*columns,156*rows])
  assert.deepEqual(webp('tour/film-small.webp'),[132*columns,78*rows])
  assert.deepEqual(webp('tour/interviews.webp'),[352,104*Math.ceil(reviews.length/2)])
  assert.ok(file('tour/film-small.webp').length<47000)
  assert.ok(file('tour/interviews.webp').length<37000)
})
test('Every location has a complete six-face base panorama, card and matching depth map',()=>{
  const optional=Object.keys(lighting).map(id=>'night-'+id)
  const night=optional.filter(id=>catalog[id])
  if(process.env.ATLAS_RELEASE)assert.deepEqual(night,optional,'All nine evening viewpoints must ship')
  const studies=['tripods','cabinet','lean'].filter(id=>catalog[id])
  if(process.env.ATLAS_RELEASE)assert.equal(studies.length,3,'Missing lighting, cabinet or flag study')
  const overlays=['clear','blue'].filter(id=>catalog[id])
  assert.deepEqual([...Object.keys(cameras),...overlays,...night,...studies],Object.keys(catalog))
  const all=[...order,...night,...studies]
  assert.deepEqual(all.toSorted(),Object.keys(catalog).filter(k=>catalog[k].atlas).sort())
  for(const id of all){
    assert.ok(catalog[id].depth&&catalog[id].still,id)
    assert.deepEqual(tour(id,'card'),[atlasWidth/3,atlasHeight/3],id)
    assert.deepEqual(tour(id,'index'),[atlasWidth,atlasHeight],id)
    assert.ok(file('tour/'+id+'/index.webp').length<210_000,id+' should open quickly')
    const z=file('tour/'+id+'/z.png')
    assert.equal(z.toString('ascii',1,4),'PNG',id)
    assert.deepEqual([z.readUInt32BE(16),z.readUInt32BE(20)],[3*193,2*193],id)
    if(process.env.ATLAS_RELEASE)assert.equal(catalog[id].faces,faces.join(''),id)
    for(const side of catalog[id].faces){
      const [w,h]=tour(id,side)
      assert.equal(w,h,id)
      assert.ok(h>448)
      if(process.env.ATLAS_RELEASE)assert.ok(h>1200,id+' '+side)
    }
  }
})
test('The folding panel and all stages of the arch line up with their base cameras',()=>{
  if(process.env.ATLAS_RELEASE||catalog.clear){
    assert.equal(catalog.clear?.faces,'f')
    assert.deepEqual(tour('clear','f'),tour('arch','f'))
    assert.notDeepEqual(file('tour/clear/f.webp'),file('tour/arch/f.webp'))
  }
  if(process.env.ATLAS_RELEASE||catalog.blue){
    assert.equal(catalog.blue?.faces,'f')
    assert.deepEqual(tour('blue','f'),tour('arch','f'))
    for(const id of ['clear','arch'])assert.notDeepEqual(file('tour/blue/f.webp'),file('tour/'+id+'/f.webp'))
  }
  for(const [base,state] of [['reactor','fold'],['cabin','arch']]){
    assert.deepEqual(cameras[base],cameras[state])
    assert.equal(catalog[state].faces,'f')
    const [w,h]=tour(state,'f')
    assert.equal(w,h)
    if(process.env.ATLAS_RELEASE)assert.deepEqual([w,h],tour(base,'f'))
  }
})
test('Flight plates ship with a reduced version, and each acoustic space has a loop',()=>{
  assert.deepEqual(webp('model/dusk.webp'),[4096,1536])
  assert.ok(file('model/dusk.webp').length<700_000)
  for(const k in angles){
    for(const name of ['small','f']){
      const [w,h]=tour(k,name)
      assert.ok(h>=448&&w>=h)
      if(process.env.ATLAS_RELEASE)assert.ok(Math.abs(w-h*cameras[k].plate)<1)
    }
  }
  for(const track of new Set(order.map(k=>sites[k].audio))){
    const mp3=file('media/'+track+'.mp3')
    assert.ok(mp3.length>50000)
  }
})
test('Decoding both meshopt models preserves the scale, components, and closed flight hull',async()=>{
  await MeshoptDecoder.ready
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
  for(const key of ['sport','flight']){
    const original=file('model/'+key+'.glb')
    const wire=file('model/'+key+'.bin')
    assert.ok(wire.length<original.length*.51)
    assert.deepEqual(gunzipSync(wire),original)
    const doc=await io.readBinary(original)
    const root=doc.getRoot()
    const names=root.listNodes().map(n=>n.getExtras().section)
    assert.ok(names.includes('Upper hull')&&names.includes('Belly'))
    for(const n of ['Sill','Emitters','Lower lining','Seats','Inner arches','Reactor','Middle deck']){
      assert.equal(names.includes(n),key==='sport',n)
    }
    const {min,max}=getBounds(root.listScenes()[0])
    for(const i of [0,2]){
      assert.ok(Math.abs((max[i]-min[i])-15.8496)<.025,String([min,max]))
    }
    // Both versions include an illustrative projection above the nominal 16-foot crown.
    assert.ok(Math.abs(max[1]-16.5*.3048)<.001)
    const top=root.listNodes().find(n=>n.getExtras().section==='Upper hull')
    let rim=0
    for(const prim of top.getMesh().listPrimitives()){
      const attr=prim.getAttribute('POSITION'),v=[]
      for(let i=0;i<attr.getCount();i++){
        attr.getElement(i,v)
        const radius=Math.hypot(v[0]*top.getScale()[0]+top.getTranslation()[0],v[2]*top.getScale()[2]+top.getTranslation()[2])
        if(radius>.1)rim=Math.max(rim,v[1]*top.getScale()[1]+top.getTranslation()[1])
      }
    }
    assert.ok(Math.abs(rim-4.8768)<.002,'Crown '+rim)
    assert.ok(min[1]>-.01)
  }
})
