import test from 'node:test'
import assert from 'node:assert/strict'
import {aisle,hall,landing,ring,entryAngle,entryAngles,filmAt,filmOrder,filmLink,scenes,sceneTarget,isFilm,readFilm} from '../src/filmRoute.ts'
import {reviewLink,reviews,reviewTarget} from '../src/review.ts'
import {evidence} from '../src/evidence.ts'
import {passages,passageLink,timesLink} from '../src/filmTimes.ts'
import {readModel} from '../src/studio/links.ts'
import {current,evening,sharedPanel} from '../src/links.ts'
import {facility} from '../src/research/specs.ts'

test('the interview guide pairs direct testimony with the director and shares the discussed state',()=>{
  assert.ok(isFilm(reviewLink))
  assert.equal(readFilm(reviewLink).name,'hangar')
  assert.equal(reviews.length,12)
  assert.equal(new Set(reviews.map(row=>row.scene)).size,reviews.length)
  for(const row of reviews){
    const hash=reviewTarget(row)
    const {name,id,pose,study,panel,night}=readFilm(hash)
    assert.equal(name,row.scene)
    assert.equal(row.view?filmLink(name,pose,night,study||panel,id):filmLink(name),hash)
    assert.ok(['CR26','VR26'].includes(row.lazar.ref))
    assert.ok(['D24','LV26'].includes(row.director.ref))
    for(const ref of [row.lazar,row.director]){
      const url=new URL(ref.href),source=new URL(evidence[ref.ref].url)
      assert.equal(url.origin+url.pathname,source.origin+source.pathname)
      if(ref.ref==='LV26'){
        assert.match(url.hash,/^#:~:text=.{8}/)
        assert.equal(ref.at,'Transcript')
      }else{
        assert.equal(url.searchParams.get('v'),source.searchParams.get('v'))
        const seconds=ref.at.split(':').reduce((total,segment)=>total*60+Number(segment),0)
        assert.equal(url.searchParams.get('t'),seconds+'s')
      }
    }
  }
  const view=key=>reviewTarget(reviews.find(item=>item.scene===key))
  assert.equal(view('crown'),'#s4/crown@0.6,10.1,3.64,ring')
  assert.equal(readFilm(view('lamps')).study,'tripods')
  assert.equal(readFilm(view('arch')).panel,'clear')
  assert.equal(readFilm(view('cells')).panel,'fold')
})

test('the door, camera and boarding side of the bus share a single panorama',()=>{
  for(const [direction,pose] of Object.entries(entryAngles)){
    const target=readFilm(filmLink('entry',pose))
    assert.equal(target.id,'entry')
    assert.equal(target.night,false)
    assert.equal(entryAngle(target.pose),direction)
  }
})

test('S4 scene links retain the view, direction and applicable lighting',()=>{
  assert.equal(filmOrder.length,25)
  assert.deepEqual(readFilm('#s4'),{...scenes.hangar,name:'hangar'})
  for(const key of filmOrder){
    const scene=scenes[key],home=filmLink(key)
    assert.equal(isFilm(home),true)
    assert.deepEqual(readFilm(home),{...scene,name:key})
    const target=current('#'+sceneTarget(key))
    assert.equal(target.id,scene.id)
    assert.equal(!!target.night,scene.night)
    assert.deepEqual(target.pose,scene.pose)
    const pose={yaw:246.346,pitch:-10.45,zoom:1.34}
    for(const night of [false,true]){
      const data=readFilm(filmLink(key,pose,night))
      assert.equal(data.night,night&&evening(scene.id))
      assert.ok(Math.abs(data.pose.yaw+113.65)<1e-9)
      assert.equal(data.pose.pitch,-10.45)
      assert.equal(data.pose.zoom,1.34)
    }
  }
})
test('S4 rejects bad route names and malformed cameras without leaking an unrelated asset name',()=>{
  for(const value of ['#s4x','#s4@','#model','#research/s4'])assert.ok(!isFilm(value))
  for(const key of ['toString','__proto__','constructor','../../../elsewhere','hatch@7,7,3,day','%3Cscript%3E'])
    assert.deepEqual(readFilm('#s4/'+key),readFilm('#s4'))
  for(const bad of ['-12,,2,night','-1,0,Infinity,day','-1,0,1,night,2','-1,0,1,day@more','NaN,0,2,night','0,0,1,sky'])
    assert.deepEqual(readFilm('#s4/shutter@'+bad),readFilm('#s4/shutter'))
  assert.deepEqual(readFilm('#s4/tube@370,102,-2,night').pose,{yaw:10,pitch:89.9,zoom:.73})
})
test('Every camera in the facility film chapter follows the same geometry as the interactive scene notes',()=>{
  const arrival=facility.topics.find(t=>t.id==='arrival')
  assert.deepEqual(arrival.fields.filter(f=>f.view).map(f=>f.view),['bus','reader','infirmary'].map(sceneTarget))
  const folders=facility.topics.flatMap(t=>t.fields).find(f=>f.view===sceneTarget('briefing'))
  assert.ok(folders)
  const archive=facility.topics.find(t=>t.id==='film')
  assert.deepEqual(archive.fields.map(f=>f.view),[...['hangar','exit','desks','partition','stairs','lamps','shutter'].map(sceneTarget),timesLink.slice(1)])
})
test('The public film index links in running order to live scenes and exhibits',()=>{
  assert.equal(isFilm(timesLink),true)
  assert.deepEqual(readFilm(timesLink),readFilm('#s4'))
  let last=0
  for(const entry of passages){
    const time=entry.at.split(':').reduce((t,part)=>t*60+Number(part),0)
    assert.ok(time>last&&time<114*60)
    last=time
    const link=passageLink(entry)
    assert.ok(entry.scene in scenes)
    if(entry.href){
      assert.ok(['model','walk','below'].includes(sharedPanel(link)))
      if(link.startsWith('#model'))assert.notDeepEqual(readModel(link),readModel('#model'))
    }else assert.equal(readFilm(link).name,entry.scene)
  }
})
test('Bus sightlines switch the actual eye position and share both views',()=>{
  const front=readFilm('#s4/bus')
  assert.equal(front.id,'rider')
  const back=readFilm(filmLink('bus',aisle.pose,false,undefined,aisle.id))
  assert.deepEqual(back,{...aisle,name:'bus'})
  assert.equal(readFilm('#s4/lamps@0,-1,1,aisle').id,'cabin')
})
test('Lamp studies keep the cabin pose, and never change the lighting of another room',()=>{
  const view={yaw:-19,pitch:8,zoom:2}
  const link=filmLink('lamps',view,false,'tripods')
  assert.equal(link,'#s4/lamps@-19,8,2,tripods')
  const next=readFilm(link)
  assert.equal(next.study,'tripods')
  assert.equal(next.night,false)
  assert.deepEqual(next.pose,view)
  assert.equal(readFilm('#s4/lamps').study,undefined)
  assert.equal(readFilm('#s4/lamps@5,2,1,night').study,undefined)
  assert.equal(readFilm('#s4/tube@0,0,1,tripods').study,undefined)
})
test('The cabinet switches only the reviewed wall and leaves the lab camera in place',()=>{
  const {pose,id}=scenes.exit
  const link=filmLink('exit',pose,false,'cabinet')
  const original=readFilm(link)
  assert.equal(link,'#s4/exit@-49,-5,1.34,cabinet')
  assert.equal(original.id,id)
  assert.equal(original.study,'cabinet')
  assert.deepEqual(original.pose,pose)
  assert.deepEqual(readFilm('#s4/exit@-2,10,2,tripods'),readFilm('#s4/exit'))
  assert.deepEqual(readFilm('#s4/desks@1,3,1,cabinet'),readFilm('#s4/desks'))
  assert.deepEqual(readFilm('#s4/lamps@3,3,1,cabinet'),readFilm('#s4/lamps'))
})
test('Clear and marked arch views use the same eye, and are confined to the arch note',()=>{
  const {pose}=scenes.arch
  for(const panel of ['clear','arch','blue']){
    const link=filmLink('arch',pose,false,panel)
    assert.equal(link,'#s4/arch@20,-4,2.08,'+panel)
    assert.deepEqual(readFilm(link),{...scenes.arch,name:'arch',panel})
    assert.deepEqual(readFilm(link.replace('/arch@','/lamps@')),readFilm('#s4/lamps'))
  }
})
test('Film shortcuts open the relevant detail at the current station',()=>{
  for(const {id} of Object.values(scenes)){
    assert.equal(readFilm(filmAt(id)).id,id)
  }
  assert.equal(readFilm(filmAt('coach')).id,'coach')
  assert.equal(filmAt('hatch'),'#s4/boarding')
  assert.equal(filmAt('hatch',true),'#s4/partition')
  assert.equal(filmAt('oxcart'),undefined)
  assert.equal(readFilm(filmAt('cabin',false,true)).panel,'arch')
  assert.equal(readFilm(filmAt('stairs',true)).night,true)
})
test('The folding cover stays local to its film note and preserves the exact eye',()=>{
  const {pose}=scenes.cells
  const link=filmLink('cells',pose,false,'fold')
  assert.equal(link,'#s4/cells@26,-23,2.14,fold')
  assert.deepEqual(readFilm(link),{...scenes.cells,name:'cells',panel:'fold'})
  for(const key of ['arch','tube','cylinders']){
    assert.deepEqual(readFilm(link.replace('cells',key)),readFilm('#s4/'+key))
  }
  for(const key of ['blue','clear','arch'])assert.equal(readFilm(link.replace('fold',key)).panel,undefined)
})
test('The director’s corridor turn opens past the double doors and shares that view',()=>{
  const link=filmLink('reader',hall.pose,false,undefined,hall.id)
  assert.equal(filmAt('passage'),link)
  assert.equal(link,'#s4/reader@0,-1,1,hall')
  assert.deepEqual(readFilm(link),{...hall,name:'reader'})
  assert.equal(readFilm(link.replace('reader','bus')).id,'rider')
  assert.equal(readFilm('#s4/reader').id,'corridor')
})
test('The flag close-up and its obstructed view from the landing share the right camera',()=>{
  assert.equal(readFilm('#s4/flag').study,'lean')
  const close=filmLink('flag',scenes.flag.pose,false,'lean')
  const step=filmLink('flag',landing.pose)
  assert.deepEqual(readFilm(close),{...scenes.flag,name:'flag'})
  assert.deepEqual(readFilm(step),{...landing,name:'flag'})
  assert.equal(readFilm('#s4/boarding@-91,-45,2.5,lean').study,undefined)
  assert.equal(readFilm('#s4/flag@-91,-45,2.5,lean').pose.yaw,-91)
})
test('The ring uses the top of the stair, including a night link, while height stays in the gallery',()=>{
  for(const night of [false,true]){
    const hash=filmLink('crown',ring.pose,night,undefined,ring.id)
    assert.equal(hash,'#s4/crown@0.6,10.1,3.64,ring'+(night?'-night':''))
    const eye=readFilm(hash)
    assert.equal(eye.id,'hatch')
    assert.equal(eye.night,night)
    assert.ok(Math.abs(eye.pose.yaw-ring.pose.yaw)<1e-6)
    assert.equal(eye.pose.pitch,ring.pose.pitch)
    assert.equal(readFilm(hash.replace('crown','arch')).id,'cabin')
  }
  assert.equal(readFilm('#s4/crown').id,'gallery')
})
