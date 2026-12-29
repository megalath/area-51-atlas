/* Software panorama projection. Each scanline is a ray fan with uniform
 * steps in world space. Pick the dominant axis once per pixel and sample
 * in that face's native resolution. Inputs are opaque sRGB. */
typedef unsigned int U;
#define API(name) __attribute__((export_name(#name)))
#define INLINE static inline __attribute__((always_inline))
typedef struct {const U *src; int n,stride;} Texture;
typedef struct {Texture base,high,half;U missing;float left,top,magnify;} Face;
static Face cube[6];
static const int adjacent[6][4]={
    {3,4,1,5},{0,4,2,5},{1,4,3,5},{2,4,0,5},{3,2,1,0},{3,0,1,2}
};
static float step;

API(start) void start(const U *atlas,int front,int side,int guard){
    int pitch=side+2*guard,stride=5*pitch;
    for(int i=0;i<6;i++){
        int n=i?side:front;
        int x=guard+(i?(3+(i-1)/3)*pitch:0);
        int y=guard+(i?((i-1)%3)*pitch:0);
        cube[i]=(Face){.base={atlas+y*stride+x,n,stride}};
    }
}
INLINE U pair(U a,U b){return (a&b)+(((a^b)&0xfefefefeu)>>1);}
API(tile) void tile(int i,const U *image,int n,U *mip,float left,float top,float span){
    Face *f=cube+i;
    f->left=left;
    f->top=top;
    f->magnify=span>0.f&&span<1.f?1.f/span:1.f;
    f->high=(Texture){image,n,n};
    f->half=(Texture){mip,n/2,n/2};
    if(!mip)return;
    for(int y=0;y<n-1;y+=2){
        const U *p=image+y*n;
        for(int x=0;x<n-1;x+=2)
            *mip++=pair(pair(p[x],p[x+1]),pair(p[x+n],p[x+n+1]));
    }
}
INLINE U mix(U a,U b,U t){
    U rb=((a&0xff00ff)*(256-t)+(b&0xff00ff)*t+0x800080)&0xff00ff00;
    U g=((a&0x00ff00)*(256-t)+(b&0x00ff00)*t+0x008000)&0x00ff0000;
    return 0xff000000u|((rb|g)>>8);
}
INLINE float smaller(float a,float b){return a<b?a:b;}
INLINE float larger(float a,float b){return a>b?a:b;}
INLINE U fetch(Texture t,float u,float v){
    float x=larger(0.f,smaller(u*t.n-.5f,t.n-1.001f));
    float y=larger(0.f,smaller(v*t.n-.5f,t.n-1.001f));
    U a=(U)x,b=(U)y;
    const U *p=t.src+b*t.stride+a;
    const U *q=p+t.stride;
    U dx=(U)((x-a)*256.f+.5f),dy=(U)((y-b)*256.f+.5f);
    return mix(mix(*p,p[1],dx),mix(*q,q[1],dx),dy);
}
INLINE U shade(const Face *f,float u,float v,float scale){
    if(!f->high.src)return fetch(f->base,u,v);
    float x=u,y=v,border=1.f;
    if(f->magnify>1.f){
        x=(u-f->left)*f->magnify;
        y=(v-f->top)*f->magnify;
        border=2.f*smaller(smaller(x,y),smaller(1.f-x,1.f-y));
        if(border<=0.f)return fetch(f->base,u,v);
        scale*=f->magnify;
    }
    float width=scale*step*f->high.n;
    U color=f->half.src&&width>1.53f?fetch(f->half,x,y):fetch(f->high,x,y);
    if(!f->missing&&border>=.067f)return color;
    if(f->missing&1)border=smaller(border,u);
    if(f->missing&2)border=smaller(border,v);
    if(f->missing&4)border=smaller(border,1.f-u);
    if(f->missing&8)border=smaller(border,1.f-v);
    if(border>=.067f)return color;
    float k=larger(0.f,border/.067f);
    return mix(fetch(f->base,u,v),color,(U)(256.f*k*k*(3.f-2.f*k)+.5f));
}
API(draw) void draw(U *result,int w,int h,const float *camera,float sx,float sy,float shadeAmount,int portrait){
    for(int i=0;i<6;i++){
        U missing=0;
        for(int j=0;j<4;j++){
            const Face *other=cube+adjacent[i][j];
            if(!other->high.src||other->magnify>1.f)missing|=1<<j;
        }
        cube[i].missing=missing;
    }
    float dx=camera[3]*(2.f*sx/w),dy=camera[4]*(2.f*sx/w),dz=camera[5]*(2.f*sx/w);
    step=1.09f*sx/w;
    for(int j=0;j<h;j++){
        // The overlay only needs a modest wash behind the controls.
        // Fold it into the scanline on devices without GPU compositing.
        float r=(j+.5f)/h;
        float base=larger(0.f,1.f-(1.f-r)/(portrait?.39f:.31f));
        float top=larger(0.f,1.f-4.f*r)*220.f;
        float bottom=base*(175.f+base*52.f);
        U veil=(U)((top+bottom)*shadeAmount+.5f);
        float y0=(1.f-(j+.5f)*2.f/h)*sy;
        float x0=camera[0]+y0*camera[6],y1=camera[1]+y0*camera[7],z0=camera[2]+y0*camera[8];
        for(int i=0;i<w;i++){
            float t=i-(w-1)*.5f;
            float x=x0+t*dx,y=y1+t*dy,z=z0+t*dz;
            float a=__builtin_fabsf(x),b=__builtin_fabsf(y),c=__builtin_fabsf(z);
            int face;
            float u,v,d;
            if(c>=a&&c>=b){face=z>0.f?0:2;u=z>0.f?x:-x;v=-y;d=c;}
            else if(a>b){face=x>0.f?1:3;u=x>0.f?-z:z;v=-y;d=a;}
            else{face=y>0.f?4:5;u=x;v=y>0.f?z:-z;d=b;}
            float scale=1.f/d;
            U rgb=shade(cube+face,.5f+.5f*scale*u,.5f+.5f*scale*v,scale);
            *result++=veil?mix(rgb,0xff0c0803u,veil):rgb;
        }
    }
}
