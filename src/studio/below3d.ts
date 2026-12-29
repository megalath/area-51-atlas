import {
  BoxGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial,
  PlaneGeometry, PointLight, RepeatWrapping, ShaderMaterial, Texture, Vector4,
} from 'three'
import {Stage} from './engine'
import {finish} from './finish'
import {elevation, type Sightline} from './sightline'
import {asset} from '../assets'
import {load} from '../ui'

/** Reproject the concrete from the original eye point, leaving the sky and
 * distant skyline at infinity. Ground slopes down 31 mm per 4.178 m slab.
 * The camera travels west, toward the centre of the same pad as the flight. */
function surround(photo:HTMLImageElement,signal:AbortSignal){
  const image=new Texture(photo)
  image.flipY=false
  image.wrapS=RepeatWrapping
  image.needsUpdate=true
  signal.addEventListener('abort',()=>image.dispose(),{once:true})
  const lens=new Vector4()
  const move={value:0},shift={value:0}
  const material=new ShaderMaterial({
    uniforms:{dusk:{value:image},lens:{value:lens},advance:move,shift,gain:{value:1}},
    depthWrite:false,depthTest:false,toneMapped:false,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=vec4(p,0.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D dusk;
      uniform vec4 lens;
      uniform float advance,shift,gain;
      varying vec2 p;
      vec3 stars(vec3 ray){
        // Small, stationary points of light with no longitude seam at the zenith.
        vec2 grid=67.*ray.xz/(1.+max(ray.y,0.));
        vec2 cell=floor(grid);
        vec3 jitter=fract(sin(vec3(dot(cell,vec2(37.,83.)),dot(cell,vec2(12.,59.)),dot(cell,vec2(104.,43.))))*3518.34);
        vec2 offset=fract(grid)-(.2+.6*jitter.xy);
        float px=clamp(.48*length(fwidth(grid)),.033,.16);
        float strength=smoothstep(.988,1.,jitter.z)*smoothstep(.19,.72,ray.y);
        float point=exp(-dot(offset,offset)/(px*px));
        return mix(vec3(.89,.95,1.),vec3(1.,.92,.75),jitter.x)*point*strength*.38;
      }
      void main(){
        float y=(p.y-shift)*lens.y;
        vec3 ray=normalize(vec3(p.x*lens.x,lens.w+y*lens.z,lens.z-y*lens.w));
        float grade=max(0.,-ray.y-.00742*ray.z);
        vec3 dir=normalize(ray+vec3(0.,-.00742,1.)*advance*grade/1.65);
        float u=.5+atan(dir.x,dir.z)*.159154943;
        float v=(.5-asin(clamp(dir.y,-1.,1.))*.318309886)*1.33333333;
        // Avoid an over-blurred line where longitude wraps behind the viewer.
        vec2 uv=vec2(u,v);
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        dx.x-=round(dx.x);
        dy.x-=round(dy.x);
        vec3 color=textureGrad(dusk,uv,dx,dy).rgb;
        if(grade>.0001){
          vec2 ground=ray.xz*1.65/grade-vec2(0.,14.5-advance);
          color*=1.-.245*exp(-dot(ground,ground)*.014);
        }
        gl_FragColor=vec4(color+stars(ray),gain);
      }`,
  })
  const dome=new Mesh(new PlaneGeometry(2,2),material)
  dome.frustumCulled=false
  dome.renderOrder=-1000
  // Dissolve the finished image against the sky in a single overlay.
  // Blending individual surfaces would show the windows through the floor.
  const fade=new ShaderMaterial({
    uniforms:{...material.uniforms,gain:{value:0}},
    vertexShader:material.vertexShader,fragmentShader:material.fragmentShader,
    depthWrite:false,depthTest:false,toneMapped:false,transparent:true,
  })
  const veil=new Mesh(dome.geometry,fade)
  veil.frustumCulled=false
  veil.renderOrder=1000
  return {dome,lens,move,shift,veil,gain:fade.uniforms.gain}
}

/** The four pairs of marker cones stand on the same slabs as the Cycles set.
 * Keep them in 3D so that they move correctly against the distant horizon. */
function cones(){
  const markers=new Group()
  const black=new MeshStandardMaterial({color:0x181e20,roughness:.84})
  const orange=new MeshStandardMaterial({color:0xa23b14,roughness:.75})
  const tape=new MeshStandardMaterial({color:0xdacfb9,roughness:.39})
  const marker=new Group()
  const base=new Mesh(new BoxGeometry(.46,.046,.46),black)
  base.position.y=.023
  marker.add(base)
  for(const [a,b,mat] of [
    [.036,.26,orange],[.26,.35,tape],[.35,.432,orange],[.432,.515,tape],[.515,.67,orange],
  ] as const){
    const top=new Mesh(new CylinderGeometry(.191-.218*b,.191-.218*a,b-a,24),mat)
    top.position.y=(a+b)*.5
    marker.add(top)
  }
  for(let i=0;i<=6;i+=2)for(const sign of [-1,1]){
    const object=marker.clone()
    object.position.set(8.13*sign+.155,.125-i*.031,14.22-4.178*i)
    object.rotation.y=i*1.12+.413*sign
    markers.add(object)
  }
  return markers
}

export async function overhead(root:HTMLElement,signal:AbortSignal,backup:()=>void){
  const stage=new Stage(root,signal,backup)
  const [shape,image]=await Promise.all([stage.fill(true),load(asset('./model/dusk.webp'),'high')])
  if(!shape||signal.aborted)return
  const {scene,camera}=stage
  const {dome,lens,move,shift,veil,gain}=surround(image,signal)
  const lamps=new Group()
  const warm=new DirectionalLight(0xffbb90,1.6)
  warm.position.set(-9,2,-15)
  const cold=new DirectionalLight(0xadc7ff,.86)
  cold.position.set(5,-2,8)
  lamps.add(warm,cold,new HemisphereLight(0xa1bbff,0xbba497,.93))
  for(const side of [-1,1]){
    const source=new PointLight(0xc3dfff,429,55)
    source.position.set(side*31.75,9.3,9.17)
    lamps.add(source)
  }
  scene.add(dome,veil,lamps,cones())
  scene.environmentIntensity=1.1
  scene.environmentRotation.y=1.92-201*Math.PI/180
  stage.renderer.toneMappingExposure=1.16
  finish(shape,signal)
  shape.rotation.y=-201*Math.PI/180
  shape.position.y=elevation
  shape.traverse(o=>{
    if(!(o instanceof Mesh))return
    const m=o.material as MeshStandardMaterial
    if(m.name==='Unpolished silver'){
      m.roughness=.269
      m.metalness=.854
    }
  })
  stage.render=()=>stage.draw()
  return (s:Sightline)=>{
    camera.position.set(0,s.height,s.distance)
    camera.rotation.set(s.pitch,0,0)
    camera.fov=s.fov
    camera.setViewOffset(stage.width,stage.height,0,s.shift,stage.width,stage.height)
    shift.value=2*s.shift/stage.height
    lens.set(s.tanX,s.tanY,Math.cos(s.pitch),Math.sin(s.pitch))
    move.value=s.advance
    shape.visible=s.visibility>0
    veil.visible=s.visibility>0&&s.visibility<1
    gain.value=veil.visible?1-s.visibility:1
    stage.draw()
  }
}
