/** Reuse the panorama's capability result. Never submit a scene to a
 * second graphics driver just to discover which renderer is in use. */
let driver:'hardware'|'software'|'absent'|undefined
let hidden=false
export function unreported(){return hidden}

export function known(){return driver}
export function remember(mode:NonNullable<typeof driver>){driver=mode}

export function detect(gl:WebGL2RenderingContext|null,wait=0){
  if(!gl)driver='absent'
  else{
    const debug=gl.getExtension('WEBGL_debug_renderer_info')
    hidden=!debug
    const slow=debug?/swiftshader|llvmpipe|softpipe|software raster|software renderer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)):wait>340
    driver=slow?'software':'hardware'
  }
  return driver
}

export function graphics(){
  if(driver)return driver
  const probe=document.createElement('canvas').getContext('webgl2',{antialias:false})
  const result=detect(probe)
  probe?.getExtension('WEBGL_lose_context')?.loseContext()
  return result
}
