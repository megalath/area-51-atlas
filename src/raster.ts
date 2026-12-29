import { type View, type Face, type Crop, type Vector, faces,region,atlasWidth,atlasHeight } from './space.ts'

import type { Plate } from './photos'
import { detect } from './graphics.ts'

export type Tile = { face: Face, image: Plate, crop?:Crop }
export interface Raster {
  element: HTMLCanvasElement
  kind: string
  cpu?: boolean
  bitmaps?:boolean
  start(image: HTMLImageElement): void
  replace(tile: Tile): void
  depth(image: HTMLImageElement): void
  draw(v: View, moving: boolean): void
  /** Completes after an asynchronous projection reaches the canvas. */
  presented?(): Promise<void>
  dispose(): void
}

const vertex = `#version 300 es
precision highp float;
precision highp int;
uniform int side, cells;
uniform vec3 eye, right, up, forward;
uniform vec2 tangent;
uniform sampler2D distances;
out vec2 uv;
void main() {
  ivec2 index = ivec2(gl_VertexID % (cells+1), gl_VertexID / (cells+1));
  uv = vec2(index) / float(cells);
  vec2 p = (uv - .5) * vec2(2., -2.);
  vec3 d;
  if(side == 0) d = vec3(p,1.);
  else if(side == 1) d = vec3(1.,p.y,-p.x);
  else if(side == 2) d = vec3(-p.x,p.y,-1.);
  else if(side == 3) d = vec3(-1.,p.y,p.x);
  else if(side == 4) d = vec3(p.x,1.,-p.y);
  else d = vec3(p.x,-1.,p.y);
  if(cells > 1) {
    ivec2 coord = ivec2(side % 3,side / 3)*193 + index*(192/cells);
    vec2 bytes = texelFetch(distances,coord,0).rg;
    float meters = exp2(dot(bytes, vec2(65280.,255.))/4096. - 5.);
    d = normalize(d)*max(.05,meters) - eye;
  }
  float z = dot(d,forward);
  gl_Position = vec4(dot(d,right)/tangent.x, dot(d,up)/tangent.y, z*.99998-.02,z);
}`

const fragment = `#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
out vec4 pixel;
uniform int side;
uniform bool detailed;
uniform vec4 adjacent;
uniform vec3 windowUV, crop;
uniform sampler2D panorama, solid;
void main() {
  vec2 inset=clamp(uv*windowUV.z,vec2(.5),vec2(windowUV.z-.5));
  vec2 p=(windowUV.xy+inset)/vec2(${atlasWidth}.,${atlasHeight}.);
  if(detailed) {
    // For the few frames before the neighbouring face is available, taper
    // resolution near that edge. No sharp line of detail travels across a pan.
    vec4 gap=vec4(uv,1.-uv)+adjacent;
    float seam=min(min(gap.x,gap.z),min(gap.y,gap.w));
    vec2 q=(uv-crop.xy)/crop.z;
    if(crop.z<1.) {
      vec2 edge=min(q,1.-q);
      seam=min(seam,2.*min(edge.x,edge.y));
    }
    vec4 sharp=texture(solid,q);
    pixel=seam>=.067?sharp:mix(textureLod(panorama,p,0.),sharp,smoothstep(0.,.067,seam));
  }else pixel=texture(panorama,p);
}`

// Face numbers at the left, top, right and bottom of each tile.
export const neighbours=[
  [3,4,1,5],[0,4,2,5],[1,4,3,5],[2,4,0,5],[3,2,1,0],[3,0,1,2],
] as const

function indices(count: number) {
  const a=new Uint16Array(count*count*6)
  let n=0
  for(let y=0;y<count;y++) for(let x=0;x<count;x++){
    const i=y*(count+1)+x
    a[n++]=i
    a[n++]=i+1
    a[n++]=i+count+1
    a[n++]=i+1
    a[n++]=i+count+2
    a[n++]=i+count+1
  }
  return a
}

