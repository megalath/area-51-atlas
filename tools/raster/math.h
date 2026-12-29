#pragma once
#define API(name) __attribute__((export_name(#name)))
#define INLINE static inline __attribute__((always_inline))
typedef unsigned int u32;
typedef unsigned short u16;
typedef unsigned char u8;
typedef float vec3 __attribute__((ext_vector_type(3)));
typedef float vec2 __attribute__((ext_vector_type(2)));
#define V(x,y,z) ((vec3){(x),(y),(z)})
#define XY(x,y) ((vec2){(x),(y)})
#define PI 3.14159265358979323846f

INLINE float lo(float a,float b){return a<b?a:b;}
INLINE float hi(float a,float b){return a>b?a:b;}
INLINE float clamp(float x,float a,float b){return hi(a,lo(b,x));}
INLINE float sat(float x){return clamp(x,0.f,1.f);}
INLINE float absf(float x){return __builtin_fabsf(x);}
INLINE float sq(float x){return x*x;}
INLINE float root(float x){return __builtin_sqrtf(x);}
INLINE float dot(vec3 a,vec3 b){vec3 k=a*b;return k.x+k.y+k.z;}
INLINE float dot2(vec2 a,vec2 b){return a.x*b.x+a.y*b.y;}
INLINE float radius(vec2 a){return root(dot2(a,a));}
INLINE vec3 norm(vec3 v){return v/root(hi(.00000001f,dot(v,v)));}
INLINE float fract(float a){return a-__builtin_floorf(a);}
INLINE float smooth(float a,float b,float x){
    float k=sat((x-a)/(b-a));
    return k*k*(3.f-2.f*k);
}
INLINE vec3 mix(vec3 a,vec3 b,float k){return (b-a)*k+a;}
INLINE float fifth(float x){return sq(sq(x))*x;}
INLINE float luma(vec3 a){return dot(a,V(.24f,.65f,.11f));}
INLINE vec3 triple(const float* v){return V(v[0],v[1],v[2]);}
INLINE vec3 bytes(const u8* v){return V((float)v[0],(float)v[1],(float)v[2]);}
INLINE u32 rgba(vec3 v){
    return 0xff000000u|(u32)clamp(v.x,0.f,255.f)|((u32)clamp(v.y,0.f,255.f)<<8)|((u32)clamp(v.z,0.f,255.f)<<16);
}
