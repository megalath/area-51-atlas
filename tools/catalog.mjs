import sharp from 'sharp'
import { existsSync, mkdirSync, statSync, writeFileSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const source = JSON.parse(readFileSync(root+'tools/studio/stops.json', 'utf8'))
const result = {}
for (const id of Object.keys(source)) {
  const exists = name => existsSync(root+'public/tour/'+id+'/'+name)
  const full=root+'public/tour/'+id+'/f.webp'
  const small=root+'public/tour/'+id+'/arrival.webp'
  let arrival=false
  if(exists('index.webp')&&exists('f.webp')&&(await sharp(full).metadata()).width>1500){
    // A high-detail forward view for the first frame, before the full tile arrives.
    if(!existsSync(small)||statSync(small).mtimeMs<statSync(full).mtimeMs){
      await sharp(full).resize(1248).webp({quality:76,effort:5}).toFile(small)
    }
    arrival=true
  }
  result[id] = {
    arrival,
    faces: [...'frblud'].filter(letter => exists(letter+'.webp')).join(''),
    depth: exists('z.png'), still: exists('card.webp'), atlas: exists('index.webp'),
  }
}
mkdirSync(root+'public/tour',{recursive:true})
writeFileSync(root+'public/tour/catalog.json',JSON.stringify(result,null,2)+'\n')
