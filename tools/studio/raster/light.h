#pragma once
#include "core.h"

INLINE float srgb(float v){
    v=sat(v);
    if(v<.0031308f)return v*3294.6f;
    float a=root(v),b=root(a),c=root(b);
    return 255.f*(.662002687f*a+.684122060f*b-.323583601f*c-.022541147f*v);
}
INLINE vec3 film(vec3 c){
    c*=lens->exposure*(1.f/.6f);
    vec3 v=c.x*V(.59719f,.076f,.0284f)+c.y*V(.35458f,.90834f,.13383f)+c.z*V(.04823f,.01566f,.83777f);
    v=(v*(v+.0245786f)-.000090537f)/(v*(.983729f*v+.432951f)+.238081f);
    v=v.x*V(1.60475f,-.10208f,-.00327f)+v.y*V(-.53108f,1.10813f,-.07276f)+v.z*V(-.07367f,-.00605f,1.07602f);
    return V(srgb(v.x),srgb(v.y),srgb(v.z));
}

INLINE vec3 radiant(const u8 *v){
    return V(model.light[v[0]],model.light[v[1]],model.light[v[2]]);
}
INLINE vec3 level(int side,float u,float v,int mip){
    int n=256>>mip;
    int x=(mip?768:0)+(side%3)*n;
    int y=(mip?512-4*n:0)+(side/3)*n;
    float tx=clamp(n*u-.5f,0.f,n-1.001f);
    float ty=clamp(n*v-.5f,0.f,n-1.001f);
    int i=(int)tx,j=(int)ty;
    const u8 *a=model.probe+((y+j)*1152+x+i)*4;
    const u8 *b=a+1152*4;
    return mix(mix(radiant(a),radiant(a+4),tx-i),mix(radiant(b),radiant(b+4),tx-i),ty-j);
}
INLINE vec3 probe(vec3 d,float rough){
    if(!model.probe)return V(.17f,.2f,.24f);
    // The imported cube has mirrored X relative to a render target. Rotate
    // into the environment and sample the exact mip chain used by the GPU.
    float x=d.z*lens->s-d.x*lens->c,y=d.y,z=d.x*lens->s+d.z*lens->c;
    float a=absf(x),b=absf(y),c=absf(z),u,v,f;
    int face;
    if(a>=b&&a>=c){face=x<0.f;u=x<0.f?z:-z;v=-y;f=.5f/a;}
    else if(b>=c){face=2+(y<0.f);u=x;v=y<0.f?-z:z;f=.5f/b;}
    else{face=4+(z<0.f);u=z<0.f?-x:x;v=-y;f=.5f/c;}
    u=u*f+.5f;v=v*f+.5f;
    float q=5.f*rough*(2.f-rough);
    int l=(int)q;
    vec3 a0=level(face,u,v,l);
    return l>=5?a0:mix(a0,level(face,u,v,l+1),q-l);
}

INLINE vec3 direct(vec3 n,vec3 eye,float nv,vec3 diffuse,vec3 spec,float a2,vec3 pos){
    vec3 total=V(0,0,0);
    for(int i=0;i<(int)lens->lamps;i++){
        const Lamp *lamp=lens->lights+i;
        vec3 radiance=triple(lamp->color);
        vec3 to=triple(lamp->point);
        if(lamp->type==2.f){
            total+=mix(to,radiance,n.y*.5f+.5f)*diffuse;
            continue;
        }
        if(lamp->type==1.f){
            if(radiance.z<=0.f)continue;
            to-=pos;
            float d=hi(.01f,dot(to,to)),range=sq(lamp->range);
            if(d>=range)continue;
            radiance*=sq(1.f-sq(d/range))/d;
            to/=root(d);
        }
        float nl=dot(n,to);
        if(nl<=0.f)continue;
        vec3 halfVec=norm(to+eye);
        float nh=sat(dot(n,halfVec)),vh=sat(dot(eye,halfVec));
        float den=1.f+sq(nh)*(a2-1.f);
        float distribution=a2/(PI*sq(den));
        float vis=.5f/hi(.00001f,nl*root(a2+(1.f-a2)*sq(nv))+nv*root(a2+(1.f-a2)*sq(nl)));
        vec3 f=spec+(1.f-spec)*fifth(1.f-vh);
        total+=(diffuse+f*(distribution*vis))*radiance*nl;
    }
    return total;
}

// Split-sum environment BRDF (Lazarov approximation) for the prefiltered
// specular cube. Ambient, hemisphere and point lights remain independent.
INLINE vec3 ambient(vec3 n,vec3 eye,float nv,vec3 albedo,vec3 spec,float rough,float gain){
    vec3 reflected=mix(n*(2.f*nv)-eye,n,sq(sq(rough)));
    vec3 reflection=probe(reflected,rough);
    float a=1.f-rough;
    float t=lo(a*a,decay(nv*6.437f))*a+.04f-.0275f*rough;
    float b=1.04f*t+.45f*rough-.04f;
    vec3 brdf=positive(spec*(1.04f-.572f*rough-1.04f*t)+b);
    vec3 multi=(1.f-brdf)*(spec*.33f*rough);
    return gain*(reflection*brdf+probe(n,1.f)*(albedo*(1.f-brdf)+multi));
}
INLINE float noise(vec2 q){
    int i=(int)__builtin_floorf(q.x),j=(int)__builtin_floorf(q.y);
    float a=hash(i,j),b=hash(i,j+1);
    a+=(hash(i+1,j)-a)*(q.x-i);
    b+=(hash(i+1,j+1)-b)*(q.x-i);
    return a+(b-a)*(q.y-j)-.5f;
}

