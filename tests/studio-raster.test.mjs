import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cameraFloats,stride} from '../src/studio/layout.ts'

test('The model renderer draws and clips a lit mesh with the same projection on both quality levels',()=>{
  const bytes=readFileSync(new URL('../public/model/view.wasm',import.meta.url))
  const module=new WebAssembly.Module(bytes)
  assert.deepEqual(WebAssembly.Module.imports(module),[])
  const engine=new WebAssembly.Instance(module).exports
  const size=96
  engine.memory.grow(8)
  const view=engine.memory.buffer
  let offset=Number(engine.__heap_base.value)
  function reserve(bytes){
    const start=offset
    offset+=Math.ceil(bytes/16)*16
    return start
  }
  const xy=reserve(4*6*4),tri=reserve(6*4),projection=reserve(4*32)
  const header=reserve(4*(cameraFloats+stride))
  const table=new Float32Array(view,header,cameraFloats+stride)
  const matrix=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]
  table.set(matrix)
  table[13]=-.1
  table[14]=3
  table.set([2,0,0,1,0,1,1,1,0,0,0,1],16)
  table.set([0,0,0,1,1,.48,.09,0],32)
  const part=table.subarray(cameraFloats)
  part.set(matrix)
  part.set([1,.4,.1,.4,.36,0,1,0,1,0,0,0,0,4,0,6,0,0,1,0],16)
  new Float32Array(view,xy,24).set([-1,-1,0,0,0,1, 1,-1,0,0,0,1, 1,1,0,0,0,1, -1,1,0,0,0,1])
  new Uint32Array(view,tri,6).set([0,1,2,0,2,3])
  engine.install(xy,tri,projection,header,1,0,0,0,0)
  function render(still){
    const output=engine.prepare(size,size,offset,still)
    for(let y=0;y<size;y+=24)engine.lines(y,y+24)
    if(still)engine.smooth(0,size)
    const pixel=new Uint8Array(view,output,size*size*4)
    return x=>pixel.slice((48*size+x)*4,(48*size+x+1)*4)
  }
  // Below the disc the measurement grid is invisible. A gap along a shared
  // triangle edge or clipping the wrong half is visible in the alpha row.
  for(const still of [0,1]){
    part[23]=0
    const intact=render(still)
    for(let i=19;i<=76;i++){
      const [r,g,b,alpha]=intact(i)
      assert.equal(alpha,255)
      assert.ok(r>g&&g>b)
    }
    assert.equal(intact(7)[3],0)
    part[23]=1
    const cut=render(still)
    assert.equal(cut(30)[3],0)
    assert.equal(cut(66)[3],255)
    part[22]=0
    assert.equal(render(still)(66)[3],0)
    part[22]=1
  }
})
