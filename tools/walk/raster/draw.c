#include "surface.h"
#include "finish.h"

/* Approximate log2 by a quadratic in the normalized mantissa. The display
 * transform itself comes from the same 32-cube AgX table as WebGL. */
INLINE float filmCoord(float v){
    union {float f;u32 bits;} t={.f=hi(v,0.f)+.0009765625f};
    float m=(t.bits&8388607u)*(1.f/8388608.f);
    float value=(float)(t.bits>>23)-117.f+m*(1.34661f-m*.34661f);
    return clamp(value*(31.f/16.f),0.f,30.999f);
}
INLINE void sortPair(float *x,float *y,int *a,int *b){
    if(*x<*y){float z=*x;*x=*y;*y=z;int k=*a;*a=*b;*b=k;}
}
INLINE vec3 develop(vec3 value){
    // Tetrahedral interpolation keeps gradients smooth using four samples.
    float r=filmCoord(value.x),g=filmCoord(value.y),b=filmCoord(value.z);
    const u8 *p=set.film+((int)r*3+(int)g*96+(int)b*3072);
    r-=(int)r;g-=(int)g;b-=(int)b;
    int x=3,y=96,z=3072;
    sortPair(&r,&g,&x,&y);
    sortPair(&g,&b,&y,&z);
    sortPair(&r,&g,&x,&y);
    return bytes(p)*(1.f-r)+bytes(p+x)*(r-g)+bytes(p+x+y)*(g-b)+bytes(p+3171)*b;
}

/* During movement the same display transform is interpolated with
 * fixed point. One 64-bit multiply blends all three independent channels.
 * 16 bits per component cover the sum of eight-bit values at weights
 * adding to 256. Precompute the display look at the vertices of the LUT. */
typedef unsigned long long Packed;
static Packed look[2][32*32*32];
static int coord[4096];

INLINE vec3 finish(vec3 result,float room){
    float l=luma(result);
    result+=(result-l)*.123f;
    result+=V(-.027f+.013f*room,.004f+.001f*room,.014f+.002f*room)*(l*(255.f-l)*.01545f);
    return result+V(.014f,.023f,.031f)*hi(255.f-l*1.83f,0.f);
}
INLINE u32 grade(vec3 value,float vignette){
    vec3 result=finish(develop(value*set.balance*vignette),set.room);
    return rgba(mix(result,V(9,15,16),set.fade)+.5f);
}
static void initFilm(void){
    for(int i=0;i<4096;i++){
        float m=(i&255)/256.f;
        coord[i]=(int)lo(31*256-1,((i>>8)+m*(1.34661f-m*.34661f))*496.f+.5f);
    }
    for(int i=0;i<32768;i++)for(int j=0;j<2;j++){
        Packed v=rgba(finish(bytes(set.film+3*i),(float)j)+.5f);
        look[j][i]=(v&255)|((v&0xff00)<<8)|((v&0xff0000)<<16);
    }
}
INLINE int levelOf(float x){
    union {float f;u32 bits;} t={.f=clamp(x,0,63.999f)+.0009765625f};
    int h=(t.bits>>15)-(117<<8);
    return coord[h<4096?h:4095];
}
INLINE u32 fastGrade(vec3 color,float vignette){
    vec3 v=color*(set.balance*vignette);
    int r=levelOf(v.x),g=levelOf(v.y),b=levelOf(v.z);
    const Packed *p=look[set.room>.5f]+(r>>8)+((g>>8)<<5)+((b>>8)<<10);
    r&=255;g&=255;b&=255;
    int above=r>=g?r:g,first=r>=g?1:32;
    int below=r>=g?g:r,last=r>=g?32:1;
    int high=above>b?above:b,low=below<b?below:b;
    int mid=r+g+b-high-low;
    int i=above>b?first:1024,j=1057-(below<b?last:1024);
    Packed c=p[0]*(256-high)+p[i]*(high-mid)+p[j]*(mid-low)+p[1057]*low+0x8000800080ull;
    return 0xff000000u|((c>>8)&255)|((c>>16)&65280)|((c>>24)&16711680);
}

