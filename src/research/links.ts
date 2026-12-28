import { keys, type Key } from '../evidence.ts'
import { specs, type Guide, type Topic } from './specs.ts'

/** Only stable, public IDs are linkable. Search text and filter form values
 * stay in the reader. Invalid page IDs open the corresponding overview. */
export type Reading={tab:number,page:number,source?:Key,method?:true}

export const sectionLink=(guide:Guide,topic?:Topic)=>
  '#research/'+guide.slug+(topic?'/'+topic.id:'')
export const sourceLink=(k:Key)=>'#research/sources/'+k

export function readResearch(fragment:string):Reading{
  const [root,slug,section,extra]=fragment.split('/')
  const home={tab:0,page:0}
  if(root!=='#research'||extra!==undefined||fragment.length>100)return home
  if(slug==='method')return {tab:2,page:0,method:true}
  if(slug==='sources'){
    const source=keys.find(k=>k===section)
    return {tab:2,page:0,...(source?{source}:{})}
  }
  const tab=specs.findIndex(g=>g.slug===slug)
  if(tab<0)return home
  return {tab,page:1+specs[tab].topics.findIndex(t=>t.id===section)}
}

/** One link per section even if a reference supports several entries. */
export function citedIn(k:Key){
  return specs.flatMap((book,tab)=>book.topics.flatMap((topic,index)=>
    topic.fields.some(row=>row.refs.includes(k))?[{tab,page:index+1,book,topic}]:[]))
}
