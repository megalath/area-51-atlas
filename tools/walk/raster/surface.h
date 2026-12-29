#pragma once
#include "project.h"
#include "fixtures.h"

/* Texture data arrives top-to-bottom with a four-byte stride. Decode the
 * same RGB logarithmic encodings as in src/walk/shaders.ts. */
INLINE vec3 pointSample(int slot,float u,float v){
    Texture t=set.tex[slot];
    int x=(int)clamp(u*t.w,0.f,t.w-1.f),y=(int)clamp(v*t.h,0.f,t.h-1.f);
    return bytes(t.pixels+4*(y*t.w+x));
}
INLINE vec3 bilinear(int slot,float u,float v){
    Texture t=set.tex[slot];
    float x=clamp(u*t.w-.5f,0.f,t.w-1.01f),y=clamp(v*t.h-.5f,0.f,t.h-1.01f);
    const u8 *p=t.pixels+4*((int)y*t.w+(int)x),*q=p+t.w*4;
    vec3 a=mix(bytes(p),bytes(p+4),x-(int)x);
    vec3 b=mix(bytes(q),bytes(q+4),x-(int)x);
    return mix(a,b,y-(int)y);
}
INLINE vec3 lookup(int slot,vec2 uv){
    return set.full?bilinear(slot,uv.x,uv.y):pointSample(slot,uv.x,uv.y);
}
INLINE vec3 pattern(int slot,float x,float y){
    return lookup(slot,XY(fract(x),fract(y)))*(1.f/255.f)-.5f;
}
INLINE vec3 scaleTable(vec3 q,const float *table){
    return V(table[(int)(q.x+.5f)],table[(int)(q.y+.5f)],table[(int)(q.z+.5f)]);
}
INLINE vec3 light(const u8 *p){return V(set.energy[p[0]],set.energy[p[1]],set.energy[p[2]]);}

INLINE float arc(float x,float y){
    // atan2 with argument reduction to [0,1]. Maximum error is smaller
    // than one texel of the highest-resolution environment probe.
    float a=absf(x),b=absf(y),r=lo(a,b)/hi(hi(a,b),.0000001f),s=r*r;
    float t=r*(.999866f+s*(-.3302995f+s*(.180141f+s*(-.085133f+s*.020836f))));
    if(a>b)t=PI*.5f-t;
    if(y<0)t=PI-t;
    return x<0?-t:t;
}
INLINE vec2 sphere(vec3 d){
    return XY(.5f+arc(d.x,d.y)*(.5f/PI),arc(radius(d.xy),d.z)/PI);
}
INLINE vec3 sky(vec3 d){
    if(!set.tex[SKY].pixels)return V(.001f,.001f,.001f);
    if(set.area==COACH&&d.z<0.f)d-=(view.eye-V(-.619f,3.612f,2.116f))*(d.z/view.eye.z);
    vec2 uv=sphere(d);
    uv.y=lo(1.f,uv.y*.5f*set.tex[SKY].w/set.tex[SKY].h);
    vec3 radiance=scaleTable(bilinear(SKY,uv.x,uv.y),set.sky);
    if(set.area==COACH)radiance*=V(.64f,.65f,.68f);
    return V(lo(radiance.x,46.f),lo(radiance.y,46.f),lo(radiance.z,46.f));
}

