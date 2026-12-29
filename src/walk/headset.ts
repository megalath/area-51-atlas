import {
  BufferGeometry, Camera, CanvasTexture, Float32BufferAttribute, GLSL3, LinearFilter, Matrix4,
  Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, RawShaderMaterial, Vector3,
  WebGLRenderTarget, type Texture, type WebGLRenderer,
} from 'three'
import { clamp, rad } from '../space'
import type { HeadsetHost } from './renderer'
import type { District } from './webgl'
import { closest } from './overlay'
import { places } from './places'
import { surfaceProgram } from './surfaces'
import { archInk, bayVisibility, exposure, type CameraState } from './world'
import { flat, sky } from './shaders'
import { sticks, step, Tracking } from './tracking'

// A brief sign placed in the world when a visitor arrives. It stays put
// when the visitor turns away and never follows head motion.
function marker(){
  const sheet=document.createElement('canvas')
  sheet.width=960;sheet.height=176
  const pen=sheet.getContext('2d')!
  const texture=new CanvasTexture(sheet)
  texture.minFilter=LinearFilter
  texture.generateMipmaps=false
  const sign=new Mesh(new PlaneGeometry(1.19,.218),new MeshBasicMaterial({
    map:texture,depthTest:false,depthWrite:false,transparent:true,toneMapped:false,
  }))
  sign.matrixAutoUpdate=false
  const centre=new Matrix4(),offset=new Matrix4().makeTranslation(0,-.56,-2.08)
  let remaining=0,anchor=false
  function show(title:string,note:string,duration=2.8){
    pen.clearRect(0,0,960,176)
    pen.fillStyle='rgba(10,18,22,.94)'
    pen.beginPath();pen.roundRect(0,0,960,176,34);pen.fill()
    pen.fillStyle='#ff813e'
    pen.fillRect(35,34,7,108)
    pen.fillStyle='#fffaf2'
    pen.font='bold 54px sans-serif'
    pen.fillText(title,72,79,848)
    pen.fillStyle='#d8e0e5'
    pen.font='33px sans-serif'
    pen.fillText(note,72,131,848)
    texture.needsUpdate=true
    remaining=duration
    anchor=true
  }
  function update(tracking:Tracking,pose:XRViewerPose,dt:number){
    if(anchor){
      centre.fromArray(pose.transform.matrix)
      sign.matrix.multiplyMatrices(tracking.body,centre).multiply(offset)
      sign.matrixWorldNeedsUpdate=true
      anchor=false
    }
    remaining=Math.max(0,remaining-dt)
    sign.material.opacity=Math.min(1,remaining*3.4)
    return remaining?sign:undefined
  }
  function dispose(){
    texture.dispose()
    sign.geometry.dispose()
    sign.material.dispose()
  }
  return {show,update,dispose}
}

// Three uses the same external-framebuffer binding for its WebXR manager.
// The manager would own the animation loop and camera. Here we own both
// because the walk has a non-standard up axis and an eye-dependent sky.
type XRRenderer=WebGLRenderer&{
  setRenderTargetFramebuffer:(target:WebGLRenderTarget,buffer:WebGLFramebuffer)=>void
}
function stereo(gpu:WebGLRenderer,lut:Texture,layer:XRWebGLLayer){
  const target=new WebGLRenderTarget(layer.framebufferWidth,layer.framebufferHeight)
  target.scissorTest=true
  const plane=new Camera(),eye=new PerspectiveCamera()
  eye.matrixAutoUpdate=false
  const pale=new Vector3(.916,1.,1.061),room=new Vector3(.991,1.017,1.015)
  const grade={uFilm:{value:lut},uGrade:{value:new Vector3()},uRoom:{value:0}}
  const skyData={
    uSky:{value:null as Texture|null},uRoad:{value:new Vector3()},
    forward:{value:new Vector3()},right:{value:new Vector3()},up:{value:new Vector3()},
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const vista=new Mesh(geometry,new RawShaderMaterial({
    uniforms:{...skyData,...grade},glslVersion:GLSL3,vertexShader:flat,fragmentShader:sky,
    defines:{ENCODED:0,XR_DIRECT:1},depthTest:false,depthWrite:false,
  }))
  vista.frustumCulled=false
  const opaque=surfaceProgram(false,false,true,{...grade})
  const opening=surfaceProgram(false,true,true,{...grade})
  opaque.defines.XR_DIRECT=opening.defines.XR_DIRECT=1
  let clear=false
  const transform=new Matrix4()
  let previous:District|undefined
  function draw(zone:District,state:CameraState,body:Matrix4,pose:XRViewerPose,sign?:Mesh){
    const masked=state.screen>.001
    if(previous!==zone){
      previous?.stereo()
      for(const material of [opaque,opening]){
        Object.assign(material.uniforms,zone.uniforms)
        material.uniformsNeedUpdate=true
      }
    }
    if(previous!==zone||clear!==masked){
      zone.stereo(opaque,masked?opening:undefined)
      clear=masked
      previous=zone
    }
    zone.detail(true,state.inside>.05)
    if(zone.area==='bay')bayVisibility(state,zone.show)
    const weight=zone.area==='work'?1:zone.area==='coach'?.87:state.inside
    grade.uRoom.value=weight
    grade.uGrade.value.copy(pale).lerp(room,weight).multiplyScalar(exposure(zone.area,state,zone.evening))
    skyData.uSky.value=zone.sky
    const u=zone.uniforms
    const yaw=state.yaw*rad,pitch=state.pitch*rad
    u.uAim.value.set(Math.sin(yaw)*Math.cos(pitch),Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch))
    u.uScreen.value=state.screen
    u.uInk.value=archInk(state)
    u.uGrid.value=state.grid
    u.uInDeck.value=state.inside
    u.uTorch.value=state.torch
    u.uReflecting.value=u.uUseMirror.value=false
    const original=zone.scene.overrideMaterial
    zone.scene.overrideMaterial=null
    const renderer=gpu as XRRenderer
    renderer.setRenderTargetFramebuffer(target,layer.framebuffer)
    gpu.info.reset()
    try{
      for(const view of pose.views){
        const box=layer.getViewport(view)
        if(!box)continue
        const {x,y,width,height}=box
        target.viewport.set(x,y,width,height)
        target.scissor.set(x,y,width,height)
        gpu.setRenderTarget(target)
        gpu.clear()
        const p=view.projectionMatrix
        eye.projectionMatrix.fromArray(p)
        eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
        eye.matrix.multiplyMatrices(body,transform.fromArray(view.transform.matrix))
        eye.updateMatrixWorld(true)
        u.uEye.value.setFromMatrixPosition(eye.matrixWorld)
        u.uViewport.value.set(width,height)
        if(zone.area!=='work'){
          if(zone.area==='coach')skyData.uRoad.value.copy(u.uEye.value)
          else skyData.uRoad.value.set(0,0,0)
          // Off-axis frusta shift the centre ray. Preserve that shift in
          // the distant sky to avoid double mountains at the horizon.
          const r=skyData.right.value.setFromMatrixColumn(eye.matrixWorld,0).multiplyScalar(1/p[0])
          const h=skyData.up.value.setFromMatrixColumn(eye.matrixWorld,1).multiplyScalar(1/p[5])
          skyData.forward.value.setFromMatrixColumn(eye.matrixWorld,2).negate().addScaledVector(r,p[8]).addScaledVector(h,p[9])
          gpu.render(vista,plane)
        }
        gpu.render(zone.scene,eye)
        if(sign)gpu.render(sign,eye)
      }
    }finally{
      zone.scene.overrideMaterial=original
      gpu.setRenderTarget(null)
    }
  }
  function dispose(){
    previous?.stereo()
    opaque.dispose()
    opening.dispose()
    geometry.dispose()
    vista.material.dispose()
    // The XR runtime owns the framebuffer.
    gpu.properties.remove(target)
    target.dispose()
  }
  return {draw,dispose}
}

