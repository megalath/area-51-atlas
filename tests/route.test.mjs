import test from 'node:test'
import assert from 'node:assert/strict'
import {isStop, order, sites, initial, bearing, numberOf,stepIn} from '../src/route.ts'
import {chapters, chapter} from '../src/research/plans.ts'
import {current, bookmark} from '../src/links.ts'
import {positions} from '../src/markers.ts'
import {direction, project, ray, spherical, view, dot, delta, visible, axes} from '../src/space.ts'
import cameras from '../tools/studio/stops.json' with {type:'json'}

test('Each visit has a unique title, map point, angle, number and outbound route',()=>{
  assert.equal(new Set(order).size,order.length)
  assert.equal(new Set(order.map(s=>sites[s].title)).size,order.length)
  assert.deepEqual(order,Object.keys(sites))
  assert.deepEqual(order,Object.values(chapters).flatMap(part=>Object.keys(part.points)))
  const actions=['arch','board','model','map','notes','flight','fold']
  for(const [i,id] of order.entries()){
    const site=sites[id]
    assert.equal(numberOf(id),String(i+1).padStart(2,'0'))
    assert.ok(cameras[id].pos.every(Number.isFinite))
    assert.ok(Number.isFinite(bearing(id)))
    assert.ok(Math.abs(initial(id).pitch)<90)
    assert.ok(chapters[chapter(id)].points[id].every(n=>n>0))
    assert.ok(isStop(site.next)&&isStop(site.back))
    for(const p of site.pins){
      assert.ok(isStop(p.to)||actions.includes(p.to),id+' -> '+p.to)
      assert.ok(Math.abs(p.pitch)<=90&&Math.abs(p.yaw)<=180)
    }
    assert.ok(site.pins.some(p=>isStop(p.to)))
    for(let yaw=-180;yaw<180;yaw+=30)assert.ok(isStop(stepIn(id,yaw)))
  }
})
test('Every destination is reachable from the hangar using the panorama links alone',()=>{
  const seen=new Set(['hangar'])
  for(const id of seen){
    for(const p of sites[id].pins){
      if(isStop(p.to))seen.add(p.to)
      if(p.to==='board')seen.add('cabin')
      if(p.to==='fold')seen.add('lower')
    }
  }
  assert.deepEqual(new Set(order),seen)
  assert.equal(stepIn('hangar',0),'stairs')
})
test('View bookmarks normalize angle wrap and bound zoom and pitch',()=>{
  assert.deepEqual(current(''),{id:'hangar'})
  for(const id of order){
    assert.deepEqual(current('#/'+id),{id})
    const q=current(bookmark(id,{pitch:6.994,zoom:2.253,yaw:900}))
    assert.deepEqual(q,{id,pose:{pitch:6.99,zoom:2.25,yaw:-180}})
  }
  assert.deepEqual(current('#cabin@-190,-112,9'),{id:'cabin',pose:{yaw:170,pitch:-89.9,zoom:3.7}})
  assert.deepEqual(current('#__proto__@0,0,1'),{id:'hangar'})
  for(const v of ['undefined','5,6','0,,1','1,Infinity,0','1,2,3,4','1,2,NaN']){
    assert.deepEqual(current('#lab@'+v),{id:'lab'})
  }
})
test('Camera transforms agree from the poles to the equator, even in portrait',()=>{
  for(const [width,height] of [[1728,862],[800,1200],[360,780],[920,384]]){
    for(const pitch of [-89.9,-48,-.13,0,37,89.9])for(const yaw of [-721,-147,-11,87,180,271,623]){
      const v=view({pitch,yaw,zoom:1.28},width,height)
      assert.ok(Math.abs(dot(v.up,v.forward))<1e-10)
      assert.ok(Math.abs(dot(v.right,v.forward))<1e-10)
      const facing=spherical(v.forward)
      assert.ok(Math.abs(delta(facing.yaw-yaw))<1e-8&&Math.abs(facing.pitch-pitch)<1e-8)
      assert.equal(project(v,v.forward.map(n=>-n)),null)
      const faces=visible(v)
      const z=axes.map(axis=>dot(v.forward,axis))
      assert.ok(faces.includes(z.indexOf(Math.max(...z))))
      for(const [x,y] of [[0,0],[width,height],[width/2,height/2],[12,height-.01]]){
        const p=project(v,ray(v,x,y))
        assert.ok(Math.hypot(x-p.x,y-p.y)<1e-7)
      }
    }
  }
})
test('The main controls of the entry view are visible in both orientations',()=>{
  for(const [width,height] of [[1620,900],[1300,710],[720,1000],[390,844],[320,640],[812,375]]){
    const v=view(initial('hangar'),width,height)
    const pins=sites.hangar.pins
    const anchors=pins.map(pin=>({pin,dir:direction(pin.yaw,pin.pitch)}))
    const layout=positions('hangar',anchors,v)
    const shown=anchors.filter((p,i)=>layout[i]).map(p=>p.pin.to)
    assert.ok(shown.includes('board')&&shown.includes('model'),width+'×'+height+' '+shown)
    assert.ok(!shown.includes('annex'))
    for(const dot of layout){
      if(!dot)continue
      assert.ok(dot.x>0&&dot.x<width&&dot.y>0&&dot.y<height)
    }
  }
})
test('An active arch is shareable only on the middle deck',()=>{
  const pose={yaw:-1,pitch:0,zoom:1.45}
  assert.deepEqual(current(bookmark('cabin',pose,true)),{id:'cabin',pose,arch:true})
  assert.deepEqual(current(bookmark('lower',pose,true)),{id:'lower',pose})
  assert.deepEqual(current('#hatch@0,0,1,arch'),{id:'hatch'})
})
test('Lighting links reproduce the same pose, and only bay views accept the time of day',()=>{
  const pose={yaw:-135.17,pitch:16.23,zoom:1.16}
  for(const id of order){
    const exterior=['papoose','court','threshold','hangar','gallery','rim','stairs','annex','hatch'].includes(id)
    const link=bookmark(id,pose,false,true)
    const target=current(link)
    assert.equal(!!target.night,exterior,id)
    assert.equal(link.endsWith(',night'),exterior,id)
    assert.equal(target.id,id)
    assert.ok(Math.abs(delta(target.pose.yaw-pose.yaw))<1e-5)
    assert.equal(target.pose.pitch,pose.pitch)
  }
  for(const fragment of ['#cabin@1,4,1,night','#hangar@1,4,1,arch,night','#lab@1,4,1,night']){
    assert.ok(!current(fragment).night,fragment)
  }
})
