import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import cameras from '../tools/studio/stops.json' with {type:'json'}
import { back,across,deckLayout,heading,inGrid } from '../src/deck.ts'
import { Plan,range,world,footing,eye,loadPlan,gravityHatch,local } from '../src/walk/navigation.ts'
import { Walker,input } from '../src/walk/walker.ts'
import { order,places,exitDoors,labDoor,nearby,landing,stools } from '../src/walk/places.ts'
import { delta,view } from '../src/space.ts'
import { tangent } from '../src/walk/lens.ts'
import { order as tour,bearing } from '../src/route.ts'
import { arrivalSet,setFor,scenes } from '../src/walk/sets.ts'
import { decode } from '../src/walk/codec.ts'
const file=name=>{
  const bytes=readFileSync(new URL('../public/walk/'+name,import.meta.url))
  return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
}
const areas=Object.keys(scenes)
const plans=Object.fromEntries([...areas,'lower'].map(level=>[level,new Plan(file(level+'-nav.bin'))]))
plans.gallery=await loadPlan('gallery',new AbortController().signal)

test('All six walking sets render independently before refinement and retain the same frame and materials',async()=>{
  for(const area of areas){
    const quick=file(area+'-quick.bin'),upgrade=file(area+'.bin')
    const base=await decode(quick)
    const fine=await decode(upgrade,undefined,base)
    const count=({chunks})=>chunks.reduce((total,{positions,index,data,uv,light})=>{
      const n=positions.length/3
      assert.equal(data.length,n*4)
      assert.equal(light.length,n*4)
      assert.equal(uv.length,n*2)
      assert.ok(positions.every(Number.isFinite))
      assert.equal(index.length%3,0)
      assert.ok(index.every(v=>v<n))
      return total+index.length/3
    },0)
    const coarse=count(base),triangles=count(fine)
    const {meta:layout}=fine
    assert.deepEqual(base.meta.materials,layout.materials)
    assert.deepEqual(base.meta.probes,layout.probes)
    assert.deepEqual(base.meta.bounds,layout.bounds)
    assert.equal(base.meta.blocks.length,layout.blocks.length)
    for(const [i,block] of layout.blocks.entries()){
      assert.ok(block.key&&block.n&&block.i&&block.ib&&block.rb)
      assert.equal(block.key,base.meta.blocks[i].key)
      assert.deepEqual(block.base,base.meta.blocks[i].base)
      assert.deepEqual(block.step,base.meta.blocks[i].step)
      assert.ok(block.n>=base.meta.blocks[i].n)
    }
    // The initial draw must stay well below the total bytes for the scene.
    assert.ok(quick.byteLength<2e6&&quick.byteLength<(upgrade.byteLength+quick.byteLength)*.34)
    assert.ok(layout.materials.length<256)
    assert.ok(triangles>(area==='coach'?100000:230000))
    assert.ok(coarse>17000&&coarse<triangles*.45)
  }
})

