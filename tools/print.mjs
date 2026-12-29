/** Typeset the two print companions in Chromium, from the same data as the site.
 * The page header, citations, field list and diagrams remain vector artwork.
 */
import {chromium} from 'playwright'
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {checked,evidence,keys} from '../src/evidence.ts'
import {meanings,specs,conflicts} from '../src/research/specs.ts'
import {reading,scope} from '../src/research/method.ts'
import {diagram,chapters} from '../src/research/plans.ts'
import {profile} from '../src/research/profile.ts'
import {widths,diameter} from '../src/diameters.ts'
import {sites,numberOf} from '../src/route.ts'
import {tourURL,chapterView} from './tour-url.mjs'

const abs=p=>fileURLToPath(new URL('../'+p,import.meta.url))
const source=name=>readFileSync(abs(name),'utf8')
const file=(name,mime)=>'data:'+mime+';base64,'+readFileSync(abs(name)).toString('base64')
const css=source('tools/print.css')
const fonts=[
  ['Inter','@fontsource-variable/inter/files/inter-latin-wght-normal.woff2','100 900'],
  ['IBM','@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2','500'],
].map(([family,path,weight])=>'@font-face{font-family:'+family+';src:url('+file('node_modules/'+path,'font/woff2')+');font-weight:'+weight+'}').join('')
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=v=>String(v).padStart(2,'0')
const logo=source('index.html').match(/<svg viewBox="0 0 57 40"[^]*?<\/svg>/)[0]
const brand=`<span class="brand">${logo}<b>AREA 51</b> ATLAS</span>`
const label=(v,cls='')=>`<div class="mono ${cls}">${v}</div>`
const colorTag=v=>`<span class="origin ${v}">${esc(v)}</span>`
const cite=refs=>`<div class="refs">${refs.map(k=>`<a href="#ref-${k}">${k}</a>`).join('')}</div>`
const plateY={angel:52,groom:48,papoose:46,stairs:43,lab:60,cabin:54,reactor:63,hangar:53,lower:49,gallery:67,cylinder:63,briefing:77,court:47,ramp:61,coach:54}
function pic(id,cls=''){
  const root='public/tour/'+id+'/'
  const f=['f.webp','index.webp','card.webp'].find(key=>existsSync(abs(root+key)))
  if(!f)throw new Error('Missing cover image '+id)
  const atlas=f==='index.webp'
  const y=plateY[id]??50
  return `<figure class="${cls} ${atlas?'atlas':''}" data-focus="${y}"><img alt="${esc(sites[id]?.title||'Reconstruction')}" src="${file(root+f,'image/webp')}"></figure>`
}
const visit=(id,name)=>`<a class="visit" href="${esc(tourURL(id))}">${name} ↗</a>`
const locator=(id,route=id)=>label(visit(route,route===id?`View ${numberOf(id)} &nbsp; / &nbsp; ${esc(sites[id].title)}`:'Watch test flight'),'locator')
const isCraft=s=>s.number==='02'
function cover(s){
  const id=isCraft(s)?'hangar':'threshold'
  const title=isCraft(s)?'Sport Model':'Groom Lake &amp; S-4'
  return `<div class="mast">${brand}${label('Reconstruction &nbsp; / &nbsp; '+checked)}</div>
    <div class="hero">${pic(id)}<div class="credit">${label('Plate '+s.number)}<span>${isCraft(s)?'Disc at rest · S-4 reconstruction':'View into the hillside bay · S-4 reconstruction'}</span></div></div>
    <div class="cover-copy">
      ${label('Specification &nbsp; '+s.number+' &nbsp; / &nbsp; '+(isCraft(s)?'Aircraft':'Facility'),'kicker')}
      <h1>${title}</h1>
      <p>${esc(s.summary)}</p>
      <div class="facts">${s.metrics.map(m=>`<div>${label(esc(m.name))}<strong>${esc(m.value)}</strong></div>`).join('')}</div>
    </div>`
}
function contents(s){
  return `${label('Guide to the evidence','kicker')}<h2>Reading this specification</h2>
    <p class="standfirst">${esc(scope)}</p>
    <div class="split">
      <section>${label('Contents','rule')}
        ${[['Illustrated plan','plate'],...s.topics.map(t=>[t.name,t.id]),['Conflicting accounts','checks'],['Source register','sources']].map(([title,id],i)=>
          `<a class="contents" href="#${id}"><strong>${esc(title)}</strong><em>${num(i+3)}</em></a>`).join('')}
      </section>
      <section>${label('Evidence key','rule')}
        ${Object.entries(meanings).map(([k,value])=>`<div class="meaning">${colorTag(k)}<p>${esc(value)}</p></div>`).join('')}
      </section>
    </div>
    <div class="read-key">
    ${[primary(),reading.find(r=>r.name==='How to read the numbers')].map(r=>`<div><h3>${esc(r.name)}</h3><p>${esc(r.copy)}</p></div>`).join('')}
    </div>
    <div class="instruction">${label('Digital edition')} <p>Select a chapter or source code to jump to its page. The view links marked ↗ open the walkthrough at that stop.</p></div>`
}
const primary=()=>reading.find(r=>r.name==='Primary and secondary material')

