import {
  PointLight, Color, DirectionalLight, DoubleSide, HemisphereLight, Mesh, Plane, PlaneGeometry, ShaderMaterial,
  Vector3, Box3, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, type MeshStandardMaterial,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { finish } from './finish'
import { Stage } from './engine'
import { $, $$, ease, animate, reduced } from '../ui'
import { diameter, length, baseline, ratio } from '../diameters'
import { rad } from '../space'
import type { Inspection, Mode } from './index'
import type { Orbit } from './links'

const radius=7.9248
const deck=1.82
const height=4.8768
const shift:Record<string,number>={
  'Upper hull':5.1, Flag:5.1, 'Inner arches':2.59, Sill:.18, 'Amplifier heads':.66, 'Inspection block':.66,
  Seats:.68, Reactor:.68, 'Middle deck':-.03, Hatch:-.03, Emitters:-1.22,
  'Lower lining':-2.38, Belly:-2.66,
}
const planeSections=['Upper hull','Belly','Flag','Inner arches','Sill','Lower lining']

function floor(){
  const mat=new ShaderMaterial({
    transparent:true,depthWrite:false,side:DoubleSide,
    uniforms:{light:{value:new Color('#a5c2cd')},sundown:{value:{x:0,y:0,z:0}},visibility:{value:1}},
    vertexShader:`varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 p;
      uniform vec3 light;
      uniform float visibility;
      float rule(float x,float aa,float w){return 1.-smoothstep(0.,aa+w,abs(x));}
      void main(){
        float r=length(p);
        float d=max(.002,fwidth(r));
        float t=atan(p.y,p.x)*57.2957795;
        float spokes=abs(fract(t/3.+.5)-.5);
        float major=abs(fract(t/30.+.5)-.5);
        float grad=exp(-.0072*r*r);
        float contact=exp(-.043*r*r)+.36*exp(-.119*r*r);
        float tick=(1.-smoothstep(.003,.052,spokes))*rule(r-8.97,d,.19);
        tick+=.57*(1.-smoothstep(.0,.012,major))*rule(r-9.06,d,.41);
        float lines=.24*rule(r-8.8,d,.015)+.093*rule(r-9.23,d,.013)+.28*tick;
        lines+=.1*rule(r-12.7,d,.019)+.075*rule(r-17.13,d,.024);
        lines+=.025*grad*rule(mod(r+.5,1.)-.5,d,.017);
        float alpha=grad*.32+min(.83,contact)+lines;
        vec3 c=mix(light*.09,vec3(.0006,.001,.002),clamp(contact*1.6,0.,1.));
        c+=light*lines*.59;
        gl_FragColor=vec4(c,clamp(alpha,0.,.95)*visibility);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const disk=new Mesh(new PlaneGeometry(102,102),mat)
  disk.rotation.x=-Math.PI/2
  return disk
}

export async function inspect(root:HTMLElement,signal:AbortSignal,backup:()=>void):Promise<Inspection|undefined>{
  const stage=await Stage.create(root,signal,backup)
  const filled=await stage.fill(false)
  if(!filled)return
  const model=filled
  const separation=finish(model,signal)
  const {camera,scene,canvas}=stage
  const iso=new OrbitControls(camera,canvas)
  signal.addEventListener('abort',()=>iso.dispose(),{once:true})
  iso.minPolarAngle=.035
  iso.maxPolarAngle=Math.PI-.045
  iso.minDistance=10
  iso.maxDistance=72
  iso.enablePan=false
  iso.enableDamping=!reduced()
  // End residual movement promptly on slower machines, so a still can
  // replace the interactive image even after a small trackpad gesture.
  iso.dampingFactor=root.classList.contains('software')?.275:.136
  iso.rotateSpeed=.643
  iso.zoomSpeed=1.08
  scene.environmentRotation.y=.53
  scene.environmentIntensity=.78
  stage.renderer.toneMappingExposure=.778
  const key=new DirectionalLight(0xffe4c9,1.07)
  const back=new DirectionalLight(0xaddbff,1.97)
  const low=new DirectionalLight(0xb0ddff,.51)
  key.position.set(-8,14,9)
  back.position.set(7,4,-9)
  low.position.set(5,-8,7)
  const ground=floor()
  scene.add(ground,key,back,low,new HemisphereLight(0xe2f4ff,0x636c79,stage.lit?.24:2))
  const tungsten=new PointLight(0xffcd8d,0,4)
  const work=new PointLight(0x8ed2ff,0,4.5)
  const underside=new PointLight(0xb5dbff,0,5)
  scene.add(tungsten,work,underside)
  const plane=new Plane(new Vector3(0,0,-1),9)
  const layers=model.children.map(child=>{
    const name=child.userData.section
    if(planeSections.includes(name)){
      child.traverse(obj=>{
        if(obj instanceof Mesh){
          const m=obj.material as MeshStandardMaterial
          m.clippingPlanes=[plane]
          m.clipShadows=true
        }
      })
    }
    return {child,base:child.position.y,dy:shift[name]||0}
  })
  // The interview identifies no particular block. Use the near one to
  // show the difference. The dashed line is an annotation on the study.
  const block=layers.find(l=>l.child.userData.section==='Inspection block')!
  const center=new Box3().setFromObject(block.child,true).getCenter(new Vector3())
  const vertices:number[]=[]
  const indices:number[]=[]
  // Thin dashed ribbon. Use geometry so the annotation remains visible
  // when viewed obliquely and at high pixel ratios.
  function dash(x:number,z:number,c:number,s:number,half:number){
    const n=vertices.length/3
    for(const t of [-half,half])for(const r of [-.019,.019]){
      vertices.push(x+c*t-s*r,0,z+s*t+c*r)
    }
    indices.push(n,n+1,n+2,n+1,n+3,n+2)
  }
  for(const sign of [-1,1]){
    for(let i=-2;i<=2;i++)dash(i*.087,sign*.2565,1,0,.0325)
    for(let i=-1.5;i<=1.5;i++)dash(sign*.293,i*.092,0,1,.034)
    for(const side of [-1,1])dash(.268*sign,.229*side,.707,-sign*side*.707,.05)
  }
  const marker=new BufferGeometry()
  marker.setAttribute('position',new Float32BufferAttribute(vertices,3))
  marker.setIndex(indices)
  const frame=new Mesh(marker,new MeshBasicMaterial({color:0xff671c,side:DoubleSide,toneMapped:false}))
  frame.position.copy(center)
  frame.rotation.y=Math.atan2(-center.z,center.x)
  frame.visible=false
  scene.add(frame)
  let removed=0,revision=0
  const finishes:MeshStandardMaterial[]=[]
  block.child.traverse(obj=>{if(obj instanceof Mesh)finishes.push(obj.material)})
  let mode:Mode='Exterior'
  let spread=0,cut=0,measure=false,version=0
  let selected=baseline,resize=0
  const loc=new Vector3()
  const ui=$('.model-guides',root)
  const pins=$$<HTMLButtonElement>('.part',ui)
  const svg=ui.querySelector('svg')!
  const width=$('.dim.width',ui),elevation=$('.dim.height',ui)
  function project(point:Vector3){
    loc.copy(point).project(camera)
    return {x:(1+loc.x)*stage.width*.5,y:(1-loc.y)*stage.height*.5}
  }
  const right=new Vector3()
  const front=new Vector3()
  const pole=new Vector3(0,1,0)
  const focus=new Vector3()
  const aim=new Vector3()
  function showMarkers(){
    for(const p of pins)p.hidden=true
    const w=stage.width,h=stage.height
    const thin=h<520
    const onPhone=w<705
    const extra=mode==='Exterior'?0:thin?32:onPhone?47:0
    const top=(thin?74:onPhone?145:113)+extra
    const bottom=h-(thin?65:onPhone?134:112)
    const picked:{x:number,y:number}[]=[]
    function place(k:number,pos:Vector3,dir=1){
      const p=pins[k]
      const {x,y}=project(pos)
      if(y<top||y>bottom||x<16||x>w-16||measure)return
      const long=w>=640
      if(x<157)dir=1
      if(x>w-157)dir=-1
      if(picked.some(last=>Math.abs(y-last.y)<(long?50:34)&&Math.abs(x-last.x)<(long?236:75)))return
      picked.push({x,y})
      p.hidden=false
      p.classList.toggle('to-left',dir<0)
      p.style.transform='translate('+x+'px,'+y+'px)'
    }
    const rim=(h:number,v:number,y:number)=>new Vector3(0,y,0).addScaledVector(front,v).addScaledVector(right,h)
    if(mode==='Exterior'){
      place(0,rim(-5.04,3.13,2.71),-1)
      if(camera.position.y>1.21){
        place(1,rim(.643,2.39,4.34))
        if(front.x*.81+front.z*.59>.43)place(2,new Vector3(5.892,deck+.22,4.27))
      }
    }else if(mode==='Cutaway'){
      place(3,new Vector3(0,2.126,0),1)
      place(4,rim(-1.7,.12,.927),-1)
      place(6,rim(-1,.04,4.216),-1)
    }else{
      place(7,rim(-1,.11,deck+.307+spread*.68),-1)
      place(4,rim(1.61,.27,.99-spread*1.22))
      place(6,rim(1.98,.75,4.36+spread*5.1))
      place(5,rim(3,.66,deck-.03*spread))
    }
    svg.toggleAttribute('hidden',!measure)
    width.hidden=elevation.hidden=!measure
    if(!measure)return
    // The apparent extremes of a circular lip are the two tangent points.
    // Perspective makes them slightly wider than the projected centre line.
    const r=radius*model.scale.x
    const distance=camera.position.distanceTo(iso.target)
    const pitch=(camera.position.y-iso.target.y)/distance
    const d=distance+(iso.target.y-1.872)*pitch
    const offset=r*r*Math.sqrt(Math.max(0,1-pitch*pitch))/Math.max(r,d)
    const edge=Math.sqrt(Math.max(0,r*r-offset*offset))
    const a=project(rim(-edge,offset,1.872)),b=project(rim(edge,offset,1.872))
    const cap=project(new Vector3(0,height,0)),base=project(new Vector3(0,0,0))
    const line=Math.min(bottom-(onPhone&&!thin?98:25),base.y+Math.min(93,Math.max(48,(bottom-base.y)*.59)))
    const referenceRadius=radius*ratio(2)
    const along=referenceRadius**2*Math.sqrt(Math.max(0,1-pitch*pitch))/Math.max(referenceRadius,d)
    const limit=project(rim(Math.sqrt(Math.max(0,referenceRadius**2-along**2)),along,1.872)).x
    const bar=Math.min(w-19,limit+(w-limit)*(onPhone&&!thin?.51:.305))
    const cx=(a.x+b.x)/2
    const cy=(cap.y+base.y)/2
    const metric=root.classList.contains('metric')
    const size=Math.abs(cap.y-base.y)
    const stature=size*1.78/height
    const personX=(w-limit)*.656
    // A 1.78 m scale figure in the vertical reference plane, drawn at the same projection.
    const figure=personX>.19*stature+13&&size>=73&&line>base.y+17?`
      <g fill="#cad5dc" fill-opacity=".74" stroke="none" transform="translate(${personX} ${base.y-stature}) scale(${stature/100})">
        <path d="M-5 7Q-6 0 0 0Q6 0 5 7L3 12V15L11 18Q15 20 14 36L16 49Q17 56 13 56L11 49L10 37L8 31L9 52L7 75L6 95L10 98V100H1L0 71L-1 55L-2 73L-4 100H-12V98L-9 95L-10 76L-9 44L-8 33L-13 49L-14 55L-17 54L-16 45L-13 34L-13 22Q-12 17 -3 15L-3 12Z"/>
        <path stroke="#a2aeb4" stroke-width="1" d="M-24 100H24"/>
      </g>`:''
    elevation.hidden=size<44||bar>w-17||((w>735||thin)&&bar>w-93)
    svg.innerHTML=`${figure}<path stroke-opacity=".44" stroke-dasharray="2 4" d="M${a.x} ${a.y}V${line+6}M${b.x} ${b.y}V${line+6}M${cap.x} ${cap.y}H${bar+6}M${base.x} ${base.y}H${bar+6}"/>
      <path d="M${a.x} ${line}H${b.x}M${a.x} ${line-7}v14M${b.x} ${line-7}v14M${bar} ${cap.y}V${base.y}M${bar-7} ${cap.y}h14M${bar-7} ${base.y}h14"/>`
    width.textContent=diameter(selected,metric)
    elevation.textContent=length(16,metric)
    width.style.left=cx+'px'
    width.style.top=line+'px'
    elevation.style.left=bar+'px'
    elevation.style.top=cy+'px'
  }
  function layout(){
    const w=stage.width,h=stage.height
    if(!w||!h)return
    const narrow=w/h<1.02
    const distance=28
    const margin=narrow?.87:.775
    const wide=radius*2/(margin-.111*Number(measure))*(h/w)
    const high=measure?Math.max(13.8,4.88*h/Math.max(120,h*.50-95)):11.9+spread*11
    camera.fov=2*Math.atan(Math.max(wide,high)*.5/distance)/rad
    camera.updateProjectionMatrix()
    front.copy(camera.position).sub(iso.target)
    front.y=0
    front.normalize()
    right.crossVectors(pole,front)
    separation.value=spread
    const access=Math.max(spread,cut)
    stage.renderer.toneMappingExposure=.851+access*.128
    tungsten.intensity=access*6.67
    work.intensity=access*6.1
    underside.intensity=access*4.42
    tungsten.position.set(.87,3.33+spread,-1.03)
    work.position.set(-1.74,3.1+spread,1.43)
    underside.position.set(.43,1.19-spread,1.01)
    plane.normal.copy(front).negate()
    plane.constant=9.3-cut*9.25
    for(const layer of layers)layer.child.position.y=layer.base+layer.dy*spread
    const blockFade=mode==='Exterior'?0:removed
    block.child.position.y+=.174*blockFade
    block.child.visible=blockFade<.999
    frame.visible=blockFade>.3
    frame.position.y=deck+.012+spread*.66
    for(const m of finishes){
      m.opacity=1-blockFade
      const partial=blockFade>0&&blockFade<1
      if(m.transparent!==partial){m.transparent=partial;m.needsUpdate=true}
      m.emissive.setHex(0xff7623)
      m.emissiveIntensity=partial?Math.sin(Math.PI*blockFade)*.58:0
    }
    ground.position.y=-.053-2.66*spread
    ground.material.uniforms.visibility.value=Math.min(1,Math.max(0,(camera.position.y-ground.position.y)/2.25))
    stage.draw({kind:'study',spread,cut,scale:model.scale.x})
    showMarkers()
  }
  stage.render=()=>{
    iso.update()
    layout()
  }
  iso.addEventListener('start',()=>{version++})
  iso.addEventListener('change',()=>stage.schedule())
  function stopDrag(){
    const damping=iso.enableDamping
    iso.enableDamping=false
    iso.update()
    iso.enableDamping=damping
  }
  function arrange(newMode:Mode,instant=false,orbit?:Orbit){
    mode=newMode
    root.dataset.layer=mode
    if(mode!=='Exterior')root.classList.add('orbiting')
    const n=++version
    const up=Number(mode==='Exploded')
    const section=Number(mode==='Cutaway')
    const start={spread,cut,pos:camera.position.clone(),pivot:iso.target.clone()}
    const alpha=orbit?orbit[0]*rad:measure?0:section?.156:up?.138:.321
    const tilt=orbit?orbit[1]*rad:measure?.045:up?.103:section?.117:.232
    const aspect=stage.width/Math.max(stage.height,1)
    const narrow=Math.min(1,Math.max(0,(1.05-aspect)*1.9))
    const distance=orbit?.[2]??(section?26-10*narrow:up?28-8*narrow:28)
    const dest=new Vector3(0,2.24+up*1.38,0)
    const toward=new Vector3().setFromSphericalCoords(distance,Math.PI*.5-tilt,alpha).add(dest)
    stopDrag()
    canvas.style.pointerEvents='none'
    void animate(instant?0:660,t=>{
      if(n!==version||signal.aborted)return false
      const k=ease(t)
      spread=start.spread+(up-start.spread)*k
      cut=start.cut+(section-start.cut)*k
      focus.lerpVectors(start.pivot,dest,k)
      // Rotate about the target, retaining a nonzero radius through the transition.
      aim.lerpVectors(start.pos,toward,k).sub(focus)
      if(aim.length()<10)aim.y+=13*Math.sin(k*Math.PI)
      aim.setLength(start.pos.distanceTo(start.pivot)*(1-k)+distance*k)
      camera.position.copy(aim).add(focus)
      iso.target.copy(focus)
      iso.update()
      stage.schedule()
    }).then(()=>{if(n===version)canvas.style.pointerEvents=''})
  }
  // First draw is scheduled for the next frame. A shared transform can be
  // installed now, before the default position would ever reach the screen.
  arrange(mode,true)
  return {
    set(next,saved){
      if(saved){
        measure=saved.measure!==undefined
        selected=saved.measure??baseline
        model.scale.x=model.scale.z=ratio(selected)
      }
      arrange(next,!!saved,saved?.orbit)
    },
    blocks(value,instant=false){
      const v=++revision,from=removed
      if(instant||from===+value){
        removed=+value
        stage.schedule()
        return
      }
      void animate(394,t=>{
        if(signal.aborted||revision!==v)return false
        removed=from+(+value-from)*ease(t)
        stage.schedule()
      })
    },
    focusBlocks(){arrange(mode,false,[-22,mode==='Exploded'?17:13,mode==='Exploded'?10.1:12.3])},
    orbit(){
      return [iso.getAzimuthalAngle()/rad,90-iso.getPolarAngle()/rad,iso.getDistance()]
    },
    reset(){arrange(mode)},
    spin(x,y){iso.rotateLeft(-x*.144);iso.rotateUp(-y*.092);iso.update();stage.schedule()},
    zoom(scale){iso.dollyIn(1/scale);iso.update();stage.schedule()},
    measure(on,index){
      if(on!==measure){
        measure=on
        if(on)arrange('Exterior')
      }
      if(selected!==index){
        selected=index
        const n=++resize,start=model.scale.x,end=ratio(index)
        void animate(on?420:0,t=>{
          if(signal.aborted||n!==resize)return false
          model.scale.x=model.scale.z=start+(end-start)*ease(t)
          stage.schedule()
        })
      }
      stage.schedule()
    },
  }
}
