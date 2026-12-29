#pragma once
#include "core.h"

/* Transforms arrive from Object3D.matrixWorld. The vertex normals are
 * multiplied by the inverse transpose, including the changing diameter.
 * None of the inspection rigs shear the local coordinate system. */
static void vertices(const Part *p){
    const float *m=p->transform;
    vec3 x=triple(m),y=triple(m+4),z=triple(m+8),origin=triple(m+12);
    vec3 nx=x/dot(x,x),ny=y/dot(y,y),nz=z/dot(z,z);
    vec3 right=view.right*(view.focal*view.focal),up=view.up*(view.focal*view.focal);
    vec3 base=origin-view.eye;
    vec3 eye=V(dot(base,right),-dot(base,up),dot(base,view.forward));
    vec3 ax=V(dot(x,right),-dot(x,up),dot(x,view.forward));
    vec3 ay=V(dot(y,right),-dot(y,up),dot(y,view.forward));
    vec3 az=V(dot(z,right),-dot(z,up),dot(z,view.forward));
    int cut=p->clipped>0.f&&p->edge<8.04f;
    vec3 clip=triple(p->plane);
    vec3 planeAxis=V(dot(x,clip),dot(y,clip),dot(z,clip));
    float planeOffset=plane(p,origin);
    int end=(int)p->start+(int)p->count;
    for(int i=(int)p->start;i<end;i++){
        const Vertex *v=model.points+i;
        vec3 at=eye+ax*v->source[0]+ay*v->source[1]+az*v->source[2];
        Projection *q=model.screen+i;
        if(at.z<.055f){q->mask=16;continue;}
        float iw=1.f/at.z;
        q->x=view.cx+at.x*iw;
        q->y=view.cy+at.y*iw;
        q->mask=(q->x<0.f)|((q->x>view.width-1.f)<<1)|((q->y<0.f)<<2)|((q->y>view.height-1.f)<<3);
        if(cut&&planeOffset+dot(planeAxis,triple(v->source))<0.f)q->mask|=32;
        q->iw=iw;
        vec3 n=nx*v->normal[0]+ny*v->normal[1]+nz*v->normal[2];
        q->normal=view.kind==STUDY&&lens->param[2]!=1.f?norm(n)*iw:n*iw;
    }
}

INLINE void raster(const Part *p,int id,const Projection *a,const Projection *b,const Projection *c){
    if(a->mask&b->mask&c->mask)return;
    u32 mask=a->mask|b->mask|c->mask;
    // The supported cameras stay outside the object. Only off-frame
    // survey markers can cross the eye plane during the pass underneath.
    if(mask&16)return;
    u32 back=0;
    if(a->y>b->y){const Projection *t=b;b=a;a=t;back^=1;}
    if(b->y>c->y){const Projection *t=c;c=b;b=t;back^=1;}
    if(a->y>b->y){const Projection *t=b;b=a;a=t;back^=1;}
    int top=(int)hi(0.f,__builtin_ceilf(a->y));
    int bottom=(int)lo(view.height,__builtin_ceilf(c->y));
    if(top>=bottom)return;
    float left=lo(a->x,lo(b->x,c->x)),right=hi(a->x,hi(b->x,c->x));
    if(__builtin_ceilf(left)>right)return;
    float bx=b->x-a->x,by=b->y-a->y,cx=c->x-a->x,cy=c->y-a->y;
    float det=bx*cy-cx*by;
    if(absf(det)<.000001f)return;
    back^=det>0.f;
    float inv=1.f/det;
    vec3 n0=a->normal,n1=b->normal-n0,n2=c->normal-n0;
    vec3 dx=(n1*cy-n2*by)*inv,dy=(n2*bx-n1*cx)*inv;
    float z1=b->iw-a->iw,z2=c->iw-a->iw;
    float zx=(z1*cy-z2*by)*inv,zy=(z2*bx-z1*cx)*inv;
    float bias=p->bias*(.000003f+.87f*hi(absf(zx),absf(zy)));
    float ac=cx/cy,ab=by>0.f?bx/by:0.f,bc=c->y>b->y?(c->x-b->x)/(c->y-b->y):0.f;
    u32 slot=(u32)id|(back<<8);
    int clip=mask&32;
    for(int y=top;y<bottom;y++){
        float xa=a->x+ac*(y-a->y);
        float xb=y<b->y?a->x+ab*(y-a->y):b->x+bc*(y-b->y);
        int begin=(int)hi(0.f,__builtin_ceilf(lo(xa,xb)));
        int end=(int)lo(view.width,__builtin_ceilf(hi(xa,xb)));
        if(begin>=end)continue;
        Sample *s=view.samples+y*view.width+begin;
        float iw=a->iw+zx*(begin-a->x)+zy*(y-a->y)+bias;
        vec3 n=n0+dx*(begin-a->x)+dy*(y-a->y);
        for(int x=begin;x<end;x++,s++,iw+=zx,n+=dx){
            if(iw<=s->iw)continue;
            if(clip&&plane(p,view.eye+ray(x,y)/iw)<0.f)continue;
            if(p->opacity<1.f&&hash(x,y)>p->opacity)continue;
            s->iw=iw;
            s->part=slot;
            s->nx=n.x;s->ny=n.y;s->nz=n.z;
        }
    }
}

API(prepare) u32 *prepare(int width,int height,Sample *buffer,int still){
    int n=width*height;
    view.width=width;
    view.height=height;
    view.kind=(int)lens->kind;
    view.refine=still;
    view.cx=.5f*((1.f-lens->offsetX)*width-1.f);
    view.cy=.5f*((1.f+lens->offsetY)*height-1.f);
    view.focal=lens->focus*height*.5f;
    view.scale=1.f/view.focal;
    view.eye=triple(lens->camera+12);
    view.right=triple(lens->camera)*view.scale;
    view.up=triple(lens->camera+4)*view.scale;
    view.forward=-triple(lens->camera+8);
    view.samples=buffer;
    view.pixels=(u32 *)(buffer+n);
    view.smooth=still?view.pixels+n:view.pixels;
    __builtin_memset(buffer,0,n*sizeof(Sample));
    for(int i=0;i<model.count;i++){
        const Part *p=parts+i;
        if(p->opacity<=0.f)continue;
        vertices(p);
        int end=(int)p->first+(int)p->length;
        for(int k=(int)p->first;k<end;k+=3){
            const u32 *ix=model.indices+k;
            raster(p,i,model.screen+ix[0],model.screen+ix[1],model.screen+ix[2]);
        }
    }
    return view.smooth;
}
