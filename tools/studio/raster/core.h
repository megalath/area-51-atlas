#pragma once
#include "../../raster/math.h"

enum { STUDY, FLIGHT, BELOW };
enum { SHAPE, SILL, DECK, LINING, ARCH, SEAT, UPPER, BELLY, MARK, CONE };

typedef struct {float source[3],normal[3];} Vertex;
typedef struct {
    float x,y,iw;
    u32 mask;
    vec3 normal;
} Projection;
typedef struct {float nx,ny,nz,iw;u32 part;} Sample;
typedef struct {
    float transform[16];
    float color[3],metal,rough,code,opacity,clipped;
    float plane[3],edge,start,count,first,length;
    float moved,emission,environment,bias;
} Part;
typedef struct {float type,point[3],color[3],range;} Lamp;
typedef struct {
    float camera[16];
    float focus,offsetX,offsetY,lamps;
    float s,c,intensity,exposure;
    float kind,param[7];
    Lamp lights[8];
} Lens;
typedef struct {
    int width,height,kind,refine;
    float cx,cy,focal,scale;
    vec3 eye,right,up,forward;
    Sample *samples;
    u32 *pixels,*smooth;
} View;
_Static_assert(sizeof(Sample)==20,"sample layout");
_Static_assert(sizeof(Projection)==32,"projection layout");
_Static_assert(sizeof(Part)==36*4,"part stride");
_Static_assert(sizeof(Lens)==96*4,"lens stride");

static struct {
    const Vertex *points;
    const u32 *indices;
    Projection *screen;
    const u8 *sky,*probe;
    int width,height,count;
    float light[256];
} model;
static const Lens *lens;
static const Part *parts;
static View view;

API(install) void install(const Vertex *points,const u32 *indices,Projection *screen,
                          const Lens *camera,int count,const u8 *sky,int w,int h,const u8 *probe){
    model.points=points;
    model.indices=indices;
    model.screen=screen;
    model.count=count;
    model.sky=sky;
    model.width=w;
    model.height=h;
    model.probe=probe;
    lens=camera;
    parts=(const Part *)(camera+1);
}
API(lighting) void lighting(int i,float v){if((unsigned)i<256)model.light[i]=v;}

INLINE vec3 ray(float x,float y){return view.forward+view.right*(x-view.cx)+view.up*(view.cy-y);}
INLINE float plane(const Part *p,vec3 at){return p->edge+dot(triple(p->plane),at);}
INLINE float decay(float positive){
    // (1 + x/128)^-128, no calls out to the host for exponentials.
    float k=1.f/(1.f+.0078125f*hi(0.f,positive));
    k=sq(sq(sq(k)));
    return sq(sq(sq(sq(k))));
}
INLINE vec3 positive(vec3 a){return V(hi(a.x,0.f),hi(a.y,0.f),hi(a.z,0.f));}
INLINE float arc(float y,float x){
    float a=absf(x),b=absf(y),q=lo(a,b)/hi(1.e-15f,hi(a,b));
    float r=q*q;
    float t=q*(.999866f+r*(-.3302995f+r*(.180141f+r*(-.085133f+.0208351f*r))));
    if(b>a)t=.5f*PI-t;
    if(x<0.f)t=PI-t;
    return y<0.f?-t:t;
}
INLINE u32 rgbaAlpha(vec3 color,float weight){
    return (rgba(color)&0xffffffu)|((u32)(sat(weight)*255.f+.5f)<<24);
}
INLINE float hash(int x,int y){
    u32 i=(u32)x*0x9e3779b9u+(u32)y*0xcb1ab31fu;
    i=(i^(i>>16))*0x7feb352du;
    i=(i^(i>>15))*0x846ca68bu;
    return (i>>8)*(1.f/16777216.f);
}
