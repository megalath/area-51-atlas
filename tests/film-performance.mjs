/** Time a real trip through the S4 notes with a fresh cache. Each step ends
 * after the scene accepts input AND a browser paint opportunity has passed.
 * Measure the user's wait separately from the rest of the network activity.
 */
import { chromium } from 'playwright'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { filmOrder, scenes, readFilm } from '../src/filmRoute.ts'

const rate=Number(process.env.RATE??8),rtt=Number(process.env.RTT??105)
const width=Number(process.env.W||1440),height=Number(process.env.H||810)
const stay=Number(process.env.STAY??650)
const target=new URL(process.env.APP||'http://127.0.0.1:3000/')
target.hash=process.env.FROM||'#s4'
const names=process.env.PATHS?.trim().split(/\s+/)||filmOrder.slice(1)
const executablePath=process.env.CHROMIUM||(existsSync(chromium.executablePath())?undefined:'/usr/bin/chromium')
const browser=await chromium.launch({executablePath,args:['--disable-dev-shm-usage',...(process.env.NOGL?['--disable-webgl']:[])]})
try{
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'})
  const session=await page.context().newCDPSession(page)
  await session.send('Network.enable')
  if(rate>0)await session.send('Network.emulateNetworkConditions',{
    offline:false,latency:rtt,downloadThroughput:rate*125000,uploadThroughput:rate*125000,connectionType:'cellular4g',
  })
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  await page.addInitScript(()=>{
    performance.setResourceTimingBufferSize(1500)
    const notes=()=>document.getElementById('scene-notes')
    const steps=window.steps=[]
    let first=true,ready=-1,click=0
    const monitor=new MutationObserver(()=>{
      const name=notes()?.dataset.scene
      if(!name||ready!==-1)return
      ready=performance.now()
      const from=click,start=ready,station=document.getElementById('tour').dataset.place
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        const t=performance.now()
        steps.push({
          name,station,initial:first,start:Math.round(from),ready:Math.round(start-from),frame:Math.round(t-from),
        })
        first=false
      }))
    })
    monitor.observe(document,{subtree:true,attributes:true,attributeFilter:['data-scene']})
    window.goToNote=name=>{
      const button=notes().querySelector('.scene-track [data-scene="'+name+'"]')
      ready=-1
      click=performance.now()
      button.click()
    }
  })
  await page.goto(target.href,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.steps.length>0)
  const initial=readFilm(target.hash)
  const opening=await page.evaluate(()=>window.steps[0])
  assert.equal(opening.name,initial.name)
  assert.equal(opening.station,initial.id)
  console.log('First scene',opening)
  for(const [i,key] of names.entries()){
    assert.ok(Object.hasOwn(scenes,key),key)
    await page.waitForTimeout(stay)
    await page.evaluate(name=>window.goToNote(name),key)
    await page.waitForFunction(index=>window.steps.length===index+2,i)
    const event=await page.evaluate(()=>window.steps.at(-1))
    assert.equal(event.name,key)
    assert.equal(event.station,scenes[key].id,key)
  }
  const report=await page.evaluate(()=>({
    engine:document.querySelector('#viewport canvas')?.dataset.engine,
    steps:window.steps,
    resources:performance.getEntriesByType('resource').map(r=>({
      name:new URL(r.name).pathname,start:Math.round(r.startTime),end:Math.round(r.responseEnd),
      transferred:r.transferSize,body:r.encodedBodySize,
    })),
  }))
  const values=report.steps.slice(1).map(s=>s.frame).sort((a,b)=>a-b)
  const percentile=p=>values[Math.ceil(values.length*p)-1]
  const metrics={
    width,height,rate,rtt,stay,opening:opening.frame,changes:values.length,
    median:percentile(.5),p90:percentile(.9),worst:values.at(-1),
    downloadedKB:Math.round(report.resources.reduce((n,r)=>n+r.transferred,0)/1000),
  }
  const label=(process.argv[2]||'film-performance').replace(/[^-\w]/g,'_')
  mkdirSync('.studio',{recursive:true})
  writeFileSync('.studio/'+label+'.json',JSON.stringify({metrics,...report,errors},null,2))
  console.log('Scene frames in milliseconds',report.steps.slice(1).map(s=>s.name+' '+s.frame).join(', '))
  console.log(JSON.stringify(metrics))
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
}