export async function project(gpu:WebGLRenderer,lut:Texture,session:XRSession,host:HeadsetHost,signal:AbortSignal){
  const gl=gpu.getContext()
  if(!gl.getContextAttributes()?.xrCompatible&&gl.makeXRCompatible)await gl.makeXRCompatible()
  signal.throwIfAborted()
  const floor=await session.requestReferenceSpace('local-floor').catch(()=>undefined)
  const space=floor??await session.requestReferenceSpace('local')
  signal.throwIfAborted()
  const layer=new XRWebGLLayer(session,gl,{
    alpha:false,depth:true,antialias:true,stencil:false,framebufferScaleFactor:.82,
  })
  if('fixedFoveation'in layer)layer.fixedFoveation=.42
  session.updateRenderState({baseLayer:layer,depthNear:.032,depthFar:270})
  const stage=stereo(gpu,lut,layer)
  const track=new Tracking()
  const sign=marker()
  const {walker}=host
  let stop=closest(walker)
  let jumping=false,before=0,key=0
  const announce=()=>sign.show(places[stop].title,
    walker.context==='deck'&&walker.level!=='lower'?'Grip to change the arch   ·   Trigger to move on':'Right trigger to advance   ·   Left to go back')
  async function hop(amount:number){
    if(jumping||signal.aborted)return
    jumping=true
    const next=step(stop,amount)
    sign.show('Moving to '+places[next].title,'Look around while the next room loads',Infinity)
    try{
      await host.hop(next,signal)
      if(signal.aborted)return
      stop=next
      track.reset()
      announce()
    }catch{
      if(!signal.aborted)sign.show('Staying at '+places[stop].title,'Couldn’t load the next room. Try again.')
    }finally{jumping=false}
  }
  session.addEventListener('select',event=>void hop(event.inputSource.handedness==='left'?-1:1),{signal})
  session.addEventListener('squeeze',()=>{
    if(jumping)return
    if(walker.context==='deck'&&walker.level!=='lower')walker.open=!walker.open
    else walker.torch=!walker.torch
  },{signal})
  space.addEventListener('reset',()=>track.reset(),{signal})
  session.addEventListener('visibilitychange',()=>{
    before=0
    track.reset()
  },{signal})
  announce()
  try{
    await new Promise<void>((resolve,reject)=>{
      signal.addEventListener('abort',()=>resolve(),{once:true})
      const frame=(now:number,frameData:XRFrame)=>{
        if(signal.aborted)return
        try{
          const pose=frameData.getViewerPose(space)
          if(pose){
            const seconds=before?clamp((now-before)*.001,0,.25):0
            before=now
            const control=sticks(session.inputSources)
            const state=track.update(walker,pose.transform.matrix,control,seconds,!!floor)
            host.sound()
            const label=sign.update(track,pose,seconds)
            stage.draw(host.district() as District,state,track.body,pose,label)
          }else{
            before=0
            track.reset()
          }
          key=session.requestAnimationFrame(frame)
        }catch(error){reject(error)}
      }
      key=session.requestAnimationFrame(frame)
    })
  }finally{
    session.cancelAnimationFrame(key)
    stage.dispose()
    sign.dispose()
    walker.pitch=clamp(walker.pitch,-85,86)
  }
}
