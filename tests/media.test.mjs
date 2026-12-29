import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {NodeIO, getBounds} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {gunzipSync} from 'node:zlib'
import {MeshoptDecoder} from 'meshoptimizer'
import {order,sites} from '../src/route.ts'
import {faces,atlasWidth,atlasHeight} from '../src/space.ts'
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
test('Every location has a complete six-face base panorama, card and matching depth map',()=>{
  assert.deepEqual(Object.keys(cameras),Object.keys(catalog))
  assert.deepEqual(order.toSorted(),Object.keys(catalog).filter(k=>catalog[k].atlas).sort())
  for(const id of order){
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
test('The folding panel and the active arch line up with their base cameras',()=>{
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
    assert.ok(Math.abs(max[1]-5.266)<.001)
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
