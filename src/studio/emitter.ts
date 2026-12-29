import {
  CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshStandardMaterial,
  Shape, ShapeGeometry, SphereGeometry, Vector2, type BufferGeometry,
} from 'three'
import spec from '../../tools/studio/emitter.json' with {type:'json'}
import type {Cylinder} from './links'

/** The profile is shared with the cabin render. The section removes four
 * illustrative plates. It is not a drawing of a recovered component. */
export function emitterSection(){
  const assembly=new Group(),front=new Group(),section=new Group(),core=new Group()
  assembly.add(front,section,core)
  const metal=(color:number,metalness:number,roughness:number)=>new MeshStandardMaterial({
    color,metalness,roughness,side:DoubleSide,envMapIntensity:1.22,
  })
  const plating=metal(0x424b50,.69,.31)
  const lining=metal(0x1b2228,.32,.51)
  lining.envMapIntensity=.36
  const brushed=metal(0xb1b6b5,.81,.22)
  const copper=metal(0xb86b40,.78,.36)
  const milled=metal(0xb85f32,.59,.35)
  const band=metal(0x677580,.79,.27)
  function add(group:Group,geometry:BufferGeometry,material:MeshStandardMaterial,y=0){
    const mesh=new Mesh(geometry,material)
    mesh.position.y=y
    group.add(mesh)
    return mesh
  }
  const revolve=(profile:number[][],segments:number,start=0,span=2*Math.PI)=>
    new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),segments,start,span)
  const step=2*Math.PI/spec.plates
  const gap=spec.gap
  const opening=step*2
  const slab=[...spec.plate,spec.plate[0]]
  // Short copper-colored plates on the inner wall per Lazar, JRE #2479.
  // Connect each column behind the dark liner, outside the visible bore.
  const tiles=spec.insets,[base,rim]=tiles.radii
  const column=Array.from({length:tiles.rows},(_,j)=>{
    const top=tiles.top-tiles.pitch*j,end=top-tiles.height
    return [[base,top],[rim,top-.004],[rim,end+.004],[base,end]]
  }).flat()
  for(let i=-2;i<spec.plates-2;i++){
    add(i<2?front:assembly,revolve(column,8,step*i+tiles.gap,step-tiles.gap*2),copper)
    add(i<2?front:assembly,revolve(slab,11,step*i+gap,step-gap*2),plating)
  }
  const rear=2*Math.PI-2*opening
  for(const [group,begin,span,n] of [[front,-opening,opening*2,32],[assembly,opening,rear,64]] as const){
    add(group,revolve([...spec.liner,spec.liner[0]],n,begin,span),lining)
    for(const y of [-1.186,-.051]){
      add(group,revolve([[.3,y-.003],[.303,y-.002],[.303,y+.002],[.3,y+.003]],n,begin,span),band)
    }
  }
  // Vendittelli described the discarded solid draft as copper. The color
  // in either version illustrates appearance alone.
  const filled=[[0,-spec.length],[.28,-spec.length],[.28,-.033],[0,-.033]]
  add(core,revolve(filled,64,opening,rear),copper)
  function face(group:Group,profile:number[][],material:MeshStandardMaterial,angle:number){
    const shape=new Shape(profile.map(([r,y])=>new Vector2(r,y)))
    add(group,new ShapeGeometry(shape),material).rotation.y=angle-Math.PI/2
  }
  for(const angle of [opening,-opening]){
    face(section,spec.liner,brushed,angle)
    face(core,filled,milled,angle)
  }
  const stem=[[0,spec.pipeEnd],[spec.pipeRadius-.005,spec.pipeEnd],[spec.pipeRadius,spec.pipeEnd+.005],
    [spec.pipeRadius,.15],[0,.15]]
  add(assembly,revolve(stem,48),brushed)
  add(assembly,new SphereGeometry(.101,36,20),band,.066)
  add(assembly,new CylinderGeometry(.072,.08,.128,48),brushed,.167)
  assembly.name='Emitter section'
  assembly.position.y=2.52
  assembly.visible=false
  return {
    assembly,projection:-spec.pipeEnd,
    show(state?:Cylinder){
      assembly.visible=!!state
      front.visible=state==='shell'
      section.visible=state!=='shell'
      core.visible=state==='solid'
    },
  }
}
