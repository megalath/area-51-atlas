/** The printed guides may be read outside the site. Link back to a public
 * tour, never a local development address or a URL containing credentials. */
const root=new URL(process.env.SITE_ORIGIN||'https://s4-atlas-94fc7ee5.vercel.app/')
if(root.protocol!=='https:'||root.username||root.password||root.search||root.hash)
  throw new Error('Use a public HTTPS site root for SITE_ORIGIN')
export const tourURL=fragment=>new URL('#'+fragment,root).href
export const chapterView=topic=>topic.id==='flight'?'flight/witness@2019,1.2':topic.stop
