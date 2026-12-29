/** Playwright with an emulated Quest 3. Emulation stays in the test process. */
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const root=fileURLToPath(new URL('../',import.meta.url))
const path=process.env.CHROMIUM||(existsSync(chromium.executablePath())?undefined:'/usr/bin/chromium')
const server=await preview({root,build:{outDir:process.env.TEST_DIST||'dist'},logLevel:'error',
  preview:{host:'127.0.0.1',port:Number(process.env.TEST_PORT||5542),open:false,strictPort:true}})
const browser=await chromium.launch({executablePath:path,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const errors=[]
mkdirSync(root+'test-results',{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:830,height:466},reducedMotion:'reduce'})
  page.setDefaultTimeout(70000)
  page.on('pageerror',error=>{errors.push(error.message);console.log(error.stack)})
  page.on('console',m=>{
    if(process.env.TRACE||m.type()==='error')console.log(m.type(),m.text().slice(0,440))
    if(m.type()==='error'||/GL_INVALID_|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text().slice(0,380))
  })
  const urls=[]
  page.on('request',r=>urls.push(new URL(r.url()).pathname))
  const runtime=readFileSync(root+'node_modules/iwer/build/iwer.min.js','utf8')
  await page.addInitScript({content:runtime+';('+function(){
    // Drive the real WebGL renderer in cloud Chromium.
    const proto=WebGL2RenderingContext.prototype
    const extension=proto.getExtension
    proto.getExtension=function(name){return name==='WEBGL_debug_renderer_info'?null:extension.call(this,name)}
    Object.defineProperty(window,'Worker',{value:undefined})
    const device=window.device=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:true,ipd:.064,visibilityMaskEnabled:false})
    device.installRuntime({forceInstall:true})
    window.pairs=0
    window.eyeCount={left:0,right:0}
    const layer=XRWebGLLayer.prototype
    const getViewport=layer.getViewport
    layer.getViewport=function(view){
      eyeCount[view.eye]++
      const box=getViewport.call(this,view)
      if(view.eye==='right'){
        // Both draws run synchronously in one XRFrame. Request a pixel
        // copy in the same animation tick, before the emulator presents.
        queueMicrotask(()=>{
          pairs++
          if(window.capture){
            window.capture=false
            window.image=document.querySelector('.walk-view').toDataURL('image/png')
          }
        })
      }
      return box
    }
    // SwiftShader renders both eyes on CPU. Use a small framebuffer
    // and a deterministic display clock for the moving arch.
    const request=XRSession.prototype.requestAnimationFrame
    let displayTime=0
    XRSession.prototype.requestAnimationFrame=function(callback){
      return request.call(this,(_now,frame)=>callback(displayTime+=220,frame))
    }
    let first=true
    const ask=navigator.xr.requestSession.bind(navigator.xr)
    navigator.xr.requestSession=async(...args)=>{
      if(first){first=false;throw new DOMException('Test permission refused','NotAllowedError')}
      const session=await ask(...args)
      session.addEventListener('select',e=>console.info('select',e.inputSource.handedness))
      session.addEventListener('squeeze',()=>console.info('squeeze'))
      return session
    }
  }.toString()+')()'})
  const url=server.resolvedUrls.local[0]
  await page.goto(url+'#walk/cabin',{waitUntil:'domcontentloaded'})
  const button=page.getByRole('button',{name:'Explore in VR'})
  const start=page.getByRole('button',{name:'Enter VR'})
  const waitFrame=async n=>{
    const goal=await page.evaluate(n=>pairs+n,n)
    await page.waitForFunction(goal=>pairs>=goal,goal)
  }
  const action=async (side,id)=>{
    const value=async amount=>page.evaluate(([side,id,amount])=>device.controllers[side].updateButtonValue(id,amount),[side,id,amount])
    await value(1);await waitFrame(2);await value(0);await waitFrame(2)
  }
  const station=async name=>page.locator('.walk-view[data-landmark="'+name+'"]').waitFor({state:'attached'})
  const snapshot=async name=>{
    await page.evaluate(()=>{window.image=null;window.capture=true})
    await page.waitForFunction(()=>window.image,{},{timeout:30000})
    const data=Buffer.from((await page.evaluate(()=>window.image)).split(',')[1],'base64')
    writeFileSync(root+'test-results/vr-'+name+'.png',data)
    const {width,height}=await sharp(data).metadata()
    const side=async left=>sharp(data).extract({top:0,left,width:width/2,height}).greyscale().raw().toBuffer()
    const a=await side(0),b=await side(width/2)
    const dif=a.reduce((t,p,i)=>t+Math.abs(p-b[i]),0)/a.length
    for(const view of [a,b]){
      const {channels}=await sharp(view,{raw:{width:width/2,height,channels:1}}).stats()
      assert.ok(channels[0].stdev>9,name+' shows detail in both eyes')
    }
    assert.ok(dif>.36,name+' uses distinct eye transforms')
    console.log(name,width,height,'mean binocular difference',dif.toFixed(2))
    return a
  }
  try{
    await station('cabin')
    await button.waitFor()
    assert.equal(urls.filter(p=>p.includes('/headset-')).length,0)
    assert.equal(await page.evaluate(()=>!!device.activeSession),false)
    await button.click()
    await page.screenshot({path:root+'test-results/vr-intro.png'})
    await start.click()
    await page.getByText('Headset access declined.').waitFor()
    await button.click()
    if(!process.env.VR_WIDE)await page.setViewportSize({width:512,height:308})
    await start.click()
    await waitFrame(2)
    const cabin=await snapshot('cabin')
    await action('right','squeeze')
    await waitFrame(3)
    const arch=await snapshot('arch')
    assert.ok(cabin.some((v,i)=>Math.abs(v-arch[i])>20))
    await action('right','trigger')
    await station('seat')
    await waitFrame(2)
    await snapshot('seat')
    await action('left','trigger')
    await station('cabin')
    await page.evaluate(()=>{device.position.x+=.14;device.controllers.right.updateAxis('thumbstick','x-axis',1)})
    await waitFrame(3)
    await page.evaluate(()=>device.controllers.right.updateAxis('thumbstick','x-axis',0))
    await page.evaluate(()=>device.activeSession.end())
    await page.locator('.walk-view[data-landmark=cabin]:not([data-immersive])').waitFor()
    await button.waitFor()
    const {left,right}=await page.evaluate(()=>eyeCount)
    assert.equal(left,right)
    assert.ok(left>=20)
    await page.setViewportSize({width:830,height:466})
    await page.locator('[data-w=light]').click()
    await page.screenshot({path:root+'test-results/vr-return.png'})
    console.log(left,'stereo frames, permission fallback, controller inputs and return to Free Walk')
    assert.deepEqual(errors,[])
  }catch(error){
    console.log('Headset state',await page.evaluate(()=>[window.pairs,window.eyeCount,!!window.device?.activeSession,document.body.innerText.slice(0,290)]))
    throw error
  }
}finally{
  await browser.close()
  await server.close()
}
