/** Normal builds use relative URLs. The optional portable HTML edition
 * stores the same bytes inline and turns each requested file into a Blob
 * exactly once. Nothing is decoded until the tour asks for it. */
const opened=new Map<string,string>()
export function asset(path:string):string{
  if(typeof document==='undefined')return path
  const key=path.replace(/^\.?\//,'')
  if(!document.documentElement.hasAttribute('data-portable')){
    // Vite and the head preloader share fingerprints. A new texture never
    // invalidates the other stops already in the visitor's browser.
    const files=(window as Window & {atlasRevisions?:Record<string,string>}).atlasRevisions
    return files?.[key]?path+'?v='+files[key]:path
  }
  const cached=opened.get(key)
  if(cached)return cached
  const script=document.getElementById('asset:'+key)
  if(!script)throw new Error('File missing from the offline edition '+key)
  const source=script.textContent||''
  const data=atob(source)
  const bytes=new Uint8Array(data.length)
  for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i)
  const url=URL.createObjectURL(new Blob([bytes],{type:script.dataset.type||'application/octet-stream'}))
  opened.set(key,url)
  script.remove()
  return url
}
