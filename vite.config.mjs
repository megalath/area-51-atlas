import { defineConfig } from 'vite'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { order } from './src/route.ts'

function revisions(){
  const root=fileURLToPath(new URL('./public/',import.meta.url))
  return Object.fromEntries(readdirSync(root,{recursive:true,encoding:'utf8'})
    .filter(item=>/^(tour|walk|model|media)\/[.\w\/-]+\.(webp|png|glb|mp3|bin)$/.test(item))
    .sort()
    .map(item=>[item,createHash('sha256').update(readFileSync(root+item)).digest('hex').slice(0,12)]))
}

function firstLook(production){
  return {
    name:'preload-starting-panorama',
    transformIndexHtml(html){
      const catalog=JSON.parse(readFileSync(new URL('./public/tour/catalog.json',import.meta.url),'utf8'))
      const sizes=Object.fromEntries(order.map(id=>[id,catalog[id]?.arrival?1:0]))
      // Only known local stops can become resource URLs. Reserve bandwidth for
      // the chosen stop even when arriving by a friend's deep link.
      const boot=`(()=>{
        const views=${JSON.stringify(sizes)}
        const versions=window.atlasRevisions=${JSON.stringify(production?revisions():{})}
        // Opaque studio routes have no panorama to paint until the visitor exits.
        if(/^#(?:flight|model)(?:$|\\/)/.test(location.hash))return
        let id=location.hash.replace(/^#(?:(?:walk|guide|measure)\\/|\\/)?/,'').split(/[@~]/)[0]
        if(id==='guide'||location.hash.startsWith('#guide/')&&!Object.hasOwn(views,id))id='papoose'
        if(!Object.hasOwn(views,id))id='hangar'
        for(const file of views[id]?['index','arrival']:['index']){
          const link=document.createElement('link')
          link.rel='preload'
          link.as='image'
          link.fetchPriority='high'
          const path='tour/'+id+'/'+file+'.webp'
          link.href='./'+path+(versions[path]?'?v='+versions[path]:'')
          document.head.append(link)
        }
      })()`
      const origin=process.env.SITE_ORIGIN||(process.env.VERCEL_PROJECT_PRODUCTION_URL&&'https://'+process.env.VERCEL_PROJECT_PRODUCTION_URL)
      if(origin)html=html.replace('content="./share.jpg"','content="'+new URL('share.jpg',origin).href+'"')
      return html.replace('<meta charset="UTF-8">','<meta charset="UTF-8">\n  <link rel="preload" as="fetch" href="./tour/catalog.json" crossorigin>\n  <script>'+boot+'</script>')
    },
  }
}

export default defineConfig(({command})=>({
  base: './',
  plugins: [firstLook(command==='build')],
  optimizeDeps: { include: ['three', 'three/addons/loaders/GLTFLoader.js', 'three/addons/controls/OrbitControls.js', 'three/addons/libs/meshopt_decoder.module.js'] },
  server: {
    port: 3000,
    strictPort: true,
    // Keep panorama renders that finish in the background from interrupting playtests.
    hmr: process.env.STUDIO === '1' ? false : undefined,
    watch: { ignored: ['**/.studio/**'] },
  },
  preview: { port: 3000, strictPort: true },
}))
