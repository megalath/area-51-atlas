/** Detect a wrong camera, a flipped face or a step in exposure at the edge of
 * a panorama. The two sides of a join have different pixel pitches. Sample
 * both along the same rays, without comparing arbitrarily cropped strips. */
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {neighbours} from '../src/raster.ts'
import {faces,atlasWidth,region} from '../src/space.ts'
import {faceFor} from '../src/measure/geometry.ts'
import {order} from '../src/route.ts'
import {deckRay,deckLayout} from '../src/deck.ts'
import catalog from '../public/tour/catalog.json' with {type:'json'}

const path=(id,face)=>fileURLToPath(new URL('../public/tour/'+id+'/'+face+'.webp',import.meta.url))
const rays=(face,u,v)=>[[u,-v,1],[1,-v,-u],[-u,-v,-1],[-1,-v,u],[u,1,v],[u,-1,-v]][face]
const directions=(side,t,border=1)=>[[-border,t],[t,-border],[border,t],[t,border]][side]
const span=256

function strips(data,n,width=n,x=0,y=0){
  const sides=[]
  for(let side=0;side<4;side++){
    const samples=[]
    for(let i=0;i<span;i++){
      const rgb=[0,0,0]
      const count=Math.ceil(n/span)
      for(let j=0;j<count;j++){
        const [u,v]=directions(side,2*(i+(j+.5)/count)/span-1)
        const px=Math.round((u+1)*.5*(n-1))
        const py=Math.round((v+1)*.5*(n-1))
        const at=3*((py+y)*width+px+x)
        for(let k=0;k<3;k++)rgb[k]+=data[at+k]/count
      }
      samples.push(rgb)
    }
    sides.push(samples)
  }
  return sides
}
async function full(id,face){
  const {data,info}=await sharp(path(id,face)).raw().toBuffer({resolveWithObject:true})
  assert.equal(info.channels,3)
  return strips(data,info.width)
}

function examine(id,tiles){
  const checks=[]
  for(const [a,list] of neighbours.entries())for(const [side,b] of list.entries()){
    if(b<a)continue
    const opposite=neighbours[b].indexOf(a)
    const [next,u,v]=faceFor(rays(a,...directions(side,.5,1.0001)))
    assert.equal(next,b)
    const reverse=(opposite%2?u:v)<0
    const edge=tiles[a][side],other=tiles[b][opposite]
    // Report the overall color difference as well as a signed difference
    // averaged over consecutive 1/16-width windows. Texture tends to cancel.
    const diffs=edge.map((rgb,i)=>rgb.map((v,c)=>v-other[reverse?span-i-1:i][c]))
    let mean=0,patch=0
    for(let i=0;i<span;i+=16)for(let c=0;c<3;c++){
      let shift=0
      for(let j=i;j<i+16;j++){
        mean+=Math.abs(diffs[j][c])
        shift+=diffs[j][c]
      }
      patch=Math.max(patch,Math.abs(shift)/16)
    }
    checks.push({key:id+' '+faces[a]+' / '+faces[b],mean:mean/(span*3),patch})
  }
  assert.equal(checks.length,12)
  return checks
}

test('All twelve edges of every panorama line up, including the arch and open floor',async()=>{
  const checks=[]
  for(const id of [...order,...Object.keys(catalog).filter(k=>k.startsWith('night-')||k==='tripods'||k==='cabinet'||k==='lean')]){
    const atlas=await sharp(path(id,'index')).raw().toBuffer()
    const base=faces.map((_,f)=>{
      const {x,y,n}=region(f)
      return strips(atlas,n,atlasWidth,x,y)
    })
    checks.push(...examine(id+' base',base))
    // A draft front may still be waiting for a matched set of full faces.
    // The viewer fades that front into the complete base at the perimeter.
    if(!catalog[id].full||catalog[id].faces.length!==6){
      assert.ok(!process.env.ATLAS_RELEASE,'Unfinished full-resolution panorama '+id)
      continue
    }
    const images=[]
    for(const [i,key] of faces.entries())
      images.push(catalog[id].faces.includes(key)?await full(id,key):base[i])
    checks.push(...examine(id+' detail',images))
    const states={reactor:['fold'],cabin:['arch','clear','blue'].filter(state=>catalog[state])}[id]||[]
    for(const state of states){
      images[0]=await full(state,'f')
      checks.push(...examine(state,images).filter(row=>row.key.startsWith(state+' f')))
    }
  }
  if(process.env.EDGES)for(const base of [true,false])for(const key of ['mean','patch']){
    const worst=checks.filter(row=>row.key.includes(' base ')===base).toSorted((a,b)=>b[key]-a[key]).slice(0,6)
    console.log(key,worst.map(row=>row.key+' '+row[key].toFixed(1)))
  }
  for(const row of checks){
    // High-resolution pairs sample distinct rays across real texture. In the
    // packed base the two edge colors should match to within codec noise.
    assert.ok(row.mean<(row.key.includes(' base ')?6:12),JSON.stringify(row))
    assert.ok(row.patch<33,JSON.stringify(row))
  }
})
test('Moving symbols stay on the opaque blue part of the curved arch at both tilt limits',async()=>{
  const {data,info:{width,height}}=await sharp(path('blue','f')).removeAlpha().raw().toBuffer({resolveWithObject:true})
  const field=deckLayout.field
  // All strokes fit in ±.3 of a cell. Include clearance for their width
  // and project both slants through the same lens as the still camera.
  for(const tilt of [-.29,.29]){
    for(let col=0;col<3;col++)for(let row=0;row<8;row++){
      for(const i of [-.31,0,.31])for(const j of [-.31,0,.31]){
        const u=(col+.5+i+j*tilt)/3-.5,v=(row+.5+j)/8-.5
        const [a,b,c]=deckRay('cabin',field.x,field.y+u*field.width,field.z+v*field.height)
        const x=Math.floor(width*(1+a/c)/2),y=Math.floor(height*(1-b/c)/2)
        const offset=(y*width+x)*3
        assert.ok(data[offset+2]>data[offset]+125&&data[offset+2]>data[offset+1]+55,
          `Off the blue panel at (${x}, ${y}) in row ${row+1}, column ${col+1}`)
      }
    }
  }
})
