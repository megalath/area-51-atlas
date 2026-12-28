/** Compress the independent spatial chunks of the walking set. */
import sharp from 'sharp'
import {MeshoptEncoder as codec,MeshoptSimplifier as reducer} from 'meshoptimizer'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'

const name=process.argv[2]
if(!['work','bay','coach','angel','oxcart','groom'].includes(name))throw new Error('Unknown set.')
const root=fileURLToPath(new URL('../../',import.meta.url))
const stem=root+'.studio/live/'+name
const layout=JSON.parse(await readFile(stem+'-layout.json','utf8'))
const data=await readFile(stem+'.raw')
let offset=0,parts=[],vertices=0,triangles=0
let reduced=0
const first={...layout,blocks:[]},coarse=[]
await Promise.all([codec.ready,reducer.ready])
const slabs=layout.materials.map(m=>['Ramp slabs','Blacktop','Runway','Tar','Faded stripes','Apron red','Centerline','Scuffed rubber marks'].includes(m.name))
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
  const vb=codec.encodeVertexBufferLevel(new Uint8Array(dst.buffer),size,20,3)
  const ib=codec.encodeIndexBuffer(new Uint8Array(idx.buffer,idx.byteOffset,idx.byteLength),group.i,4)
  // In motion, slower machines can draw a smaller set of triangles from the
  // same lit vertices. Preserve the outline and thin openings of the hull.
  const p=new Float32Array(size*3)
  const v=new Uint16Array(dst.buffer)
  for(let k=0;k<size;k++)for(let a=0;a<3;a++)p[k*3+a]=v[k*10+a]*group.step[a]
  const hull=['shell','passage','inside','below','grid','arch'].includes(group.key)
  const main=group.key==='set'
  const ratio=hull?.246:name==='groom'?.143:main?.176:.132
  const epsilon=hull?.019:name==='work'?.028:main?.046:group.key==='roof'?.176:.112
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
    // At the driver's eye even a centimetre error can lose the instrument
    // pointers, wipers or a spoke of the steering wheel.
    let controls=false
    if(name==='coach'){
      const x=group.base[0]+p[idx[i]*3],y=group.base[1]+p[idx[i]*3+1],z=group.base[2]+a
      controls=(y>4.76&&z>1.51&&z<2.77)||(x<0&&y>3.78&&y<4.51&&z>1.24&&z<1.92)
    }
    const dest=tag==='Print'||tag==='Flag'||mast||slab||controls?fixed:body
    dest.push(idx[i],idx[i+1],idx[i+2])
  }
  const [indices]=reducer.simplify(new Uint32Array(body),p,3,3*Math.round(body.length*ratio/3),epsilon,['Permissive','ErrorAbsolute','Prune'])
  const alt=new Uint32Array(indices.length+fixed.length||idx.length)
  if(indices.length||fixed.length){alt.set(indices);alt.set(fixed,indices.length)}
  else alt.set(idx)
  const lod=codec.encodeIndexBuffer(new Uint8Array(alt.buffer,alt.byteOffset,alt.byteLength),alt.length,4)
  // Compact the same reduced mesh for independent first paint. The high
  // resolution download is optional and never delays a walk or a teleport.
  const low=alt.slice()
  const [remap,count]=codec.reorderMesh(low,true,true)
  const compact=new Uint32Array(count*5)
  for(let i=0;i<remap.length;i++){
    if(remap[i]>=count)continue
    for(let k=0;k<5;k++)compact[remap[i]*5+k]=dst[i*5+k]
  }
  const cv=codec.encodeVertexBufferLevel(new Uint8Array(compact.buffer),count,20,3)
  const ci=codec.encodeIndexBuffer(new Uint8Array(low.buffer,low.byteOffset,low.byteLength),low.length,4)
  first.blocks.push({...group,n:count,i:low.length,vb:cv.length,ib:ci.length,lo:0,lb:0})
  coarse.push(cv,ci)
  reduced+=alt.length/3
  group.lo=alt.length
  group.lb=lod.length
  group.n=size
  group.vb=vb.length
  group.ib=ib.length
  vertices+=size
  triangles+=group.i/3
  parts.push(vb,ib,lod)
}
if(offset!==data.length)throw new Error('Unexpected end of mesh data')
const out=root+'public/walk/'
async function save(suffix,info,arrays){
  const meta=Buffer.from(JSON.stringify(info))
  const magic=Buffer.alloc(8)
  magic.write('A51W')
  magic.writeUInt32LE(meta.length,4)
  const file=Buffer.concat([magic,meta,...arrays])
  await writeFile(out+name+suffix+'.bin',file)
  return file.length
}
const size=await save('',layout,parts)
const light=await save('-quick',first,coarse)
for(const [file,width] of [[name+'-props',1024],['floor',576],['grain',384],['tuff',480]]){
  await sharp(out+file+'.webp').resize({width,withoutEnlargement:true})
    .webp({quality:77,effort:5}).toFile(out+file+'-quick.webp')
}
console.log(name,vertices,'vertices',triangles,'triangles',reduced,'in motion',size,'bytes, first view',light)
