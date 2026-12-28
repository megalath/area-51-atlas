import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chapters, chapterAt, starts, duration, captionAt, clock } from '../src/guide/chapters.ts'
import { order } from '../src/route.ts'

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
