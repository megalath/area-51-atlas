#pragma once

/* Analytic highlights for sub-pixel light sources in the main hangar.
 * Fixture centres correspond to tools/studio/hall.py. The studio bake
 * supplies the diffuse response, these terms follow the moving eye. */
INLINE float lobe(vec3 delta,vec3 eye,vec3 normal,float width){
    vec3 h=norm(delta)+eye;
    float d=dot(h,normal);
    float offset=hi(0.f,dot(h,h)-d*d);
    float s=width*hi(.002f,d*d);
    return sq(s/(s+offset));
}
// Pick the nearest aperture in the seven-by-seven ceiling grid in
// night.py. Evaluating one lobed source per surface avoids a 49-light loop.
INLINE vec2 pendant(vec2 p){
    return XY(4.79f,5.07f)*__builtin_elementwise_floor((p-XY(0,.407f))/XY(4.79f,5.07f)+.5f)+XY(0,.407f);
}
static vec3 groundLights(vec3 p,vec3 eye,vec3 normal,float rough){
    if(absf(p.y)>18.6f||absf(p.x)>16.78f||eye.z<.004f)return V(0,0,0);
    vec2 slope=eye.xy/eye.z;
    float x=p.x-slope.x*8.11f<0.f?-1.f:1.f;
    float nearX=p.x-slope.x*3.9f<0.f?-1.f:1.f;
    float y=p.y-slope.y*3.9f<0.f?-1.f:1.f;
    // Long brass pools below the gallery and the two outer rows of
    // pendant lamps. Avoid adding the source through the body of the disc.
    float cut=smooth(5.26f,8.18f,radius(p.xy));
    float a=.0014f+sq(rough)*.038f;
    float w=lobe(V(10.36f*x,8.f,8.11f)-p,eye,normal,a);
    w+=.32f*lobe(V(10.36f*x,-.85f,8.11f)-p,eye,normal,a);
    w+=1.54f*lobe(V(10.71f*nearX,16.66f*y,3.90f)-p,eye,normal,a);
    if(set.evening){
        vec2 at=pendant(p.xy-slope*9.08f);
        float lamp=absf(at.x)<14.8f&&absf(at.y)<16.f?lobe(V(at.x,at.y,9.08f)-p,eye,normal,a*.63f):0.f;
        return (V(2.81f,1.23f,.39f)*w+V(1.47f,1.24f,.92f)*lamp)*cut;
    }
    return V(6.84f,3.21f,1.24f)*w*cut;
}

static vec3 silverLights(vec3 p,vec3 r,float rough){
    if(r.z<=.021f||p.z<1.69f)return V(0,0,0);
    if(set.evening){
        vec2 at=p.xy+r.xy*((9.08f-p.z)/r.z),lamp=pendant(at);
        if(absf(lamp.x)>14.8f||absf(lamp.y)>16.f)return V(0,0,0);
        float spread=hi(.065f,rough*rough*4.6f);
        float glow=sq(spread/(spread+dot2(at-lamp,at-lamp)));
        return V(.81f,.72f,.64f)*(glow*sat(r.z*2.f));
    }
    vec2 at=p.xy+r.xy*((9.68f-p.z)/r.z);
    float x=absf(at.x),y=absf(at.y);
    // Closest long fluorescent box; there is a gap above the crane.
    float u=lo(absf(x-5.4f),absf(x-13.f));
    float v=lo(absf(y-12.5f),absf(y-(at.y>0.f?6.f:6.65f)));
    float spot=sq(u*.373f)+sq(v*.637f);
    spot=lo(spot,sq(x*.373f)+sq(lo(y,absf(at.y+12.5f))*.637f));
    float spread=hi(.35f,rough*3.02f);
    float q=sq(spread/(spread+spot));
    return V(1.043f,1.36f,1.84f)*(q*sat(r.z*2.1f));
}

INLINE vec3 reflectionLimit(vec3 c,float cap){
    // Suppress the improbable contribution of a subpixel beacon while
    // retaining the colour temperature of larger reflected fixtures.
    float v=hi(c.x,hi(c.y,c.z));
    float k=c.x>2.25f*c.y?.89f:cap;
    return c*lo(1.f,k/hi(.001f,v));
}
