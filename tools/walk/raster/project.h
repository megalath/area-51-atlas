#pragma once
#include "core.h"

/* Z points up in the set. The clipper carries weights for the original
 * corners, including along edges that cross the eye plane. Fragments only
 * need two weights after perspective correction and one depth value. */
#define NEAR .033f
typedef struct {float x,y,z,a,b;} Corner;

INLINE Projection project(vec3 d){
    float z=dot(d,view.forward);
    float x=dot(d,view.right),y=dot(d,view.up);
    if(z<NEAR)return (Projection){x,y,z,16};
    float iw=1.f/z;
    x=view.cx+x*view.focal*iw;
    y=view.cy-y*view.focal*iw;
    u32 mask=(x<0.f)|((x>view.width-1.f)<<1)|((y<0.f)<<2)|((y>view.height-1.f)<<3);
    return (Projection){x,y,iw,mask};
}

INLINE vec2 symbolAt(vec3 q,vec3 direction,float mask){
    float k=dot2(direction.xy,set.entry);
    vec3 hit=q+direction*((set.xSymbol-mask)/hi(.00001f,k));
    return (XY(dot2(hit.xy,set.side),hit.z)-set.symbols)*set.size+.5f;
}
static int seeThrough(int type,int x,int y,float depth){
    vec3 d=view.forward+(view.right*(x-view.cx)+view.up*(view.cy-y))/view.focal;
    vec3 p=view.eye+d/depth;
    float mask=dot2(p.xy,set.entry);
    if(type==ARCH&&absf(dot2(p.xy,set.side))<1.39f*set.screen){
        // Match the clear interval of the WebGL shader before blue appears.
        if(set.screen<.998f)return 1;
        if(set.ink>-1.f)return dot2(p.xy,set.side)<0.f;
        vec2 q=symbolAt(p,-d,mask);
        return q.x<0.f||q.y<0.f||q.x>1.f||q.y>1.f;
    }
    if(type==HULL&&mask<0.f&&set.inside>.01f){
        float k=-dot2(d.xy,set.entry);
        float a=(-3.45f-mask)/hi(.00001f,k);
        vec3 q=p-d*a;
        return k>0.f&&a>0.f&&absf(dot2(q.xy,set.side))<1.48f*set.screen&&q.z>1.81f&&q.z<3.38f;
    }
    return 0;
}

INLINE void raster(const Triangle *tri,Corner a,Corner b,Corner c){
    // Fast rejection for subpixel triangles with no covered pixel centres.
    if(a.y>b.y){Corner t=b;b=a;a=t;}
    if(b.y>c.y){Corner t=c;c=b;b=t;}
    if(a.y>b.y){Corner t=b;b=a;a=t;}
    int top=(int)hi(0.f,__builtin_ceilf(a.y));
    int bottom=(int)lo(view.height,__builtin_ceilf(c.y));
    if(top>=bottom)return;
    float left=lo(a.x,lo(b.x,c.x)),right=hi(a.x,hi(b.x,c.x));
    if(right<0.f||left>view.width-1.f||__builtin_ceilf(left)>right)return;

    float bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y;
    float det=bx*cy-cx*by;
    if(absf(det)<.00001f)return;
    float inv=1.f/det;
    vec3 v0=V(a.z,a.a,a.b),v1=V(b.z,b.a,b.b)-v0,v2=V(c.z,c.a,c.b)-v0;
    vec3 dx=(v1*cy-v2*by)*inv;
    vec3 dy=(v2*bx-v1*cx)*inv;
    float ac=cx/cy,ab=by>0.f?bx/by:0.f,bc=c.y>b.y?(c.x-b.x)/(c.y-b.y):0.f;
    int width=view.width;
    int part=set.screen>0.f?set.mats[tri->a->light[3]].type:0;
    int cut=part==ARCH||part==HULL;
    for(int y=top;y<bottom;y++){
        float xa=a.x+ac*(y-a.y);
        float xb=y<b.y?a.x+ab*(y-a.y):b.x+bc*(y-b.y);
        int begin=(int)hi(0.f,__builtin_ceilf(lo(xa,xb)));
        int end=(int)lo(width,__builtin_ceilf(hi(xa,xb)));
        if(begin>=end)continue;
        Sample *p=view.samples+y*width+begin;
        vec3 varying=v0+dx*(begin-a.x)+dy*(y-a.y);
        for(int x=begin;x<end;x++,p++){
            if(varying.x>p->iw&&(!cut||!seeThrough(part,x,y,varying.x))){
                p->iw=varying.x;
                p->a=varying.y;
                p->b=varying.z;
                p->tri=tri;
            }
            varying+=dx;
        }
    }
}

