import {DataTexture, Vector4, LinearFilter, LinearMipMapLinearFilter, RepeatWrapping, Mesh, type Object3D, type MeshStandardMaterial} from 'three'

// Band-limited surface variation follows the object in every view, including the launch.
function grain(){
  const size=256
  const data=new Uint8Array(size*size*4)
  let seed=9871
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    data[i]=seed>>>24
  }
  const tex=new DataTexture(data,size,size)
  tex.wrapS=tex.wrapT=RepeatWrapping
  tex.minFilter=LinearMipMapLinearFilter
  tex.magFilter=LinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

const paint=`
  // Two scales of variation in the rolled finish. Use local-space coordinates.
  vec2 finishUV = pointInPart.xz + pointInPart.y * vec2(.27,.43);
  float waviness = texture2D(finishTex,finishUV*.042).r-.5;
  float grain = texture2D(finishTex,finishUV*1.03).g-.5;
  float roll = texture2D(finishTex,finishUV*vec2(.074,.81)).b-.5;
  float trace = texture2D(finishTex,finishUV*.013).a-.5;
  float cloud = .024*waviness + .020*trace + .031*grain +.016*roll;
  roughnessFactor=clamp(roughnessFactor+cloud,.12,1.);
  diffuseColor.rgb*=1.+cloud*.64;
`
const shade=`
  vec3 p=pointInPart;
  float r=length(p.xz);
  float attenuation=1.;
  // Occlusion where the entry tube dives below the shell.
  if(code==1.){
    attenuation=.22+.51*smoothstep(5.4,7.67,r);
  }else if(code==2.){
    // Contact patches beneath the three seats, low blocks and central plate.
    float d=100.;
    for(int i=0;i<3;i++){
      float th=.418879+float(i)*2.094395;
      vec2 ray=vec2(cos(th),-sin(th));
      d=min(d,length(p.xz-.987*ray)-.139);
      d=min(d,length(p.xz-1.91*ray)-.232);
    }
    d=min(d,length(max(abs(p.xz)-.211,0.)));
    attenuation=.93-(1.-layers)*.63*exp(-8.*max(d,0.))-.48*smoothstep(2.6,3.76,r);
  }else if(code==3.){
    attenuation=.43+.66*smoothstep(.2,.92,p.y);
    attenuation*=.55+.45*smoothstep(0.,.62,3.03-r);
  }else if(code==4.){
    attenuation=.97*max(.31,smoothstep(1.79,2.37,p.y));
    attenuation*=.48+.52*smoothstep(-.05,1.4,3.982-r);
  }else if(code==5.){
    attenuation=.61+.58*smoothstep(.01,.94,abs(p.y-1.75));
  }else if(code==6.){
    if(!gl_FrontFacing)attenuation=.156;
    else attenuation=.62+.29*smoothstep(.25,1.8,p.y);
  }else if(code==7.){
    if(!gl_FrontFacing)attenuation=.089;
    else {
      attenuation=.15+.8*smoothstep(.06,2.3,p.y);
      if(apron)attenuation=mix(attenuation,.94,.63);
    }
  }
  outgoingLight*=max(.06,attenuation);
  if(code>0.&&code<6.)outgoingLight=1.2*outgoingLight+.029*attenuation*vec3(.65,1.,1.17);
  if(code==6.&&!gl_FrontFacing)outgoingLight+=vec3(.022,.029,.036);
  if(code==7.&&!gl_FrontFacing)outgoingLight+=vec3(.019,.023,.026);
  // Edge of the section. Highlight only the exposed material along the plane.
  #if NUM_CLIPPING_PLANES > 0
    float edge = abs(dot(vClipPosition,clippingPlanes[0].xyz)-clippingPlanes[0].w);
    float softness = max(.005,min(fwidth(edge),.05));
    float weight=1.-smoothstep(.02,.036+softness,edge);
    outgoingLight=mix(outgoingLight,vec3(.89,.55,.31),weight*.95);
  #endif
`
const partCode:Record<string,number>={
  Sill:1, 'Middle deck':2, 'Lower lining':3,'Inner arches':4,'Amplifier heads':5,'Inspection block':5,Seats:5,Emitters:5,
  'Upper hull':6,Belly:7,
}

export const sections=new WeakMap<Mesh,{object:Object3D,base:number,code:number}>()

export function finish(model:Object3D,signal:AbortSignal,apron=false){
  const layers={value:0}
  const texture=grain()
  signal.addEventListener('abort',()=>texture.dispose(),{once:true})
  for(const child of model.children){
    const section=child.userData.section
    child.traverse(mesh=>{
      if(!(mesh instanceof Mesh))return
      const m=mesh.material as MeshStandardMaterial
      // Both apron cameras see the same satin alloy in low-angle light.
      if(apron&&m.name==='Unpolished silver'){
        m.roughness=.291
        m.metalness=.81
      }
      if(m.name==='Black panels'||m.name==='Dark ring'){
        m.polygonOffset=true
        m.polygonOffsetFactor=-1.35
        m.polygonOffsetUnits=-2
        m.envMapIntensity=.085
      }
      if(['Stripe','Canton','Off-white'].includes(m.name))m.envMapIntensity=.29
      sections.set(mesh,{object:child,base:child.position.y,code:partCode[section]||0})
      m.onBeforeCompile=shader=>{
        shader.uniforms.apron={value:apron}
        shader.uniforms.layers=layers
        shader.uniforms.finishTex={value:texture}
        shader.uniforms.code={value:partCode[section]||0}
        shader.uniforms.center={value:new Vector4(child.position.x,child.position.y,child.position.z,child.scale.x)}
        shader.vertexShader='uniform vec4 center;varying vec3 pointInPart;\n'+shader.vertexShader.replace(
          '#include <project_vertex>',`#include <project_vertex>
            pointInPart=position*center.w+center.xyz;`
        )
        shader.fragmentShader='uniform bool apron;uniform sampler2D finishTex;uniform float code;uniform float layers;varying vec3 pointInPart;\n'+shader.fragmentShader
          .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+paint)
          .replace('#include <opaque_fragment>',shade+'\n#include <opaque_fragment>')
      }
      m.customProgramCacheKey=()=>'hull-finish'
    })
  }
  return layers
}
