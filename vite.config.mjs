import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { order } from './src/route.ts'

function firstLook(){
  return {
    name:'preload-starting-panorama',
    transformIndexHtml(html){
      const catalog=JSON.parse(readFileSync(new URL('./public/tour/catalog.json',import.meta.url),'utf8'))
      const sizes=Object.fromEntries(order.map(id=>[id,catalog[id]?.arrival?1:0]))
      // Only known local stops can become resource URLs. Reserve bandwidth for
      // the chosen stop even when arriving by a friend's deep link.
      const boot=`(()=>{
        const views=${JSON.stringify(sizes)}
        let id=location.hash.replace(/^#(?:walk\\/|\\/)?/,'').split('@')[0]
        if(!Object.hasOwn(views,id))id='hangar'
        for(const file of views[id]?['index','arrival']:['index']){
          const link=document.createElement('link')
          link.rel='preload'
          link.as='image'
          link.fetchPriority='high'
          link.href='./tour/'+id+'/'+file+'.webp'
          document.head.append(link)
        }
      })()`
      const origin=process.env.SITE_ORIGIN||(process.env.VERCEL_PROJECT_PRODUCTION_URL&&'https://'+process.env.VERCEL_PROJECT_PRODUCTION_URL)
      if(origin)html=html.replace('content="./share.jpg"','content="'+new URL('share.jpg',origin).href+'"')
      return html.replace('<meta charset="UTF-8">','<meta charset="UTF-8">\n  <script>'+boot+'</script>')
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [firstLook()],
  optimizeDeps: { include: ['three', 'three/addons/loaders/GLTFLoader.js', 'three/addons/controls/OrbitControls.js', 'three/addons/libs/meshopt_decoder.module.js'] },
  server: {
    port: 3000,
    strictPort: true,
    // Keep panorama renders that finish in the background from interrupting playtests.
    hmr: process.env.STUDIO === '1' ? false : undefined,
    watch: { ignored: ['**/.studio/**'] },
  },
  preview: { port: 3000, strictPort: true },
})
