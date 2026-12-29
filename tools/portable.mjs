/** Single-file, network-independent edition. The tour bundle and our local
 * lighting, geometry and field guides are included. Citations open externally
 * only when selected. No service worker, external runtime or local server. */
import {build} from 'vite'
import {mkdir,readFile,readdir,stat,writeFile} from 'node:fs/promises'
import {dirname,extname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const dest=resolve(process.argv[2]||join(root,'.studio','Area-51-Atlas.html'))
const {output}=await build({
  root,configFile:false,base:'./',logLevel:'error',publicDir:false,
  build:{
    write:false,cssCodeSplit:false,modulePreload:false,assetsInlineLimit:512000,
    rolldownOptions:{output:{codeSplitting:false}},
  }
})
const script=output.filter(a=>a.type==='chunk')
if(script.length!==1)throw new Error('Portable edition requires a single chunk')
const styles=output.filter(a=>a.fileName.endsWith('.css')).map(a=>a.source).join('\n')
const published=join(root,'public')
const types={'.html':'text/html','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png',
  '.wasm':'application/wasm','.bin':'application/octet-stream','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.pdf':'application/pdf'}
const binary=async file=>(await readFile(join(published,file))).toString('base64')
const source=await readFile(join(root,'index.html'),'utf8')
const shareOrigin=process.env.SITE_ORIGIN?new URL(process.env.SITE_ORIGIN).origin:''
const outline=source.replace('<html lang="en">','<html lang="en" data-portable data-share-origin="'+shareOrigin+'">')
  .replace(/\s*<meta (?:property="og:|name="twitter:)[^>]+>/g,'')
  .replace('./mark.svg','data:image/svg+xml;base64,'+await binary('mark.svg'))
  .replace('</head>',()=>'<style>'+styles+'</style>\n</head>')
  .replace(/<noscript>.*<\/noscript>/,'<noscript>Enable JavaScript to use this offline tour.</noscript>')
  .replace(/<script type="module" src="\.\/src\/main\.ts"><\/script>/,'<!-- EMBED -->')
const list=(await readdir(published,{recursive:true})).sort()
const items=[]
for(const leaf of list){
  const mime=types[extname(leaf)]
  if(!mime||leaf==='mark.svg')continue
  if(!/^[\w./-]+$/.test(leaf))throw new Error('Unexpected file name '+leaf)
  items.push('<script type="application/octet-stream" data-type="'+mime+'" id="asset:'+leaf+'">'+await binary(leaf)+'</script>')
}
let html=outline.replace('<!-- EMBED -->',()=>items.join('\n')+'\n<script type="module">'+script[0].code.replaceAll(/<\/script/gi,'<\\/script')+'</script>')
if(/(src|href)="\.\/[^#]/.test(html.split('application/octet-stream')[0]))throw new Error('External file in HTML head')
await mkdir(dirname(dest),{recursive:true})
await writeFile(dest,html)
console.log(dest,items.length,'embedded assets',Math.round((await stat(dest)).size/10485.76)/100,'MiB')
