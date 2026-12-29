/** Render contact sheets for the scene and interview cameras. Several targets
 * are on different walls of the same room, or span the join between faces.
 * This sheet is only requested by the film route. */
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import sharp from 'sharp'
import {reviews,reviewTarget} from '../src/review.ts'
import {scenes,readFilm,filmOrder,columns as cols,rows} from '../src/filmRoute.ts'
import {faceFor} from '../src/measure/geometry.ts'
import {faces,view,ray,region} from '../src/space.ts'

const tour=resolve(process.argv[2]||'public','tour')
const width=264,height=156
async function card({id,night,pose,study,panel},cw=width,ch=height){
  const w=cw*2,h=ch*2
  const entry=study&&existsSync(resolve(tour,study,'index.webp'))?study:night&&existsSync(resolve(tour,'night-'+id,'index.webp'))?'night-'+id:id
  const camera=view(pose,w,h)
  const draws=faces.map(()=>[])
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const [face,u,v]=faceFor(ray(camera,x+.5,y+.5))
    draws[face].push(3*(x+y*w),.5+u*.5,.5+v*.5)
  }
  const pixels=Buffer.alloc(w*h*3)
  for(const [i,points] of draws.entries()){
    if(!points.length)continue
    const n=768
    // Moving walls and the folded floor replace only the forward plate.
    const path=resolve(tour,i===0&&panel?panel:entry,faces[i]+'.webp')
    const {x:left,y:top,n:side}=region(i)
    const face=existsSync(path)?sharp(path):sharp(resolve(tour,entry,'index.webp')).extract({left,top,width:side,height:side})
    const tile=await face.resize(n,n).removeAlpha().raw().toBuffer()
    for(let j=0;j<points.length;j+=3){
      const x=Math.min(n-1,Math.floor(points[j+1]*n)),y=Math.min(n-1,Math.floor(points[j+2]*n))
      const target=points[j],src=3*(x+n*y)
      for(let k=0;k<3;k++)pixels[target+k]=tile[src+k]
    }
  }
  return sharp(pixels,{raw:{width:w,height:h,channels:3}}).resize(cw,ch).png().toBuffer()
}
const tiles=[]
for(const [index,key] of filmOrder.entries()){
  tiles.push({input:await card(scenes[key]),left:index%cols*width,top:Math.floor(index/cols)*height})
}
await sharp({create:{width:width*cols,height:height*rows,channels:3,background:'#101518'}})
  .composite(tiles).webp({quality:81,effort:5}).toFile(resolve(tour,'film.webp'))
// The Next scene control is the only thumbnail visible until the grid opens.
await sharp(resolve(tour,'film.webp')).resize((width/2)*cols,(height/2)*rows)
  .webp({quality:68,effort:5}).toFile(resolve(tour,'film-small.webp'))

// Interview links can point to a second position or lighting setup.
// Generate the exact pose and only download this sheet inside the guide.
const pairs=[],cw=176,ch=104
for(const [i,entry] of reviews.entries()){
  pairs.push({input:await card(readFilm(reviewTarget(entry)),cw,ch),left:i%2*cw,top:Math.floor(i/2)*ch})
}
await sharp({create:{width:2*cw,height:Math.ceil(reviews.length/2)*ch,channels:3,background:'#101518'}})
  .composite(pairs).webp({quality:77,effort:5}).toFile(resolve(tour,'interviews.webp'))
