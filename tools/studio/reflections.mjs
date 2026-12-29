/** Turn the two original equirectangular studio probes into prefiltered
 * radiance maps using exactly the Three.js version used by the viewer.
 * The temporary browser and Vite server stay on the loopback interface. */
import {chromium} from 'playwright'
import sharp from 'sharp'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'

const root=fileURLToPath(new URL('../../',import.meta.url))
const executablePath=process.env.CHROMIUM||(existsSync(chromium.executablePath())?undefined:'/usr/bin/chromium')
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:5252,strictPort:true,hmr:false,open:false}})
await server.listen()
const browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage()
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.warn(m.text().slice(0,250))})
  await page.route('**/__studio',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Lighting studio</title>'}))
  await page.goto('http://127.0.0.1:5252/__studio')
  for(const sky of ['bay','outdoors']){
    const {payload,width,height}=await page.evaluate(async Sky=>{
      const {renderProbe}=await import('/tools/studio/convolve.ts')
      return renderProbe(Sky)
    },sky)
    const pixels=Buffer.from(payload,'base64')
    if(width*height*3!==pixels.length)throw Error('Incomplete readback')
    const dest=root+'public/model/'+sky+'-specular.webp'
    const src=sharp(pixels,{raw:{width,height,channels:3}})
    const saved=await src.webp({quality:94,smartSubsample:true,effort:6}).toFile(dest)
    console.log(sky,width,height,saved.size+' bytes')
  }
}finally{await browser.close();await server.close()}