test('A failed upgrade cannot replace the initial set with partial or unrelated geometry',async()=>{
  const base=await decode(file('coach-quick.bin'))
  const fine=file('coach.bin')
  await assert.rejects(decode(fine),/header/)
  await assert.rejects(decode(file('angel.bin'),undefined,base),/Incompatible/)
  await assert.rejects(decode(fine.slice(0,-2),undefined,base),/chunk/)
  await assert.rejects(decode(fine,AbortSignal.abort(),base),{name:'AbortError'})
  await assert.rejects(decode(fine,undefined,{...base,meta:{...base.meta,baseID:'another-version'}}),/Incompatible/)
  assert.equal((await decode(fine,undefined,base)).chunks.length,base.chunks.length)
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
  for(const station of tour){
    assert.equal(landing(station),station)
    assert.equal(places[station].station,station)
    assert.equal(setFor(places[station].level),arrivalSet(station))
  }
})
test('Deck plan, seat sightlines and floor notch agree in the walking and panorama coordinate systems',()=>{
  const {u,v}=local(gravityHatch)
  assert.ok(v<0,'the floor opening is on the left as you enter')
  assert.ok(Math.abs(u-deckLayout.hatch[0])<1e-6&&Math.abs(v-deckLayout.hatch[1])<1e-6)
  assert.equal(inGrid(.22,.01),false)
  assert.equal(inGrid(-.22,.01),true)
  assert.equal(inGrid(.22,.08),true)
  assert.equal(inGrid(0,.33),false)
  assert.equal(heading,bearing('seat'))
  assert.equal(heading,6)
  const dots=stools.map(({x,y})=>({fore:x*back[0]+y*back[1],side:x*across[0]+y*across[1]}))
  assert.ok(dots.every(p=>Math.abs(p.side)<1.39),'each centerline falls within the active recess')
  assert.equal(dots.filter(p=>p.fore>0&&Math.abs(p.side)<.04).length,1,'one seat looks into the central tube')
  assert.ok(Math.abs(dots[2].side)<.001)
  assert.ok(range(stools[2],{x:cameras.seat.pos[0],y:cameras.seat.pos[1]})<.001)
})

