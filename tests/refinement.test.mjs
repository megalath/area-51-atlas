import { test } from 'node:test'
import assert from 'node:assert/strict'
import { refinement } from '../src/walk/refinement.ts'

function fixture(){
  const life=new AbortController()
  const requests=[]
  const file=refinement(life.signal,signal=>new Promise((resolve,reject)=>{
    requests.push({signal,resolve,reject})
  }))
  return {life,file,requests}
}

test('An optional file can be resumed immediately even if its old decode finishes late',async()=>{
  const {file,requests}=fixture()
  const first=file.get()
  assert.strictEqual(file.get(),first)
  file.pause()
  assert.ok(requests[0].signal.aborted)
  const resumed=file.get()
  assert.notStrictEqual(resumed,first)
  requests[0].resolve('obsolete')
  await assert.rejects(first,{name:'AbortError'})
  assert.strictEqual(file.get(),resumed)
  requests[1].resolve('returned')
  assert.equal(await resumed,'returned')
  assert.equal(requests.length,2)
})

test('A completed texture stays in memory until its scene is released',async()=>{
  const {life,file,requests}=fixture()
  const detail=file.get()
  requests[0].resolve(1)
  await detail
  file.pause()
  assert.strictEqual(file.get(),detail)
  assert.ok(!requests[0].signal.aborted)
  life.abort()
  assert.ok(requests[0].signal.aborted)
  await assert.rejects(file.get(),{name:'AbortError'})
  assert.equal(requests.length,1)
})

test('A temporary transfer error is retryable and eviction cancels the retry',async()=>{
  const {life,file,requests}=fixture()
  const failed=file.get()
  requests[0].reject(new Error('Network error'))
  await assert.rejects(failed,/Network error/)
  assert.ok(requests[0].signal.aborted)
  const retry=file.get()
  life.abort()
  assert.ok(requests[1].signal.aborted)
  requests[1].resolve(1)
  await assert.rejects(retry,{name:'AbortError'})
})
