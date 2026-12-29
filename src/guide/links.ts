import { chapterAt,chapters,duration,starts } from './chapters.ts'
import { bookmark,current } from '../links.ts'
import type { Pose } from '../space.ts'

/** Time is relative to the start of the named chapter. An edit to an earlier
 * chapter therefore won't send an existing link to a different room. */
export function guidedMoment(at:number,pose?:Pose){
  if(!Number.isFinite(at)||at>=duration||at<0||(!pose&&at===0))return '#guide'
  const i=chapterAt(at)
  const id=chapters[i].id
  const hundredths=Math.floor((at-starts[i])*100+1e-7)
  const offset=hundredths/100
  const angle=pose?'~'+bookmark(id,pose).split('@')[1]:''
  return '#guide/'+id+(offset?'@'+offset:'')+angle
}

export function guidedTime(link:string):{at:number,pose?:Pose}{
  if(link.length>128)return {at:0}
  const match=/^#guide\/([a-z]+)(?:@(\d{1,2}(?:\.\d{1,2})?))?(?:~([^~]+))?$/.exec(link)
  if(!match)return {at:0}
  const [,name,raw,aim]=match
  const i=chapters.findIndex(c=>c.id===name)
  if(i<0)return {at:0}
  const offset=Number(raw||0)
  const at=offset<chapters[i].duration?Math.round(100*(starts[i]+offset))/100:starts[i]
  const pose=aim?current('#'+name+'@'+aim).pose:undefined
  return pose?{at,pose}:{at}
}
