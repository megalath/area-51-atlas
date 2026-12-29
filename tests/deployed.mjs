/** Read-only release check with fresh browser storage and no account cookies.
 * APP may point to the Vite preview or to the site's public origin. */
import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const base=new URL(process.env.APP??'http://127.0.0.1:3000/')
const executablePath=process.env.CHROMIUM||(existsSync(chromium.executablePath())?undefined:'/usr/bin/chromium')
const browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const folder='test-results/release'
await mkdir(folder,{recursive:true})

async function check({mobile=false,path='',place='hangar'}={}){
  const context=await browser.newContext({
    viewport:mobile?{width:390,height:844}:{width:1744,height:916},
    hasTouch:mobile,isMobile:mobile,reducedMotion:'no-preference',
  })
  const page=await context.newPage()
  page.setDefaultTimeout(75000)
  const prefix=mobile?'phone':'desktop'
  const network=[],failures=[]
  await page.addInitScript(()=>performance.setResourceTimingBufferSize(900))
  page.on('pageerror',e=>failures.push(e.message))
  page.on('console',m=>{if(m.type()==='warning'&&!m.text().includes('stall due to ReadPixels'))console.warn(m.text().slice(0,180))})
  page.on('response',r=>{
    const p=new URL(r.url())
    if(p.protocol.startsWith('http')){
      if(p.origin!==base.origin||r.status()>=400)failures.push([r.status(),p.pathname])
      network.push(p.pathname)
    }
  })
  const ready=id=>page.waitForSelector('#tour[data-place="'+id+'"] #viewport:not([aria-busy])')
  const action=key=>page.locator('#markers [data-act="'+key+'"]:visible').first().click()
  const shoot=async id=>{
    await page.waitForLoadState('networkidle')
    const image=await page.screenshot({path:folder+'/'+prefix+'-'+id+'.png'})
    const stats=await sharp(image).resize(144,88).greyscale().png().toBuffer()
    assert.ok((await sharp(stats).stats()).channels[0].stdev>16,'View appears blank')
  }
  const response=await page.goto(new URL(path,base).href)
  assert.equal(response.status(),200)
  assert.equal(new URL(page.url()).origin,base.origin)
  await ready(place)
  const canvas=page.locator('#viewport canvas')
  const sampler=await canvas.getAttribute('data-engine')
  assert.ok(sampler==='webgl2'||sampler==='canvas2d')
  if(sampler==='canvas2d'){
    await page.waitForSelector('#viewport .panorama',{state:'detached'})
    assert.equal(await canvas.getAttribute('data-sampler'),'wasm')
  }
  const first=network.find(url=>url.endsWith('/index.webp'))
  assert.equal(first,'/tour/'+place+'/index.webp')
  await shoot(place)
  if(!mobile){
    const share=await page.locator('meta[property="og:image"]').getAttribute('content')
    const url=new URL(share,base)
    if(base.protocol==='https:')assert.equal(url.origin,base.origin)
    // Fetch through the anonymous browser too. Its proxy, cache and access
    // rules can differ from those of Node's HTTP client.
    const dimensions=await page.evaluate(async()=>{
      const response=await fetch('./share.jpg')
      if(!response.ok)throw Error(String(response.status))
      const photo=await createImageBitmap(await response.blob())
      const size=[photo.width,photo.height]
      photo.close()
      return size
    })
    assert.deepEqual(dimensions,[1200,630])
    for(const spec of ['facility','sport-model']){
      const magic=await page.evaluate(async spec=>{
        const response=await fetch('./specs/'+spec+'.pdf')
        if(!response.ok)throw Error(String(response.status))
        return (await response.blob()).slice(0,5).text()
      },spec)
      assert.equal(magic,'%PDF-')
    }
  }
  await action(place==='hatch'?'cabin':'board')
  await ready('cabin')
  await action('arch')
  await page.waitForSelector('#markers[data-arch=true]')
  await shoot('arch')
  if(!mobile){
    await page.keyboard.press('g')
    await page.waitForSelector('.roam:not(.waiting) .walk-view[data-landmark=cabin]')
    await page.waitForSelector('.walk-view[data-detail=full]')
    await shoot('inside')
    await page.keyboard.press('m')
    await page.click('[data-w=goto-hangar]')
    await page.waitForSelector('.walk-view[data-landmark=hangar]')
    await shoot('walk')
    await page.keyboard.press('Escape')
    await page.waitForSelector('.walk-view',{state:'hidden'})
    await page.keyboard.press('c')
    console.log('Leaving Walk and opening the model',await page.evaluate(()=>document.activeElement?.tagName))
    await page.waitForSelector('.inspection.loaded',{timeout:60000}).catch(async error=>{
      console.error('Model panel',await page.locator('#panel').evaluate(p=>[p.open,p.className,p.textContent.slice(0,150)]))
      console.error(failures,network.slice(-8))
      throw error
    })
    await shoot('model')
  }
  assert.deepEqual(failures,[])
  // Chromium also emits response events for memory and disk cache hits.
  const transfers=()=>page.evaluate(()=>performance.getEntriesByType('resource')
    .filter(r=>/\.(?:webp|glb|bin)$/.test(new URL(r.name).pathname))
    .map(r=>({file:new URL(r.name).pathname,bytes:r.transferSize,body:r.decodedBodySize})))
  const actual=await transfers()
  const bytes=actual.filter(a=>a.bytes>0)
  const repeats=bytes.filter(({file},i)=>bytes.findIndex(a=>a.file===file)<i)
  console.log(prefix,first,'→ cabin → arch'+(mobile?'':' → walk → hangar → model'),
    bytes.length,'transfers,',actual.length-bytes.length,'cached, duplicate transfers',repeats)
  if(mobile&&process.env.VERIFY_CACHE){
    await page.goto('about:blank')
    await page.goto(new URL(path,base).href)
    await ready(place)
    await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/hatch/f.webp')))
    const warm=(await transfers()).filter(a=>a.file===first||a.file==='/tour/'+place+'/f.webp')
    assert.deepEqual(new Set(warm.map(a=>a.file)),new Set([first,'/tour/'+place+'/f.webp']))
    for(const r of warm){
      assert.ok(r.body>0,'No body for '+r.file)
      assert.equal(r.bytes,0,'Expected immutable browser cache hit for '+r.file)
    }
    assert.deepEqual(failures,[])
    console.log('Returning phone visitor reused',warm.map(r=>r.file).join(', '),'without downloading again')
  }
  await context.close()
}
try{
  if(!process.env.PHONE_ONLY)await check()
  await check({mobile:true,path:'#hatch',place:'hatch'})
}finally{await browser.close()}
