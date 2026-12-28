/** The fragment describes a camera or a chapter. Never forward a tracking
 * query, preview credential or the user's path to an offline HTML file. */
export async function shareView(fragment:string){
  const local=new URL(location.href)
  const url=new URL(document.documentElement.dataset.shareOrigin||local.href)
  url.search=''
  url.username=url.password=''
  url.hash=fragment
  const web=/^https?:$/.test(url.protocol)
  try{
    await navigator.clipboard.writeText(web?url.href:url.hash)
    return web?'':'Location code copied. Share it with the offline file.'
  }catch{
    local.search=''
    local.username=local.password=''
    local.hash=fragment
    try{
      history.replaceState(null,'',local)
      return 'View saved in the address bar'
    }catch{
      return 'Clipboard unavailable in this browser.'
    }
  }
}