INLINE float occlusion(int code,vec3 p,int back,float spread){
    float r=radius(p.xz);
    if(code==SILL)return .22f+.51f*smooth(5.4f,7.67f,r);
    if(code==DECK){
        const vec2 rays[3]={XY(.913545f,-.406737f),XY(-.809017f,-.587785f),XY(-.104528f,.994522f)};
        float d=radius(XY(hi(0.f,absf(p.x)-.211f),hi(0.f,absf(p.z)-.211f)));
        for(int i=0;i<3;i++){
            d=lo(d,radius(p.xz-.987f*rays[i])-.139f);
            d=lo(d,radius(p.xz-1.91f*rays[i])-.232f);
        }
        return hi(.06f,.93f-(1.f-spread)*.63f*decay(8.f*hi(0.f,d))-.48f*smooth(2.6f,3.76f,r));
    }
    if(code==LINING)return (.43f+.66f*smooth(.2f,.92f,p.y))*(.55f+.45f*smooth(0.f,.62f,3.03f-r));
    if(code==ARCH)return .97f*hi(.31f,smooth(1.79f,2.37f,p.y))*(.48f+.52f*smooth(-.05f,1.4f,3.982f-r));
    if(code==SEAT)return .61f+.58f*smooth(.01f,.94f,absf(p.y-1.75f));
    if(code==UPPER)return back?.156f:.62f+.29f*smooth(.25f,1.8f,p.y);
    if(code==BELLY){
        if(back)return .089f;
        float f=.15f+.8f*smooth(.06f,2.3f,p.y);
        return view.kind==STUDY?f:.37f*f+.63f*.94f;
    }
    return 1.f;
}

static vec3 shade(const Sample *s,vec3 ray){
    const Part *p=parts+(s->part&255);
    int back=(s->part>>8)&1,code=(int)p->code;
    if(code==MARK)return V(255,103,28);
    vec3 pos=view.eye+ray/s->iw;
    vec3 eye=norm(-ray);
    vec3 n=norm(V(s->nx,s->ny,s->nz));
    if(back)n=-n;
    float nv=sat(dot(n,eye));
    vec3 local=pos;
    float spread=0.f;
    if(view.kind==STUDY){
        local.xz/=lens->param[2];
        local.y-=p->moved;
        spread=lens->param[0];
    }else{
        vec3 d=pos-triple(p->transform+12);
        const float *m=p->transform;
        // Flight rig rotates about two axes. The geometric centres of the
        // upper hull and belly follow the flight path, not the eye.
        local=V(dot(d,norm(triple(m))),dot(d,norm(triple(m+4))),dot(d,norm(triple(m+8))));
        local.y+=code==BELLY?.94f:code==UPPER?3.569f:0.f;
    }
    vec2 uv=local.xz+local.y*XY(.27f,.43f);
    float cloud=.024f*noise(uv*10.752f);
    if(view.refine)cloud+=.020f*noise(uv*3.328f)+.031f*noise(uv*263.68f)+.016f*noise(uv*XY(18.944f,207.36f));
    float rough=clamp(p->rough+cloud,.12f,1.f);
    vec3 color=triple(p->color)*(1.f+cloud*.64f);
    vec3 spec=.04f+(color-.04f)*p->metal;
    vec3 base=color*(1.f-p->metal);
    vec3 light=direct(n,eye,nv,base*(1.f/PI),spec,sq(sq(rough)),pos);
    light+=ambient(n,eye,nv,base,spec,rough,p->environment*lens->intensity);
    if(p->opacity<1.f)light+=V(1.f,.18f,.017f)*p->emission;
    float k=occlusion(code,local,back,spread);
    light*=k;
    if(code>0&&code<UPPER)light=1.2f*light+.029f*k*V(.65f,1.f,1.17f);
    if(code==UPPER&&back)light+=V(.022f,.029f,.036f);
    if(code==BELLY&&back)light+=V(.019f,.023f,.026f);
    if(p->clipped>0.f){
        float edge=absf(plane(p,pos));
        if(edge<.28f){
            float delta=absf(dot(n,view.right))+absf(dot(n,view.up));
            float texel=delta/hi(.001f,s->iw*absf(dot(n,ray)));
            float aa=clamp(texel,.006f,.244f);
            light=mix(light,V(.89f,.55f,.31f),.87f*(1.f-smooth(.014f,.03f+aa,edge)));
        }
    }
    return film(light);
}
