import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chapters, chapterAt, starts, duration, captionAt, clock } from '../src/guide/chapters.ts'
import { order } from '../src/route.ts'
import { guidedMoment,guidedTime } from '../src/guide/links.ts'

test('The guide covers nine stops with continuous timing, captions and valid camera positions',()=>{
  assert.equal(new Set(chapters.map(c=>c.id)).size,9)
  assert.equal(starts[0],0)
  assert.equal(clock(Math.round(duration)),'2:52')
  for(const [i,chapter] of chapters.entries()){
    assert.ok(order.includes(chapter.id))
    const t=starts[i]
    assert.equal(chapterAt(t),i)
    assert.equal(chapterAt(t+chapter.duration-.001),i)
    assert.equal(chapterAt(t-.002),Math.max(0,i-1))
    assert.equal(chapter.angles[0][0],0)
    for(const [at,yaw,pitch,zoom,pan] of chapter.angles){
      assert.ok(Math.abs(yaw)<90&&Math.abs(pitch)<80&&zoom>=.73&&zoom<=3.7)
      assert.ok(at+(pan??0)/1000<=chapter.duration)
    }
    assert.equal(captionAt(i,0),'')
    let end=0
    for(const [a,b,line] of chapter.cues){
      assert.ok(end<=a&&a<b&&b<chapter.duration)
      assert.ok(line.trim()&&line.length<=60)
      assert.equal(captionAt(i,(a+b)/2),line)
      end=b
    }
    assert.equal(captionAt(i,chapter.duration),'')
  }
  assert.ok(readFileSync(new URL('../public/media/inside.mp3',import.meta.url)).byteLength<2_500_000)
})
test('A guided link preserves a chapter, time and optional viewpoint without crossing its endpoint',()=>{
  const pose={yaw:-69,pitch:13.5,zoom:.87}
  assert.equal(guidedMoment(0),'#guide')
  assert.equal(guidedMoment(duration),'#guide')
  assert.deepEqual(guidedTime('#guide'),{at:0})
  for(const [i,chapter] of chapters.entries()){
    const start=starts[i],link='#guide/'+chapter.id
    if(i>0)assert.equal(guidedMoment(start),link)
    assert.deepEqual(guidedTime(link),{at:start})
    assert.equal(guidedMoment(start+1.434,pose),link+'@1.43~-69,13.5,0.87')
    assert.deepEqual(guidedTime(link+'@1.43~-69,13.5,0.87'),{at:Math.round((start+1.43)*100)/100,pose})
    assert.equal(chapterAt(guidedTime(guidedMoment(start+chapter.duration-.001)).at),i)
    assert.deepEqual(guidedTime(link+'@75'),{at:start})
    assert.equal(guidedTime(link+'@1.2~22,-80,99').pose.zoom,3.7)
  }
  for(const link of ['#guide/__proto__','#guide/unknown','#guide/hangar@-1','#guide/hangar@Infinity','#guide/<svg>','#guide/'+('a'.repeat(200))]){
    assert.deepEqual(guidedTime(link),{at:0})
  }
})
