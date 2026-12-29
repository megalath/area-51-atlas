// Starting an emulated graphics driver can take much longer than loading
// the panorama. Keep that work off the input thread.
import { detect } from './graphics'

try{
  const before=performance.now()
  const context=new OffscreenCanvas(1,1).getContext('webgl2',{antialias:false})
  const driver=detect(context,performance.now()-before)
  context?.getExtension('WEBGL_lose_context')?.loseContext()
  postMessage(driver)
}catch{postMessage(undefined)}
