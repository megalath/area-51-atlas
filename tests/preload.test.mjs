/** Exercise the inline first-request script against the runtime parser.
 * A shared comparison should never download the default eye first. */
import test from 'node:test'
import assert from 'node:assert/strict'
import {Script} from 'node:vm'
import config from '../vite.config.mjs'
import catalog from '../public/tour/catalog.json' with {type:'json'}
import {readFilm,filmLink,filmOrder,scenes,secondView,studyFor} from '../src/filmRoute.ts'
import {panoramaId} from '../src/links.ts'

const start=config({command:'build'}).plugins.find(plugin=>plugin.name==='preload-starting-panorama')
const html=start.transformIndexHtml('<meta charset="UTF-8">')
const script=new Script(html.match(/<script>([\s\S]*?)<\/script>/)[1])
function first(hash){
  const opened=[]
  const head={append:link=>opened.push(link)}
  script.runInNewContext({document:{head,createElement:tag=>({tag})},location:{hash},window:{}})
  assert.ok(opened.length<=1)
  if(!opened.length)return
  const [request]=opened
  assert.equal(request.tag,'link')
  assert.equal(request.rel,'preload')
  assert.equal(request.as,'image')
  assert.equal(request.fetchPriority,'high')
  assert.match(request.href,/^\.\/tour\/[a-z-]+\/index\.webp\?v=[\da-f]{12}$/,hash)
  return request.href.split('/')[2]
}
function check(hash){
  const {id,study,night}=readFilm(hash)
  const file=study??panoramaId(id,night)
  assert.equal(first(hash),catalog[file]?.atlas?file:id,hash)
}
test('HTML starts with the chosen film camera, lighting and study before the app boots',()=>{
  for(const key of filmOrder){
    const home=scenes[key],other=secondView[key]?.view,study=studyFor(key)
    check(filmLink(key))
    for(const night of [false,true]){
      check(filmLink(key,home.pose,night))
      if(other)check(filmLink(key,other.pose,night,undefined,other.id))
    }
    if(study)check(filmLink(key,home.pose,false,study))
  }
  for(const hash of ['#s4','#s4/times','#s4/no-such-place','#s4/__proto__','#s4/reader@0,-1,1,hall@wrong',
    '#s4/arch@0,-1,1,blue','#s4/crown@0,8,1,ring','#s4/flag@-2,NaN,1,day','#s4/bus@8.7,-7,2,aisle'])check(hash)
})
test('The initial fetch stays local and skips full-screen studio and sightline links',()=>{
  for(const hash of ['#walk/stairs@flag,1.78,1.8,detail','#flight/below','#model/52.8ft'])assert.equal(first(hash),undefined)
  for(const hash of ['','#../../other','#constructor','#guide/unknown'])assert.equal(first(hash),hash==='#guide/unknown'?'papoose':'hangar')
  assert.equal(first('#walk/lab'),'lab')
  assert.equal(first('#measure/hatch@7,-10,1.4'),'hatch')
})
