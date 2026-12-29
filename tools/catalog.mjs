import sharp from 'sharp'
import { existsSync, mkdirSync, writeFileSync, readFileSync,statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const source = JSON.parse(readFileSync(root+'tools/studio/stops.json', 'utf8'))
const result = {}
for (const id of Object.keys(source)) {
  const exists = name => existsSync(root+'public/tour/'+id+'/'+name)
  const full=root+'public/tour/'+id+'/f.webp'
  const atlas=root+'public/tour/'+id+'/index.webp'
  const card=root+'public/tour/'+id+'/card.webp'
  if(exists('index.webp')){
    // The strip is a crop of a complete low-resolution cube. It is
    // already available when the visitor chooses an uncached location.
    if(!exists('card.webp')||statSync(card).mtimeMs<statSync(atlas).mtimeMs||
        (await sharp(card).metadata()).width!==640){
      await sharp(atlas).resize(640).webp({quality:63,effort:5}).toFile(card)
    }
  }
  result[id] = {
    crop:source[id].thumb,
    full:exists('index.webp')&&exists('f.webp')&&(await sharp(full).metadata()).width>1500,
    faces: [...'frblud'].filter(letter => exists(letter+'.webp')).join(''),
    depth: exists('z.png'), still: exists('card.webp'), atlas: exists('index.webp'),
  }
}
mkdirSync(root+'public/tour',{recursive:true})
writeFileSync(root+'public/tour/catalog.json',JSON.stringify(result,null,2)+'\n')
