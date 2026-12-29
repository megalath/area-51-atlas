import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import {columns,rows,side,faceFor,pick,frame,distance,inFrame,readRays,rulerLink,lengthLabel} from '../src/measure/geometry.ts'
import {spherical,view} from '../src/space.ts'
import {order} from '../src/route.ts'
const depth=id=>sharp(fileURLToPath(new URL('../public/tour/'+id+'/z.png',import.meta.url))).ensureAlpha().raw().toBuffer()
const close=(actual,target,precision=.001)=>assert.ok(Math.abs(actual-target)<precision,actual+' vs '+target)

test('Ruler samples the same six axes, orientation and logarithmic distances as the Cycles renderer',()=>{
  const u=.27,v=.62
  const vectors=[[u,-v,1],[1,-v,-u],[-u,-v,-1],[-1,-v,u],[u,1,v],[u,-1,-v]]
  for(const [face,d] of vectors.entries())assert.deepEqual(faceFor(d),[face,u,v])
  const pixels=new Uint8Array(columns*rows*4)
  const i=Math.floor(side/2)
  function encode(x,y,distance){
    const byte=(y*columns+x)*4
    const z=Math.round((Math.log2(distance)+5)*4096)
    pixels[byte]=z>>8
    pixels[byte+1]=z%256
  }
  for(const [f,dir] of [[0,0,1],[1,0,0],[0,0,-1],[-1,0,0],[0,1,0],[0,-1,0]].entries()){
    const x=i+side*(f%3),y=i+side*Math.floor(f/3)
    encode(x,y,f+2)
    const hit=pick(pixels,spherical(dir))
    close(Math.hypot(...hit.point),f+2)
  }
  // Two metres on the near object, 100 on the far wall. A sample near
  // the boundary must resolve to the visible object, never empty space.
  encode(i+1,i,100)
  const point=pick(pixels,spherical([.0049,0,1]))
  assert.ok(point.edge)
  close(point.point[2],2)
  assert.equal(pick(pixels,{yaw:30,pitch:0}),undefined)
  encode(i,i,2047)
  assert.equal(pick(pixels,{yaw:0,pitch:0}),undefined)
  assert.equal(pick(pixels,{yaw:NaN,pitch:0}),undefined)
  assert.equal(pick(pixels.subarray(0,-1),{yaw:0,pitch:0}),undefined)
})

test('Every stop has usable scale. The corridor floor and inside walls agree with the modeled dimensions',async()=>{
  for(const id of order){
    const pixels=await depth(id)
    const below=pick(pixels,{yaw:0,pitch:-90})
    assert.ok(below&&below.point[1]<0&&below.point[1]>-12,id)
  }
  const floor=await depth('corridor')
  for(const yaw of [0,-70,150]){
    const a=pick(floor,{yaw,pitch:-90})
    const b=pick(floor,{yaw,pitch:-64})
    close(b.point[1],-1.5,.014)
    close(distance(a,b),1.5*Math.tan(26*Math.PI/180),.014)
  }
  const hatch=await depth('hatch')
  const marks=[-16,16].map(yaw=>pick(hatch,{yaw,pitch:-15}))
  assert.ok(marks.every(mark=>mark&&!mark.edge))
  // Inside the passage the liner curves out to a radius of 0.78 m.
  close(distance(...marks),1.56,.015)
  assert.deepEqual(lengthLabel(1.56),['1.56 m','5 ft 1 in'])
  assert.deepEqual(lengthLabel(.4572),['46 cm','1 ft 6 in'])
  assert.deepEqual(lengthLabel(.0762),['8 cm','3 in'])
})
test('Shared ruler views resample both points and center across the back seam on a phone',async()=>{
  const pixel=await depth('cabin')
  const marks=[161.99,-162.2].map(yaw=>pick(pixel,{yaw,pitch:-18.211}))
  const start=view({yaw:70,pitch:0,zoom:3.7},357,791)
  const href=rulerLink('cabin',start,true,marks)
  assert.match(href,/^#measure\/cabin@70,0,3.7,arch~/)
  assert.deepEqual(readRays(href).map(aim=>pick(pixel,aim)),marks)
  const pose=frame(start,marks)
  assert.ok(Math.abs(pose.yaw)>170&&pose.zoom<start.zoom)
  const phone=view(pose,start.width,start.height)
  for(const mark of marks)assert.ok(inFrame(phone,mark))
  for(const suffix of ['999,1','0,0,1,91','1e2,0','2,2,2','NaN,42','01,90~2,4','0,1,1,2,3,4']){
    assert.deepEqual(readRays('#measure/seat@0,0,1~'+suffix),[])
  }
})
