import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {evidence,keys,groups,checked} from '../src/evidence.ts'
import {specs,meanings,conflicts} from '../src/research/specs.ts'
import {reading,scope} from '../src/research/method.ts'
import {isStop,sites} from '../src/route.ts'
import {widths,length,ratio,diameter} from '../src/diameters.ts'
import {duration,flight,angles,lens,align} from '../src/studio/flightPath.ts'
import profile from '../src/profile.json' with {type:'json'}

const read=file=>readFileSync(new URL('../'+file,import.meta.url))
const fields=specs.flatMap(s=>s.topics.flatMap(t=>t.fields))
test('Every stop, claim and conflict has a source and every source has a locator and use',()=>{
  const used=new Set()
  assert.equal(specs.length,2)
  assert.ok(fields.length>=69)
  for(const f of fields){
    assert.ok(f.origin in meanings)
    assert.ok(f.feature&&f.value&&f.detail)
  }
  for(const item of [...Object.values(sites),...fields,...reading,...conflicts]){
    assert.ok(item.refs.length>0)
    assert.equal(new Set(item.refs).size,item.refs.length)
    for(const key of item.refs){
      assert.ok(key in evidence,'Unknown citation '+key)
      used.add(key)
    }
  }
  assert.deepEqual(used,new Set(keys))
  for(const [key,ref] of Object.entries(evidence)){
    assert.ok(ref.title.length>2&&ref.by.length>2&&ref.locator.length>2&&ref.use.length>12,key)
    assert.ok(groups.includes(ref.group))
    assert.equal(new URL(ref.url).protocol,'https:')
  }
})

test('The JSON audit, public headings, PDFs, source anchors and links match the reader',()=>{
  const audit=JSON.parse(read('public/specs/evidence.json'))
  assert.deepEqual(audit,{checked,scope,reading,meanings,specs,conflicts,evidence},'Run npm run guides after changing the evidence')
  const sources=read('docs/sources.md').toString().split('\n')
  for(const key of keys){
    assert.ok(sources.includes('### '+key),key)
    assert.ok(sources.some(line=>line.includes('(<'+evidence[key].url+'>)')))
  }
  const ids=new Set()
  for(const guide of specs){
    const name=guide.slug
    const file=read('docs/'+name+'.md').toString()
    assert.ok(file.startsWith('# '+guide.title+'\n'))
    const pdf=read('public/specs/'+name+'.pdf')
    assert.equal(pdf.toString('ascii',0,5),'%PDF-')
    assert.ok(pdf.length>50000&&pdf.toString('ascii',pdf.length-14).includes('%%EOF'))
    for(const t of guide.topics){
      assert.ok(isStop(t.stop))
      assert.ok(file.includes('## '+t.name+'\n'))
      assert.ok(!ids.has(t.id),t.id)
      ids.add(t.id)
    }
  }
})
test('Revolved profile closes at 52 ft. The diameter comparison keeps a constant 16 ft height',()=>{
  assert.equal(profile.top[0][1],16*.3048)
  assert.equal(profile.top.at(-1)[0],52*.3048/2)
  assert.deepEqual(profile.belly.at(-1),profile.top.at(-1))
  for(const curve of Object.values(profile))for(let i=1;i<curve.length;i++){
    assert.ok(curve[i][0]>curve[i-1][0])
  }
  assert.equal(widths.length,4)
  assert.equal(ratio(1),1)
  assert.equal(ratio(0)*52,40)
  assert.equal(ratio(2)*52,52.75)
  assert.equal(diameter(2,false),'52 ft 9 in')
  assert.equal(diameter(3,false),'52.8 ft')
  assert.ok(Math.abs((ratio(3)-ratio(2))*52*12-.6)<1e-9)
  assert.equal(widths[3].feet,52.8)
  assert.deepEqual(widths.map((_,i)=>diameter(i,true)),['12.19 m','15.85 m','16.08 m','16.09 m'])
  assert.equal(length(16,true),'4.88 m')
})
test('All three accounts share a path. The 2026 version keeps the lift glow without a hiss',()=>{
  const first=flight(0,'1989'),last=flight(duration,'2019')
  assert.equal(first.height,0)
  assert.equal(last.height,0)
  assert.equal(last.side,0)
  assert.equal(last.bank,0)
  assert.equal(last.hiss,0)
  assert.ok(flight(1,'2026').glow>.98)
  let difference=0,prev=first
  for(let t=0;t<=duration;t+=1/30){
    const a=flight(t,'1989'),b=flight(t,'2019')
    const c=flight(t,'2026')
    assert.deepEqual(c,{...b,hiss:0})
    assert.equal(a.glow,a.hiss)
    assert.equal(b.glow,b.hiss)
    assert.equal(a.height,b.height)
    assert.equal(a.side,b.side)
    assert.ok(Math.abs(a.height-prev.height)<.1)
    assert.ok(Math.abs(a.side-prev.side)<.14)
    assert.ok(a.feet>=0&&a.feet<31)
    assert.ok(b.hiss<=a.hiss)
    if(b.hiss<a.hiss)difference++
    for(const name of Object.keys(angles)){
      const cam=lens(922,632,name)
      const p=align(a,cam)
      assert.ok(p.scale>0&&Number.isFinite(p.x)&&Math.abs(p.z)<5)
      assert.equal(p.height,a.height)
    }
    prev=a
  }
  assert.ok(difference>10)
  assert.equal(flight(11.8,'2019').side,-4.35)
  assert.equal(flight(15.2,'1989').side,4.35)
})
