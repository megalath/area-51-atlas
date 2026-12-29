import {AdditiveBlending, DirectionalLight, HemisphereLight, Mesh, PlaneGeometry, PointLight, ShaderMaterial} from 'three'
import { Stage } from './engine'
import { finish } from './finish'
import { align, type DrawFlight } from './flightPath'

function plane(light:boolean){
  const material=new ShaderMaterial({
    depthWrite:false,transparent:true,
    uniforms:{gain:{value:1},blur:{value:.01},ground:{value:0}},
    vertexShader:`
      varying vec2 p;
      void main(){
        p=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 p;
      uniform float gain,blur,ground;
      void main(){
        float r=length(p);
        ${light?`
          float halo=.6*exp(-4.61*r*r)+.076*exp(-1.9*r*r);
          halo*=1.-smoothstep(.6,1.,r);
          gl_FragColor=vec4(.12,.56,.995,halo*gain);
        `:`
          float field=1.-smoothstep(.672-blur,.672+blur,r);
          float umbra=.61*field+.28*exp(-6.8*r*r);
          float contact=ground*.34*exp(-20.*r*r);
          gl_FragColor=vec4(.018,.025,.031,clamp(umbra*gain+contact,0.,.94));
        `}
      }`,
  })
  if(light)material.blending=AdditiveBlending
  return new Mesh(new PlaneGeometry(2,2),material)
}

export async function pilot(root:HTMLElement,signal:AbortSignal,backup:()=>void):Promise<DrawFlight|undefined>{
  const stage=await Stage.create(root,signal,backup)
  const shape=await stage.fill(true)
  if(!shape)return
  finish(shape,signal,true)
  const {camera,scene}=stage
  const sunlight=new DirectionalLight(0xffb58a,1.38)
  const horizon=new HemisphereLight(0x89aaff,0xcbbdb7,.62)
  const fill=new DirectionalLight(0x9db8ff,.78)
  fill.position.set(-9,-4,3.5)
  const lamps=[-1,1].map(side=>{
    const light=new PointLight(0xc3dfff,429,55)
    scene.add(light)
    return {side,light}
  })
  const blue=new PointLight(0x3a9fff,0,10)
  const pool=plane(true)
  const shadow=plane(false)
  const afterglow=plane(true)
  pool.rotation.x=shadow.rotation.x=-Math.PI/2
  afterglow.scale.set(7.46,2.21,1)
  pool.scale.set(9.71,9.71,1)
  pool.renderOrder=4
  afterglow.renderOrder=7
  shadow.renderOrder=1
  scene.add(fill,sunlight,horizon,blue,pool,shadow,afterglow)
  scene.environmentIntensity=.76
  stage.renderer.toneMappingExposure=.86
  // Resizing a WebGL canvas clears its buffers, including on a paused frame.
  stage.render=()=>stage.draw()
  return (frame,lens)=>{
    const {width:w,height:h}=stage
    const {focus,horizon,eye,range,alignment}=lens
    const {bank,glow,t}=frame
    const {x:sideX,z:sideZ,height:y}=align(frame,lens)
    const c=Math.cos(alignment),s=Math.sin(alignment)
    camera.position.set(0,eye,range)
    stage.renderer.toneMappingExposure=1.07
    camera.fov=360/Math.PI*Math.atan(h*.5/focus)
    camera.setViewOffset(w,h,0,h/2-horizon,w,h)
    const pivot=2.15
    shape.rotation.set(0,alignment,bank,'YXZ')
    shape.position.set(sideX+c*Math.sin(bank)*pivot,y+(1-Math.cos(bank))*pivot,sideZ-s*Math.sin(bank)*pivot)
    scene.environmentRotation.y=1.92+alignment
    sunlight.position.set(-8*c+13*s,2.7,8*s+13*c)
    fill.position.set(7*c-9*s,-3,-7*s-9*c)
    // Same fixed apron lights as the low-angle walk. Rotate the light
    // coordinates with each view while the craft moves independently.
    const u=Math.cos(alignment+201*Math.PI/180),v=Math.sin(alignment+201*Math.PI/180)
    for(const {side,light} of lamps)light.position.set(lens.anchor+31.75*side*u+9.17*v,9.3,9.17*u-31.75*side*v)
    const fade=glow*(.97+.037*Math.sin(t*36))
    afterglow.position.set(sideX,y+.204,sideZ+3.66)
    blue.position.set(sideX,y-.79,sideZ+1.28)
    blue.intensity=fade*52
    pool.position.set(sideX,.081,sideZ)
    shadow.position.set(sideX+y*(.14*c-.25*s),.035,sideZ-y*(.14*s+.25*c))
    shadow.scale.set(11.7+y*.24,12.2+y*.22,1)
    shadow.material.uniforms.gain.value=.903-.068*y
    shadow.material.uniforms.ground.value=Math.exp(-y)
    shadow.material.uniforms.blur.value=.072+.051*y
    afterglow.material.uniforms.gain.value=1.22*fade
    pool.material.uniforms.gain.value=fade*.92
    stage.draw({kind:'flight',x:sideX,y,z:sideZ,fade,alignment})
  }
}
