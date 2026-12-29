/** Emit the two versioned specifications and the public evidence register. Node 24+. */
import { writeFile, mkdir } from 'node:fs/promises'
import { checked, evidence, keys, groups } from '../src/evidence.ts'
import { meanings, specs, conflicts } from '../src/research/specs.ts'
import { reading, scope } from '../src/research/method.ts'
import { sites, order } from '../src/route.ts'
import {reviews,reviewTarget,reviewLink} from '../src/review.ts'
import {tourURL,chapterView} from './tour-url.mjs'

const doc=new URL('../docs/',import.meta.url)
const out=new URL('../public/specs/',import.meta.url)
await Promise.all([mkdir(doc,{recursive:true}),mkdir(out,{recursive:true})])
const safe=x=>x.replaceAll('|','\\|')
const cite=(refs,same=false)=>refs.map(k=>'['+k+']('+(same?'':'sources.md')+'#'+k.toLowerCase()+')').join(' · ')
const list=items=>items.map(i=>'- '+i).join('\n')
const guideLinks=specs.map(g=>'['+g.title+']('+g.slug+'.md)').join(' · ')

for(const s of specs){
  const paragraphs=[
    '# '+s.title,
    '**Area 51 Atlas · Specification '+s.number+'** · Reviewed '+checked+' · [PDF](../public/specs/'+s.slug+'.pdf)',
    s.summary,
    '[Source audit](sources.md) · '+guideLinks,
    '## Reading the specification',
    list(Object.entries(meanings).map(([name,meaning])=>'**'+name+'** — '+meaning)),
    reading.find(r=>r.name==='How to read the numbers').copy,
  ]
  for(const t of s.topics){
    paragraphs.push('## '+t.name,t.lead,'['+(t.id==='flight'?'Watch the test flight':'Visit '+sites[t.stop].title)+']('+tourURL(chapterView(t))+')',
      ['| Feature | Value | Basis | Detail | References |','|---|---|---|---|---|',
        ...t.fields.map(f=>'| '+[f.view?'['+f.feature+']('+tourURL(f.view)+')':f.feature,f.value,f.origin,f.detail,cite(f.refs)].map(safe).join(' | ')+' |')].join('\n'))
  }
  paragraphs.push('## Scope',scope,'The [source audit](sources.md) gives links, dates, locators, limitations and other versions of disputed details.')
  await writeFile(new URL(s.slug+'.md',doc),paragraphs.join('\n\n')+'\n')
}
const registry=['# Source audit','**Area 51 Atlas · '+keys.length+' entries** · Reviewed '+checked,scope,guideLinks,
  '## Method and limits',...reading.flatMap(a=>['### '+a.name,a.copy+' '+cite(a.refs,true)]),
  '## Disagreements',...conflicts.flatMap(a=>['### '+a.title,a.body+' '+cite(a.refs,true)]),
  '## Reconstructing S4',
  '[Compare the interviews in the tour]('+tourURL(reviewLink.slice(1))+'). Select a view to explore the corresponding detail. Times below are offsets into the linked interviews. The two accounts describe the same production and do not independently establish the existence of the site.',
  ['| View | Detail | Bob Lazar | Luigi Vendittelli |','|---|---|---|---|',
    ...reviews.map(item=>'| '+[
      '['+item.title+']('+tourURL(reviewTarget(item).slice(1))+')',item.detail,
      ...[item.lazar,item.director].map(q=>'['+q.ref+' · '+q.at+'](<'+q.href+'>)')
    ].map(safe).join(' | ')+' |')].join('\n'),
  '## Tour index',
  ['| No. | Stop | Period | Basis | References |','|---:|---|---|---|---|',
    ...order.map((name,i)=>{const s=sites[name];return '| '+[i+1,'['+s.title+']('+tourURL(name)+')',s.era,s.source,cite(s.refs,true)].join(' | ')+' |'})].join('\n')]
for(const group of groups){
  registry.push('## '+group)
  for(const key of keys.filter(k=>evidence[k].group===group)){
    const ref=evidence[key]
    registry.push('### '+key,'**['+ref.title+'](<'+ref.url+'>)**<br>\n'+ref.by+'<br>\n'+ref.locator,ref.use)
  }
}
await writeFile(new URL('sources.md',doc),registry.join('\n\n')+'\n')
await writeFile(new URL('evidence.json',out),JSON.stringify({checked,scope,reading,meanings,specs,conflicts,evidence},null,2)+'\n')
console.log('Wrote specifications for '+specs.length+' guides and '+keys.length+' annotated references.')
if(process.argv.includes('--print'))await import('./print.mjs')
