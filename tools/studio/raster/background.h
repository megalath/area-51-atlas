#pragma once
#include "light.h"

INLINE float rule(float x,float aa,float width){return 1.f-smooth(0.f,aa+width,absf(x));}
static u32 floorStudy(vec3 d){
    float h=view.eye.y+.053f+lens->param[0]*2.66f;
    if(h<=0.f||d.y>=-.0001f)return 0;
    float t=-h/d.y;
    vec2 p=view.eye.xz+d.xz*t;
    float rr=dot2(p,p);
    if(rr>854.f)return 0;
    float r=root(rr);
    float pixel=t*view.scale;
    float aa=hi(.002f,lo(.57f,pixel*hi(1.f,absf(dot2(p,d.xz))/(hi(.01f,r)*-d.y))));
    float grad=decay(.0072f*rr);
    float contact=decay(.043f*rr)+.36f*decay(.119f*rr);
    float lines=.1f*rule(r-12.7f,aa,.019f)+.075f*rule(r-17.13f,aa,.024f);
    if(r>7.88f&&r<10.1f){
        float a=arc(p.y,p.x)*(60.f/PI);
        float spokes=absf(fract(a+.5f)-.5f);
        float major=absf(fract(a*.1f+.5f)-.5f);
        float tick=(1.f-smooth(.003f,.052f,spokes))*rule(r-8.97f,aa,.19f);
        tick+=.57f*(1.f-smooth(0.f,.012f,major))*rule(r-9.06f,aa,.41f);
        lines+=.24f*rule(r-8.8f,aa,.015f)+.093f*rule(r-9.23f,aa,.013f)+.28f*tick;
    }
    lines+=.025f*grad*rule(fract(r+.5f)-.5f,aa,.017f);
    float alpha=lo(.95f,grad*.32f+lo(.83f,contact)+lines)*sat(h/2.25f);
    vec3 light=V(.3763f,.5395f,.6172f);
    vec3 c=mix(light*.09f,V(.0006f,.001f,.002f),sat(contact*1.6f));
    return rgbaAlpha(film(c+light*lines*.59f),alpha);
}

INLINE float halo(float rr){
    if(rr>=1.f)return 0.f;
    return (.6f*decay(4.61f*rr)+.076f*decay(1.9f*rr))*(1.f-smooth(.6f,1.f,root(rr)));
}
static u32 hover(vec3 d,const Sample *s){
    const float *a=lens->param;
    float y=a[1],fade=a[3];
    float z=(a[2]+3.66f-view.eye.z)/d.z;
    float glow=0.f;
    if(fade>0.f&&z>0.f&&s->iw*z<1.f){
        vec2 q=(view.eye.xy+d.xy*z-XY(a[0],y+.204f))/XY(7.46f,2.21f);
        glow=halo(dot2(q,q))*fade*1.22f;
    }
    vec3 blue=V(30.6f,142.8f,253.7f);
    if(s->iw>0.f)return rgba(shade(s,d)+blue*glow);
    float alpha=0.f;
    if(d.y<-.0001f){
        vec2 p=view.eye.xz+d.xz*((.035f-view.eye.y)/d.y)-XY(a[0],a[2]);
        vec2 shadow=(p-y*XY(.14f*a[4]-.25f*a[5],-.14f*a[5]-.25f*a[4]))/XY(11.7f+y*.24f,12.2f+y*.22f);
        float rr=dot2(shadow,shadow);
        if(rr<2.f){
            float blur=.072f+.051f*y;
            float field=1.f-smooth(.672f-blur,.672f+blur,root(rr));
            float umbra=.61f*field+.28f*decay(6.8f*rr);
            alpha=clamp(umbra*(.903f-.068f*y)+.34f*decay(20.f*rr+y),0.f,.94f);
        }
        glow+=halo(dot2(p,p)/sq(9.71f))*fade*.92f;
    }
    float out=sat(alpha+glow);
    if(out<.001f)return 0;
    return rgbaAlpha((V(4.6f,6.4f,7.9f)*alpha+blue*glow)/out,out);
}

static vec3 twilight(vec3 d){
    float advance=lens->param[1];
    float grade=hi(0.f,-d.y+.00742f*d.z);
    vec3 q=d+V(0.f,-.00742f,-1.f)*(advance*grade/1.65f);
    float u=fract(.5f+arc(q.x,-q.z)*(.5f/PI));
    float v=(.5f-arc(q.y,radius(q.xz))*(1.f/PI))*(4.f/3.f);
    float tx=u*model.width-.5f;
    if(tx<0.f)tx+=model.width;
    float ty=clamp(v*model.height-.5f,0.f,model.height-1.001f);
    int i=(int)tx,j=(int)ty;
    const u8 *a=model.sky+(model.width*j+i)*4;
    const u8 *b=a+model.width*4;
    int dx=i+1==model.width?4-4*model.width:4;
    vec3 color=mix(mix(bytes(a),bytes(a+dx),tx-i),mix(bytes(b),bytes(b+dx),tx-i),ty-j);
    if(grade>.0001f){
        vec2 ground=XY(d.x,-d.z)*(1.65f/grade)-XY(0.f,14.5f-advance);
        color*=1.f-.245f*decay(dot2(ground,ground)*.014f);
    }else if(d.y>.18f){
        vec3 dir=norm(d);
        vec2 g=67.f*dir.xz/(1.f+hi(0.f,dir.y));
        int i=(int)__builtin_floorf(g.x),j=(int)__builtin_floorf(g.y);
        float strength=smooth(.988f,1.f,hash(i,j))*smooth(.19f,.72f,dir.y);
        if(strength>0.f){
            float t=hash(i-17,j+3);
            vec2 delta=g-XY(i,j)-(.2f+.6f*XY(t,hash(i-31,j+6)));
            float point=decay(dot2(delta,delta)/sq(clamp(view.scale*23.f,.033f,.16f)));
            color+=mix(V(86,92,97),V(97,89,73),t)*(point*strength);
        }
    }
    return color;
}
