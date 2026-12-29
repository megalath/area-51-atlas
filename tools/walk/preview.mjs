/** Small sky, floor and reflection maps unblock the first walk. Keep the
 * aspect ratio of cropped skies. Each light probe remains exactly one row
 * of the atlas, including its four prefiltered roughness bands. */
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
import {backdrop,scenes} from '../../src/walk/sets.ts'

const root=fileURLToPath(new URL('../../public/walk/',import.meta.url))
const shared=[['floor',384],['grain',256],['tuff',320]]

export async function maps(areas){
  const tasks=[...shared]
  for(const area of areas){
    if(!Object.hasOwn(scenes,area)&&area!=='evening')throw new Error('Unknown set')
    const sky=area==='evening'?'evening-sky':backdrop(area)
    if(area!=='evening')tasks.push([area+'-props',1024])
    tasks.push([area+'-light',384,92],[area+'-irradiance',424,88])
    if(sky)tasks.push([sky,1536,83])
  }
  for(const [file,width,quality=77] of tasks){
    const image=sharp(root+file+'.webp')
    await image.resize({width,withoutEnlargement:true})
      .webp({quality,effort:5}).toFile(root+file+'-quick.webp')
  }
}

if(process.argv[1]===fileURLToPath(import.meta.url))await maps([...Object.keys(scenes),'evening'])