INLINE Corner onPlane(Projection a,Projection b,float wa,float wb,float va,float vb){
    float za=a.mask&16?a.iw:1.f/a.iw,zb=b.mask&16?b.iw:1.f/b.iw;
    float t=(NEAR-za)/(zb-za);
    float ax=(a.mask&16)?a.x*view.focal:(a.x-view.cx)*za;
    float ay=(a.mask&16)?-a.y*view.focal:(a.y-view.cy)*za;
    float bx=(b.mask&16)?b.x*view.focal:(b.x-view.cx)*zb;
    float by=(b.mask&16)?-b.y*view.focal:(b.y-view.cy)*zb;
    return (Corner){view.cx+(ax+(bx-ax)*t)/NEAR,view.cy+(ay+(by-ay)*t)/NEAR,
                    1.f/NEAR,(wa+(va-wa)*t)/NEAR,(wb+(vb-wb)*t)/NEAR};
}
static void clip(const Triangle *tri){
    Corner poly[4];
    int m=0;
    Projection t[3]={tri->a->screen,tri->b->screen,tri->c->screen};
    for(int i=0;i<3;i++){
        int j=i==2?0:i+1;
        Projection a=t[i],b=t[j];
        if(!(a.mask&16))poly[m++]=(Corner){a.x,a.y,a.iw,i==0?a.iw:0,i==1?a.iw:0};
        if((a.mask^b.mask)&16)poly[m++]=onPlane(a,b,i==0,i==1,j==0,j==1);
    }
    if(m>=3)raster(tri,poly[0],poly[1],poly[2]);
    if(m==4)raster(tri,poly[0],poly[2],poly[3]);
}

static void submit(Block *b){
    if(!(set.groups&(1u<<b->key)))return;
    // Test bounding spheres against a symmetric camera frustum before
    // touching individual vertices. Retain blocks straddling any plane.
    vec3 mid=b->center-view.eye;
    float far=dot(mid,view.forward);
    float radius=b->radius;
    if(far+radius<NEAR||absf(dot(mid,view.right))>far*view.clipX+radius*root(1.f+sq(view.clipX))||
        absf(dot(mid,view.up))>far*view.clipY+radius*root(1.f+sq(view.clipY)))return;

    u32 fullMask=31;
    int folding=b->key==GRID&&set.open>0.f;
    for(int i=0;i<b->count;i++){
        Vertex *v=b->v+i;
        vec3 position=triple(v->point);
        if(folding&&set.mats[v->light[3]].type==HONEY){
            float u=dot2(position.xy-set.hatch,set.grid);
            position.xy-=set.grid*((u+set.gridRadius)*.891f*set.open);
        }
        v->screen=project(position-view.eye);
        fullMask&=v->screen.mask;
    }
    if(fullMask)return;

    for(int i=0;i<b->faces;i++){
        const Triangle *t=b->tri+i;
        const Projection a=t->a->screen,bp=t->b->screen,c=t->c->screen;
        if(a.mask&bp.mask&c.mask)continue;
        if(view.mirror&&t->a->point[2]<.017f&&t->b->point[2]<.017f&&t->c->point[2]<.017f)continue;
        if((a.mask|bp.mask|c.mask)&16){clip(t);continue;}
        raster(t,(Corner){a.x,a.y,a.iw,a.iw,0.f},(Corner){bp.x,bp.y,bp.iw,0.f,bp.iw},(Corner){c.x,c.y,c.iw,0.f,0.f});
    }
}

static void visibility(int start,int count){
    for(int i=0;i<view.width*view.height;i++)view.samples[i].iw=0.f;
    for(int i=start;i<start+count;i++)submit(blocks+i);
}
