#pragma once
/* DEBRIEFED 1:23:35. The view past the arch is diffuse. Keep the cabin,
 * jamb and blue half completely sharp. No new allocation or light map.
 * The moving pass reuses the visibility buffer. Process pixels from the
 * start, reading their 16-byte records before writing one mask byte. */
static int cloudy(void){
    return set.screen>.01f&&set.ink>-1.75f&&set.inside>.01f;
}

static void coverage(u8 *mask,int w,int h){
    float distance=3.45f+dot2(view.eye.xy,set.entry);
    for(int y=0,i=0;y<h;y++)for(int x=0;x<w;x++,i++){
        const float inverse=view.samples[i].iw;
        vec3 d=ray(x,y);
        float along=-dot2(d.xy,set.entry);
        u8 through=0;
        // Visible surfaces past the arch, through the same cut as the hull.
        if(distance>0.f&&along>(distance+.39f)*inverse){
            vec3 at=view.eye+d*(distance/along);
            through=absf(dot2(at.xy,set.side))<1.48f*set.screen&&at.z>1.81f&&at.z<3.38f;
        }
        mask[i]=through;
    }
}

/* A separable tent kernel in display space. Renormalizing at each edge
 * keeps foreground light and black symbols out of the diffuse layer. */
static void scatter(u32 *image,u32 *tmp,const u8 *mask,int w,int h){
    int r=(int)clamp(view.focal*.0142f+.5f,2.f,28.f);
    for(int axis=0;axis<2;axis++){
        u32 *dst=axis?image:tmp;
        const u32 *src=axis?tmp:image;
        int stride=axis?w:1;
        for(int y=0,i=0;y<h;y++)for(int x=0;x<w;x++,i++){
            if(!mask[i])continue;
            int pos=axis?y:x,n=axis?h:w;
            int low=pos<r?-pos:-r,high=pos+r>=n?n-1-pos:r;
            vec3 total=V(0,0,0);
            float sum=0.f;
            for(int j=low;j<=high;j++){
                int p=i+j*stride;
                if(!mask[p])continue;
                float weight=r+1.f-absf((float)j);
                total+=weight*bytes((const u8*)(src+p));
                sum+=weight;
            }
            vec3 c=total/sum;
            if(axis){
                c=mix(c,bytes((const u8*)(image+i)),.084f);
                vec3 veil=mix(V(181,192,201),V(9,15,16),set.fade);
                c=mix(c,veil,.269f);
            }
            dst[i]=rgba(c+.5f);
        }
    }
}
