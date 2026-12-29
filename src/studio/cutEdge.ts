import {BufferGeometry,DoubleSide,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial} from 'three'

/** LV26 describes a jagged cut. The trace, depth and wear below are our
 * interpretation. Keep the underside covered. No internal parts are known. */
export function cutEdge(){
  const root=new Group()
  const n=224,turn=Math.PI*2/n
  // An uneven lip around a rounded rectangle, in metres. Offset every
  // section with the same contour sample to keep the metal continuous.
  let seed=1989
  function sample(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296-.5
  }
  const rim=Array.from({length:n},(_,i)=>{
    const t=i*turn,c=Math.cos(t),s=Math.sin(t)
    const r=(c**6+s**6)**(-1/6)
    const jag=.0031*Math.sin(t*18)+.0028*Math.sin(t*9)+.0044*sample()
    const z=.038+.008*Math.sin(t*5)+.006*Math.cos(t*11)+.003*Math.sin(t*23)+.023*sample()+.006*sample()
    return {x:c*r,y:s*r,z,jag}
  })
  // Each row has an inward offset, a fraction of the rough cut height,
  // an absolute height offset and the strength of the side corrugation.
  type Row=[number,number,number,number]
  function surface(rows:Row[],color:number,metalness:number,roughness:number,cap=false){
    const coordinates:number[]=[],index:number[]=[]
    for(const [inset,scale,dy,rough] of rows){
      for(const {x,y,z,jag} of rim){
        const a=inset-jag*rough
        coordinates.push(x*(.291-a),dy+scale*z,y*(.254-a))
      }
    }
    for(let row=0;row<rows.length-1;row++)for(let i=0;i<n;i++){
      const a=row*n+i,b=row*n+(i+1)%n
      index.push(a,a+n,b,b,a+n,b+n)
    }
    if(cap){
      const last=n*(rows.length-1),center=coordinates.length/3
      coordinates.push(0,rows.at(-1)![2],0)
      for(let i=0;i<n;i++)index.push(center,last+(i+1)%n,last+i)
    }
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(coordinates,3))
    geometry.setIndex(index)
    geometry.computeVertexNormals()
    const surface=new MeshStandardMaterial({color,roughness,metalness,side:DoubleSide})
    if(cap)surface.envMapIntensity=.18
    root.add(new Mesh(geometry,surface))
  }
  const edge:Row=[.009,1,-.004,1],back:Row=[.032,1,-.005,1]
  surface([[-.007,0,-.003,0],[.004,0,.007,.12],[.009,.65,.001,.44],edge],0x817d79,.66,.32)
  surface([edge,[.012,1,.001,1],[.016,1,.003,1],[.026,1,-.001,.78],back],0xbfb2a5,.72,.25)
  const inner:Row=[.042,0,.003,.27]
  surface([back,[.036,.47,.001,.43],inner],0x453e3a,.69,.56)
  surface([inner,[.052,.031,.003,.18],[.066,.018,.007,.21],[.078,.012,.008,.15],[.11,0,.009,0]],0x161c21,.74,.67,true)
  root.visible=false
  return root
}
