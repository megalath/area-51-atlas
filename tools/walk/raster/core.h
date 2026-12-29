/* The software path uses the stage meshes, baked radiance, atlas and film
 * transform from the WebGL path. All memory belongs to one WebAssembly
 * instance per set. No allocator or system imports are required. */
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

enum { BAY, WORK, GROOM, ANGEL, OXCART, COACH };
enum { NORMAL, EPOXY, STRIPE, HULL, PEWTER, ATLAS, BLACK, ARCH, HONEY, STONE, LINOLEUM,
       OTHER_ALLOY, FLAG, TABLE, PAN, PAVEMENT, ROAD, PLAIN, TARMAC, EMITTER };
enum { LIGHT, MAP, PROPS, CONTACT, SKY, FLOOR, GRAIN, ROCK, TEXTURES };
enum { SET, SHELL, PASSAGE, INSIDE, OPENING, BELOW, GRID, ROOF, EXTENSION, OUTER, PARTS };

typedef struct { const u8 *pixels; int w,h; } Texture;
typedef struct {
    vec3 paint;
    float power,metal,rough;
    int type;
    vec2 tile;
} Material;
typedef struct {
    float x,y,iw;
    u32 mask;
} Projection;
typedef struct {
    float point[3];
    u8 normal[4], light[4];
    u16 uv[2];
    Projection screen;
} Vertex;
typedef struct {Vertex *a,*b,*c;} Triangle;
typedef struct {
    Vertex *v;
    Triangle *tri;
    int count,faces,key;
    vec3 center;
    float radius;
} Block;
typedef struct {
    float iw,a,b;
    const Triangle *tri;
} Sample;
_Static_assert(sizeof(Vertex)==40,"packed vertex");
_Static_assert(sizeof(Sample)==16,"visibility record");
_Static_assert(sizeof(Triangle)==12,"triangle pointers");

typedef struct {
    vec3 eye,forward,right,up;
    float focal,clipX,clipY,cx,cy;
    int width,height,mirror;
    Sample *samples;
} Camera;

static struct {
    int area;
    vec2 origin,inverse,atlas,entry,side,symbols,hatch,grid;
    float zSymbol,xSymbol,gridRadius;
    vec2 size;
    vec3 probe[7];
    float energy[256],sky[256],color[256];
    Material mats[256];
    const u8 *film;
    Texture tex[TEXTURES];
    float inside,torch,screen,open,fade,exposure,room;
    vec3 balance,aim;
    int full;
    u32 groups;
} set;
static Camera view;
static Block blocks[768];
static vec3 *mirror;
static int mw,mh;
static int blockCount;

// The wet-look floor only needs a small, specular image while moving.
// Keep it outside the frame arena so a still can be interrupted safely.
#define MIRROR_PIXELS 18000
static struct {
    Camera basis;
    float tangent;
    vec3 image[MIRROR_PIXELS];
} moving;

/* All values in the fixed-width descriptor are written in stage metres by
 * software.ts. The palette retains separate material and emission terms. */
static void initFilm(void);
API(stage) void stage(const float *info,const u8 *film){
    set.area=(int)info[0];
    set.origin=XY(info[1],info[2]);
    set.inverse=XY(1.f/(info[3]-info[1]),1.f/(info[4]-info[2]));
    set.atlas=XY(1.f/info[5],1.f/info[6]);
    set.entry=XY(info[7],info[8]);
    set.side=XY(-info[8],info[7]);
    set.xSymbol=info[9]+.016f;
    set.symbols=XY(info[10],info[11]+1.82f);
    set.size=XY(1.f/info[12],1.f/info[13]);
    set.hatch=XY(info[14],info[15]);
    set.grid=XY(info[16],info[17]);
    set.gridRadius=info[18];
    set.film=film;
    initFilm();
    for(int i=0;i<7;i++)set.probe[i]=triple(info+20+i*3);
    for(int i=0;i<256;i++){
        set.energy[i]=info[48+i];
        set.sky[i]=info[48+256+i];
        set.color[i]=info[48+512+i];
        const float *m=info+48+768+i*8;
        int slot=(int)m[7],cols=(int)info[5];
        set.mats[i]=(Material){triple(m),m[3],m[4],m[5],(int)m[6],XY((float)(slot%cols),(float)(slot/cols))};
    }
}
API(texture) void texture(int slot,const u8 *pixels,int width,int height){
    moving.tangent=0;
    set.tex[slot]=(Texture){pixels,width,height};
}
API(block) void block(int i,Vertex *v,Triangle *tri,int count,int faces,int key){
    // The two LODs can share the texture table. The current draw chooses
    // which contiguous range of spatial chunks to traverse.
    vec3 low=V(1e6f,1e6f,1e6f),high=-low;
    for(int j=0;j<count;j++){
        vec3 p=triple(v[j].point);
        for(int k=0;k<3;k++){
            low[k]=lo(p[k],low[k]);
            high[k]=hi(p[k],high[k]);
        }
    }
    vec3 diagonal=high-low;
    blocks[i]=(Block){v,tri,count,faces,key,(low+high)*.5f,root(dot(diagonal,diagonal))*.5f+.02f};
    if(i+1>blockCount)blockCount=i+1;
}