static void blur(vec3 *a,vec3 *tmp,int w,int h,int d){
    for(int y=0;y<h;y++){
        int start=y*w;
        for(int x=0;x<w;x++){
            int l=x<d?0:x-d,r=x+d>=w?w-1:x+d;
            tmp[start+x]=(a[start+l]+a[start+r])*.25f+a[start+x]*.5f;
        }
    }
    for(int y=0;y<h;y++){
        int up=(y<d?0:y-d)*w,down=(y+d>=h?h-1:y+d)*w;
        for(int x=0;x<w;x++){
            int k=y*w+x;
            a[k]=(tmp[up+x]+tmp[down+x])*.25f+tmp[k]*.5f;
        }
    }
}

INLINE void camera(int w,int h,float tangent,int mirror,const float *pose,Sample *samples){
    view.eye=triple(pose);
    view.forward=triple(pose+3);
    view.right=triple(pose+6);
    view.up=triple(pose+9);
    if(mirror){
        view.eye.z=-view.eye.z;
        view.forward.z=-view.forward.z;
        view.up.z=-view.up.z;
    }
    view.width=w;view.height=h;view.mirror=mirror;
    view.focal=.5f*h/tangent;
    view.cx=(w-1)*.5f;view.cy=(h-1)*.5f;
    view.clipX=tangent*w/h;
    view.clipY=tangent;
    view.samples=samples;
}

INLINE vec3 ray(int x,int y){
    return view.forward+(view.right*(x-view.cx)+view.up*(view.cy-y))/view.focal;
}
#include "translucency.h"
INLINE float falloff(int x,int y){
    return 1.f-.38f*(sq((x-view.cx)/view.width)+sq((y-view.cy)/view.height));
}

static void illuminate(int w,int h,int first,int end,vec3 *hdr){
    int bw=(w+7)>>3,bh=(h+7)>>3;
    vec3 *bloom=hdr+w*h;
    for(int y=first,i=first*w;y<end;y++)for(int x=0;x<w;x++,i++){
        vec3 c=shade(view.samples+i,ray(x,y),x,y);
        hdr[i]=c;
        float brightness=luma(c)*set.exposure;
        if(brightness>.92f){
            bloom[(y>>3)*bw+(x>>3)]+=c*(.0038f*lo(1.f,5.f/brightness)*(1.f-.92f/brightness));
        }
    }
}

static void transfer(int w,int h,int first,int end,u32 *output,vec3 *hdr){
    int bw=(w+7)>>3,bh=(h+7)>>3;
    vec3 *bloom=hdr+w*h;
    for(int y=first,i=first*w;y<end;y++)for(int x=0;x<w;x++,i++){
        float xx=hi(0.f,(x-3.5f)/8.f),yy=hi(0.f,(y-3.5f)/8.f);
        int l=(int)xx,t=(int)yy;
        int r=l+1==bw?l:l+1,b=t+1==bh?t:t+1;
        vec3 glow=mix(mix(bloom[t*bw+l],bloom[t*bw+r],xx-l),mix(bloom[b*bw+l],bloom[b*bw+r],xx-l),yy-t);
        vec3 c=hdr[i];
        if(y>0&&y+1<h&&x>0&&x+1<w){
            vec3 surrounding=(hdr[i-1]+hdr[i+1]+hdr[i-w]+hdr[i+w])*.25f;
            float contrast=absf(luma(c)-luma(surrounding));
            if(contrast>.64f&&luma(c)>luma(surrounding)*6.f)c=mix(c,surrounding,.23f);
            else if(contrast<.2f)c+=(c-surrounding)*.048f;
        }
        output[i]=grade(c+glow,falloff(x,y));
    }
}

/* A static frame runs in small batches so turning or jumping doesn't have
 * to wait for it to finish. The browser only receives completed images. */
static struct {
    u32 *output;
    Sample *samples;
    vec3 *hdr;
    const float *pose;
    int start,count,width,height,part,cursor;
} frame;
enum { PROJECT, SHADE, COMPOSITE, ANTIALIAS, FINISHED };

