import {
  BufferGeometry, Camera, RGBFormat, FramebufferTexture, Float32BufferAttribute, GLSL3, HalfFloatType, LinearMipmapLinearFilter,
  Mesh, PerspectiveCamera, RawShaderMaterial, Scene, UnsignedByteType, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three'
import {clamp,rad} from '../space'
import {tangent as lens} from './lens'
import {common,surfaceProgram,zone} from './surfaces'
import type {Texture} from 'three'
import type {HeadsetHost} from './renderer'
import {display,flat,sky} from './shaders'

import { archInk, areas, bayVisibility, exposure, samePose, type CameraState } from './world'
export type District=Awaited<ReturnType<typeof zone>>

export async function prepare(canvas:HTMLCanvasElement,signal:AbortSignal,loss:()=>void){
  const config={antialias:false,alpha:false,powerPreference:'high-performance' as const}
  const gl=canvas.getContext('webgl2',config) as WebGL2RenderingContext|null
  if(!gl)throw new Error('WebGL2 unavailable')
  const gpu=new WebGLRenderer({canvas,context:gl,...config})
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  const cpu=!!debug&&/software|swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  // On older and privacy-restricted browsers the renderer may be
  // unidentified. Avoid an expensive four-sample floating-point target
  // until we can safely assume desktop-class hardware.
  const compact=!debug||matchMedia('(pointer:coarse)').matches||gl.getParameter(gl.MAX_TEXTURE_SIZE)<8192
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
    uFrame:{value:paper.texture},focusPixels:{value:1},uFilm:{value:null as Texture|null},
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
  const firstShader=surfaceProgram(packed,false,cpu||compact)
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
  const cache=areas(signal,(area,lifetime,night)=>zone(area,shared,packed,lifetime,night))
  let sizeKey='',viewport=''
  let last:{zone:District,camera:CameraState,detailed:boolean}|undefined
  function sameViewport(width:number,height:number){
    return viewport===width+' '+height+' '+devicePixelRatio
  }
  // The linear-light render target survives a brief stop in 360°. Reapply
  // just the display pass to the reattached canvas, even on browsers that
  // discard its default framebuffer.
  function replay(zone:District,state:CameraState,width:number,height:number):'quick'|'stable'|undefined{
    if(!last||last.zone!==zone||!sameViewport(width,height))return
    if(!samePose(last.camera,state))return
    gpu.setRenderTarget(null)
    gpu.render(stable&&copy&&photo.value?copy:pass,plane)
    return stable&&zone.detailed===last.detailed?'stable':'quick'
  }
  let w=1,h=1,scale=1,stable=true
  // Some browsers hide the renderer name. Let actual completion of the
  // small first frame determine whether reflections are affordable.
  // A slow download doesn't count toward this GPU-only measurement.
  let overBudget=cpu
  let sentAt=0
  const pixels=cpu?1_086_000:compact?1_880_000:3_500_000
  function resize(width:number,height:number,ratio=1,still=true,arrival=false){
    viewport=width+' '+height+' '+devicePixelRatio
    scale=clamp(ratio,.31,1.21)
    stable=still
    const max=Math.sqrt(pixels/(width*height))
    const limit=overBudget?(still?684000:124000):!debug&&arrival?197000:Infinity
    const d=Math.min(Math.min(devicePixelRatio,1.66,max)*scale,Math.sqrt(limit/(width*height)))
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
    const {inside,torch,screen}=state
    if(zone.area==='bay')bayVisibility(state,zone.show)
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
    uniform.uInk.value=archInk(state)
    uniform.uGrid.value=state.grid
    uniform.uInDeck.value=inside
    uniform.uTorch.value=torch
    uniform.uViewport.value.set(w,h)
    gpu.info.reset()
    const moving=screen<.001&&(((compact||cpu)&&!zone.detailed)||(!stable&&(cpu||compact||scale<.655)))
    zone.detail(moving,!cpu&&inside>.05)
    const efficient=moving||overBudget
    const reflect=(zone.area==='bay'||zone.area==='bays'||work||zone.area==='oxcart')&&state.pos[2]>.16&&inside<.48&&pitch<.46&&!efficient&&state.pos[0]>-37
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
      zone.scene.overrideMaterial=inverted||screen>.001?zone.clipped:efficient?zone.motion:null
      gpu.render(zone.scene,camera)
    }
    if(reflect)render(true)
    render(false)
    const weight=work?1:zone.area==='coach'?.87:inside
    grading.focusPixels.value=.5*h/tangent
    grading.grade.value.copy(pale).lerp(room,weight)
    grading.room.value=weight
    grading.light.value=exposure(zone.area,state,zone.evening)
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
    sentAt=performance.now()
    fence=gl!.fenceSync(gl!.SYNC_GPU_COMMANDS_COMPLETE,0)
    gl!.flush()
  }
  function ready(){
    if(!fence)return true
    const status=gl!.clientWaitSync(fence,0,0)
    if(status===gl!.TIMEOUT_EXPIRED)return false
    if(!debug&&!stable&&!document.hidden&&performance.now()-sentAt>625)overBudget=true
    gl!.deleteSync(fence)
    fence=null
    return true
  }
  async function headset(session:XRSession,host:HeadsetHost,lifetime:AbortSignal){
    const {project}=await import('./headset')
    if(lifetime.aborted)return
    last=undefined
    await project(gpu,shared.lut,session,host,lifetime)
    if(failed&&!signal.aborted)throw new Error('Headset renderer unavailable')
  }
  return {...cache,sameViewport,replay,resize,draw,cpu,compact,ready,sent,headset}
}
