import {
  BufferGeometry, Camera, RGBFormat, FramebufferTexture, Float32BufferAttribute, GLSL3, HalfFloatType, LinearMipmapLinearFilter,
  Mesh, PerspectiveCamera, RawShaderMaterial, Scene, UnsignedByteType, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three'
import {clamp,rad} from '../space'
import {tangent as lens} from './lens'
import {common,surfaceProgram,zone} from './surfaces'
import type {Area} from './sets'
import type {Texture} from 'three'
import {display,flat,sky} from './shaders'

export type CameraState={
  pos:[number,number,number],yaw:number,pitch:number,
  zoom:number,inside:number,torch:number,screen:number,grid:boolean,fade:number,
}
export type District=Awaited<ReturnType<typeof zone>>
export type LiveWorld=Awaited<ReturnType<typeof prepare>>

export async function prepare(canvas:HTMLCanvasElement,signal:AbortSignal,loss:()=>void){
  const config={antialias:false,alpha:false,powerPreference:'high-performance' as const}
  const gl=canvas.getContext('webgl2',config) as WebGL2RenderingContext|null
  if(!gl)throw new Error('WebGL2 unavailable')
  const gpu=new WebGLRenderer({canvas,context:gl,...config})
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  const cpu=!!debug&&/software|swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  const compact=matchMedia('(pointer:coarse)').matches||gl.getParameter(gl.MAX_TEXTURE_SIZE)<8192
  gpu.autoClear=false
  gpu.info.autoReset=false
  let failed=false
  gpu.debug.onShaderError=(_gl,program,v,f)=>{
    failed=true
    console.error('Scene program failed',gl.getProgramInfoLog(program),gl.getShaderInfoLog(v),gl.getShaderInfoLog(f))
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    if(!signal.aborted)loss()
  },{signal})
  const packed=!gl.getExtension('EXT_color_buffer_float')
  const type=packed?UnsignedByteType:HalfFloatType
  const settings={minFilter:LinearMipmapLinearFilter,type,generateMipmaps:true}
  const paper=new WebGLRenderTarget(1,1,{...settings,samples:compact||cpu?0:Math.min(4,gl.getParameter(gl.MAX_SAMPLES))})
  const mirror=new WebGLRenderTarget(1,1,settings)
  const tri=new BufferGeometry()
  tri.setAttribute('position',new Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const camera=new PerspectiveCamera(66,1,.032,270)
  camera.up.set(0,0,1)
  const plane=new Camera()
  const cleared:RawShaderMaterial[]=[]
  signal.addEventListener('abort',()=>{
    for(const m of cleared)m.dispose()
    tri.dispose()
    paper.dispose()
    mirror.dispose()
    gpu.dispose()
    if(!gl.isContextLost())gpu.forceContextLoss()
  },{once:true})
  const resources=common(gpu,signal)
  function quad(shader:string,uniforms:Record<string,{value:unknown}>){
    const m=new RawShaderMaterial({
      uniforms,glslVersion:GLSL3,vertexShader:flat,fragmentShader:shader,
      defines:{ENCODED:packed?1:0},depthTest:false,depthWrite:false,
    })
    const mesh=new Mesh(tri,m)
    mesh.frustumCulled=false
    cleared.push(m)
    return mesh
  }
  const skyData={
    uSky:{value:null as Texture|null},
    uRoad:{value:new Vector3()},
    forward:{value:new Vector3()},
    right:{value:new Vector3()},
    up:{value:new Vector3()},
  }
  const vista=quad(sky,skyData)
  const grading={
    uFrame:{value:paper.texture},uFilm:{value:null as Texture|null},
    grade:{value:new Vector3()},light:{value:.69},room:{value:0},fade:{value:0},
  }
  const pass=quad(display,grading)
  // Software renderers spend appreciable time on the display shader. Keep
  // just the last stationary, graded image there, at most 4.4 MB. Do not
  // read back pixels to the CPU or add any work while the camera is moving.
  const photo={value:null as FramebufferTexture|null}
  const copy=cpu?quad(`precision highp float;
    uniform sampler2D photo;
    in vec2 uv;
    out vec4 color;
    void main(){color=texture(photo,uv);}`,{photo}):undefined
  signal.addEventListener('abort',()=>photo.value?.dispose(),{once:true})
  const firstShader=surfaceProgram(packed,false,cpu)
  cleared.push(firstShader)
  const programs=new Scene()
  programs.add(new Mesh(tri,firstShader),new Mesh(tri,pass.material),new Mesh(tri,vista.material))
  void gpu.compileAsync(programs,camera).then(()=>{
    if(signal.aborted)return
    // Ask for uniforms before the first real draw. Otherwise a synchronous
    // shader query on the final pass can wait for the entire set to draw.
    for(const program of gpu.info.programs??[])program.getUniforms()
    programs.clear()
  }).catch(()=>{/* The normal render path checks shader errors too. */})
  const shared=await resources
  signal.throwIfAborted()
  grading.uFilm.value=shared.lut
  // Keep the last two sets while the visitor heads back and forth through
  // a doorway. Evict only after a successful arrival so a weak connection
  // cannot strand the visitor with a disposed scene.
  type Entry={ready:Promise<District>,controller:AbortController}
  const loaded=new Map<Area,Entry>()
  let candidate:{area:Area,entry:Entry}|undefined
  function cancelPreview(){
    candidate?.entry.controller.abort()
    candidate=undefined
  }
  signal.addEventListener('abort',()=>{
    cancelPreview()
    for(const value of loaded.values())value.controller.abort()
    loaded.clear()
  },{once:true})
  function create(area:Area):Entry{
    const controller=new AbortController()
    const ready=zone(area,shared,packed,controller.signal)
    const entry={ready,controller}
    ready.catch(()=>{
      controller.abort()
      if(loaded.get(area)===entry)loaded.delete(area)
      if(candidate?.entry===entry)candidate=undefined
    })
    return entry
  }
  // A single prospective destination, independent of the two visited sets.
  // Waiting for a deliberate hover avoids pulling every room while scrolling.
  function preview(area:Area){
    if(signal.aborted||loaded.has(area)||candidate?.area===area)return
    cancelPreview()
    candidate={area,entry:create(area)}
  }
  async function load(area:Area,quick=false){
    signal.throwIfAborted()
    let entry=loaded.get(area)
    if(!entry&&candidate?.area===area){
      entry=candidate.entry
      candidate=undefined
    }
    cancelPreview()
    if(!entry)entry=create(area)
    loaded.set(area,entry)
    const set=await entry.ready
    if(!quick)await set.upgrade()
    entry.controller.signal.throwIfAborted()
    loaded.delete(area)
    loaded.set(area,entry)
    while(loaded.size>2){
      const [key,value]=loaded.entries().next().value!
      loaded.delete(key)
      value.controller.abort()
    }
    return set
  }
  function rest(){
    cancelPreview()
    while(loaded.size>1){
      const [key,value]=loaded.entries().next().value!
      loaded.delete(key)
      value.controller.abort()
    }
  }
  let sizeKey='',viewport=''
  let last:{zone:District,camera:CameraState,detailed:boolean}|undefined
  function sameViewport(width:number,height:number){
    return viewport===width+' '+height+' '+devicePixelRatio
  }
  // The linear-light render target survives a brief stop in 360°. Reapply
  // just the display pass to the reattached canvas, even on browsers that
  // discard its default framebuffer.
  function replay(zone:District,state:CameraState,width:number,height:number){
    if(!last||last.zone!==zone||!sameViewport(width,height))return
    const c=last.camera
    if(c.grid!==state.grid||c.fade!==state.fade||c.screen!==state.screen||c.torch!==state.torch||
      Math.abs(c.zoom-state.zoom)>.00051||Math.abs(c.yaw-state.yaw)>.00051||
      Math.abs(c.pitch-state.pitch)>.00051||c.pos.some((x,i)=>Math.abs(x-state.pos[i])>.00075))return
    gpu.setRenderTarget(null)
    gpu.render(stable&&copy&&photo.value?copy:pass,plane)
    return stable&&zone.detailed===last.detailed?'stable':'quick'
  }
  let w=1,h=1,scale=1,stable=true
  const pixels=cpu?1_086_000:compact?1_880_000:3_500_000
  function resize(width:number,height:number,ratio=1,still=true){
    viewport=width+' '+height+' '+devicePixelRatio
    scale=clamp(ratio,.31,1.21)
    stable=still
    const max=Math.sqrt(pixels/(width*height))
    const d=Math.min(devicePixelRatio,1.66,max)*scale
    w=Math.max(1,Math.round(width*d))
    h=Math.max(1,Math.round(height*d))
    const key=w+' '+h
    if(key===sizeKey)return
    sizeKey=key
    gpu.setSize(w,h,false)
    camera.aspect=w/h
    paper.setSize(w,h)
    const reflectionScale=compact||cpu?.33:.504
    mirror.setSize(Math.max(16,Math.round(w*reflectionScale)),Math.max(16,Math.round(h*reflectionScale)))
  }
  const aim=new Vector3(),target=new Vector3(),eye=new Vector3()
  const pale=new Vector3(.916,1.,1.061),room=new Vector3(.991,1.017,1.015)
  const pixelRight=skyData.right.value,pixelUp=skyData.up.value,forward=skyData.forward.value
  function draw(zone:District,state:CameraState){
    if(signal.aborted)return
    const work=zone.area==='work'
    const {inside,torch,screen,grid}=state
    if(zone.area==='bay'){
      const [x,y,z]=state.pos
      const lower=inside>.999&&z<1.694
      const a=state.yaw*rad
      const forward=Math.sin(a)*.80901699-Math.cos(a)*.58778525
      const external=!lower&&(inside<.98||forward>-.37||screen>.001)
      const seesHatch=inside>.001||(Math.hypot(x-5.6,y+4.5)<9.9&&z>1.28)
      zone.show(['grid'],!grid&&seesHatch)
      zone.show(['inside','arch'],seesHatch)
      zone.show(['below'],inside>.789)
      zone.show(['passage','shell'],external)
      zone.show(['set'],external)
      zone.show(['extension'],external&&y<18&&(y<-16||Math.cos(a)<.62||x<-15))
      zone.show(['outer'],external&&(x<-9||y>-24))
      zone.show(['roof'],external&&y>-65)
    }
    skyData.uSky.value=zone.sky
    const uniform=zone.uniforms
    const pitch=state.pitch*rad,yaw=state.yaw*rad
    const aspect=w/h
    const tangent=lens(aspect)/state.zoom
    camera.fov=2*Math.atan(tangent)/rad
    camera.updateProjectionMatrix()
    aim.set(Math.sin(yaw)*Math.cos(pitch),Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch))
    eye.fromArray(state.pos)
    if(zone.area==='coach')skyData.uRoad.value.copy(eye)
    else skyData.uRoad.value.set(0,0,0)
    uniform.uAim.value.copy(aim)
    uniform.uScreen.value=screen
    uniform.uInDeck.value=inside
    uniform.uTorch.value=torch
    uniform.uViewport.value.set(w,h)
    gpu.info.reset()
    const moving=screen<.001&&((cpu&&!zone.detailed)||(!stable&&(cpu||scale<.655)))
    zone.detail(moving)
    const reflect=(zone.area==='bay'||work||zone.area==='oxcart')&&state.pos[2]>.16&&inside<.48&&pitch<.46&&!moving&&state.pos[0]>-37
    function render(inverted:boolean){
      const sign=inverted?-1:1
      gpu.setRenderTarget(inverted?mirror:paper)
      gpu.clear()
      camera.position.set(eye.x,eye.y,sign*eye.z)
      forward.set(aim.x,aim.y,sign*aim.z)
      camera.up.z=sign
      camera.lookAt(target.copy(camera.position).add(forward))
      camera.updateMatrixWorld()
      if(!work){
        pixelRight.setFromMatrixColumn(camera.matrixWorld,0).multiplyScalar(tangent*aspect)
        pixelUp.setFromMatrixColumn(camera.matrixWorld,1).multiplyScalar(tangent)
        gpu.render(vista,plane)
      }
      uniform.uMirror.value=inverted?shared.grain:mirror.texture
      uniform.uUseMirror.value=reflect&&!inverted
      uniform.uReflecting.value=inverted
      uniform.uEye.value.copy(camera.position)
      zone.scene.overrideMaterial=inverted||screen>.001?zone.clipped:moving?zone.motion:null
      gpu.render(zone.scene,camera)
    }
    if(reflect)render(true)
    render(false)
    const weight=work?1:zone.area==='coach'?.87:inside
    grading.grade.value.copy(pale).lerp(room,weight)
    grading.room.value=weight
    const bay=.604-clamp((-eye.x-12)/16,0,1)*.109+clamp((-eye.y-18)/12,0,1)*.043
    const exposure={
      bay:bay+inside*((state.pos[2]<1.68?4.22:2.418)-bay),
      work:.79,coach:1.14,groom:.548,angel:.611,oxcart:.76,
    }
    grading.light.value=exposure[zone.area]
    grading.fade.value=state.fade
    gpu.setRenderTarget(null)
    gpu.render(pass,plane)
    if(stable&&copy){
      if(!photo.value||photo.value.image.width!==w||photo.value.image.height!==h){
        photo.value?.dispose()
        photo.value=new FramebufferTexture(w,h)
        // An opaque WebGL canvas can only be copied to an RGB target.
        photo.value.format=RGBFormat
        photo.value.internalFormat='RGB8'
      }
      gpu.copyFramebufferToTexture(photo.value)
    }
    if(failed)throw new Error('Graphics program unavailable')
    last={zone,camera:state,detailed:zone.detailed}
  }
  // Software WebGL queues several seconds of stale frames on some systems.
  // A fence allows input and simulation to continue while the display catches up.
  let fence:WebGLSync|null=null
  function sent(){
    if(fence)gl!.deleteSync(fence)
    fence=gl!.fenceSync(gl!.SYNC_GPU_COMMANDS_COMPLETE,0)
    gl!.flush()
  }
  function ready(){
    if(!fence)return true
    const status=gl!.clientWaitSync(fence,0,0)
    if(status===gl!.TIMEOUT_EXPIRED)return false
    gl!.deleteSync(fence)
    fence=null
    return true
  }
  return {load,preview,cancelPreview,rest,sameViewport,replay,resize,draw,cpu,compact,camera,ready,sent}
}