export function webgl(onLost: () => void): Raster | undefined {
  const element=document.createElement('canvas')
  const gl=element.getContext('webgl2',{alpha:false, antialias:false, powerPreference:'low-power'})
  const cpu=detect(gl)==='software'
  if (!gl) return
  if(cpu){
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return
  }
  element.addEventListener('webglcontextlost',e=>{e.preventDefault();onLost()})
  const program=gl.createProgram()!
  for(const [src,kind] of [[vertex,gl.VERTEX_SHADER],[fragment,gl.FRAGMENT_SHADER]] as const){
    const s=gl.createShader(kind)!
    gl.shaderSource(s,src)
    gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s) || 'Invalid GPU program')
    gl.attachShader(program,s)
    gl.deleteShader(s)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) || 'Invalid program')
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  gl.depthFunc(gl.LEQUAL)
  const loc: Record<string,WebGLUniformLocation|null>={}
  for(const k of ['eye','right','up','forward','tangent','solid','panorama','distances','side','cells','detailed','adjacent','windowUV','crop']){
    loc[k]=gl.getUniformLocation(program,k)
  }
  function makeGrid(n: number){
    const b=gl!.createBuffer()!
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER,b)
    gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER,indices(n),gl!.STATIC_DRAW)
    return b
  }
  const high=makeGrid(96),flat=makeGrid(1)
  const tiles=new Map<Face,WebGLTexture>()
  const crops=new Map<Face,Crop>()
  let atlas: WebGLTexture | undefined
  let depth: WebGLTexture | undefined
  const bind=(slot: number,texture: WebGLTexture)=>{
    gl.activeTexture(gl.TEXTURE0+slot)
    gl.bindTexture(gl.TEXTURE_2D,texture)
  }
  const aniso=cpu?null:gl.getExtension('EXT_texture_filter_anisotropic')
  const max=gl.getParameter(gl.MAX_TEXTURE_SIZE)
  const budget=matchMedia('(pointer:coarse)').matches?16_000_000:56_000_000
  const recent=new Map<string,{texture:WebGLTexture,bytes:number}>()
  const sizes=new WeakMap<WebGLTexture,{url:string,bytes:number}>()
  let total=0
  const keep=(texture:WebGLTexture)=>{
    const rec=sizes.get(texture)
    if(!rec?.url||rec.bytes>budget||recent.has(rec.url)){gl.deleteTexture(texture);return}
    recent.set(rec.url,{texture,bytes:rec.bytes})
    total+=rec.bytes
    while(total>budget){
      const [url,item]=recent.entries().next().value!
      recent.delete(url)
      gl.deleteTexture(item.texture)
      total-=item.bytes
    }
  }
  const upload=(image:Plate,z=false,hd=false)=>{
    const url='src' in image?image.src:''
    const stored=recent.get(url)
    if(stored){
      recent.delete(url)
      total-=stored.bytes
      return stored.texture
    }
    let pixels:TexImageSource=image
    if(image.width>max||image.height>max){
      const small=document.createElement('canvas')
      small.width=small.height=max
      small.getContext('2d')!.drawImage(image,0,0,max,max)
      pixels=small
    }
    const tex=gl.createTexture()!
    sizes.set(tex,{url,bytes:pixels.width*pixels.height*4*(hd?1.34:1)})
    bind(0,tex)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,z?gl.NEAREST:gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,z?gl.NEAREST:hd?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
    if(hd){
      gl.generateMipmap(gl.TEXTURE_2D)
      if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,2)
    }
    return tex
  }
  const release=(retire=false)=>{
    if(atlas)retire?gl.deleteTexture(atlas):keep(atlas)
    if(depth)gl.deleteTexture(depth)
    tiles.forEach((t,key)=>key==='f'&&!retire?keep(t):gl.deleteTexture(t))
    tiles.clear()
    crops.clear()
    depth=atlas=undefined
  }
  for(const [i,name] of ['panorama','solid','distances'].entries()) gl.uniform1i(loc[name],i)
  const motionPixels=2_160_000
  return {
    element,kind:'webgl2',cpu,
    start(image){release();atlas=upload(image)},
    replace({face,image,crop}){
      if(crop)crops.set(face,crop)
      else crops.delete(face)
      const previous=tiles.get(face)
      if(previous)face==='f'?keep(previous):gl.deleteTexture(previous)
      tiles.set(face,upload(image,false,true))
    },
    depth(image){ if (depth) gl.deleteTexture(depth); depth=upload(image,true) },
    draw(v,moving){
      if(!atlas)return
      const ratio=Math.min(devicePixelRatio || 1,2,Math.sqrt((moving?motionPixels:5_000_000)/(v.width*v.height)))
      const w=Math.round(v.width*ratio),h=Math.round(v.height*ratio)
      if(element.width!==w||element.height!==h){
        element.width=w
        element.height=h
        gl.viewport(0,0,w,h)
      }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      bind(0,atlas)
      bind(2,depth||atlas)
      const grid=!!depth && Math.hypot(...v.offset)>.0001
      for(const [name,vec] of [['right',v.right],['up',v.up],['forward',v.forward],['eye',v.offset]] as const) gl.uniform3fv(loc[name],vec)
      gl.uniform2f(loc.tangent,v.tanX,v.tanY)
      // A low-resolution cube under translated geometry fills disocclusions at
      // silhouettes and at boundaries where the two depth samples may differ.
      for(let layer=grid?0:1;layer<=1;layer++){
        const cells=grid&&layer?96:1
        gl.depthMask(layer>0)
        gl.uniform1i(loc.cells,cells)
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,cells>1?high:flat)
        for(let k=0;k<6;k++){
          const t=layer?tiles.get(faces[k]):undefined
          bind(1,t||atlas)
          const {x,y,n}=region(k)
          gl.uniform3f(loc.windowUV,x,y,n)
          gl.uniform1i(loc.side,k)
          gl.uniform1i(loc.detailed,t?1:0)
          if(t){
            const rect=crops.get(faces[k])
            if(rect)gl.uniform3f(loc.crop,...rect)
            else gl.uniform3f(loc.crop,0,0,1)
            gl.uniform4fv(loc.adjacent,neighbours[k].map(j=>Number(tiles.has(faces[j])&&!crops.has(faces[j]))))
          }
          gl.drawElements(gl.TRIANGLES,cells*cells*6,gl.UNSIGNED_SHORT,0)
        }
      }
    },
    dispose(){
      release(true)
      recent.forEach(rec=>gl.deleteTexture(rec.texture))
      recent.clear()
      gl.deleteBuffer(flat)
      gl.deleteBuffer(high)
      gl.deleteProgram(program)
    },
  }
}

