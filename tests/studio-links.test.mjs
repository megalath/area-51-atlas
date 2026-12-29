import {test} from 'node:test'
import assert from 'node:assert/strict'
import {modelLink,readModel,flightLink,readFlight,modes} from '../src/studio/links.ts'
import {angles,flight} from '../src/studio/flightPath.ts'
import {sightline,approach,rim,belowLink,readBelow,elevation} from '../src/studio/sightline.ts'
import {sharedPanel,studioLink} from '../src/links.ts'
import {widths} from '../src/diameters.ts'

test('An illustrated missing block is only available when the interior is visible',()=>{
  for(const mode of ['Cutaway','Exploded']){
    const state={mode,labels:false,metric:true,removed:true,note:8,orbit:[4,9,19]}
    assert.deepEqual(readModel(modelLink(state)),state)
  }
  assert.equal(readModel('#model/exterior~1997').removed,undefined)
  assert.equal(readModel('#model/52ft~1997').removed,undefined)
})

test('Close examination remembers the block, camera and cut independently',()=>{
  for(const mode of ['Cutaway','Exploded']){
    for(const orbit of [[-24,32,2.53],[179,8,1.24],[-171,88,6.4]]){
      const state={mode,metric:false,labels:true,block:true,orbit}
      assert.deepEqual(readModel(modelLink(state)),state)
      assert.deepEqual(readModel(modelLink({...state,removed:true})),{...state,removed:true})
    }
  }
  assert.equal(readModel('#model/exterior@4,19,3~block').block,undefined)
  assert.equal(readModel('#model/52ft~block').block,undefined)
  assert.equal(readModel('#model/cutaway@1,27,3').orbit,undefined)
  assert.equal(readModel('#model/cutaway@1,-3,1.35~block').orbit,undefined)
  assert.equal(readModel('#model/cutaway@1,20,9~block').orbit,undefined)
})
test('All three model layers preserve viewpoint, units, labels and a selected note',()=>{
  for(const mode of modes)for(const metric of [true,false])for(const labels of [true,false]){
    const original={mode,metric,labels,orbit:[-173.23,62.484,33.9],...(labels?{note:3}:{})}
    assert.deepEqual(readModel(modelLink(original)),original)
  }
  assert.equal(readModel('#model/cutaway').mode,'Cutaway')
  assert.equal(readModel('#model/exploded').mode,'Exploded')
  assert.equal(readModel('#model').mode,'Exterior')
})

test('Measurement links use a reported diameter and reject unknown cameras',()=>{
  for(const [measure,w] of widths.entries()){
    const state={mode:'Exterior',metric:true,labels:false,measure,orbit:[-180,-87.38,72]}
    const link=modelLink(state)
    assert.ok(link.includes('/'+w.feet+'ft@'))
    assert.deepEqual(readModel(link),state)
  }
  const empty=readModel('#model')
  for(const bad of ['#model/300ft@43,7,12','#model/constructor','#model/__proto__','#model/x@1,2,3'])
    assert.deepEqual(readModel(bad),empty)
  for(const bad of ['91,270,43','0,0,0','0,0,900','500,10,72','NaN,0,16','',',,20','Infinity,90,10','0,0,20@2,2,12'])
    assert.equal(readModel('#model/exterior@'+bad).orbit,undefined)
})

test('Flight links preserve the angle, interview and position in the scene',()=>{
  for(const angle of Object.keys(angles))for(const year of ['1989','2019','2026'])for(const time of [0,2.13,6.9,13.38,23]){
    const state={angle,year,time}
    assert.deepEqual(readFlight(flightLink(state)),state)
  }
  assert.deepEqual(readFlight('#flight'),{angle:'test',year:'2019',time:0})
  assert.equal(readFlight('#flight/witness').angle,'witness')
  assert.equal(readFlight('#flight/flank@2019,23.01').time,0)
  assert.deepEqual(readFlight('#flight/flank@1979,12'),{angle:'flank',year:'2019',time:0})
  assert.equal(readFlight('#flight/constructor@1989,12').angle,'test')
})
test('The underflight route preserves the chosen position and visibility comparison',()=>{
  assert.equal(sharedPanel('#flight/below'),'below')
  assert.equal(sharedPanel('#flight/below-notes'),'flight')
  for(const solid of [true,false])for(const distance of [0,.46,1.27,2,3.21,7.92,approach]){
    const link=belowLink({distance,solid})
    assert.equal(sharedPanel(link),'below')
    assert.deepEqual(readBelow(link),{distance,solid})
  }
  for(const bad of ['#flight/below@-1,hull','#flight/below@Infinity,hull','#flight/below@14.51,hull','#flight/below@7.24,unknown','#flight/below@,hull'])
    assert.deepEqual(readBelow(bad),{distance:approach,solid:false})
})

test('A fixed hover, eye height and lens allow like-for-like comparison from the apron to the center',()=>{
  assert.equal(elevation,flight(7.38,'2026').height)
  assert.ok(Math.abs(rim*2/.3048-52)<1e-6)
  for(const [w,h] of [[320,568],[844,390],[1440,900],[390,844]]){
    let previousPitch=0,previousAlpha=1
    for(const distance of [approach,rim,3.21,2.8,1.67,.9,.46,0]){
      const {visibility,...account}=sightline(w,h,{distance,solid:false})
      const {visibility:opaque,...solid}=sightline(w,h,{distance,solid:true})
      assert.deepEqual(account,solid)
      assert.equal(opaque,1)
      assert.ok(visibility>=0&&visibility<=previousAlpha)
      assert.ok(account.pitch>previousPitch&&account.pitch<=Math.PI/2)
      if(distance<=.46)assert.equal(visibility,0)
      if(distance>=3.21)assert.equal(visibility,1)
      if(distance===0){
        assert.equal(account.pitch,Math.PI/2)
        assert.equal(account.height,1.65)
      }
      assert.ok(account.fov>20&&account.fov<145)
      assert.ok(Math.abs(account.tanX/account.tanY-w/h)<1e-6)
      previousAlpha=visibility
      previousPitch=account.pitch
    }
  }
})
test('Skip the launch image only for direct links into full screen 3D views',()=>{
  for(const link of ['#walk/stairs@flag,1.78,1.8','#flight','#model','#model/exploded','#flight/below@0,hull','#flight/witness@1989,5'])
    assert.equal(studioLink(link),true)
  for(const link of ['#walk/hangar','#guide','#research','#measure/seat','#flightline','#hangar',''])
    assert.equal(studioLink(link),false)
})
test('The isolated emitter keeps its section and camera at the illustrated scale',()=>{
  for(const cylinder of ['solid','shell','bore']){
    for(const orbit of [[-21,-11,4.9],[170,87,1.55],[-130,-87,11]]){
      const view={mode:'Exploded',metric:true,labels:false,cylinder,orbit,note:9}
      assert.deepEqual(readModel(modelLink(view)),view)
    }
  }
  assert.equal(readModel('#model/exterior~bore').cylinder,undefined)
  assert.equal(readModel('#model/52ft~shell').cylinder,undefined)
  assert.equal(readModel('#model/cutaway@13,5,25~solid').orbit,undefined)
  assert.equal(readModel('#model/exploded@13,5,1.2~bore').orbit,undefined)
  assert.equal(readModel('#model/exploded~block~bore').block,undefined)
})