static void beginPass(int invert){
    int w=frame.width,h=frame.height;
    if(invert){w=mw;h=mh;}
    camera(w,h,frame.pose[12],invert,frame.pose,frame.samples);
    frame.part=PROJECT;
    frame.cursor=frame.start;
    for(int i=0;i<w*h;i++)view.samples[i].iw=0.f;
}

API(step) int step(void){
    int w=view.width,h=view.height;
    if(frame.part==PROJECT){
        int budget=40000;
        while(frame.cursor<frame.start+frame.count){
            Block *block=&blocks[frame.cursor++];
            submit(block);
            budget-=block->faces;
            if(budget<=0)return 1;
        }
        frame.part=SHADE;
        frame.cursor=0;
        return 1;
    }
    int rows=(18000+w-1)/w;
    int first=frame.cursor,end=first+rows<h?first+rows:h;
    frame.cursor=end;
    if(frame.part==SHADE&&view.mirror){
        for(int y=first,i=first*w;y<end;y++)for(int x=0;x<w;x++,i++){
            vec3 c=shade(frame.samples+i,ray(x,y),x,y);
            mirror[i]=reflectionLimit(c,13.f);
        }
        if(end==h){
            blur(mirror,frame.hdr,mw,mh,1);
            blur(mirror,frame.hdr,mw,mh,2);
            beginPass(0);
        }
        return 1;
    }
    if(frame.part==SHADE){
        int bw=(w+7)>>3,bh=(h+7)>>3;
        vec3 *bloom=frame.hdr+w*h;
        if(!first)for(int i=0;i<bw*bh;i++)bloom[i]=V(0,0,0);
        illuminate(w,h,first,end,frame.hdr);
        if(end==h){
            blur(bloom,bloom+bw*bh,bw,bh,1);
            blur(bloom,bloom+bw*bh,bw,bh,2);
            blur(bloom,bloom+bw*bh,bw,bh,1);
            frame.cursor=0;
            if(cloudy())coverage((u8*)frame.output,w,h);
            frame.part=COMPOSITE;
        }
        return 1;
    }
    if(frame.part==COMPOSITE){
        // Visibility is no longer needed. Reuse its storage instead of
        // allocating a second framebuffer on small devices.
        transfer(w,h,first,end,(u32*)frame.samples,frame.hdr);
        if(end==h){
            u32 *pixels=(u32*)frame.samples;
            if(cloudy())scatter(pixels,pixels+w*h,(const u8*)frame.output,w,h);
            frame.part=ANTIALIAS;frame.cursor=0;
        }
        return 1;
    }
    if(frame.part==ANTIALIAS){
        antialias(w,h,first,end,(u32*)frame.samples,frame.output);
        if(end==h)frame.part=FINISHED;
    }
    return frame.part!=FINISHED;
}

INLINE u32 average(u32 a,u32 b){
    return (a&b)+(((a^b)&0xfefefefeu)>>1);
}
INLINE int plane(const Sample *p,const Sample *q,const Sample *r){
    if(p->iw==0.f)return q->iw==0.f&&r->iw==0.f;
    if(q->iw*r->iw<=0.f)return 0;
    if(p->tri==q->tri&&p->tri==r->tri)return 1;
    if(absf(p->iw*2.f-q->iw-r->iw)>.004f*p->iw)return 0;
    u8 mat=p->tri->a->light[3];
    return q->tri->a->light[3]==mat&&r->tri->a->light[3]==mat;
}
INLINE u32 sampleAt(int x,int y,int i){
    vec3 value=shade(frame.samples+i,ray(x,y),x,y);
    float factor=falloff(x,y);
    return set.fade>0.f?grade(value,factor):fastGrade(value,factor);
}

/* Resolve similar fragments at a lower shading rate. Geometry coverage
 * and the Z buffer stay at full resolution, including thin cables. */
