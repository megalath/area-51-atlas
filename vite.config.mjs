import { defineConfig } from 'vite'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { order } from './src/route.ts'
import { scenes, secondView, studyFor } from './src/filmRoute.ts'
import { evening } from './src/links.ts'

function revisions(){
  const root=fileURLToPath(new URL('./public/',import.meta.url))
  return Object.fromEntries(readdirSync(root,{recursive:true,encoding:'utf8'})
    .filter(item=>/^(tour|walk|model|media)\/[.\w\/-]+\.(webp|png|glb|mp3|bin|wasm)$/.test(item))
    .sort()
    .map(item=>[item,createHash('sha256').update(readFileSync(root+item)).digest('hex').slice(0,12)]))
}

function firstLook(production){
  return {
    name:'preload-starting-panorama',
    transformIndexHtml(html,context){
      // Direct S4 links can load their own panels while the main module
      // parses. Ordinary 360° and Walk visits never request this chapter.
      const chapter=Object.keys(context?.bundle||{}).filter(path=>
        /^assets\/(?:(?:film|evidence|control-icons)-[\w-]+\.js|film-[\w-]+\.css)$/.test(path))

      const film=Object.fromEntries(Object.entries(scenes).map(([key,shot])=>{
        const other=secondView[key]
        const entry=[shot.id,shot.night]
        if(other)entry.push(other.slug,other.view.id,false,evening(other.view.id))
        const study=studyFor(key)
        if(study)entry.push(study,study,!!shot.study)
        return [key,entry]
      }))
      const local=production?[]:Object.entries(JSON.parse(readFileSync(new URL('./public/tour/catalog.json',import.meta.url),'utf8')))
        .filter(([,v])=>v.atlas).map(([k])=>k)
      const sizes=Object.fromEntries(order.map(id=>[id,1]))
      // Only known local stops can become resource URLs. Reserve bandwidth for
      // the chosen stop even when arriving by a friend's deep link.
      const boot=`(()=>{
        const views=${JSON.stringify(sizes)}
        const versions=window.atlasRevisions=${JSON.stringify(production?revisions():{})}
        // Opaque studio routes have no panorama to paint until the visitor exits.
        if(/^#(?:flight|model)(?:$|\\/)/.test(location.hash))return
        if(location.hash.startsWith('#walk/stairs@flag,'))return
        let id=location.hash.replace(/^#(?:(?:walk|guide|measure)\\/|\\/)?/,'').split(/[@~]/)[0]
        if(id==='guide'||location.hash.startsWith('#guide/')&&!Object.hasOwn(views,id))id='papoose'
        let night=/,night(?:~|$)/.test(location.hash)
        const has=id=>versions['tour/'+id+'/index.webp']||${JSON.stringify(local)}.includes(id)
        if(location.hash==='#s4'||location.hash.startsWith('#s4/')){
          const film=${JSON.stringify(film)}
          const [key,coords,extra]=location.hash.slice(4).split('@')
          const scene=Object.hasOwn(film,key)?film[key]:film.hangar
          const [base,dark,mode,alt,defaultAlt,relight]=scene
          id=base
          night=dark
          const [y,p,z,label,...rest]=(coords||'').split(',')
          const valid=Object.hasOwn(film,key)&&coords&&coords.length<=62&&extra===undefined&&!rest.length&&
            [y,p,z].every(v=>v&&Number.isFinite(+v))
          if(valid&&mode&&(label===mode||label===mode+'-night'&&relight)&&has(alt)){
            id=alt
            night=label!==mode
          }else if(valid&&(label==='day'||label==='night')){
            night=label==='night'
          }else if(defaultAlt&&has(alt))id=alt
        }else if(!Object.hasOwn(views,id))id='hangar'
        if(night&&has('night-'+id))id='night-'+id
        const link=document.createElement('link')
        link.rel='preload'
        link.as='image'
        link.fetchPriority='high'
        const path='tour/'+id+'/index.webp'
        link.href='./'+path+(versions[path]?'?v='+versions[path]:'')
        document.head.append(link)
        if(location.hash==='#s4'||location.hash.startsWith('#s4/')){
          for(const file of ${JSON.stringify(chapter)}){
            const hint=document.createElement('link')
            if(file.endsWith('.css')){hint.rel='preload';hint.as='style'}
            else hint.rel='modulepreload'
            hint.crossOrigin='anonymous'
            hint.fetchPriority='low'
            hint.href='./'+file
            document.head.append(hint)
          }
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
  build:{
    rolldownOptions:{output:{codeSplitting:{groups:[{
      // A single tiny request for the icons shared by lazy dialogs.
      name:'control-icons',minShareCount:2,
      test:/[\\/]lucide[\\/]dist[\\/]esm[\\/]icons[\\/]/,
    }]}}},
  },
  server: {
    port: 3000,
    strictPort: true,
    // Keep panorama renders that finish in the background from interrupting playtests.
    hmr: process.env.STUDIO === '1' ? false : undefined,
    watch: { ignored: ['**/.studio/**'] },
  },
  preview: { port: 3000, strictPort: true },
}))
