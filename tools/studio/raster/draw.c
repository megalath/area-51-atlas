/* Small deferred renderer for machines without a GPU. Triangles, camera,
 * light positions and the prefiltered studio sky are shared with Three. */
#include "project.h"
#include "background.h"

// During a gesture, share shading between adjacent pixels on the same
// smooth surface. Keep full resolution at discontinuities and section edges.
INLINE int continuous(const Sample *a,const Sample *b){
    if(a->part!=b->part||absf(a->iw-b->iw)>.019f*a->iw)return 0;
    vec3 n=V(a->nx,a->ny,a->nz),m=V(b->nx,b->ny,b->nz);
    vec3 delta=m-n;
    return dot(delta,delta)<.002f*dot(n,n);
}
INLINE u32 average(u32 a,u32 b){
    return (a&b)+(((a^b)&0xfefefefeu)>>1);
}
API(lines) void lines(int first,int last){
    for(int y=first;y<last;y++)for(int x=0;x<view.width;x++){
        int i=y*view.width+x;
        const Sample *s=view.samples+i;
        vec3 d=ray(x,y);
        if(view.kind==STUDY){
            int blend=!view.refine&&(x&1)&&x+1<view.width&&s->iw>0.f&&
                continuous(s,s-1)&&continuous(s,s+1);
            if(blend&&lens->param[1]>0.f){
                const Part *p=parts+(s->part&255);
                blend=!p->clipped||plane(p,view.eye+d/s->iw)>.38f;
            }
            if(blend){
                u32 color=rgba(shade(s+1,d+view.right));
                view.pixels[i]=average(view.pixels[i-1],color);
                view.pixels[i+1]=color;
                x++;
            }else view.pixels[i]=s->iw>0.f?rgba(shade(s,d)):floorStudy(d);
        }else if(view.kind==FLIGHT){
            view.pixels[i]=hover(d,s);
        }else{
            float k=lens->param[0];
            if(s->iw>0.f&&k>=1.f)view.pixels[i]=rgba(shade(s,d));
            else{
                vec3 color=twilight(d);
                if(s->iw>0.f&&k>0.f)color=mix(color,shade(s,d),k);
                view.pixels[i]=rgba(color);
            }
        }
    }
}

// Blend only at coverage, color or depth discontinuities. Work with
// premultiplied alpha so the transparent edges never collect a dark halo.
INLINE float alpha(u32 c){return (float)(c>>24);}
INLINE vec3 rgb(u32 c){return V((float)(c&255),(float)((c>>8)&255),(float)((c>>16)&255));}
INLINE float contrast(u32 a,u32 b){
    return absf(alpha(a)-alpha(b))+.75f*absf(luma(rgb(a))-luma(rgb(b)));
}
INLINE u32 blend(u32 a,u32 b,u32 c,float x,float y){
    float k=alpha(a)*(1.f-x-y),s=alpha(b)*x,t=alpha(c)*y;
    float w=k+s+t;
    return w<.5f?0:rgbaAlpha((rgb(a)*k+rgb(b)*s+rgb(c)*t)/w,w/255.f);
}
API(smooth) void smoothImage(int first,int last){
    const u32 *pixels=view.pixels;
    int w=view.width;
    for(int y=first;y<last;y++)for(int x=0;x<w;x++){
        int i=y*w+x;
        u32 c=pixels[i];
        if(x&&x+1<w&&y&&y+1<view.height){
            u32 a=pixels[i-1],b=pixels[i+1],d=pixels[i-w],e=pixels[i+w];
            float l=contrast(c,a),r=contrast(c,b),t=contrast(c,d),f=contrast(c,e);
            float dx=hi(l,r),dy=hi(t,f);
            if(dx+dy>42.f){
                float k=smooth(12.f,110.f,lo(dx,dy));
                float power=.061f+.184f*k;
                c=blend(c,l>r?a:b,t>f?d:e,power*smooth(14.f,67.f,dx),power*smooth(14.f,67.f,dy));
            }
        }
        view.smooth[i]=c;
    }
}