// A CPU ray sampler preserves look, zoom, spatial markers and navigation without WebGL.
type Pixels={data:Uint32Array,n:number}
function bitmap(source:Plate,i?:number):Pixels{
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!
  const {n:w,x,y}=i===undefined?{n:source.width,x:0,y:0}:region(i)
  const n=Math.min(2240,w)
  canvas.width=canvas.height=n
  const scale=i===undefined?1:source.width/atlasWidth
  ctx.drawImage(source,x*scale,y*scale,w*scale,w*scale,0,0,n,n)
  const data=new Uint32Array(ctx.getImageData(0,0,n,n).data.buffer)
  canvas.width=canvas.height=1
  return {data,n}
}

// 8-bit fixed point, two channel lanes at once. Input panorama tiles are opaque.
function mix(a:number,b:number,q:number){
  const rb=(((a&0xff00ff)*(256-q)+(b&0xff00ff)*q)>>>8)&0xff00ff
  const g=(((a&0x00ff00)*(256-q)+(b&0x00ff00)*q)>>>8)&0x00ff00
  return 0xff000000|rb|g
}
export function sample(t:Pixels,u:number,v:number){
  const {data,n}=t
  const x=Math.max(0,Math.min(n-1,n*u-.5)),y=Math.max(0,Math.min(n-1,n*v-.5))
  const sx=x|0,sy=y|0,x1=Math.min(sx+1,n-1),y1=Math.min(sy+1,n-1)
  const dx=Math.round((x-sx)*256),dy=Math.round((y-sy)*256)
  return mix(mix(data[sy*n+sx],data[sy*n+x1],dx),mix(data[y1*n+sx],data[y1*n+x1],dx),dy)
}

export function software(element=document.createElement('canvas')):Raster{
  const ctx=element.getContext('2d',{alpha:false})!
  const tiles:Pixels[]=[]
  const details=new Map<number,{pixels:Pixels,crop:Crop}>()
  return {
    element,kind:'canvas2d',cpu:true,
    start(image){details.clear();for(let i=0;i<6;i++) tiles[i]=bitmap(image,i)},
    replace({face,image,crop}){
      const k=faces.indexOf(face)
      if(crop)details.set(k,{pixels:bitmap(image),crop})
      else{details.delete(k);tiles[k]=bitmap(image)}
    },
    depth(){},
    draw(v,moving){
      if (!tiles.length) return
      const s=Math.min(1.3,Math.sqrt((moving?260000:2_280_000)/(v.width*v.height)))
      const w=element.width=Math.round(v.width*s),h=element.height=Math.round(v.height*s)
      const image=ctx.createImageData(w,h)
      const buf=new Uint32Array(image.data.buffer)
      const right=v.right.map(c=>c*2*v.tanX/w) as Vector
      for(let j=0,idx=0;j<h;j++){
        const start=v.forward.map((a,k)=>a+v.up[k]*(1-(j+.5)*2/h)*v.tanY-right[k]*(w-1)*.5)
        let [x,y,z]=start
        for(let i=0;i<w;i++,idx++,x+=right[0],y+=right[1],z+=right[2]){
          const a=Math.abs(x),b=Math.abs(y),c=Math.abs(z)
          let k:number,u:number,vv:number
          if(c>=a&&c>=b){k=z>0?0:2;u=x/z;vv=y/c}
          else if(a>b){k=x>0?1:3;u=-z/x;vv=y/a}
          else{k=y>0?4:5;u=x/b;vv=-z/y}
          u=(1+u)*.5
          vv=(1-vv)*.5
          const part=details.size?details.get(k):undefined
          if(!part){buf[idx]=sample(tiles[k],u,vv);continue}
          const [left,top,span]=part.crop
          const a1=(u-left)/span,b1=(vv-top)/span
          const seam=Math.min(a1,b1,1-a1,1-b1)
          if(seam<=0){buf[idx]=sample(tiles[k],u,vv);continue}
          const sharp=sample(part.pixels,a1,b1)
          const m=seam/.0335
          buf[idx]=m>=1?sharp:mix(sample(tiles[k],u,vv),sharp,Math.round(256*m*m*(3-2*m)))
        }
      }
      ctx.putImageData(image,0,0)
    },
    dispose(){details.clear();tiles.length=0},
  }
}
