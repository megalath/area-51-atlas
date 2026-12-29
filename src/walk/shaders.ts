import {back,across,deckLayout,entryAngle} from '../deck'

const panel=deckLayout.symbols, field=deckLayout.field

/** Static bounced light is interpolated in linear space. Reflection probes use
 * a logarithmic transfer curve and four prefiltered blur levels. */
const common=`
precision highp float;
precision highp int;
precision highp sampler3D;
const float PI=3.14159265359;
vec3 decodeLight(vec3 color){
  return max(vec3(0.),exp2(color*14.-8.)-.00390625);
}
#ifdef XR_DIRECT
uniform sampler3D uFilm;
uniform vec3 uGrade;
uniform float uRoom;
#endif
vec3 encodeFrame(vec3 c){
  #ifdef XR_DIRECT
    // One display transform per eye, without the intermediate reflection,
    // mip chain, bloom, screen-space grain and sharpening passes.
    vec3 p=clamp((log2(max(c*uGrade,vec3(0.))+.0009765625)+10.)/16.,0.,1.);
    vec3 high=texture(uFilm,p*(31./32.)+(.5/32.)).rgb;
    float y=dot(high,vec3(.24,.65,.11));
    high+=.123*(high-y);
    high+=sin(y*PI)*mix(vec3(-.027,.004,.014),vec3(-.014,.005,.016),uRoom);
    return high+max(1.-y*1.83,0.)*vec3(.014,.023,.031);
  #elif ENCODED == 1
    return pow(clamp(c*.0625,0.,1.),vec3(.37));
  #else
    return max(c,vec3(0.));
  #endif
}
vec3 frame(vec3 c){
  #if ENCODED == 1
    return pow(c,vec3(1./.37))*16.;
  #else
    return c;
  #endif
}
vec2 sphereUV(vec3 d){
  d=normalize(d);
  return vec2(.5+atan(d.x,d.y+1.e-8)*(.5/PI),acos(clamp(d.z,-1.,1.))/PI);
}
vec3 hashColor(vec2 p){
  vec3 h=fract(p.xyx*vec3(.123,.1145,.1017));
  h+=dot(h,h.yzx+33.33);
  return fract((h.xxy+h.yzz)*h.zyx);
}
`
export const vertex=common+`
in vec3 position;
in vec4 corner;
in vec4 incoming;
in vec2 texCoord;
uniform mat4 projectionMatrix;
uniform mat4 viewMatrix;
uniform sampler2D uLights;
uniform float uGrid;
out vec3 P;
out vec3 N;
out vec2 uv;
out vec4 light;
flat out vec4 base;
flat out vec4 finish;
void main(){
  int i=int(incoming.w+.1);
  base=texelFetch(uLights,ivec2(i,0),0);
  finish=texelFetch(uLights,ivec2(i,1),0);
  P=position;
  if(uGrid>0.&&int(finish.z+.1)==8){
    // Compress only the honeycomb, leaving its rim and notch in place.
    const vec2 axis=vec2(${Math.cos(entryAngle)},${Math.sin(entryAngle)});
    float along=dot(P.xy,axis)-(${deckLayout.hatch[0]});
    P.xy-=axis*((along+${deckLayout.radius})*.891*uGrid);
  }
  N=corner.xyz/127.-1.;
  uv=texCoord/32767.;
  light=vec4(decodeLight(incoming.rgb/255.),corner.a/255.);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}
`
export const fragment=common+`
in vec3 P;
in vec3 N;
in vec2 uv;
in vec4 light;
flat in vec4 base;
flat in vec4 finish;
out vec4 color;
uniform sampler2D uMap;
uniform sampler2D uTex;
uniform sampler2D uContact;
uniform sampler2D uGrain;
uniform sampler2D uRock;
uniform sampler2D uFloor;
uniform sampler2D uRef;
uniform sampler2D uMirror;
uniform vec2 uViewport;
uniform vec4 uBounds;
uniform vec2 uAtlas;
uniform bool uShop;
uniform bool uEvening;
// See scenes in sets.ts. The other four environments have three local probes.
uniform int uSite;
uniform vec3 uProbe[7];
uniform vec3 uEye;
uniform vec3 uAim;
uniform bool uReflecting;
uniform bool uUseMirror;
uniform float uScreen;
uniform float uInk;
uniform float uTorch;
uniform float uInDeck;
const vec2 entry=vec2(${back.join(',')});
const vec2 port=vec2(${across.join(',')});
const vec3 sun=vec3(-.71782,.64633,.25882);
float saturate(float v){return clamp(v,0.,1.);}
float fifth(float c){float f=c*c;return f*f*c;}
vec3 projectBox(vec3 p,vec3 ray,vec3 lo,vec3 hi,vec3 center){
  vec3 d=ray+vec3(.00001);
  vec3 t=max((lo-p)/d,(hi-p)/d);
  float distance=min(t.x,min(t.y,t.z));
  return p-center+ray*max(.05,distance);
}
vec3 band(int k,vec2 coords,vec2 origin,float px){
  vec2 size=vec2(px,px*.5);
  vec2 atlas=vec2(textureSize(uRef,0));
  float scale=768./atlas.x;
  float pad=.68*scale;
  vec2 q=origin+clamp(coords*size,vec2(pad),size-pad);
  q.y+=256.*float(k);
  return decodeLight(textureLod(uRef,q/(atlas*scale),0.).rgb);
}
vec3 radiance(int index,vec3 d,float rough){
  vec2 q=sphereUV(d);
  if(rough<.251){
    return mix(band(index,q,vec2(0.),512.),band(index,q,vec2(512.,0.),256.),saturate((rough-.064)/.187));
  }
  if(rough<.398){
    return mix(band(index,q,vec2(512.,0.),256.),band(index,q,vec2(512.,128.),128.),(rough-.251)/.147);
  }
  return mix(band(index,q,vec2(512.,128.),128.),band(index,q,vec2(512.,192.),64.),saturate((rough-.398)/.207));
}
// Approximate finite-size fixture highlights with the same lobe centres
// as the offline set and the CPU renderer.
float lobe(vec3 delta,vec3 eye,vec3 normal,float width){
  vec3 h=normalize(delta)+eye;
  float d=dot(h,normal);
  float side=max(0.,dot(h,h)-d*d);
  float s=width*max(.002,d*d);
  float w=s/(s+side);
  return w*w;
}
vec2 pendant(vec2 p){
  return floor((p-vec2(0.,.407))/vec2(4.79,5.07)+.5)*vec2(4.79,5.07)+vec2(0.,.407);
}
vec3 groundLights(vec3 p,vec3 eye,vec3 normal,float rough){
  if(abs(p.y)>18.6||abs(p.x)>16.78||eye.z<.004)return vec3(0.);
  vec2 slope=eye.xy/eye.z;
  float x=p.x-slope.x*8.11<0.?-1.:1.;
  float nearX=p.x-slope.x*3.9<0.?-1.:1.;
  float y=p.y-slope.y*3.9<0.?-1.:1.;
  float cut=smoothstep(5.26,8.18,length(p.xy));
  float a=.0014+rough*rough*.038;
  float w=lobe(vec3(10.36*x,8.,8.11)-p,eye,normal,a);
  w+=.32*lobe(vec3(10.36*x,-.85,8.11)-p,eye,normal,a);
  w+=1.54*lobe(vec3(10.71*nearX,16.66*y,3.9)-p,eye,normal,a);
  if(uEvening){
    vec2 at=pendant(p.xy-slope*9.08);
    float lamp=abs(at.x)<14.8&&abs(at.y)<16.?lobe(vec3(at,9.08)-p,eye,normal,a*.63):0.;
    return (vec3(2.81,1.23,.39)*w+vec3(1.47,1.24,.92)*lamp)*cut;
  }
  return vec3(6.84,3.21,1.24)*w*cut;
}
vec3 silverLights(vec3 p,vec3 r,float rough){
  if(r.z<=.021||p.z<1.69)return vec3(0.);
  if(uEvening){
    vec2 at=p.xy+r.xy*((9.08-p.z)/r.z),lamp=pendant(at);
    if(abs(lamp.x)>14.8||abs(lamp.y)>16.)return vec3(0.);
    float spread=max(.065,rough*rough*4.6),q=spread/(spread+dot(at-lamp,at-lamp));
    return vec3(.81,.72,.64)*(q*q*clamp(r.z*2.,0.,1.));
  }
  vec2 at=p.xy+r.xy*((9.68-p.z)/r.z);
  vec2 d=abs(at);
  float u=min(abs(d.x-5.4),abs(d.x-13.));
  float v=min(abs(d.y-12.5),abs(d.y-(at.y>0.?6.:6.65)));
  vec2 outer=vec2(u,v)*vec2(.373,.637);
  vec2 inner=vec2(d.x,min(d.y,abs(at.y+12.5)))*vec2(.373,.637);
  float spot=min(dot(outer,outer),dot(inner,inner));
  float spread=max(.35,rough*3.02),q=spread/(spread+spot);
  return vec3(1.043,1.36,1.84)*(q*q*clamp(r.z*2.1,0.,1.));
}
vec3 reflected(vec3 q,vec3 ray,float rough,int type,float ao,vec3 irradiance){
  int index=0;
  vec3 d=ray;
  if(uSite>=2){
    if(uSite==5){
      float outside=smoothstep(4.6,5.7,q.y);
      vec3 a=projectBox(q,ray,vec3(-1.19,-5.,.95),vec3(1.19,5.,2.92),uProbe[0]);
      vec3 b=projectBox(q,ray,vec3(-1.19,-5.,.95),vec3(1.19,5.,2.92),uProbe[1]);
      vec3 cabin=mix(radiance(0,a,rough),radiance(1,b,rough),smoothstep(-1.2,2.1,q.y));
      return mix(cabin,radiance(2,ray,rough),outside);
    }
    if(uSite==4){
      vec3 lo=vec3(-24.89,-22.4,0.),hi=vec3(24.89,22.4,12.2);
      index=q.x<0.?0:q.y>0.?1:2;
      return radiance(index,projectBox(q,ray,lo,hi,uProbe[index]),rough);
    }
    // Outdoor aircraft reflect a distant sky and a soft local apron.
    vec3 c0=radiance(0,ray,rough);
    vec3 c1=radiance(1,ray,rough);
    vec3 c2=radiance(2,ray,rough);
    vec3 result=mix(mix(c0,c2,smoothstep(-9.,8.,q.x)),c1,smoothstep(-4.,6.,q.y));
    return result*mix(.27,1.,ao);
  }
  if(uShop){
    index=q.x<16.84?0:q.x<20.8?1:q.y>0.?2:3;
    vec3 lo=index==0?vec3(7.89,-9.32,0.):index==1?vec3(16.89,-18.,0.):
            index==2?vec3(20.71,2.84,0.):vec3(23.16,-8.37,0.);
    vec3 hi=index==0?vec3(16.82,-1.57,3.11):index==1?vec3(20.71,29.62,3.11):
            index==2?vec3(25.11,7.29,3.11):vec3(28.69,-3.83,3.11);
    d=projectBox(q,ray,lo,hi,uProbe[index]);
  }else if(type==4||type==7||type==8||(length(q.xy)<3.83&&q.z<3.82&&type!=3&&type!=6&&q.z>.08)){
    index=q.z<1.701?4:1;
    vec3 lower=vec3(-3.71,-3.69,index==1?1.81:.04);
    vec3 upper=vec3(3.71,3.69,index==1?3.81:1.7);
    d=projectBox(q,ray,lower,upper,uProbe[index]);
  }else if(q.x<-17.29){
    index=2;
  }else if(q.y<-18.62){
    index=3;
    d=projectBox(q,ray,vec3(-16.8,-72.,0.),vec3(16.8,-18.,12.4),uProbe[3]);
  }else{
    index=type==3||type==6?6:q.y>1.?5:0;
    d=projectBox(q,ray,vec3(-16.80,-18.,0.),vec3(16.8,18.,11.21),uProbe[index]);
  }
  vec3 light=radiance(index,d,rough);
  if(type==3){
    // Reflection from the lower shell toward the epoxy floor.
    float r=length(q.xy);
    if(ray.z<0.){
      vec2 foot=q.xy-ray.xy*q.z/min(-.0001,ray.z);
      float shade=1.-smoothstep(1.4,8.4,length(foot));
      light=mix(light,vec3(.014,.017,.018),shade*.85);
    }
    if(q.z<1.87)light*=.166+.682*smoothstep(2.07,7.59,r);
    else light*=1.357;
    light+=silverLights(q,ray,rough);
  }
  if(uSite==0&&type==19){
    float key=saturate(dot(ray,normalize(vec3(-2.27,-.82,.817)-q)));
    float rim=saturate(dot(ray,normalize(vec3(-2.34,1.58,1.54)-q)));
    light+=pow(key,8.)*vec3(.592,.362,.168)+pow(rim,20.)*vec3(.252,.471,.786);
  }
  if(!uShop&&type==4){
    // The studio lights below the grid are invisible emitters in the
    // original room. Give them a soft specular lobe on the curved metal.
    if(q.z<1.70){
      vec3 warm=normalize(vec3(-2.25,-.76,.696)-q);
      vec3 cool=normalize(vec3(-2.34,1.58,1.645)-q);
      vec3 side=normalize(vec3(2.76,0.,.91)-q);
      float w=pow(max(0.,dot(ray,warm)),17.);
      float c=pow(max(0.,dot(ray,cool)),21.)+.62*pow(max(0.,dot(ray,side)),8.);
      light+=w*vec3(.493,.214,.069)+c*vec3(.134,.284,.629);
    }else if(length(q.xy)<3.955){
      vec3 warm=normalize(vec3(-2.2,1.68,2.914)-q);
      vec3 cool=normalize(vec3(-1.83,.471,3.508)-q);
      light=light*.778+pow(max(.0,dot(ray,warm)),16.)*vec3(.316,.227,.151)
          +pow(max(.0,dot(ray,cool)),21.)*vec3(.121,.219,.309);
    }
  }
  return light*clamp(.17+1.23*ao,.1,1.04);
}
void slab(inout vec2 bounds,vec3 p,vec3 ray,vec3 low,vec3 high){
  vec3 inv=1./(ray+.0000001);
  vec3 a=(low-p)*inv,b=(high-p)*inv;
  vec3 lo=min(a,b),hi=max(a,b);
  bounds.x=max(bounds.x,max(lo.x,max(lo.y,lo.z)));
  bounds.y=min(bounds.y,min(hi.x,min(hi.y,hi.z)));
}
vec3 haze(vec3 c,vec3 eye,vec3 d,float range){
  if(uSite>1){
    bool sunset=uSite==3||uSite==5;
    vec3 air=sunset?vec3(.744,.497,.298):uSite==4?vec3(.163,.179,.184):vec3(.609,.703,.819);
    return mix(c,air,1.-exp(-max(0.,range-(uSite==5?5.:6.))*(uSite==4?.0039:.00285)));
  }
  if(uShop)return c+min(12.,range)*vec3(.00022,.00034,.0004);
  if(uEvening)return mix(c,vec3(.012,.018,.028),min(.37,range*.0079)*.84*(1.-uInDeck));
  if(uInDeck<.013&&P.x<-17.11){
    float t=1.-exp(-clamp(range-17.,0.,100.)*.0047);
    c=mix(c,vec3(.417,.381,.32),t);
  }
  vec2 limits=vec2(0.,range);
  slab(limits,eye,d,vec3(-16.8,-18.,0.),vec3(16.8,18.,12.6));
  float dist=max(limits.y-limits.x,0.);
  c=mix(c,vec3(.096,.135,.178),1.-exp(-.0081*dist));
  vec2 k=-sun.yz/sun.x;
  slab(limits,vec3(eye.x,eye.yz+(16.8+eye.x)*k),vec3(d.x,d.yz+d.x*k),vec3(-16.8,-11.4,0.),vec3(16.8,11.4,7.78));
  float t=max(0.,dot(d,sun));
  float beam=max(limits.y-limits.x,0.)*(.00225+.015*fifth(t)*t);
  return c+vec3(1.,.76,.49)*beam*(1.-uInDeck);
}
vec3 glossyGround(vec3 n,vec3 incident,float rough){
  vec2 p=gl_FragCoord.xy/uViewport;
  p.x=1.-p.x;
  p+=n.xy*.41;
  float bias=clamp((rough-.175)*12.2+2.34+log2(float(textureSize(uMirror,0).y)/468.),.61,5.55);
  float k=exp2(bias)*.62/float(textureSize(uMirror,0).y);
  vec3 a=frame(textureLod(uMirror,p,bias).rgb);
  vec3 b=frame(textureLod(uMirror,p+vec2(.41,.76)*k,bias+.67).rgb);
  vec3 c=frame(textureLod(uMirror,p-vec2(.36,.93)*k,bias+.68).rgb);
  vec2 ramp=vec2(0.,k*(uShop?.96:2.22));
  vec3 d=frame(textureLod(uMirror,p+ramp,bias+.48).rgb);
  vec3 e=frame(textureLod(uMirror,p-ramp,bias+.48).rgb);
  return a*.274+b*.235+c*.235+d*.128+e*.128;
}
// Same original signs and row directions as markings.ts.
float strokeDistance(vec2 p,vec2 a,vec2 b){
  return length(p-clamp(p,a,b));
}
float tiltedMarks(vec2 coords){
  vec2 uv=coords*vec2(3.,8.);
  vec2 cell=fract(uv)-.5;
  vec2 id=floor(uv);
  float n=mod(id.x*3.+id.y*7.+id.x*id.y*3.,13.);
  cell.x+=cell.y*(1.-2.*mod(id.y,2.))*uInk;
  float d=mod(n,3.)<.5?
    min(strokeDistance(cell,vec2(-.24,-.11),vec2(-.24,.2)),strokeDistance(cell,vec2(-.24,.2),vec2(.04,.2))):
    abs(length(cell-vec2(-.09,.06))-.15);
  if(mod(n,2.)>.5){
    d=min(d,strokeDistance(cell,vec2(-.18,-.24),vec2(.16,-.24)));
    d=min(d,strokeDistance(cell,vec2(.16,-.24),vec2(.16,-.14)));
  }else d=min(d,strokeDistance(cell,vec2(.18,-.24),vec2(.18,.26)));
  if(n>4.)d=min(d,length(cell-vec2(.21,.12))-.011);
  if(n==2.||n==7.)d=min(d,strokeDistance(cell,vec2(-.09,-.22),vec2(-.09,-.09)));
  float edge=clamp(fwidth(uv.x)*.41,.012,.094);
  return n>10.||any(greaterThan(abs(coords-.5),vec2(.5)))?0.:1.-smoothstep(.039-edge,.039+edge,d);
}
float pattern(vec2 uv){
  // Paired alternating slants and dots, as on the main-deck panorama.
  vec2 cell=fract(uv)-.5;
  vec2 id=floor(uv);
  vec3 h=hashColor(id);
  cell.x+=cell.y*(mod(id.y,2.)-.5)*.693;
  float oval=abs(length(cell*vec2(3.77,2.9))-1.);
  float d=min(oval-.115,h.x>.51?length(cell)*2.-.133:1.);
  float edge=clamp(fwidth(d)*.57,.071,.32);
  return (1.-smoothstep(-edge,edge,d))*step(.24,h.z);
}
void main(){
  #if MASK == 1
    if(uReflecting&&P.z<.017)discard;
  #endif
  vec3 delta=uEye-P;
  float range=length(delta);
  vec3 V=delta/max(range,.00001);
  vec3 n=normalize(N);
  if(dot(n,V)<0.)n=-n;
  int type=int(finish.z+.1);
  bool onSlab=abs(P.z)<.006&&n.z>.91&&P.x>uBounds.x-.03&&P.x<uBounds.z+.03;
  if(uSite>1){
    bool floorHeight=uSite==5?abs(P.z-.98)<.028:abs(P.z)<.064;
    onSlab=floorHeight&&n.z>.82&&all(greaterThan(P.xy,uBounds.xy))&&all(lessThan(P.xy,uBounds.zw));
  }
  vec3 paint=base.rgb;
  float rough=finish.y,metal=finish.x;
  float ao=light.a;
  vec3 irradiance=light.rgb;
  if(uSite==5){
    // Soft fill from the frosted strip over the aisle and the reading lights.
    float bounce=.19+.72*max(0.,dot(n,normalize(vec3(-P.x,.43,2.71-P.z))));
    float strength=.63+.46*ao;
    irradiance+=strength*bounce*(vec3(.193,.202,.209)+vec3(.21,.135,.078)*smoothstep(2.4,4.9,P.y));
    irradiance*=1.33;
  }
  float mask=dot(P.xy,entry);
  float offset=dot(P.xy,port);
  #if MASK == 1
  if(uScreen>.001){
    // The opening aligns with the sightline from the three seats.
    if(type==3&&mask<0.&&uInDeck>.01){
      float k=dot(V.xy,entry);
      float a=(-3.45-mask)/max(.00001,k);
      vec3 at=P+V*a;
      if(k>.0&&a>0.&&abs(dot(at.xy,port))<1.48*uScreen&&at.z>1.81&&at.z<3.38)discard;
    }
    if(type==7&&abs(offset)<1.39*uScreen){
      float along=dot(V.xy,entry);
      if(uInk>-1.){
        if(offset<0.||uScreen<.998)discard;
        vec3 hit=P+V*((${field.x}-mask)/max(.00001,along));
        vec2 st=(vec2(dot(hit.xy,port),hit.z)-vec2(${field.y},${1.82+field.z}))/vec2(${field.width},${field.height})+.5;
        float light=.86+.14*max(dot(n,V),0.)+.06*clamp(st.y,0.,1.);
        float ink=along>.001&&uScreen>=1.?tiltedMarks(st):0.;
        color=vec4(encodeFrame(mix(vec3(.007,.044,.23)*light,vec3(.0009,.002,.005),ink)),1.);
        return;
      }
      vec3 q=P+V*((${panel.x+.016}-mask)/max(.00001,along));
      vec2 glyphs=(vec2(dot(q.xy,port),q.z)-vec2(${panel.y},${1.82+panel.z}))/vec2(${panel.width},${panel.height})+.5;
      // The reported order is clear, blue, then writing. uScreen
      // approaches one exponentially, snapping to one at rest.
      if(uScreen>=.998&&along>.001&&all(lessThan(abs(glyphs-.5),vec2(.5)))){
        vec2 coords=glyphs*vec2(5.,16.);
        float ink=uScreen>=1.?pattern(coords):0.;
        color=vec4(encodeFrame(vec3(.024,.117,.711)+ink*vec3(1.39,2.63,3.48)),1.);
        return;
      }
      discard;
    }
  }
  #endif
  if(type==5){
    float slot=finish.w;
    vec2 tile=vec2(mod(slot,uAtlas.x),floor(slot/uAtlas.x));
    vec2 q=clamp(uv,0.,1.);
    vec3 rgb=texture(uTex,(tile+(q*496.+8.)/512.)/uAtlas).rgb;
    paint=pow(rgb,vec3(2.2));
  }
  #if MOVING == 1
    // CPU WebGL and thermally limited devices. Keep the display transform
    // and specular probes, but skip the secondary textures while moving.
    if(onSlab){
      irradiance=decodeLight(texture(uMap,(P.xy-uBounds.xy)/(uBounds.zw-uBounds.xy)).rgb);
      vec3 wear=texture(uFloor,P.xy*.145).rgb-.5;
      paint*=.94+wear.g*.78;
      if(uSite==0){
        paint*=.604;
        irradiance*=.23+.81*smoothstep(1.82,7.66,length(P.xy));
      }
    }
    if(type==3)rough+=.09;
    if(!uShop&&type==4&&length(P.xy)<3.68){
      int deck=(abs(P.z-1.82)<.003&&n.z>.81)?0:
          (abs(P.z-1.702)<.004&&n.z<-.91)?1:
          (P.z<.74&&n.z>.52)?2:-1;
      if(deck>=0){
        vec2 st=P.xy/7.42+.5;
        irradiance=decodeLight(texture(uContact,vec2(st.x,(st.y+float(deck))/3.)).rgb);
      }
    }
    vec3 spec=vec3(.0);
    float ndv=max(.001,dot(n,V));
    if((metal>.26||onSlab)&&type!=6&&rough<.79){
      spec=reflected(P,reflect(-V,n),rough,type,ao,irradiance);
    }
    if(onSlab&&uSite==0)spec+=groundLights(P,V,n,.277)*ao;
    vec3 f0=mix(vec3(.038),paint,metal);
    vec3 F=f0+(1.-rough-f0)*fifth(1.-ndv);
    vec3 col=paint*irradiance*(1.-metal*.79)+spec*F*(1.-rough*.35);
    if(type==4)col*=1.231;
    if(type==19)col*=1.65;
    if(type==6)col*=.23;
    if(base.a>.0)col+=base.rgb*base.a;
    if(uTorch>.01){
      col+=uTorch*ndv*paint*smoothstep(.91,.994,-dot(V,uAim))*9./(.54+range*range);
    }
    if(uSite>1)col=haze(col,uEye,-V,range);
    else if(!uShop)col=mix(col,vec3(.114,.124,.141),min(.41,range*.0082)*(1.-uInDeck));
    color=vec4(encodeFrame(col),1.);
    return;
  #else
  vec2 planar=vec2(P.x+P.y*.271+P.z*.37,P.y+P.z*.789-P.x*.479);
  float grain=texture(uGrain,planar*.473).r-.5;
  float cloud=texture(uGrain,planar*.097).r-.5;
  float surface=texture(uGrain,planar*3.11).r-.5;
  if(onSlab){
    vec2 coords=(P.xy-uBounds.xy)/(uBounds.zw-uBounds.xy);
    irradiance=decodeLight(texture(uMap,coords).rgb);
    vec3 wear=texture(uFloor,P.xy*.145).rgb-.5;
    vec3 detail=texture(uFloor,P.xy*.249+.35).rgb-.5;
    ao=clamp(.57+.59*dot(irradiance,vec3(.333)),.34,.93);
    paint*=clamp(1.+(wear.g+.73*detail.b)*.96+cloud*.55,.28,1.66);
    if(type==2){
      paint=mix(paint,vec3(.111,.127,.134),1.-smoothstep(-.48,-.31,wear.r+surface*.76));
    }
    if(type==1||type==2||type==10){
      rough=clamp((uShop?.359:.264)+.25*wear.g+.218*detail.r+cloud*.077,.142,.54);
      metal=uShop?.013:.047;
    }
    n=normalize(n+vec3(wear.rb*.036+detail.gr*.023,0.));
    if(uSite==0){
      float shadow=smoothstep(1.77,7.66,length(P.xy));
      irradiance*=.24+.677*shadow;
      ao*=.43+.57*shadow;
      paint*=.574;
      if(type==1||type==2)rough=uEvening?clamp(rough+.197,.329,.577):clamp(rough,.146,.34);
    }
    if(uSite==3||type==16||type==17){
      vec3 salt=texture(uRock,P.xy*.073).rgb-.5;
      paint*=clamp(.968+salt.b*.82+salt.r*.39+grain*.157,.26,1.44);
      n=normalize(n+vec3(salt.rg*.072,0.));
      rough=.815;
    }
    if(type==18)rough=clamp(.515+wear.r*.18+detail.b*.26,.36,.79);
  }else if(uShop&&type==13&&n.z>.68){
    // Tabletop charts share one texture. Coordinates are in stage metres.
    vec2 bench=P.x<16.84?vec2(19.25-P.y,P.x-17.735):P.xy;
    int layer=bench.x<20.1?1:bench.y>2.?2:bench.y<-8.?3:0;
    vec4 box=layer==0?vec4(24.563,-5.387,3.02,1.328):
          layer==1?vec4(18.322,-11.795,1.88,1.21):
          layer==2?vec4(22.934,5.09,2.25,1.25):vec4(26.17,-9.33,3.2,.89);
    vec2 q=(bench-box.xy)/box.zw+.5;
    if(all(greaterThan(q,vec2(.0)))&&all(lessThan(q,vec2(1.)))){
      irradiance=decodeLight(texture(uContact,vec2(q.x,(q.y+float(layer))*.25)).rgb);
      ao=clamp(.12+.58*dot(irradiance,vec3(.33)),.06,.96);
    }
    paint*=.941+grain*.26+surface*.36+cloud*.163;
  }else if(type==3||type==4||type==7||type==11){
    float roll=texture(uGrain,vec2(P.z*1.01,P.x*.095+P.y*.12)).r-.5;
    paint*=.938+grain*.083+surface*.039+roll*.056;
    rough+=grain*.064+surface*.046+roll*.037;
    if(type==3){
      rough+=.091+smoothstep(2.12,2.95,P.z)*.021;
      if(P.z<1.88)ao=max(.22,ao);
    }
    if(!uShop&&type==4){
      vec2 chart=P.xy/7.42+.5;
      float r=length(P.xy);
      int deck=-1;
      if(r<3.657&&abs(P.z-1.82)<.003&&n.z>.82)deck=0;
      if(r<3.69&&abs(P.z-1.702)<.004&&n.z<-.92)deck=1;
      if(r<3.683&&P.z<.78&&r>=1.1*P.z&&P.z>.07&&n.z>.072)deck=2;
      if(deck>=0){
        vec2 q=vec2(chart.x,(chart.y+float(deck))/3.);
        // Let the rolled pedestal pick up the floor light continuously.
        float amount=deck==0?1.-smoothstep(.0001,.003,P.z-1.82):1.;
        irradiance=mix(irradiance,decodeLight(texture(uContact,q).rgb),amount);
        if(deck!=2)n=normalize(mix(n,vec3(0.,0.,deck==0?1.:-1.),amount));
        ao=mix(ao,clamp(dot(irradiance,vec3(1.21)),.029,.97),amount);
      }
    }
  }else if(type==9||type==14){
    vec2 rocks=(type==9?vec2(P.y+P.x*.32,P.z-P.x*.48):P.xy)*.081;
    vec3 stratum=texture(uRock,rocks).rgb-.5;
    vec3 pebble=texture(uRock,vec2(rocks.y+.71,-rocks.x-.17)*3.44).rgb-.5;
    float albedo=type==9?1.27*stratum.r+.95*stratum.g+.47*pebble.r:stratum.b*1.36+pebble.b*.39;
    paint*=clamp(.937+albedo+.233*cloud+.372*surface,.123,1.91);
    paint*=type==9?vec3(.88,1.11,1.38):vec3(1.03,.93,.83);
    n=normalize(n+vec3(stratum.g,pebble.b,stratum.r+pebble.g)*.34);
    if(type==14)irradiance=max(irradiance,uEvening?vec3(.025,.041,.066):vec3(1.41,1.08,.702));
  }else if(type==16||type==17){
    vec3 sand=texture(uRock,P.xy*.108).rgb-.5;
    paint*=clamp(.942+sand.b*.914+grain*.321,.36,1.56);
    n=normalize(n+vec3(sand.rg*.063,0.));
  }else if(type==15||type==18){
    vec3 weather=texture(uFloor,P.xy*.161).rgb-.5;
    paint*=clamp(.953+weather.g*1.171+surface*.42+grain*.319,.246,1.71);
    if(type==15&&n.z>.91)irradiance=max(irradiance,uEvening?vec3(.015,.024,.044):vec3(.665,.611,.538));
  }else if(type!=6&&type!=12&&base.a<.08){
    paint*=clamp(.947+grain*.57+surface*.263+cloud*.18,.45,1.32);
    rough+=grain*.145;
  }
  rough=clamp(rough,.094,.96);
  vec3 R=reflect(-V,n);
  float ndv=max(dot(n,V),.001);
  vec3 spec=vec3(.0);
  if(rough<.82&&type!=6&&base.a<.1){
    if(onSlab&&uUseMirror&&!uReflecting)spec=glossyGround(n,irradiance,rough)*ao;
    else if(!uReflecting||metal>.51)spec=reflected(P,R,rough,type,ao,irradiance);
  }
  vec3 f0=mix(vec3(.039),paint,metal);
  vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*fifth(1.-ndv);
  vec3 diffuse=paint*irradiance*(1.-metal*.84);
  if(onSlab&&!uShop&&uUseMirror){
    spec*=vec3(1.32,1.056,.878)*(1.+.77*smoothstep(.27,.87,1.-ndv));
  }
  if(onSlab&&uSite==0&&!uReflecting)spec+=groundLights(P,V,n,rough)*ao;
  if(type==4&&!uShop){
    spec*=1.24;
    diffuse*=1.36;
  }
  vec3 col=diffuse*(1.-F*.44)+spec*F*(1.-rough*.42);
  if(type==19)col*=1.65;
  if(!uShop&&type==3&&P.z<1.4)col*=.27+.73*smoothstep(.05,1.36,P.z);
  if(type==6)col*=.32;
  if(type==12)col=mix(col,paint*.27,.21);
  if(base.a>.0)col+=base.rgb*base.a*(uReflecting?2.864:1.);
  if(uReflecting){
    float peak=max(col.x,max(col.y,col.z));
    col*=min(1.,(col.x>2.25*col.y?.89:13.)/max(.001,peak));
  }
  if(uTorch>.0001&&!uReflecting){
    float t=saturate(-dot(V,uAim));
    float bulb=smoothstep(.905,.974,t)*.321+smoothstep(.962,.998,t)*.68;
    vec3 incoming=vec3(.918,.969,1.)*uTorch*bulb*10.41/(.54+range*range);
    float highlight=pow(ndv,5.6/max(.018,rough*rough))*.39;
    col+=incoming*ndv*(paint*(1.-metal*.42)+F*highlight);
  }
  if(!uReflecting)col=haze(col,uEye,-V,range);
  float transmission=0.;
  #if MASK == 1
    // A fragment in the hangar can be seen through either opening.
    // Test the same slab as the hull clip, and only hits beyond the arch.
    if(!uReflecting&&uScreen>.01&&uInk> -1.75&&mask< -3.84&&uInDeck>.01){
      float k=dot(V.xy,entry);
      float a=(-3.45-mask)/max(.00001,k);
      vec3 at=P+V*a;
      if(k>0.&&a<range&&abs(dot(at.xy,port))<1.48*uScreen&&at.z>1.81&&at.z<3.38)
        transmission=1.;
    }
  #endif
  #ifdef XR_DIRECT
    // Headsets shade directly into each eye. Retain the veil but avoid a
    // second render or sampling the XR framebuffer.
    col=mix(col,col*.66+vec3(.028,.033,.038),transmission);
    transmission=0.;
  #endif
  color=vec4(encodeFrame(min(col,vec3(38.))),1.-transmission);
  #endif
}
`
export const flat=common+`
in vec3 position;
out vec2 uv;
void main(){
  uv=position.xy*.5+.5;
  gl_Position=vec4(position.xy,1.,1.);
}`
export const sky=common+`
in vec2 uv;
out vec4 color;
uniform sampler2D uSky;
uniform vec3 uRoad;
uniform vec3 forward;
uniform vec3 right;
uniform vec3 up;
void main(){
  vec3 d=normalize(forward+(uv.x*2.-1.)*right+(uv.y*2.-1.)*up);
  // On the shuttle the landscape includes the road, stones, shrubs and
  // roadside posts. Parallax comes from the eye ray meeting the road.
  bool road=uRoad.z>0.;
  if(road&&d.z<0.){
    vec3 driver=vec3(-.619,3.612,2.116);
    d=normalize(d-(uRoad-driver)*d.z/uRoad.z);
  }
  vec2 q=sphereUV(d);
  vec2 dim=vec2(textureSize(uSky,0));
  q.y=min(1.,q.y*.5*dim.x/dim.y);
  vec3 sky=exp2(textureLod(uSky,q,road?.08:.61).rgb*16.-7.)-.0078125;
  if(road)sky*=vec3(.64,.65,.68);
  color=vec4(encodeFrame(min(sky,vec3(46.))),1.);
}`