INLINE vec3 box(vec3 p,vec3 d,vec3 low,vec3 high,int i){
    vec3 inv=1.f/(d+.000001f);
    vec3 a=(low-p)*inv,b=(high-p)*inv;
    float far=lo(hi(a.x,b.x),lo(hi(a.y,b.y),hi(a.z,b.z)));
    return p+d*hi(.05f,far)-set.probe[i];
}
INLINE vec3 tap(int index,vec2 uv,int level){
    // 512, 256, 128 and 64-pixel bands share a row of each baked probe.
    float size=(float)(512>>level),off=level==0?0.f:512.f;
    float ratio=set.tex[LIGHT].w*(1.f/768.f),pad=.68f/ratio;
    float x=off+clamp(uv.x*size,pad,size-pad);
    float y=index*256.f+256.f-size*.5f+clamp(uv.y*size*.5f,pad,size*.5f-pad);
    if(level>0)y-=size*.5f;
    vec3 logValue=bilinear(LIGHT,x*(1.f/768.f),y*ratio/set.tex[LIGHT].h);
    return scaleTable(logValue,set.energy);
}
static vec3 reflection(vec3 p,vec3 ray,float rough,int type,float ao){
    vec3 d=ray;
    int i=0;
    int area=set.area;
    if(area==BAY){
        if(type==PEWTER||type==ARCH||type==HONEY||
            (dot2(p.xy,p.xy)<14.67f&&p.z<3.82f&&type!=HULL&&type!=BLACK&&p.z>.08f)){
            i=p.z<1.7f?4:1;
            d=box(p,ray,V(-3.71f,-3.69f,i==1?1.81f:.04f),V(3.71f,3.69f,i==1?3.81f:1.7f),i);
        }else if(p.x<-17.29f)i=2;
        else if(p.y<-18.62f){
            i=3;
            d=box(p,ray,V(-16.8f,-72.f,0.f),V(16.8f,-18.f,12.4f),i);
        }else{
            i=type==HULL||type==BLACK?6:p.y>1.f?5:0;
            d=box(p,ray,V(-16.8f,-18.f,0.f),V(16.8f,18.f,11.21f),i);
        }
    }else if(area==WORK){
        i=p.x<16.84f?0:p.x<20.8f?1:p.y>0.f?2:3;
        vec3 a=i==0?V(7.89f,-9.32f,0):i==1?V(16.89f,-18,0):
               i==2?V(20.71f,2.84f,0):V(23.16f,-8.37f,0);
        vec3 b=i==0?V(16.82f,-1.57f,3.11f):i==1?V(20.71f,29.62f,3.11f):
               i==2?V(25.11f,7.29f,3.11f):V(28.69f,-3.83f,3.11f);
        d=box(p,ray,a,b,i);
    }else if(area==COACH){
        i=p.y<0.f?0:1;
        d=box(p,ray,V(-1.19f,-5.f,.95f),V(1.19f,5.f,2.92f),i);
    }else if(area==OXCART){
        i=p.x<0.f?0:p.y>0.f?1:2;
        d=box(p,ray,V(-24.89f,-22.4f,0.f),V(24.89f,22.4f,12.2f),i);
    }else i=p.y>1.f?1:p.x>0.f?2:0;
    if(!set.full&&(type==STRIPE||type==EPOXY||type==LINOLEUM))rough=hi(rough,.415f);
    int level=rough<.251f?0:rough<.398f?1:2;
    float k=level==0?(rough-.064f)/.187f:level==1?(rough-.251f)/.147f:(rough-.398f)/.207f;
    vec2 uv=sphere(d);
    vec3 color=set.full?mix(tap(i,uv,level),tap(i,uv,level+1),sat(k)):tap(i,uv,level+(k>.42f));
    if(type==HULL){
        if(ray.z<0.f){
            float r=radius(p.xy-ray.xy*p.z/lo(-.0001f,ray.z));
            color=mix(color,V(.014f,.017f,.018f),(1.f-smooth(1.4f,8.4f,r))*.85f);
        }
        color*=p.z<1.87f?.166f+.682f*smooth(2.07f,7.59f,radius(p.xy)):1.357f;
        color+=silverLights(p,ray,rough);
    }else if(type==EMITTER&&area==BAY){
        // The plates are dark. Model the two inspection lights as broad
        // grazing reflections so the seams remain readable on the curve.
        float key=sat(dot(ray,norm(V(-2.27f,-.82f,.817f)-p)));
        float rim=sat(dot(ray,norm(V(-2.34f,1.58f,1.54f)-p)));
        color+=sq(sq(sq(key)))*V(.592f,.362f,.168f)+sq(sq(fifth(rim)))*V(.252f,.471f,.786f);
    }else if(type==PEWTER&&area==BAY){
        int under=p.z<1.70f;
        vec3 a=norm((under?V(-2.25f,-.76f,.696f):V(-2.2f,1.68f,2.914f))-p);
        vec3 b=norm((under?V(-2.34f,1.58f,1.645f):V(-1.83f,.471f,3.508f))-p);
        float warm=sq(sq(sq(sq(sat(dot(ray,a))))));
        float cool=sq(sq(fifth(sat(dot(ray,b)))));
        color=color*.82f+warm*V(.36f,.222f,.115f)+cool*V(.141f,.249f,.435f);
    }
    return color*(.29f+.71f*ao);
}