function plan(id){
  const s=chapters[id]
  const marks=Object.entries(s.points).map(([k,[x,y]])=>
    `<g transform="translate(${x} ${y})"><circle r="16.4" fill="#b94418" stroke="#fff" stroke-width="2.5"/>
      <text text-anchor="middle" y="5.5" stroke="none" fill="#fff" font-size="16">${numberOf(k)}</text></g>`).join('')
  return diagram(id,true).replace('</svg>',marks+'</svg>')
}
function plates(s){
  const craft=isCraft(s)
  const id=craft?'sport':'s4',c=chapters[id]
  return `${label('Illustrated plan','kicker')}<h2>${esc(c.title)}</h2>
    <p class="standfirst">${craft?'The numbered stops follow the visitor from the work stand to the lower deck. The profile below uses the 52-foot estimate.':'The central bay and the adjoining workrooms share a local coordinate system. The numbered stops match the tour. Distances between rooms are compressed.'}</p>
    <div class="map">
      <div class="plate">${plan(id)}</div>
      <section class="poi">${label('View index','rule')}
        ${Object.keys(c.points).map(k=>`<div><span>${numberOf(k)}</span>${visit(k,esc(sites[k].title))}</div>`).join('')}
        <p>${craft?'The lower deck is shown beneath the seats. Only the envelope is drawn above the middle level. Lazar said he never saw inside the crown.':'The hillside bay is an illustrative reconstruction. This drawing describes the walkthrough and carries no real-world coordinates.'}</p>
      </section>
    </div>
    ${craft?`<div class="section-block">${label('Longitudinal section &nbsp; / &nbsp; Dimensions exclude the tip','rule')}${profile('Cutaway',false,true)}</div>`:
      `<div class="eras">${label('Groom Lake &nbsp; / &nbsp; Three periods in the tour','rule')}
        <div>${['angel','oxcart','groom'].map((key,i)=>`<section>${pic(key)}${label(['1955','Mid-1960s','Late 1980s'][i])}<strong>${['The first U-2','A-12 OXCART','Employee shuttle'][i]}</strong></section>`).join('')}</div>
        <p>Stop 04 looks out across the apron. Stops 05 and 06 move the visitor onto a bus. The next jump takes the story to Papoose Lake. The journey is an interpretation of the accounts.</p></div>`}`
}
function subject(g,t,i){
  const shot=t.id==='flight'?'witness':t.stop
  return `<div class="heading-line">${label('Chapter &nbsp; '+num(i+1),'kicker')}${locator(t.stop,chapterView(t))}</div>
    <h2>${esc(t.name)}</h2><p class="standfirst">${esc(t.lead)}</p>
    ${pic(shot,'wide')}
    <div class="table-head">${label('Feature')}${label('Basis and dimensions')}${label('Sources')}</div>
    <div class="spec-fields">${t.fields.map(f=>`
      <div class="spec-row">
        <section><strong>${t.id==='flight'&&f.feature==='Viewpoints'?visit('flight/below@14.5,account','Walk below'):esc(f.feature)}</strong><b>${esc(f.value)}</b>${colorTag(f.origin)}</section>
        <p>${esc(f.detail)}</p>${cite(f.refs)}
      </div>`).join('')}</div>`
}
const debates=g=>(isCraft(g)?[0,2]:[1,3]).map(i=>conflicts[i])
function issues(g){
  const craft=isCraft(g)
  const limits=reading.find(r=>r.name===(craft?'One source can appear many times':'Six film interviews'))
  const compare=craft?
    `<div class="compare">${label('Diameter in metres &nbsp; / &nbsp; Common scale','rule')}
      ${widths.map(({feet,source},i)=>`<div class="bar"><small>${esc(source)}</small><div><i style="width:${feet/52.75*100}%"></i></div><b>${diameter(i,true)}</b></div>`).join('')}
      <p>The height stays fixed at 16 ft (4.88 m). At the same height, reducing the diameter from 52 ft to 40 ft makes the upper slope steeper.</p>
    </div>`:
    `<div class="compare">${label('Reported cutoff in feet &nbsp; / &nbsp; Illustrative ranges','rule')}
      <div class="bar"><small>${visit('flight/witness@1989,3.3','1989 report')}</small><div><i style="margin-left:66.666%;width:33.334%"></i></div><b>20–30 ft</b></div>
      <div class="bar"><small>${visit('flight/witness@2019,3.3','2019 interview')}</small><div><i style="width:33.334%;background:linear-gradient(to right,#aac0c5 0% 50%,#275868 50%)"></i></div><b>≤ 5–10 ft</b></div>
      <p>The lighter segment allows for an earlier cutoff. ${visit('flight/witness@2026,1.2','The 2026 account')} describes a glow and a silent rise.</p>
    </div>`
  return `${label('Evidence review','kicker')}<h2>Conflicting accounts</h2>
    <p class="standfirst">${craft?'Different lengths imply different silhouettes. The same problem appears on the workbench, where the size of the base changes between accounts.':'The flight player compares three descriptions of the lift. No flight data is available. Even the width of individual hangar doors varies across the accounts.'}</p>
    ${compare}
    <div class="disputes">${[...debates(g),{title:limits.name,body:limits.copy,refs:limits.refs}].map(item=>`<section>
      <div><h3>${esc(item.title)}</h3>${cite(item.refs)}</div><p>${esc(item.body)}</p>
    </section>`).join('')}</div>
    <div class="exhibit">${(craft?['rim','reactor']:['court','papoose']).map(id=>`<div>${pic(id)}${locator(id)}</div>`).join('')}</div>`
}
function register(g){
  const refs=new Set([...g.topics.flatMap(t=>t.fields.flatMap(f=>f.refs)),...debates(g).flatMap(d=>d.refs),
    ...reading.filter(r=>r.name===(isCraft(g)?'One source can appear many times':'Six film interviews')).flatMap(r=>r.refs)])
  const selected=keys.filter(k=>refs.has(k))
  const count=Math.ceil(selected.length/5)
  const pages=[]
  for(let i=0;i<count;i++){
    const from=Math.round(i*selected.length/count)
    const to=Math.round((i+1)*selected.length/count)
    const subset=selected.slice(from,to)
    const group=
      `<div class="heading-line">${label('References &nbsp; / &nbsp; '+num(from+1)+'–'+num(to)+' of '+selected.length,'kicker')}${label('Select a title to open its source')}</div>
      <h2>Source register</h2>
      <div class="entries">${subset.map(k=>{
        const r=evidence[k]
        return `<div class="entry" id="ref-${k}">
          <div class="refid"><b>${k}</b><small>${esc(r.group)}</small></div>
          <section>
            <a href="${esc(r.url)}"><strong>${esc(r.title)}</strong> <span>↗</span></a>
            <address>${esc(r.by)}</address><p>${esc(r.use)}</p><aside>${esc(r.locator)}</aside>
          </section>
        </div>`
      }).join('')}</div>`
    pages.push({body:group,id:i?'sources-'+i:'sources',cls:'reference n'+subset.length})
  }
  return pages
}
function compile(g){
  const pages=[
    {id:'front',cls:'cover',body:cover(g)},
    {id:'contents',cls:'index',body:contents(g)},
    {id:'plate',cls:'maps',body:plates(g)},
    ...g.topics.map((t,i)=>({id:t.id,cls:'chapter count'+t.fields.length,body:subject(g,t,i)})),
    {id:'checks',cls:'contrasts',body:issues(g)},
    ...register(g),
  ]
  const body=pages.map(({id,body,cls},i)=>`<article id="${id}" class="${cls}">
    ${i===0?body:`<header><a href="#front">${brand}</a>${label('Spec '+g.number+' &nbsp; / &nbsp; '+esc(g.title))}</header>
      <main>${body}</main>
      <footer><a href="#contents">Contents</a><span>${checked}</span><em>${num(i+1)} &nbsp; / &nbsp; ${num(pages.length)}</em></footer>`}
  </article>`).join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Area 51 Atlas · ${esc(g.title)} · Specification ${g.number}</title><style>${fonts}\n${css}</style></head><body>${body}</body></html>`
}
const local=process.env.CHROMIUM||'/usr/bin/chromium'
const chrome=await chromium.launch({headless:true,executablePath:existsSync(local)?local:undefined})
try{
  for(const s of specs){
    const output=abs('public/specs/'+s.slug+'.pdf')
    const page=await chrome.newPage({viewport:{width:794,height:1123}})
    await page.emulateMedia({media:'print'})
    await page.setContent(compile(s),{waitUntil:'load',timeout:120000})
    const report=await page.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all([...document.images].map(img=>img.decode()))
      const err=[]
      const pages=[...document.querySelectorAll('article')]
      for(const a of document.querySelectorAll('a[href^="#"]')){
        if(!document.querySelector(a.hash))err.push('Unresolved destination '+a.hash)
      }
      for(const p of pages){
        const box=p.querySelector('main')
        if(!box)continue
        const heading=p.querySelector('.wide')
        const end=box.getBoundingClientRect().bottom
        let fields=p.querySelector('.spec-fields,.entries')
        function overflow(){
          const rows=fields||box
          return rows.lastElementChild.getBoundingClientRect().bottom-end
        }
        if(heading){
          const delta=overflow()
          if(delta>0)heading.style.height=Math.max(116,heading.clientHeight-delta-3)+'px'
          // Text can wrap differently on systems with another version of the font engine.
          for(let adjust=0;overflow()>0&&adjust<6;adjust++){
            const f=parseFloat(getComputedStyle(box).getPropertyValue('--copy'))
            box.style.setProperty('--copy',(f-.14)+'px')
          }
        }
        if(overflow()>1)err.push(p.id+' overflow '+Math.ceil(overflow())+'px')
        if(p.scrollWidth>p.clientWidth+1||p.scrollHeight>p.clientHeight+1)err.push(p.id+' exceeds the page')
      }
      for(const f of document.querySelectorAll('figure')){
        const h=f.clientHeight,n=f.clientWidth
        const el=f.firstElementChild
        const atlas=f.classList.contains('atlas')
        const w=el.naturalWidth/(atlas?3:1),height=el.naturalHeight/(atlas?2:1)
        const s=Math.min(w/n,height/h)
        const y=Math.max(0,Math.min(height-h*s,height*Number(f.dataset.focus)/100-h*s*.5))
        // Place just the area used in print at up to 225 dpi. Embedding a
        // full six-face panorama in every plate would inflate the file.
        const paper=document.createElement('canvas')
        const factor=Math.min(s,225/96)
        paper.width=Math.round(n*factor)
        paper.height=Math.round(h*factor)
        const ctx=paper.getContext('2d',{alpha:false})
        ctx.imageSmoothingQuality='high'
        ctx.drawImage(el,(w-s*n)/2,y,s*n,s*h,0,0,paper.width,paper.height)
        el.src=paper.toDataURL('image/jpeg',.926)
        await el.decode()
        f.classList.remove('atlas')
        el.style.cssText='top:0;height:100%;width:100%'
        paper.width=paper.height=1
      }
      return {count:pages.length,issues:err,links:document.links.length,
        photos:[...document.querySelectorAll('.wide')].map(el=>el.clientHeight)}
    })
    console.log(s.slug,report)
    await page.pdf({path:output,printBackground:true,preferCSSPageSize:true,tagged:true,outline:true,timeout:120000})
    await page.close()
    if(report.issues.length)process.exitCode=1
  }
}finally{
  await chrome.close()
}
