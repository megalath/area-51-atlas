/** Follow the story in a clean browser. For a shortened diagnostic run set
 * RATE between 1 and 4. Default speed matches what a visitor hears. */
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync,mkdirSync } from 'node:fs'
import { chapters,starts,captionAt,duration } from '../src/guide/chapters.ts'

const executablePath=process.env.CHROMIUM||(existsSync(chromium.executablePath())?undefined:'/usr/bin/chromium')
const origin=new URL(process.env.APP||'http://127.0.0.1:3000/')
const phone=!!process.env.MOBILE
const rate=Number(process.env.RATE||1)
const prefix='test-results/playback/'+(phone?'phone':'desktop')+'-'
mkdirSync('test-results/playback',{recursive:true})
const browser=await chromium.launch({executablePath,headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',...(process.env.NOGL?['--disable-webgl']:[])]})
const errors=[],clips=[]
const begin=Date.now()
try{
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:876},isMobile:phone,hasTouch:phone,reducedMotion:process.env.REDUCED?'reduce':'no-preference'})
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('response',r=>{
    const parsed=new URL(r.url())
    if(parsed.pathname.endsWith('.mp3'))clips.push(parsed.pathname)
    if(r.status()>=400)errors.push([parsed.pathname,r.status()])
  })
  await page.goto(new URL('#guide',origin).href,{waitUntil:'domcontentloaded',timeout:90000})
  await page.waitForSelector('#guide[data-playback=paused]')
  assert.equal(await page.locator('#tour header').isVisible(),false)
  assert.equal(await page.locator('#location').isVisible(),false)
  await page.screenshot({path:prefix+'arrival.png'})
  assert.equal(clips.length,0)
  await page.click('[data-guide=play]')
  await page.waitForFunction(()=>document.querySelector('#guide audio')?.currentTime>0)
  if(rate!==1)await page.locator('#guide audio').evaluate((e,rate)=>e.playbackRate=rate,rate)
  const points=[6.1,7.6,11.94,8.45,11.31,14.24,6.91,16.66,9.15]
  for(const [index,{id}] of chapters.entries()){
    const min=starts[index]+points[index]
    await page.waitForFunction(t=>document.querySelector('#guide audio').currentTime>=t,min,{timeout:64000})
    await page.waitForSelector('#tour[data-place='+id+']')
    const [chapter,time,busy,caption,arch]=await page.evaluate(()=>[
      document.querySelector('#guide').dataset.chapter,document.querySelector('#guide audio').currentTime,
      document.querySelector('#viewport').getAttribute('aria-busy'),document.querySelector('.guide-line span').textContent,document.querySelector('#markers').dataset.arch,
    ])
    assert.equal(id,chapter)
    assert.equal(busy,null)
    const delta=time-starts[index]
    const near=[0,-.2,-.5,-1.,-1.5].map(dt=>captionAt(index,delta+dt))
    if(!near.includes(caption))errors.push(['caption out of sync',id,delta,caption])
    if(id==='cabin')assert.equal(arch,'true')
    console.log(id,delta.toFixed(2),caption.slice(0,46))
    await page.screenshot({path:prefix+id+'.png'})
  }
  await page.waitForSelector('.guide-end:not([hidden])')
  await page.screenshot({path:prefix+'finished.png'})
  assert.deepEqual([...new Set(clips)],['/media/inside.mp3'])
  const actual=await page.locator('#guide audio').evaluate(el=>el.currentTime)
  assert.ok(Math.abs(actual-duration)<.18,actual)
  await page.click('[data-guide=play]')
  await page.waitForSelector('#guide[data-chapter=papoose][data-playback=playing]')
  await page.waitForFunction(()=>document.querySelector('#guide audio').currentTime<3)
  await page.click('[data-guide=exit]')
  await page.waitForSelector('#location h1')
  assert.equal(await page.locator('audio').count(),0)
  assert.equal(new URL(page.url()).hash,'#papoose')
  assert.deepEqual(errors,[])
  console.log('All chapters, end screen and replay verified',((Date.now()-begin)/1000).toFixed(1)+' s')
}finally{await browser.close()}
