import {test} from 'node:test'
import assert from 'node:assert/strict'
import {modelLink,readModel,flightLink,readFlight,modes} from '../src/studio/links.ts'
import {angles} from '../src/studio/flightPath.ts'
import {widths} from '../src/diameters.ts'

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
  for(const angle of Object.keys(angles))for(const year of ['1989','2019'])for(const time of [0,2.13,6.9,13.38,23]){
    const state={angle,year,time}
    assert.deepEqual(readFlight(flightLink(state)),state)
  }
  assert.deepEqual(readFlight('#flight'),{angle:'test',year:'2019',time:0})
  assert.equal(readFlight('#flight/witness').angle,'witness')
  assert.equal(readFlight('#flight/flank@2019,23.01').time,0)
  assert.equal(readFlight('#flight/constructor@1989,12').angle,'test')
})
