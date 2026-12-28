import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import { Plan,range,world,footing,eye } from '../src/walk/navigation.ts'
import { Walker,input } from '../src/walk/walker.ts'
import { order,places,exitDoors,landing } from '../src/walk/places.ts'
import { decode } from '../src/walk/codec.ts'
const file=name=>{
  const bytes=readFileSync(new URL('../public/walk/'+name,import.meta.url))
  return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
}
const plans=Object.fromEntries(['bay','work','lower'].map(level=>[level,new Plan(file(level+'-nav.bin'))]))
test('Both 3D sets decompress completely and all full and reduced indices have vertices',async()=>{
  for(const area of ['bay','work']){
    let triangles=0,coarse=0
    const layout=await decode(file(area+'.bin'),({positions,index,preview,data,uv})=>{
      const n=positions.length/3
      assert.equal(data.length,n*4)
      assert.equal(uv.length,n*2)
      assert.ok(positions.every(Number.isFinite))
      for(const list of [index,preview]){
        assert.equal(list.length%3,0)
        assert.ok(list.every(v=>v<n))
      }
      triangles+=index.length/3
      coarse+=preview.length/3
    })
    let previewSize=0
    const quick=file(area+'-quick.bin')
    const first=await decode(quick,({positions,index,preview,data,uv})=>{
      const n=positions.length/3
      assert.equal(data.length,n*4)
      assert.equal(uv.length,n*2)
      assert.ok(positions.every(Number.isFinite))
      assert.ok(index.every(v=>v<n))
      assert.equal(index,preview)
      previewSize+=index.length/3
    })
    assert.equal(coarse,previewSize)
    assert.deepEqual(first.materials,layout.materials)
    assert.deepEqual(first.probes,layout.probes)
    assert.deepEqual(first.bounds,layout.bounds)
    assert.ok(quick.byteLength<file(area+'.bin').byteLength*.4)
    assert.ok(layout.materials.length<256)
    assert.ok(triangles>230000)
    assert.ok(coarse>17000&&coarse<triangles*.45)
    assert.ok(layout.blocks.every(b=>b.key&&b.i&&b.n&&b.ib&&b.vb))
  }
})
test('All walking locations have a stable landing and a way to stand up',()=>{
  for(const id of order){
    const {level,sit}=places[id]
    if(!plans[level])continue
    const walker=new Walker(id,plans[level])
    assert.ok(walker.camera.pos.every(Number.isFinite))
    assert.equal(walker.seat,sit)
    walker.rise()
    assert.ok(walker.plan.free(walker.point.x,walker.point.y),id)
    assert.equal(walker.seat,undefined)
  }
  assert.equal(landing('oxcart'),'hangar')
  assert.equal(landing('coach'),'court')
})
test('Forward from the inspection riser and through the low hatch is continuous at normal and accelerated pace',()=>{
  const walker=new Walker('hangar',plans.bay)
  const start=walker.camera.pos[2]
  for(let i=0;i<72;i++)walker.tick({...input(),forward:1},1/60)
  assert.ok(walker.point.y>-13.1&&walker.camera.pos[2]<start-.8)
  for(const speed of [false,true]){
    walker.jump('stairs',plans.bay)
    let summit=0,prior=walker.camera.pos[2]
    for(let i=0;i<540&&walker.place!=='Main deck';i++){
      walker.tick({...input(),forward:1,sprint:speed},1/60)
      const eye=walker.camera.pos[2]
      assert.ok(Math.abs(eye-prior)<.088)
      summit=Math.max(summit,eye);prior=eye
    }
    assert.equal(walker.place,'Main deck')
    assert.ok(summit>3.28&&prior<3.07)
  }
  assert.ok(footing('bay',world(4.4,0)).inside>.72)
  assert.ok(eye('lower',{x:0,y:0}).pos[2]<1.68)
})
test('A walk between successive landmarks stays inside the footprint, including tight chair corners',()=>{
  for(const route of [
    ['hangar','stairs','cabin','reactor','stairs','rim','court','threshold','annex','fluted','thin','hangar','hatch','seat','stairs'],
    ['corridor','lab','cylinder','briefing','corridor','passage'],
  ]){
    const id=route[0]
    const walker=new Walker(id,plans[places[id].level])
    for(const next of route.slice(1)){
      assert.ok(walker.walkTo(next),next)
      for(let i=0;i<1024&&walker.autopilot;i++){
        walker.tick(input(),.0317)
        assert.ok(walker.plan.free(walker.point.x,walker.point.y),next+' collision')
      }
      assert.ok(!walker.autopilot,next+' timeout')
      assert.ok(range(walker.point,places[next].find)<(places[next].sit?.62:.11),next)
    }
  }
})
test('All lab door connections can be approached from both sets',()=>{
  for(const level of ['work','bay'])for(const y of exitDoors){
    const p={x:level==='work'?18.31:14.83,y}
    const start=places[level==='work'?'lab':'hangar'].find
    const map=plans[level]
    const goal=map.nearest(p,.35)
    assert.ok(goal)
    assert.ok(map.path(start,goal).length)
  }
})
test('Solid walls and the disc body block long steps. A manual direction cancels guided motion',()=>{
  const p={x:0,y:-13}
  plans.bay.move(p,0,27)
  assert.ok(p.y< -7.82)
  assert.ok(!plans.bay.clear(p,{x:0,y:12}))
  const w=new Walker('hangar',plans.bay)
  assert.ok(w.walkTo('cabin'))
  w.tick({...input(),right:1},.03)
  assert.equal(w.autopilot,false)
})
