import {
  DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType,
  RGBAFormat, PMREMGenerator, WebGLRenderer,
} from 'three'

export async function renderProbe(name:string){
  const image=new Image()
  image.src='/model/'+name+'.webp'
  await image.decode()
  const frame=document.createElement('canvas')
  const {width,height}=image
  frame.width=width
  frame.height=height
  const ctx=frame.getContext('2d')!
  ctx.drawImage(image,0,0)
  const rgba=ctx.getImageData(0,0,width,height).data
  const linear=new Uint16Array(256)
  for(let i=0;i<linear.length;i++)linear[i]=DataUtils.toHalfFloat(Math.max(0,2**(i/255*16-9)-.002))
  const half=new Uint16Array(rgba.length)
  for(let p=0;p<half.length;p++)half[p]=p%4===3?0x3c00:linear[rgba[p]]
  const probe=new DataTexture(half,width,height,RGBAFormat,HalfFloatType)
  probe.mapping=EquirectangularReflectionMapping
  probe.flipY=true
  probe.needsUpdate=true
  const gpu=new WebGLRenderer()
  const pmrem=new PMREMGenerator(gpu)
  const result=pmrem.fromEquirectangular(probe)
  const gl=gpu.getContext() as WebGL2RenderingContext
  if(result.width!==256||result.texture.mipmaps?.length!==6)throw new Error('Unexpected PMREM layout')
  // Log encoding over 16 stops keeps the prefiltered map small and lossless
  // compression keeps adjacent mip levels independent. Store level 0 at left
  // and all smaller levels stacked vertically at the right.
  const W=4.5*result.width,H=2*result.width
  const raw=new Uint8Array(W*H*3)
  for(let lod=0;lod<6;lod++){
    const n=result.width>>lod
    const row=lod?H-4*n:0
    const col=lod?3*result.width:0
    for(let side=0;side<6;side++){
      // Three mirrors imported cubes on X relative to a render target.
      gpu.setRenderTarget(result,side<2?1-side:side,lod)
      const source=new Float32Array(4*n*n)
      gl.readPixels(0,0,n,n,gl.RGBA,gl.FLOAT,source)
      const error=gl.getError()
      if(error!==gl.NO_ERROR)throw new Error('Cannot read lighting '+error)
      const cx=col+n*(side%3)
      const cy=row+n*Math.floor(side/3)
      if(cx+n>W||cy+n>H)throw new Error('Probe overflow')
      for(let j=0;j<n;j++)for(let i=0;i<n;i++)for(let c=0;c<3;c++){
        const value=source[4*(j*n+n-i-1)+c]
        const q=Math.round((Math.log2(Math.max(0,value)+.002)+9)*255/16)
        raw[3*((cy+j)*W+cx+i)+c]=Math.max(0,Math.min(255,q))
      }
    }
  }
  gpu.setRenderTarget(null)
  result.dispose()
  pmrem.dispose()
  gpu.dispose()
  let binary=''
  for(let i=0;i<raw.length;i+=8192)binary+=String.fromCharCode(...raw.subarray(i,i+8192))
  return {width:W,height:H,payload:btoa(binary)}
}
