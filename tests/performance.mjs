/** Network and input timing in an isolated cloud Chromium session.
 * Set RATE (Mbit/s), RTT (ms) and APP for a repeatable cold load. */
import { chromium } from 'playwright'
import {existsSync,writeFileSync} from 'node:fs'
const app=process.env.APP||'http://127.0.0.1:3000/'
const rate=Number(process.env.RATE||8),rtt=Number(process.env.RTT||105)
const log=process.argv[2]||'timings'
const executablePath=process.env.CHROMIUM||(existsSync(chromium.executablePath())?undefined:'/usr/bin/chromium')
const browser=await chromium.launch({executablePath,args:[...(process.env.NORMAL?[]:['--enable-unsafe-swiftshader','--use-angle=swiftshader']),'--disable-dev-shm-usage',...(process.env.NOGL?['--disable-webgl']:[])]})
const context=await browser.newContext({viewport:{width:Number(process.env.W||1240),height:Number(process.env.H||756)},reducedMotion:'no-preference'})
const page=await context.newPage()
const cd=await context.newCDPSession(page)
await cd.send('Network.enable')
if(rate>0)await cd.send('Network.emulateNetworkConditions',{offline:false,latency:rtt,downloadThroughput:rate*125000,uploadThroughput:rate*125000,connectionType:'cellular4g'})
page.setDefaultTimeout(90000)
page.on('pageerror',e=>console.error('Browser error',e.message.slice(0,150)))
await page.addInitScript(()=>{
  let start=0,previous='',reported=false
  const log=window.visitLog=[]
  const record=(step,id,baseline=start)=>{
    const t=performance.now()
    const item={step,id,t:Math.round(t),ms:Math.round(t-baseline)}
    log.push(item)
  }
  record('begin','')
  let opening=false
  const observe=new MutationObserver(()=>{
    if(!opening&&document.querySelector('#viewport .panorama')){
      opening=true
      requestAnimationFrame(()=>requestAnimationFrame(()=>record('preview','')))
    }
    const current=document.querySelector('#tour')?.dataset.place
    if(current&&current!==previous){
      previous=current
      record('place',current)
      const baseline=start
      requestAnimationFrame(()=>requestAnimationFrame(()=>record('frame',current,baseline)))
    }
    if(current&&document.body.classList.contains('ready')&&!document.querySelector('#viewport[aria-busy=true]')&&!reported){
      reported=true
      record('ready',current)
    }
  })
  observe.observe(document,{childList:true,subtree:true,attributeFilter:['class','data-place','aria-busy']})
  window.beginLeg=key=>{reported=false;start=performance.now();record('click',key)}
})
const results={}
try{
  await page.goto(app,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('body.ready #viewport:not([aria-busy])')
  if(process.env.LITE)await page.addStyleTag({content:'*{backdrop-filter:none!important;box-shadow:none!important;transition:none!important}'})
  await page.waitForTimeout(Number(process.env.STAY||1450))
  for(const next of (process.env.PATHS??'rim hangar board seat cabin hatch').split(' ').filter(Boolean)){
    const id=next==='board'?'cabin':next
    await page.evaluate(k=>{
      window.beginLeg(k)
      const targets=[...document.querySelectorAll('[data-act="'+k+'"]')]
      const target=targets.find(e=>e.offsetWidth)
      if(target)target.click()
      else location.hash=k
    },next)
    await page.waitForSelector('#tour[data-place="'+id+'"] #viewport:not([aria-busy])')
    await page.waitForFunction(id=>window.visitLog.some(row=>row.id===id&&row.step==='frame'&&row.t>=window.visitLog.filter(a=>a.step==='click').at(-1).t),id)
    await page.waitForTimeout(300)
  }
  results.rows=await page.evaluate(()=>window.visitLog)
  console.log('Navigation',results.rows.filter(a=>a.step==='ready'||a.step==='frame').map(({step,id,ms})=>id+' '+step+' '+ms).join(', '))
  const op=async(key,selector)=>{
    const start=await page.evaluate(name=>{
      const t=performance.now()
      document.querySelector('#sections [data-act='+name+']').click()
      return t
    },key)
    await page.waitForSelector(selector)
    const data=await page.evaluate(t=>({ms:Math.round(performance.now()-t),kb:Math.round(performance.getEntriesByType('resource').filter(a=>a.startTime>=t).reduce((acc,r)=>acc+r.encodedBodySize,0)/1000)}),start)
    console.log(key,data)
    results[key]=data
  }
  if(!process.env.PANORAMAS){
    if(!process.env.WALK_ONLY){
      await op('model','.inspection.loaded')
      await page.keyboard.press('Escape')
      await page.waitForTimeout(400)
    }
    if(!process.env.MODEL_ONLY){
    await op('walk','.roam:not(.waiting):not(.failed) .walk-view')
    await page.keyboard.down('ArrowRight')
    const quality=await page.evaluate(async()=>{
      const start=performance.now()
      const view=document.querySelector('.walk-view')
      const engine=view.dataset.engine
      let n=0,t=start,gaps=[],painted=0
      const observer=new MutationObserver(changes=>{painted+=changes.length})
      observer.observe(view,{attributes:true,attributeFilter:['data-frame']})
      while(t-start<2300){
        const before=t
        t=await new Promise(resolve=>requestAnimationFrame(resolve))
        gaps.push(Math.round(t-before))
        n++
      }
      observer.disconnect()
      gaps.sort((a,b)=>a-b)
      return {engine,renderHz:painted?Math.round(painted*1000/(t-start)):undefined,hz:Math.round(n/((t-start)/1000)),p90:gaps[Math.floor(.9*n)],max:gaps.at(-1)}
    })
    await page.keyboard.up('ArrowRight')
    console.log('Turn rAF',quality)
    results.quality=quality
    if(process.env.WALK_PLACES){
      const list=results.places=[]
      if(!process.env.WALK_QUICK)await page.waitForSelector('.walk-view[data-detail=full]')
      await page.waitForTimeout(1300)
      for(const place of process.env.WALK_PLACES.split(' ')){
        await page.keyboard.press('m')
        const dest=page.locator('[data-w=goto-'+place+']')
        await dest.waitFor()
        if(Number(process.env.HOVER)>0){
          await dest.hover()
          await page.waitForTimeout(Number(process.env.HOVER))
        }
        const tick=await dest.evaluate(button=>{const t=performance.now();button.click();return t})
        await page.waitForSelector('.roam:not(.waiting) .walk-view[data-landmark="'+place+'"]')
        const elapsed=await page.evaluate(async tick=>{
          const ready=performance.now()-tick
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
          return {ready:Math.round(ready),frame:Math.round(performance.now()-tick)}
        },tick)
        list.push({place,...elapsed})
        console.log('Walk to',place,elapsed)
        await page.waitForTimeout(Number(process.env.REST??400))
      }
    }
    }
  }
  results.fetch=await page.evaluate(()=>performance.getEntriesByType('resource').map(a=>({asset:a.name.split('/').slice(3).join('/'),start:Math.round(a.startTime),end:Math.round(a.responseEnd),kb:Math.round(a.encodedBodySize/1000)})))
  results.paint=await page.evaluate(()=>Object.fromEntries(performance.getEntriesByType('paint').map(p=>[p.name,Math.round(p.startTime)])))
  results.rate=rate
  results.rtt=rtt
  writeFileSync('.studio/'+log+'.json',JSON.stringify(results,null,2))
}finally{await browser.close()}
