/** Validate an air-gapped copy with a synthetic HTTP origin. No server runs. */
import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const path=process.argv[2]||fileURLToPath(new URL('../.studio/Area-51-Atlas.html',import.meta.url))
assert.ok(existsSync(path),'Run npm run portable first')
const executablePath=process.env.CHROMIUM||(existsSync(chromium.executablePath())?undefined:'/usr/bin/chromium')
const browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:994,height:611},reducedMotion:'reduce'})
const unexpected=[]
const errors=[]
page.setDefaultTimeout(55000)
page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message.slice(0,160))})
page.on('console',m=>{if(m.type()==='error')console.warn(m.text().slice(0,165))})
await page.route('**/*',r=>{
  const {url,resourceType}=r.request()
  const target=r.request().url()
  if(target==='http://127.0.0.1/offline.html')return r.fulfill({path,contentType:'text/html'})
  if(!target.startsWith('blob:')&&!target.startsWith('data:'))unexpected.push(target.slice(0,315))
  return r.abort()
})
const wait=q=>page.waitForSelector(q)
const press=k=>page.keyboard.press(k)
try{
  await page.goto('http://127.0.0.1/offline.html')
  await wait('body.ready #tour[data-place=hangar]')
  console.log('Offline panorama ready')
  await press('?')
  await wait('.credits-link')
  const credits=await page.locator('.credits-link').evaluate(async el=>(await fetch(el.href)).text())
  assert.ok(credits.includes('Poly Haven')&&credits.includes('Meshoptimizer'))
  await press('Escape')
  await page.click('#markers [data-act=board]')
  await wait('#tour[data-place=cabin]')
  await press('c')
  await wait('.inspection.loaded')
  console.log('3D model ready')
  await press('Escape')
  await press('r')
  await wait('dialog[open] .notebook')
  const link=await page.locator('dialog[open] a.download').first().getAttribute('href')
  assert.ok(link?.startsWith('blob:'))
  await press('Escape')
  await press('g')
  await wait('.roam:not(.waiting):not(.failed) .walk-view')
  console.log('Walking set ready')
  assert.deepEqual(errors,[])
  assert.deepEqual(unexpected,[])
  console.log('Verified with zero requests beyond the initial document')
}finally{if(unexpected.length)console.error(unexpected.slice(0,4));await browser.close()}