static vec3 tableLight(vec3 p,vec3 irradiance){
    if(p.x<16.84f)p.xy=XY(19.25f-p.y,p.x-17.735f);
    int layer=p.x<20.1f?1:p.y>2.f?2:p.y<-8.f?3:0;
    vec2 center=layer==0?XY(24.563f,-5.387f):layer==1?XY(18.322f,-11.795f):layer==2?XY(22.934f,5.09f):XY(26.17f,-9.33f);
    vec2 size=layer==0?XY(3.02f,1.328f):layer==1?XY(1.88f,1.21f):layer==2?XY(2.25f,1.25f):XY(3.2f,.89f);
    vec2 q=(p.xy-center)/size+.5f;
    if(q.x<0.f||q.y<0.f||q.x>1.f||q.y>1.f)return irradiance;
    return scaleTable(lookup(CONTACT,XY(q.x,(q.y+layer)*.25f)),set.energy);
}

/* Original strokes in the same cell order as the panorama and GL surface. */
static float strokeDistance(vec2 p,float a,float b,float x,float y){
    return root(sq(p.x-clamp(p.x,a,x))+sq(p.y-clamp(p.y,b,y)));
}
static float tiltedMarks(vec2 coord){
    if(coord.x<=0.f||coord.x>=1.f||coord.y<=0.f||coord.y>=1.f)return 0.f;
    vec2 uv=coord*XY(3.f,8.f);
    int col=(int)uv.x,row=(int)uv.y;
    int n=(col*3+row*7+col*row*3)%13;
    if(n>10)return 0.f;
    vec2 c=uv-XY(col+.5f,row+.5f);
    c.x+=c.y*(row%2?-set.ink:set.ink);
    float d=n%3?absf(root(sq(c.x+.09f)+sq(c.y-.06f))-.15f):
        lo(strokeDistance(c,-.24f,-.11f,-.24f,.2f),strokeDistance(c,-.24f,.2f,.04f,.2f));
    if(n%2){
        d=lo(d,strokeDistance(c,-.18f,-.24f,.16f,-.24f));
        d=lo(d,strokeDistance(c,.16f,-.24f,.16f,-.14f));
    }else d=lo(d,strokeDistance(c,.18f,-.24f,.18f,.26f));
    if(n>4)d=lo(d,root(sq(c.x-.21f)+sq(c.y-.12f))-.011f);
    if(n==2||n==7)d=lo(d,strokeDistance(c,-.09f,-.22f,-.09f,-.09f));
    return clamp((.056f-d)*29.f,0.f,1.f);
}
static vec3 glyph(vec3 p,vec3 Vdir){
    if(set.ink>-1.f){
        float k=dot2(Vdir.xy,set.entry);
        vec3 hit=p+Vdir*((set.plane-dot2(p.xy,set.entry))/hi(.00001f,k));
        vec2 st=(XY(dot2(hit.xy,set.side),hit.z)-set.field)*set.scaleInk+.5f;
        float ink=(k>.001f&&set.screen>=1.f)?tiltedMarks(st):0.f;
        float light=.86f+.14f*hi(0.f,k)+.06f*clamp(st.y,0.f,1.f);
        return mix(V(.007f,.044f,.23f)*light,V(.0009f,.002f,.005f),ink);
    }
    if(set.screen<1.f)return V(.024f,.117f,.711f);
    vec2 uv=symbolAt(p,Vdir,dot2(p.xy,set.entry))*XY(5.f,16.f);
    float a=fract(uv.x)-.5f,b=fract(uv.y)-.5f;
    a+=b*((int)uv.y%2?-.35f:.35f);
    u32 hash=(331u*(int)uv.x+12192u*(int)uv.y)*2654435761u;
    float outline=absf(root(sq(a*3.77f)+sq(b*2.9f))-1.f);
    float mark=(hash>>24)>58&&((outline<.18f)||((hash&32)&&a*a+b*b<.007f));
    return V(.024f,.117f,.711f)+mark*V(1.39f,2.63f,3.48f);
}
static vec3 groundMirror(int x,int y,float rough,vec3 wear,vec3 d){
    float sx=(x+.5f)*mw/view.width;
    float sy=(y+.5f)*mh/view.height;
    if(!set.full){
        // Exact change of view for a turn. For a short step, compensate
        // parallax at the approximate height of the reflected airframe.
        const Camera *a=&moving.basis;
        d+=(view.eye-a->eye)*(-d.z/hi(1.f,view.eye.z+2.4f));
        float f=a->focal/hi(.2f,dot(d,a->forward));
        sx=mw*.5f+dot(d,a->right)*f;
        sy=mh*.5f-dot(d,a->up)*f;
    }
    sx+=wear.x*.021f*mw;
    sy+=wear.z*.021f*mh;
    float r=hi(1.f,mw*(rough*.044f-.0052f));
    int left=(int)clamp(sx-r,0.f,mw-1.f),right=(int)clamp(sx+r,0.f,mw-1.f);
    int top=(int)clamp(sy-r,0.f,mh-1.f)*mw,bottom=(int)clamp(sy+r,0.f,mh-1.f)*mw;
    int mid=(int)clamp(sx,0.f,mw-1.f)+(int)clamp(sy,0.f,mh-1.f)*mw;
    return (mirror[left+top]+mirror[left+bottom]+mirror[right+top]+mirror[right+bottom]+mirror[mid]*2.f)/6.f;
}
INLINE vec3 haze(vec3 value,vec3 dir,float range){
    if(set.area==WORK||set.area==COACH)return value;
    if(set.area==BAY){
        vec3 cool=V(.096f,.135f,.178f);
        if(set.inside>.99f)return value;
        float fog=lo(.37f,range*.0079f)*(1.f-set.inside);
        if(set.evening)return mix(value,V(.012f,.018f,.028f),fog*.84f);
        if(view.eye.x< -14.f)return mix(value,V(.387f,.371f,.332f),fog*.44f);
        if(set.full){
            vec3 sun=V(-.71782f,.64633f,.25882f);
            vec2 k=-sun.yz/sun.x;
            vec3 origin=view.eye;
            origin.yz+=(16.8f+origin.x)*k;
            vec3 ray=dir;
            ray.yz+=dir.x*k;
            vec3 inv=1.f/(ray+.000001f);
            vec3 a=(V(-16.8f,-11.4f,0)-origin)*inv;
            vec3 b=(V(16.8f,11.4f,7.78f)-origin)*inv;
            float from=hi(0.f,hi(lo(a.x,b.x),hi(lo(a.y,b.y),lo(a.z,b.z))));
            float to=lo(range,lo(hi(a.x,b.x),lo(hi(a.y,b.y),hi(a.z,b.z))));
            float facing=sat(dot(dir,sun));
            float beam=hi(0.f,to-from)*(.00245f+.016f*fifth(facing)*facing);
            value+=V(1,.76f,.49f)*beam*(1.f-set.inside);
        }
        return mix(value,cool,fog);
    }
    return mix(value,V(.23f,.237f,.235f),lo(.35f,range*(set.area==OXCART?.0049f:.0026f)));
}
INLINE vec2 texOf(const Vertex *v){
    return XY((float)v->uv[0],(float)v->uv[1])*(1.f/32767.f);
}