test('All three cabin seats face one direction and can be left safely after moving or sharing',()=>{
  const w=new Walker('seat',plans.bay)
  w.open=w.torch=true
  assert.deepEqual(w.point,stools[2])
  assert.equal(w.yaw,places.seat.yaw)
  for(const index of [0,1,2,0]){
    assert.ok(w.actions.find(v=>v.do==='next-seat'))
    assert.equal(w.nextSeat(),index)
    assert.deepEqual(w.point,stools[index])
    assert.equal(w.yaw,heading)
    assert.ok(w.torch&&w.open)
    const link=w.bookmark('reactor')
    assert.ok(link.endsWith(',5,'+(index+1)))
    const friend=new Walker('seat',plans.bay)
    assert.ok(friend.restore('seat',link.split('@')[1]))
    assert.ok(friend.torch&&friend.open)
    assert.deepEqual(friend.point,w.point)
    friend.rise()
    assert.ok(friend.plan.free(friend.point.x,friend.point.y))
    assert.ok(range(friend.point,stools[index])<1.31)
    assert.equal(friend.nextSeat(),undefined)
  }
  w.rise()
  assert.ok(w.plan.free(w.point.x,w.point.y))
  for(const id of ['driver','briefing']){
    const x=new Walker(id,plans[places[id].level])
    assert.ok(!x.actions.some(v=>v.do==='next-seat'))
    assert.equal(x.nextSeat(),undefined)
  }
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
    ['groom','ramp','groom'],
    ['coach','driver','coach'],
    ['papoose','court','threshold','hangar'],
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
test('The workroom has a direct hangar exit reachable from either bench and in reverse',()=>{
  for(const id of ['lab','cylinder']){
    const walker=new Walker(id,plans.work)
    assert.ok(walker.actions.some(a=>a.do==='find-lab-door'))
    assert.ok(walker.route(labDoor.work,{yaw:-90,pitch:-8}))
    for(let i=0;i<580&&walker.autopilot;i++)walker.tick(input(),.034)
    assert.equal(walker.autopilot,false)
    assert.ok(range(walker.point,labDoor.work)<.11)
    assert.equal(walker.actions[0]?.do,'lab-door')
    assert.ok(Math.abs(delta(walker.yaw+90))<1)
  }
  assert.ok(plans.bay.path(places.hangar.find,labDoor.bay).length)
  assert.equal(nearby('bay',labDoor.bay,false)[0].label,'Enter lab')
  assert.equal(nearby('bay',labDoor.bay,false)[1].label,'Enter corridor')
  assert.ok(!nearby('work',{x:19.5,y:labDoor.work.y},false).some(a=>a.do==='lab-door'))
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
test('Shuttle aisle, passenger stairs and apron are navigable without crossing a railing',()=>{
  const stairs=places.ramp.find
  assert.ok(footing('groom',stairs).floor>2.56)
  let previous=0
  for(let y=-8.62;y<=-2.46;y+=.025){
    assert.ok(plans.groom.free(stairs.x,y))
    const current=footing('groom',{x:stairs.x,y}).floor
    assert.ok(Math.abs(current-previous)<.021)
    if(y>-7.48)assert.ok(current>=previous)
    previous=current
  }
  assert.ok(!plans.groom.free(stairs.x+.6,-5))
  assert.ok(!plans.coach.free(-.63,-1.32))
  assert.ok(plans.coach.free(0,-1.32))
  const atSeat=new Walker('driver',plans.coach)
  assert.equal(atSeat.camera.pos[2],2.116)
  atSeat.rise()
  assert.ok(atSeat.camera.pos[2]>2.45)
})
test('Walking links preserve location, view and controls on all six sets',()=>{
  for(const id of order){
    const {level,station}=places[id]
    const walker=new Walker(id,plans[level])
    walker.aim(33.145,-1.63)
    walker.zoom=1.37
    walker.low=walker.torch=walker.open=true
    const url=walker.bookmark(id)
    assert.ok(url.startsWith('#walk/'+station+'@'),id)
    const visitor=new Walker(station,plans[level])
    assert.ok(visitor.restore(station,url.split('@')[1]),id)
    assert.ok(range(visitor.point,walker.point)<.0011,id)
    assert.ok(Math.abs(walker.yaw-visitor.yaw)<.0011,id)
    assert.equal(visitor.zoom,1.37)
    assert.equal(visitor.seat,walker.seat)
    assert.ok(visitor.torch&&visitor.open&&visitor.low)
    visitor.rise()
    assert.ok(visitor.plan.free(visitor.point.x,visitor.point.y),id)
  }
  for(let i=0;i<3;i++){
    const walker=new Walker('cabin',plans.bay)
    walker.sit('seat',i)
    const url=walker.bookmark('reactor')
    const visitor=new Walker('seat',plans.bay)
    assert.ok(visitor.restore('seat',url.split('@')[1]))
    assert.deepEqual(visitor.camera.pos,walker.camera.pos)
    visitor.rise()
    walker.rise()
    assert.ok(range(visitor.point,walker.point)<.001)
  }
})
test('Invalid links leave the original safe landing intact',()=>{
  const visitor=new Walker('hangar',plans.bay)
  const at=visitor.camera
  for(const val of ['','NaN,0,1,2,1,0,0','0,-13,5,0,0,0,0','-10000,-4000,0,0,1,0,0',
    '0,-14,0,0,1,9,0','0,-14,0,0,1,0,1','0,-14,0,-94,1,0,0','0,-14,0,12,1,0,99']){
    assert.equal(visitor.restore('hangar',val),false)
    assert.deepEqual(visitor.camera,at)
  }
})
test('360° and walking share the same bearings and field of view on phones and desktops',()=>{
  for(const [w,h] of [[1360,816],[390,844],[1744,916],[844,390]]){
    for(const id of order){
      const {level,station}=places[id]
      const walker=new Walker(id,plans[level])
      walker.aim(151.263,10.4)
      walker.zoom=1.45
      walker.torch=walker.open=walker.low=true
      const current=walker.inspect(id,w,h)
      assert.equal(current.id,station)
      assert.equal(current.arch,station==='cabin')
      const panorama=view(current.pose,w,h)
      assert.ok(Math.abs(panorama.tanY-tangent(w/h)/walker.zoom)<1e-6)
      assert.ok(Math.abs(delta(current.pose.yaw+bearing(station)-walker.yaw))<1e-6)
      const next=new Walker(station,plans[level])
      assert.ok(next.arrive(station,current,w,h))
      assert.ok(range(next.point,walker.point)<.0011,id)
      assert.equal(next.seat,walker.seat)
      assert.equal(next.torch,true)
      assert.equal(next.low,true)
      assert.equal(next.open,true)
      assert.ok(Math.abs(next.zoom-walker.zoom)<1e-6)
      assert.ok(Math.abs(delta(next.yaw-walker.yaw))<1e-6)
      assert.equal(next.pitch,walker.pitch)
    }
  }
})

test('Looking around in a panorama updates the walking camera within its limits',()=>{
  const w=new Walker('cabin',plans.bay)
  w.open=w.torch=true
  const stop=w.inspect('cabin',1360,816)
  assert.ok(w.arrive('cabin',{...stop,arch:false,pose:{yaw:-174,pitch:89,zoom:3.7}},1360,816))
  assert.equal(w.yaw,delta(bearing('cabin')-174))
  assert.equal(w.pitch,86)
  assert.equal(w.zoom,2.73)
  assert.equal(w.camera.screen,0)
  assert.equal(w.camera.torch,1)
  w.sit('seat',2)
  const seat=w.inspect('reactor',390,844)
  assert.equal(seat.id,'seat')
  const two=new Walker('seat',plans.bay)
  assert.ok(two.arrive('seat',seat,390,844))
  assert.deepEqual(two.point,w.point)
})
test('Unfold, look down, share the open grid and pass through its actual opening in both directions',()=>{
  const w=new Walker('reactor',plans.bay)
  const tick=()=>w.tick(input(),.02)
  assert.equal(w.actions[0].do,'honeycomb')
  assert.ok(w.floorHatch())
  for(let i=0;i<20;i++)tick()
  w.clear()
  for(let i=0;i<160;i++)tick()
  assert.equal(w.camera.grid,0,'cancelling the approach leaves the grid alone')
  assert.ok(w.floorHatch())
  for(let i=0;i<400&&w.autopilot;i++)tick()
  assert.ok(w.folded)
  const distance=range(w.point,gravityHatch)
  assert.ok(distance>.31&&distance<.75)
  assert.ok(w.pitch< -56)
  const from=w.camera.grid
  for(let i=0;i<17;i++)tick()
  assert.ok(w.camera.grid>from&&w.camera.grid<1)
  for(let i=0;i<45;i++)tick()
  assert.equal(w.camera.grid,1)
  const other=new Walker('reactor',plans.bay)
  assert.ok(other.restore('reactor',w.bookmark('reactor').split('@')[1]))
  assert.equal(other.camera.grid,1)
  assert.equal(other.actions[0].do,'down')
  assert.ok(other.floorHatch())
  for(let i=0;i<45;i++)other.tick(input(),.02)
  assert.equal(other.camera.grid,0)
  const top=w.camera
  const through=plan=>{
    let prev=w.camera.pos,throat=0
    w.changeDeck(plan)
    assert.ok(w.crossing)
    for(let i=0;i<90;i++){
      tick()
      const {pos,grid}=w.camera
      assert.ok(Math.hypot(...pos.map((x,k)=>x-prev[k]))<.09)
      assert.equal(grid,1)
      if(pos[2]<1.856&&pos[2]>1.654){
        assert.ok(range({x:pos[0],y:pos[1]},gravityHatch)<.025)
        throat++
      }
      prev=pos
    }
    assert.ok(throat>0)
    assert.ok(!w.crossing)
  }
  through(plans.lower)
  assert.equal(w.actions[0].do,'ascend')
  assert.ok(w.approachExit(()=>through(plans.bay)))
  assert.deepEqual(w.camera.pos,top.pos)
  assert.equal(w.actions[0].do,'down')
  w.changeDeck(plans.lower,true)
  assert.ok(!w.crossing)
  w.changeDeck(plans.bay)
  w.aim(4,1)
  assert.ok(!w.crossing)
  assert.ok(w.plan.free(w.point.x,w.point.y))
})