export const display=common+`
uniform sampler2D uFrame;
uniform float focusPixels;
uniform sampler3D uFilm;
uniform vec3 grade;
uniform float light;
uniform float room;
uniform float fade;
in vec2 uv;
out vec4 color;
vec3 scene(vec2 q,float level){
  return frame(textureLod(uFrame,q,level).rgb);
}
vec3 spill(vec3 radiance){
  return min(vec3(13.),max(vec3(0.),radiance-.449));
}
vec3 look(vec3 val){
  vec3 p=clamp((log2(max(val,vec3(.0))+.0009765625)+10.)/16.,0.,1.);
  return texture(uFilm,p*(31./32.)+(.5/32.)).rgb;
}
void main(){
  vec2 d=uv-.5;
  float radius=dot(d,d);
  float vignette=1.-.38*radius;
  vec2 size=1./vec2(textureSize(uFrame,0));
  vec3 l=scene(uv-vec2(size.x,0.),0.);
  vec3 r=scene(uv+vec2(size.x,0.),0.);
  vec3 t=scene(uv+vec2(0.,size.y),0.);
  vec3 b=scene(uv-vec2(0.,size.y),0.);
  // Reject single-pixel sparkles at subpixel junctions without softening the
  // regular edges on railings and type. Work in linear light before grading.
  vec4 center=textureLod(uFrame,uv,0.);
  vec3 q=frame(center.rgb);
  vec3 hi=max(max(l,r),max(t,b)),lo=min(min(l,r),min(t,b));
  vec3 guard=clamp(q,lo*.74-.006,hi*1.82+.015);
  vec3 sharp=mix(q,guard,.973)*light*grade;
  vec3 soft=scene(uv,1.73)*light*grade;
  vec3 halo=spill(soft)*.052;
  halo+=spill(scene(uv,2.9)*light)*.052;
  halo+=spill(scene(uv,4.)*light)*.041;
  halo+=spill(scene(uv,5.1)*light)*.044;
  halo+=spill(scene(uv,6.8)*light)*.052;
  vec2 shift=vec2(.014,0.);
  halo+=.011*(spill(scene(uv+shift,3.)*light)+spill(scene(uv-shift,3.)*light));
  if(center.a<.999){
    // Use the existing mip chain only where the wall transmits light.
    // Preserve the silhouette of the stairs while losing small details.
    float level=clamp(log2(.0142*focusPixels),1.4,5.4);
    vec2 shift=size*exp2(level)*.454;
    vec3 broad=scene(uv+shift,level-.35)+scene(uv-shift,level-.35);
    shift.y=-shift.y;
    broad+=scene(uv+shift,level-.35)+scene(uv-shift,level-.35);
    vec3 scatter=mix(scene(uv,max(1.,level-1.1)),broad*.25,.67);
    vec3 frosted=(.075*q+.736*scatter)*light*grade+vec3(.044,.051,.058);
    sharp=mix(frosted,sharp,center.a);
    soft=mix(frosted,soft,center.a);
  }
  // A gentle film curve and a small amount of local contrast. Suppress the
  // unsharp mask at high luminance to avoid dark lines next to the lamps.
  vec3 high=look((sharp+halo)*vignette);
  high+=.124*(high-look((soft+halo)*vignette))*clamp(1.-abs(sharp-soft)*2.,0.,1.);
  float y=dot(high,vec3(.24,.65,.11));
  high+=.123*(high-y);
  high+=sin(y*PI)*mix(vec3(-.027,.004,.014),vec3(-.014,.005,.016),room);
  high+=max(1.-y*1.83,0.)*vec3(.014,.023,.031);
  high+=(hashColor(gl_FragCoord.xy)-.5)*.012;
  color=vec4(mix(vec3(.037,.057,.061),high,1.-fade),1.);
}`
