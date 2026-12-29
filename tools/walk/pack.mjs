/** Encode a complete lightweight scene and a lossless refinement.
 * Both levels have the same spatial chunks, in the same order. */
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {maps} from './preview.mjs'
import {MeshoptEncoder as codec,MeshoptSimplifier as reducer} from 'meshoptimizer'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'

const name=process.argv[2]
if(!['work','bay','evening','bays','coach','angel','oxcart','groom','entry'].includes(name))throw new Error('Unknown set.')
const root=fileURLToPath(new URL('../../',import.meta.url))
const stem=root+'.studio/live/'+name
const layout=JSON.parse(await readFile(stem+'-layout.json','utf8'))
const data=await readFile(stem+'.raw')
let offset=0,parts=[],vertices=0,triangles=0
let reduced=0
const first={...layout,blocks:[]},coarse=[]

function encode(words){
  if(!words.length)return Buffer.alloc(0)
  const copy=new Uint8Array(words.buffer,words.byteOffset,words.byteLength).slice()
  // Meshopt delta codes each channel independently. Store red and blue as
  // signed differences from green, modulo 256. No light precision is lost.
  for(let k=0;k<copy.length;k+=20){
    copy[k+7]=0 // source group ID only used during simplification
    copy[k+12]-=copy[k+13]
    copy[k+14]-=copy[k+13]
  }
  return codec.encodeVertexBufferLevel(copy,copy.length/20,20,3)
}
await Promise.all([codec.ready,reducer.ready])
const slabs=layout.materials.map(m=>['Ramp slabs','Blacktop','Runway','Tar','Faded stripes','Apron red','Centerline','Scuffed rubber marks'].includes(m.name))
const plates=layout.materials.map(m=>m.name==='Copper-colored insets')
const stripes=layout.materials.map(m=>m.name.startsWith('Scuffed stripe')||m.name==='Red floor line')
for(const group of layout.blocks){
  const src=new Uint32Array(data.buffer,data.byteOffset+offset,group.n*5)
  offset+=group.n*20
  const idx=new Uint32Array(data.buffer,data.byteOffset+offset,group.i)
  offset+=idx.byteLength
  const [map,size]=codec.reorderMesh(idx,true,true)
  const dst=new Uint32Array(size*5)
  for(let i=0;i<map.length;i++){
    const to=map[i]*5
    for(let j=0;j<5;j++)dst[to+j]=src[i*5+j]
  }
  const ib=codec.encodeIndexBuffer(new Uint8Array(idx.buffer,idx.byteOffset,idx.byteLength),group.i,4)
  // In motion, slower machines can draw a smaller set of triangles from the
  // same lit vertices. Preserve the outline and thin openings of the hull.
  const p=new Float32Array(size*3)
  const v=new Uint16Array(dst.buffer)
  for(let k=0;k<size;k++)for(let a=0;a<3;a++)p[k*3+a]=v[k*10+a]*group.step[a]
  const hull=['shell','passage','inside','below','grid','arch'].includes(group.key)
  const main=group.key==='set'
  // Retain close clearances and the frame around the hatch. Far terrain
  // and the roofs outside the walking envelope have a coarser first pass.
  const field=name==='groom'
  const ramp=group.key==='outer'
  const busy=name==='entry'||name==='bays'||name==='bay'||name==='evening'||name==='oxcart'
  // The camera can approach the seats and emitter bores within centimetres.
  // Use the same close geometry in the first panorama-to-walk handoff and VR.
  const room=group.key==='inside',below=group.key==='below'
  const ratio=room?.386:below?.35:hull?.246:field?.098:!main?(ramp?.074:.091):busy?.146:.176
  const epsilon=room?.0072:below?.011:hull?.019:field?.054:name==='work'?.028:main?(busy?.051:.046):group.key==='roof'?.22:.172
  // Simplification can reduce a flat stencil to a single broken triangle,
  // however small the error limit. Keep printed faces and hull markings intact.
  const bytes=new Uint8Array(dst.buffer)
  const fixed=[],body=[]
  for(let i=0;i<idx.length;i+=3){
    const k=idx[i]*20
    const tag=layout.sections[bytes[k+7]]
    // A narrow mast can have less area than the light it supports.
    const a=p[idx[i]*3+2],b=p[idx[i+1]*3+2],c=p[idx[i+2]*3+2]
    const mast=group.key==='outer'&&Math.max(a,b,c)-Math.min(a,b,c)>3
    // Preserve the top of each paving slab. Moving a perimeter point to
    // the underside lets the blacktop show through a long triangle.
    const slab=slabs[bytes[k+6]]&&bytes[k+10]>218
    const marking=stripes[bytes[k+6]]
    // At the driver's eye even a centimetre error can lose the instrument
    // pointers, wipers or a spoke of the steering wheel.
    let controls=false
    if(name==='coach'){
      const x=group.base[0]+p[idx[i]*3],y=group.base[1]+p[idx[i]*3+1],z=group.base[2]+a
      controls=(y>4.76&&z>1.51&&z<2.77)||(x<0&&y>3.78&&y<4.51&&z>1.24&&z<1.92)
    }
    // Preserve the downward camera housing, door handle and reveal.
    if(name==='entry'){
      const x=group.base[0]+p[idx[i]*3],y=group.base[1]+p[idx[i]*3+1]
      controls=x>-1.04&&Math.abs(y)<.961
    }
    // The wafer-thin hexagonal cell walls collapse before their edges
    // when simplified. The grid moves at eye level during the descent.
    // A tiny plate or a section of the centre tube must not disappear
    // as the visitor changes from a still to a moving view.
    const craft=tag==='Reactor'||group.key==='arch'||group.key==='grid'||plates[bytes[k+6]]
    const dest=tag==='Print'||tag==='Flag'||craft||mast||slab||marking||controls?fixed:body
    dest.push(idx[i],idx[i+1],idx[i+2])
  }
  const [indices]=body.length?reducer.simplify(new Uint32Array(body),p,3,3*Math.round(body.length*ratio/3),epsilon,['Permissive','ErrorAbsolute','Prune']):[new Uint32Array()]
  const alt=new Uint32Array(indices.length+fixed.length||idx.length)
  if(indices.length||fixed.length){alt.set(indices);alt.set(fixed,indices.length)}
  else alt.set(idx)
  // Compact the same reduced mesh for independent first paint. The high
  // resolution download is optional and never delays a walk or a teleport.
  const low=alt.slice()
  const [remap,count]=codec.reorderMesh(low,true,true)
  const compact=new Uint32Array(count*5)
  const more=new Uint32Array((size-count)*5)
  const reuse=new Uint32Array(size)
  let appended=0
  for(let i=0;i<size;i++){
    if(remap[i]<count){
      reuse[i]=remap[i]+1
      for(let k=0;k<5;k++)compact[remap[i]*5+k]=dst[i*5+k]
    }else{
      for(let k=0;k<5;k++)more[appended++]=dst[i*5+k]
    }
  }
  if(appended!==more.length)throw new Error('Inconsistent refinement')
  const cv=encode(compact),vb=encode(more)
  const links=codec.encodeVertexBufferLevel(new Uint8Array(reuse.buffer),size,4,3)
  const ci=codec.encodeIndexBuffer(new Uint8Array(low.buffer,low.byteOffset,low.byteLength),low.length,4)
  first.blocks.push({...group,n:count,i:low.length,vb:cv.length,ib:ci.length})
  coarse.push(cv,ci)
  reduced+=alt.length/3
  group.rb=links.length
  group.n=size
  group.vb=vb.length
  group.ib=ib.length
  vertices+=size
  triangles+=group.i/3
  parts.push(links,vb,ib)
}
if(offset!==data.length)throw new Error('Unexpected end of mesh data')
const out=root+'public/walk/'
// A partial CDN update must never join data from different scenes.
const signature=createHash('sha256').update(JSON.stringify(first))
for(const piece of coarse)signature.update(piece)
first.baseID=layout.baseID=signature.digest('hex').slice(0,16)
async function save(suffix,info,arrays){
  const meta=Buffer.from(JSON.stringify(info))
  const magic=Buffer.alloc(8)
  magic.write(suffix?'A51Q':'A51D')
  magic.writeUInt32LE(meta.length,4)
  // Walk data is served as opaque bytes on static hosts. The outer stream
  // removes repetitions across independently compressed spatial blocks.
  const file=gzipSync(Buffer.concat([magic,meta,...arrays]),{level:9})
  await writeFile(out+name+suffix+'.bin',file)
  return file.length
}
const size=await save('',layout,parts)
const light=await save('-quick',first,coarse)
await maps([name])
console.log(name,vertices,'vertices',triangles,'triangles',reduced,'in motion',size,'bytes, first view',light)
