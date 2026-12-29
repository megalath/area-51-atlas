#pragma once

/* Edge reconstruction at display brightness, after film and highlight
 * rolloff. Estimate where a stair step ends along both sides of a line
 * before blending across it. Smooth surfaces are copied exactly. */
INLINE float brightness(u32 c){
    return (float)((c&255u)+2*((c>>8)&255u)+((c>>16)&255u))*.25f;
}
INLINE u32 blendPixels(u32 a,u32 b,float k){
    u32 alpha=(u32)(sat(k)*256.f+.5f);
    const u32 redBlue=0xff00ffu,green=0xff00u;
    u32 rb=((a&redBlue)*(256-alpha)+(b&redBlue)*alpha+0x800080u)>>8;
    u32 g=((a&green)*(256-alpha)+(b&green)*alpha+0x8000u)>>8;
    return 0xff000000u|(rb&redBlue)|(g&green);
}
INLINE float edgeLength(const u32 *p,int stride,int across,int limit,float mid,float slope,float direction){
    for(int i=1;i<=limit&&i<=9;i++){
        p+=stride;
        float d=(brightness(p[0])+brightness(p[across]))*.5f-mid;
        if(absf(d)>slope)return d*direction<0.f?i-.25f:-i;
    }
    return -10.f;
}
static u32 clean(const u32 *p,int w,int h,int x,int y){
    if(x==0||y==0||x+1==w||y+1==h)return *p;
    float m=brightness(*p),n=brightness(p[-w]),s=brightness(p[w]);
    float e=brightness(p[1]),a=brightness(p[-1]);
    float top=hi(m,hi(hi(n,s),hi(e,a)));
    float contrast=top-lo(m,lo(lo(n,s),lo(e,a)));
    if(contrast<hi(10.f,.133f*top))return *p;
    float nw=brightness(p[-w-1]),ne=brightness(p[-w+1]);
    float sw=brightness(p[w-1]),se=brightness(p[w+1]);
    float vertical=2.f*absf(a+e-2.f*m)+absf(nw+ne-2.f*n)+absf(sw+se-2.f*s);
    float horizontal=2.f*absf(n+s-2.f*m)+absf(nw+sw-2.f*a)+absf(ne+se-2.f*e);
    int along=horizontal>vertical?1:w,perp=along==1?w:1;
    float u=along==1?n:a,v=along==1?s:e;
    int side=absf(u-m)>absf(v-m)?-perp:perp;
    float other=side<0?u:v,mid=(m+other)*.5f,slope=.24f*absf(m-other);
    float left=edgeLength(p,-along,side,along==1?x:y,mid,slope,m-mid);
    float right=edgeLength(p,along,side,along==1?w-1-x:h-1-y,mid,slope,m-mid);
    float nearest=absf(left)<absf(right)?left:right;
    float end=nearest>0.f?.5f-nearest/(absf(left)+absf(right)):0.f;
    float mean=(2.f*(a+e+n+s)+nw+ne+sw+se)*(1.f/12.f);
    float pixel=smooth(.05f,.875f,absf(mean-m)/contrast);
    return blendPixels(*p,p[side],hi(.336f*sq(pixel),end));
}
static void antialias(int w,int h,int first,int end,const u32 *source,u32 *output){
    for(int y=first,i=y*w;y<end;y++){
        for(int x=0;x<w;x++,i++)output[i]=clean(source+i,w,h,x,y);
    }
}