static void motion(int w,int h){
    u32 *out=frame.output;
    for(int y=0;y<h;y+=2){
        int i=y*w;
        for(int x=0;x<w;x+=2)out[i+x]=sampleAt(x,y,i+x);
        if(!(w&1))out[i+w-1]=sampleAt(w-1,y,i+w-1);
        for(int x=1;x+1<w;x+=2){
            const Sample *p=frame.samples+i+x;
            out[i+x]=plane(p,p-1,p+1)?average(out[i+x-1],out[i+x+1]):sampleAt(x,y,i+x);
        }
    }
    if(!(h&1))for(int x=0;x<w;x++)out[(h-1)*w+x]=sampleAt(x,h-1,(h-1)*w+x);
    for(int y=1;y+1<h;y+=2){
        for(int x=0,i=y*w;x<w;x++,i++){
            const Sample *p=frame.samples+i;
            out[i]=plane(p,p-w,p+w)?average(out[i-w],out[i+w]):sampleAt(x,y,i);
        }
    }
}

/* Draw beyond the window edges, then reuse the planar image over small
 * camera motions. At rest, draw an uncached pass from the exact position. */
static void movingMirror(int start,int count,int w,int h,const float *pose){
    float scale=lo(.25f,root((float)MIRROR_PIXELS/(w*h)));
    mw=(int)hi(3.f,w*scale);mh=(int)hi(3.f,h*scale);
    if(mw*mh>MIRROR_PIXELS)return;
    mirror=moving.image;
    const Camera *a=&moving.basis;
    vec3 displacement=triple(pose)-a->eye;
    if(moving.tangent==pose[12]&&a->width==mw&&a->height==mh&&
       dot(triple(pose+3),a->forward)>.991f&&dot(displacement,displacement)<.105f)return;
    moving.tangent=pose[12];
    float tangent=pose[12]*1.41f;
    camera(mw,mh,tangent,0,pose,frame.samples);
    moving.basis=view;
    camera(mw,mh,tangent,1,pose,frame.samples);
    visibility(start,count);
    for(int y=0,i=0;y<mh;y++)for(int x=0;x<mw;x++,i++){
        vec3 c=shade(frame.samples+i,ray(x,y),x,y);
        mirror[i]=reflectionLimit(c,5.4f);
    }
    vec3 *tmp=(vec3*)frame.samples;
    blur(mirror,tmp,mw,mh,1);
    blur(mirror,tmp,mw,mh,2);
}

/* scratch points to the first unused aligned byte. The host grows memory
 * before the call. One pixel costs 20 bytes moving and 40 bytes at rest.
 * A zero return means invalid dimensions. A negative return needs steps. */
API(draw) int draw(u8 *scratch,int w,int h,int start,int count,int full,u32 groups,const float *pose){
    if(start<0||count<1||start+count>blockCount||w<16||h<16)return 0;
    set.full=full;
    set.groups=groups;
    set.aim=triple(pose+3);
    set.inside=pose[13];set.torch=pose[14];set.screen=pose[15];set.open=pose[16];set.fade=pose[17];
    set.exposure=pose[18];
    set.room=pose[19];
    set.ink=pose[21];
    set.balance=mix(V(.916f,1.f,1.061f),V(.991f,1.017f,1.015f),set.room)*set.exposure;
    frame.output=(u32*)scratch;
    frame.samples=(Sample*)(frame.output+((w*h+3)&~3));
    frame.hdr=(vec3*)(frame.samples+w*h);
    frame.pose=pose;frame.width=w;frame.height=h;
    frame.start=start;frame.count=count;
    mirror=0;
    if(full){
        if(pose[20]>.5f){
            mw=(w+3)>>2;mh=(h+3)>>2;
            mirror=frame.hdr;
            frame.hdr+=mw*mh;
        }
        beginPass(mirror!=0);
        return -1;
    }
    if(pose[20]>.5f)movingMirror(start,count,w,h,pose);
    camera(w,h,pose[12],0,pose,frame.samples);
    visibility(start,count);
    motion(w,h);
    if(cloudy()){
        u8 *mask=(u8*)frame.samples;
        coverage(mask,w,h);
        scatter(frame.output,(u32*)frame.samples+w*h,mask,w,h);
    }
    return w*h;
}
