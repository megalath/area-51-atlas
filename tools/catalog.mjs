import sharp from 'sharp'
import { existsSync, mkdirSync, writeFileSync, readFileSync,statSync,rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const source = JSON.parse(readFileSync(root+'tools/studio/stops.json', 'utf8'))
for(const state of ['clear','blue'])if(existsSync(root+'public/tour/'+state+'/f.webp'))source[state]=source.arch
const lighting=JSON.parse(readFileSync(root+'tools/studio/lighting.json','utf8'))
for(const key of Object.keys(lighting)){
  if(existsSync(root+'public/tour/night-'+key+'/index.webp'))source['night-'+key]=source[key]
}
for(const [study,base] of [['tripods','cabin'],['cabinet','lab']]){
  if(existsSync(root+'public/tour/'+study+'/index.webp'))source[study]=source[base]
}
if(existsSync(root+'public/tour/lean/index.webp'))source.lean=JSON.parse(readFileSync(root+'tools/studio/lean.json','utf8'))
// A native-resolution window can cover an entire close inspection. Keep
// a little extra around each subject for the portrait and wide layouts.
// Coordinates are left, top and side as fractions of the original face.
const inspect={
  hangar:['f',.224,.078,.552], gallery:['f',.11,.2,.75],
  hatch:['f',.27,.141,.49], 'night-hatch':['l',.254,.176,.746],
  bays:['f',.18,.159,.64], entry:['f',.282,.118,.478],
  lean:['d',0,.16,.65],
}
async function alternative(original,file,side,process,quality){
  // Skip a second version if the difference is too small to justify it.
  const bytes=statSync(original).size
  if(bytes<72_000){rmSync(file,{force:true});return false}
  if(!existsSync(file)||statSync(file).mtimeMs<statSync(original).mtimeMs||
     (await sharp(file).metadata()).width!==side){
    await process(sharp(original)).webp({quality,effort:5}).toFile(file)
  }
  if(statSync(file).size<bytes*.75)return true
  rmSync(file,{force:true})
  return false
}
async function alternatives(id,detail) {
  const rootDir=root+'public/tour/'+id+'/'
  const face=rootDir+'f.webp'
  // A full-resolution plate can be over a megabyte. Screens which cannot
  // display that much detail can use a filtered version until they zoom in.
  if(detail.full&&statSync(face).size>=325_000&&(await sharp(face).metadata()).width>=2112){
    const width=1800
    if(await alternative(face,rootDir+'fit.webp',width,img=>img.resize(width),85))detail.fit=width
  }else rmSync(rootDir+'fit.webp',{force:true})
  const target=inspect[id]
  if(!target||!detail.faces.includes(target[0]))return
  const [side,x,y,w]=target
  const source=rootDir+side+'.webp'
  const {width:n}=await sharp(source).metadata()
  const width=Math.floor(n*w/2)*2,left=Math.round(n*x),top=Math.round(n*y)
  const crop=img=>img.extract({left,top,width,height:width})
  if(await alternative(source,rootDir+'detail.webp',width,crop,89)){
    detail.inset={face:side,uv:[left/n,top/n,width/n]}
  }
}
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
  if(result[id].atlas)await alternatives(id,result[id])
}
mkdirSync(root+'public/tour',{recursive:true})
writeFileSync(root+'public/tour/catalog.json',JSON.stringify(result,null,2)+'\n')
