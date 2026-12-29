/** Smoke tests for shared links in clean browser profiles, including the 2D path. */
import {webkit,firefox,chromium} from 'playwright'
import {existsSync,mkdirSync} from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const base=(process.env.APP||'http://127.0.0.1:3000/').replace(/#.*$/,'')
const dir='test-results/compat'
mkdirSync(dir,{recursive:true})

async function run(engine,mobile){
  const name=engine.name()
  const chromiumPath=process.env.CHROMIUM||(existsSync(chromium.executablePath())?undefined:'/usr/bin/chromium')
  const executablePath=name==='chromium'?chromiumPath:process.env[name.toUpperCase()]||undefined
  const browser=await engine.launch({executablePath,args:engine===chromium?['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']:[]})
  try{
    const page=await browser.newPage({
      viewport:mobile?{width:390,height:844}:{width:1240,height:755},
      reducedMotion:'no-preference',hasTouch:mobile,...engine!==firefox?{isMobile:mobile}:{},
    })
    page.setDefaultTimeout(65000)
    const issues=[]
    page.on('pageerror',e=>issues.push(e.message.slice(0,260)))
    page.on('response',r=>{if(r.status()>=400)issues.push([r.status(),new URL(r.url()).pathname])})
    page.on('console',m=>{
      if(m.type()==='error')console.warn(name,m.text().slice(0,195))
      if(/GL_INVALID_|GL_OUT_OF_MEMORY/.test(m.text()))issues.push(m.text().slice(0,160))
    })
    const see=q=>page.locator(q).first().waitFor({state:'visible'})
    const touch=selector=>mobile?page.tap(selector):page.click(selector)
    const shoot=async label=>{
      await page.waitForTimeout(520)
      await page.screenshot({path:dir+'/'+name+'-'+label+'.png',animations:'disabled'})
    }
    const open=async hash=>{
      await page.goto('about:blank')
      await page.goto(base+'#'+hash,{waitUntil:'domcontentloaded'})
    }
    const ready=id=>see('#tour[data-place="'+id+'"] #viewport:not([aria-busy])')
    try{
      await open('measure/hatch@0,-15,1.4~-16,-15,16,-15')
      await see('#ruler[data-points="2"]')
      assert.match(await page.locator('#ruler output').innerText(),/1\.5[5-7] m/)
      await touch('#ruler [data-act=end-ruler]')
      await see('#markers [data-act=cabin]')
      await open('hatch')
      await ready('hatch')
      const renderer=await page.getAttribute('#viewport canvas','data-engine')
      console.log(name,browser.version(),renderer)
      await shoot('hatch')
      await touch('#markers [data-act=cabin]')
      await ready('cabin')
      await touch('#markers [data-act=arch]')
      await see('#markers[data-arch=true]')
      await shoot('arch')
      console.log(name,'hatch → cabin → open arch')
      await open('walk/seat')
      await see('.roam:not(.waiting) .walk-view[data-landmark=seat],.walk-fail')
      const fallback=!!await page.locator('.walk-fail').count()
      if(fallback)assert.equal(renderer,'canvas2d','Walk failed despite WebGL support')
      await shoot('walk')
      if(fallback)await touch('.walk-return')
      else {
        await see('.walk-view[data-detail=full]')
        await touch('[data-w=panorama]')
        await ready('seat')
        await touch('#sections [data-act=walk]')
        await see('.roam:not(.waiting) .walk-view[data-detail=full][data-landmark=seat]')
        await shoot('resume')
        const {width,height}=page.viewportSize()
        const clip={x:Math.floor(width*.3),y:Math.floor(height*.3),width:Math.floor(width*.4),height:Math.floor(height*.4)}
        const {channels}=await sharp(await page.screenshot({clip})).stats()
        assert.ok(channels[1].mean>6&&channels[1].stdev>3,'Restored frame has no scene detail')
        await touch('.vicinity button:has-text("Stand up")')
        await touch('.walk-back [data-act=close]')
      }
      await ready('seat')
      console.log(name,fallback?'Walk unavailable, panoramic route working':'seated Walk → panorama → return to seat → stand')
      await open('model/cutaway@41.3,14.72,32.01~note3')
      await see('.inspection.loaded[data-layer=Cutaway]')
      await shoot('section')
      const staticModel=!!await page.locator('.inspection.static').count()
      if(!fallback)assert.ok(!staticModel,'Unexpected model fallback')
      if(!staticModel)await touch('[data-view=dismiss]')
      await touch('[data-mode=Exploded]')
      await see('[data-layer=Exploded]')
      await touch('.studio-share')
      await see('.studio-copied:not(:empty)')
      console.log(name,staticModel?'section diagram':'3D cutaway',await page.locator('.studio-copied').innerText())
      await open('flight/witness@1989,7.38')
      await see('.simulation.loaded [data-angle=witness]')
      assert.equal(await page.locator('.transport input').inputValue(),'7.38')
      await shoot('flight')
      await touch('[data-angle=witness]')
      await see('[data-angle=flank]')
      await touch('[data-year="2026"]')
      await see('[data-year="2026"][aria-pressed=true]')
      assert.equal(await page.locator('#cutoff').textContent(),'Silent lift')
      assert.equal(await page.locator('.transport input').inputValue(),'7.38')
      await open('flight/below@0,account')
      await see('.under.loaded[data-sight=sky] .studio-share:enabled')
      assert.equal(await page.locator('.below-diagram').count(),staticModel?1:0)
      await touch('[data-hull=solid]')
      await see('.under[data-sight=solid]')
      await shoot('below')
      await touch('[data-stop="14.5"]')
      await see('.under-track [aria-valuetext^="47.6 ft"]')
      await open('research/sources/J19')
      await see('.record[data-record=J19]')
      await touch('[data-book="1"][data-page="1"]')
      await see('.profile-art svg')
      await shoot('research')
      await open('guide')
      await see('#guide')
      await shoot('guide')
      await open('guide/cabin@11.9')
      await see('#guide[data-chapter=cabin][data-playback=paused]')
      await page.waitForSelector('#markers[data-arch=true]',{state:'attached'})
      assert.equal(await page.locator('#guide input').inputValue(),'108')
      assert.match(await page.locator('.guide-line').innerText(),/right through it/i)
      await shoot('shared-guide')
      assert.deepEqual(issues,[])
      console.log(name,'flight → source → citation → tour passed')
    }catch(error){
      console.warn(name,'failed on',page.url(),issues,await page.locator('body').innerText({timeout:2000}).then(t=>t.slice(-275)).catch(()=>'-'))
      await shoot('failure').catch(()=>{})
      throw error
    }
  }finally{await browser.close()}
}

const requested=process.argv.slice(2)
let failed=0
for(const engine of [webkit,firefox,chromium]){
  if(requested.length&&!requested.includes(engine.name()))continue
  try{await run(engine,engine===webkit)}catch(e){failed++;console.error(engine.name(),e.stack.slice(0,800))}
}
if(failed)process.exitCode=1