static vec3 shade(const Sample *sample,vec3 d,int x,int y){
    if(sample->iw==0.f)return sky(d);
    float depth=1.f/sample->iw;
    float u=sample->a*depth,v=sample->b*depth,w=1.f-u-v;
    const Triangle *face=sample->tri;
    const Vertex *a=face->a,*b=face->b,*c=face->c;
    vec3 p=view.eye+d*depth;
    vec3 towards=-norm(d);
    float dist=depth*root(dot(d,d));
    vec3 n=norm(bytes(a->normal)*u+bytes(b->normal)*v+bytes(c->normal)*w-127.f);
    if(dot(n,towards)<0.f)n=-n;
    vec3 irr=light(a->light)*u+light(b->light)*v+light(c->light)*w;
    float ao=(u*a->normal[3]+v*b->normal[3]+w*c->normal[3])*(1.f/255.f);
    const Material *mat=&set.mats[a->light[3]];
    int type=mat->type,area=set.area;
    vec3 paint=mat->paint;
    float metal=mat->metal,rough=mat->rough;
    if(type==ARCH&&set.screen>0.f&&absf(dot2(p.xy,set.side))<1.39f*set.screen)return glyph(p,towards);
    if(type==ATLAS){
        vec2 uv=texOf(a)*u+texOf(b)*v+texOf(c)*w;
        uv=XY(sat(uv.x),sat(uv.y));
        uv=(mat->tile+(uv*496.f+8.f)/512.f)*set.atlas;
        paint=scaleTable(lookup(PROPS,uv),set.color);
    }
    vec2 coords=(p.xy-set.origin)*set.inverse;
    int slab=area<2?(absf(p.z)<.006f&&n.z>.91f&&coords.x>-.001f&&coords.x<1.001f):
        ((area==COACH?absf(p.z-.98f)<.028f:absf(p.z)<.064f)&&n.z>.82f&&
            coords.x>0&&coords.y>0&&coords.x<1&&coords.y<1);
    if(area==COACH){
        float bounce=.19f+.72f*sat(dot(n,norm(V(-p.x,.43f,2.71f-p.z))));
        irr=(irr+(.63f+.46f*ao)*bounce*(V(.193f,.202f,.209f)+V(.21f,.135f,.078f)*smooth(2.4f,4.9f,p.y)))*1.33f;
    }
    vec3 wear=V(0,0,0);
    if(slab){
        irr=scaleTable(lookup(MAP,coords),set.energy);
        wear=pattern(FLOOR,p.x*.145f,p.y*.145f);
        vec3 secondary=set.full?pattern(FLOOR,p.x*.249f+.35f,p.y*.249f+.35f):V(0,0,0);
        ao=clamp(.57f+.59f*luma(irr),.34f,.93f);
        paint*=clamp(1.f+(wear.y+.73f*secondary.z)*.835f,.28f,1.66f);
        if(type==STRIPE)paint=mix(V(.111f,.127f,.134f),paint,smooth(-.50f,-.33f,wear.x));
        if(type==EPOXY||type==STRIPE||type==LINOLEUM){
            rough=clamp((area==WORK?.359f:.264f)+.25f*wear.y+.218f*secondary.x,.142f,.54f);
            metal=area==WORK?.013f:.047f;
        }
        n=norm(n+V(wear.x*.036f+secondary.y*.023f,wear.z*.036f+secondary.x*.023f,0));
        if(area==BAY){
            float shadow=smooth(1.77f,7.66f,radius(p.xy));
            irr*=.24f+.677f*shadow;
            ao*=.43f+.57f*shadow;
            paint*=.574f;
            if(type==EPOXY||type==STRIPE)rough=set.evening?clamp(rough+.197f,.329f,.577f):clamp(rough,.146f,.34f);
        }
        if(area==ANGEL||type==ROAD||type==PLAIN){
            vec3 salt=pattern(ROCK,p.x*.073f,p.y*.073f);
            paint*=clamp(.968f+salt.z*.82f+salt.x*.39f,.26f,1.44f);
            rough=.815f;
        }
        if(type==TARMAC)rough=clamp(.515f+wear.x*.18f+secondary.z*.26f,.36f,.79f);
    }else if(area==WORK&&type==TABLE&&n.z>.68f){
        irr=tableLight(p,irr);
        ao=clamp(.12f+.58f*luma(irr),.06f,.96f);
    }else if(type==HULL||type==PEWTER||type==ARCH||type==OTHER_ALLOY){
        if(type==HULL)rough+=.084f+.023f*smooth(2.12f,2.95f,p.z);
        if(set.full){
            float grain=pattern(GRAIN,p.x+p.z*1.07f,p.y+p.z*.51f).x;
            rough+=grain*.088f;
            paint*=.96f+grain*.11f;
        }
        if(type==PEWTER&&area==BAY&&dot2(p.xy,p.xy)<13.94f){
            int side=absf(p.z-1.82f)<.003f&&n.z>.81f?0:absf(p.z-1.702f)<.004f&&n.z<-.91f?1:
                p.z<.74f&&n.z>.52f?2:-1;
            if(side>=0){
                vec2 q=p.xy/7.42f+.5f;
                q.y=(q.y+side)/3.f;
                vec3 contact=scaleTable(lookup(CONTACT,q),set.energy);
                float blend=side==0?1.f-smooth(.0001f,.003f,p.z-1.82f):1.f;
                irr=mix(irr,contact,blend);
                ao+=(clamp(.24f+1.18f*luma(irr),.12f,1.f)-ao)*blend;
            }
        }
    }else if(type==STONE&&area==ANGEL){
        // At the hillside door the surface rises almost vertically.
        // Align the strata with the wall and break them with finer gravel.
        float u=(p.y+p.x*.32f)*.081f,v=(p.z-p.x*.48f)*.081f;
        vec3 rock=pattern(ROCK,u,v);
        vec3 small=pattern(ROCK,(v+.71f)*3.44f,(-u-.17f)*3.44f);
        float variation=1.27f*rock.x+.95f*rock.y+.47f*small.x;
        if(set.full)variation+=.38f*pattern(GRAIN,p.y*1.49f,p.z*1.43f-p.x*.317f).x;
        paint*=V(.88f,1.11f,1.38f)*clamp(.937f+variation,.123f,1.91f);
    }else if(type==STONE||type==PAN||type==PAVEMENT||type==PLAIN||type==ROAD){
        vec3 salt=pattern(ROCK,p.x*.139f+p.z*.27f,p.y*.135f+p.z*.13f);
        paint*=clamp(1.f+salt.y*.89f+salt.x*.43f,.19f,1.64f);
        if(type==PAN||(type==PAVEMENT&&n.z>.91f)){
            vec3 fill=type==PAN?(set.evening?V(.025f,.041f,.066f):V(1.41f,1.08f,.702f)):
                (set.evening?V(.015f,.024f,.044f):V(.665f,.611f,.538f));
            irr=V(hi(irr.x,fill.x),hi(irr.y,fill.y),hi(irr.z,fill.z));
        }
    }else if(set.full&&type==NORMAL&&mat->power<.08f){
        float grain=pattern(GRAIN,p.x+p.z*1.2f,p.y+p.z*.86f).x;
        paint*=clamp(.973f+grain*.39f,.52f,1.36f);
        rough+=grain*.111f;
    }

    rough=clamp(rough,.094f,.96f);
    float ndv=sat(dot(n,towards)),edge=fifth(1.f-ndv);
    vec3 f0=mix(V(.039f,.039f,.039f),paint,metal);
    vec3 F=f0+V(hi(0.f,1.f-rough-f0.x),hi(0.f,1.f-rough-f0.y),hi(0.f,1.f-rough-f0.z))*edge;
    vec3 spec=V(0,0,0);
    if(rough<.82f&&type!=BLACK&&mat->power<.1f){
        if(slab&&mirror&&!view.mirror){
            spec=groundMirror(x,y,rough,wear,d)*ao;
            if(area!=WORK)spec*=V(1.32f,1.056f,.878f)*(1.f+.77f*smooth(.27f,.87f,1.f-ndv));
            if(area==BAY)spec+=groundLights(p,towards,n,rough)*ao;
        }else if(metal>.43f||(!view.mirror&&(set.full||slab||metal>.26f))){
            spec=reflection(p,2.f*ndv*n-towards,rough,type,ao);
        }
    }
    vec3 color=paint*irr*(1.f-metal*.84f)*(1.f-F*.44f)+spec*F*(1.f-rough*.42f);
    if(type==PEWTER&&area==BAY)color*=1.29f;
    if(type==EMITTER&&area==BAY)color*=1.65f;
    if(type==HULL&&p.z<1.4f)color*=.27f+.73f*smooth(.05f,1.36f,p.z);
    if(type==BLACK)color*=.32f;
    if(type==FLAG)color=mix(color,paint*.27f,.21f);
    if(mat->power>0.f)color+=mat->paint*mat->power*(view.mirror?2.864f:1.f);
    if(set.torch>.001f&&!view.mirror){
        float t=-dot(towards,set.aim);
        float bulb=smooth(.905f,.974f,t)*.321f+smooth(.962f,.998f,t)*.68f;
        color+=V(.918f,.969f,1.f)*set.torch*bulb*(10.41f/(.54f+dist*dist))*ndv*(paint*(1.f-metal*.42f)+F*sq(sq(fifth(ndv)))*.35f);
    }
    if(!view.mirror)color=haze(color,-towards,dist);
    return color;
}
