import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Photos} from '../src/photos.ts'

// A cancelled HTML image may never finish decoding. Keep its promise alive
// here so that the test also covers a late completion after a fresh request.
function images(t){
  const original=globalThis.Image
  const created=[]
  globalThis.Image=class {
    complete=false
    decoding=''
    fetchPriority='auto'
    src=''
    cancelled=false
    constructor(){created.push(this)}
    decode(){
      return new Promise((resolve,reject)=>{
        this.finish=()=>{this.complete=true;resolve()}
        this.fail=reject
      })
    }
    removeAttribute(name){assert.equal(name,'src');this.cancelled=true;this.src=''}
  }
  t.after(()=>{if(original)globalThis.Image=original;else delete globalThis.Image})
  return created
}

test('A location change cancels stale high-resolution transfers without stranding decode waiters',async t=>{
  const list=images(t),photos=new Photos(()=>false)
  const old=photos.request('rim','rim/f','high','detail')
  const other=photos.request('rim','rim/d','low','detail')
  const stale=photos.request('rim','rim/index','low','base')
  const next=photos.request('hatch','hatch/index','low')
  photos.focus('hatch')
  assert.deepEqual(list.map(x=>x.cancelled),[true,true,true,false])
  for(const promise of [old,other,stale])await assert.rejects(promise,{name:'AbortError'})
  const retry=photos.request('rim','rim/f','high','detail')
  list[0].finish()
  await Promise.resolve()
  assert.equal(photos.ready('rim/f'),undefined)
  assert.equal(photos.request('rim','rim/f','high','detail'),retry)
  list[3].finish()
  list[4].finish()
  assert.equal(await next,list[3])
  assert.equal(await retry,list[4])
  assert.equal(photos.ready('rim/f'),list[4])
})

test('A selection reuses the warm request, allows a finished download to decode and retries real errors',async t=>{
  const list=images(t),photos=new Photos(()=>true)
  const a=photos.request('gallery','gallery/index','low')
  assert.equal(list[0].fetchPriority,'low')
  const b=photos.request('gallery','gallery/index')
  assert.equal(a,b)
  assert.equal(list[0].fetchPriority,'high')
  list[0].complete=true
  photos.focus('annex')
  assert.ok(!list[0].cancelled)
  list[0].finish()
  assert.equal(await b,list[0])
  assert.equal(await photos.request('gallery','gallery/index'),list[0])
  assert.equal(list.length,1)
  const err=photos.request('annex','annex/index')
  list[1].fail(Error('Lost connection'))
  await assert.rejects(err,/Lost connection/)
  const retry=photos.request('annex','annex/index')
  list[2].finish()
  assert.equal(await retry,list[2])
})

test('Decoded images have separate memory limits for light previews and high detail',async t=>{
  const list=images(t),photos=new Photos(()=>true)
  for(const size of ['base','detail']){
    const max={base:7,detail:2}[size]
    for(let index=0;index<=max;index++){
      if(index===max)assert.ok(photos.ready(size+0))
      const request=photos.request('gallery',size+index,'high',size)
      list.at(-1).finish()
      await request
    }
    assert.equal(photos.ready(size+1),undefined)
  }
  for(const size of ['base','detail'])assert.ok(photos.ready(size+0))
})
test('A late bitmap decode releases its pixels and cannot overwrite a newer room',async t=>{
  const photos=new Photos(()=>false,()=>true)
  const pending=[]
  const original=globalThis.createImageBitmap
  const origFetch=globalThis.fetch
  globalThis.fetch=async()=>new Response('photo')
  globalThis.createImageBitmap=()=>new Promise(resolve=>pending.push(resolve))
  t.after(()=>{
    globalThis.fetch=origFetch
    if(original)globalThis.createImageBitmap=original
    else delete globalThis.createImageBitmap
  })
  const first=photos.request('hangar','h/f','high','detail')
  await new Promise(setImmediate)
  assert.equal(pending.length,1)
  photos.focus('lab')
  const next=photos.request('hangar','h/f','high','detail')
  await new Promise(setImmediate)
  let released=false
  pending.shift()({close(){released=true}})
  await assert.rejects(first,{name:'AbortError'})
  assert.equal(released,true)
  const decoded={width:45}
  pending.shift()(decoded)
  assert.equal(await next,decoded)
  assert.equal(photos.ready('h/f'),decoded)
})
