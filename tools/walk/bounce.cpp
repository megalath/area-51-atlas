/**
 * Static, diffuse light transport for the walking model. Embree does the
 * visibility queries. We solve for irradiance divided by pi so the browser
 * can apply per-pixel paint, roughness, specular reflections and the lamp.
 * Arrays are little-endian float32 in stage space (+Z up, +Y forward).
 */
#include <embree4/rtcore.h>
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <omp.h>

using std::min;
using std::max;
using std::vector;
constexpr float pi=3.14159265359f;
struct V {float x,y,z;};
inline V operator+(V a,V b){return {a.x+b.x,a.y+b.y,a.z+b.z};}
inline V operator-(V a,V b){return {a.x-b.x,a.y-b.y,a.z-b.z};}
inline V operator*(V a,V b){return {a.x*b.x,a.y*b.y,a.z*b.z};}
inline V operator*(V a,float m){return {a.x*m,a.y*m,a.z*m};}
inline V operator/(V a,float m){return a*(1.f/m);}
inline V metal(float x){return {x,x,x};}
inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline float length(V a){return sqrtf(dot(a,a));}
inline V unit(V a){return a/max(1.e-10f,length(a));}
inline float energy(V a){return a.x*.3f+a.y*.6f+a.z*.1f;}
inline V limit(V a,float m){return a*min(1.f,m/max(1.e-6f,energy(a)));}
inline float positive(float x){return max(0.f,x);}

struct Vertex {V p,n; float u,v,mat,part;};
struct Face {unsigned a,b,c;};
struct Source {V pos,right,up,aim,tint; float watt,kind,spread,glossy,pad;};
struct Material {V albedo;float metal,rough,power,ignore;float pad;};
struct Lamp {
    V p,x,y,n,color;
    int kind;
    float invTan,radius2,spot;
};
struct Record {V p,n;};
struct Zone {float x0,y0,x1,y1;};
struct Transfer {V direct; float daylight;};
struct Sample {V irradiance;float exposure;};
struct Buffer {int n; Vertex* v; int nf; Face* faces; Material* mats;};
static_assert(sizeof(V)==12 && sizeof(Vertex)==40 && sizeof(Source)==80);
static_assert(sizeof(Face)==12 && sizeof(Material)==32 && sizeof(Sample)==16);

struct RNG {
    unsigned state;
    explicit RNG(unsigned k) {
        k^=k>>16;k*=0x7feb352dU;k^=k>>15;k*=0x846ca68bU;k^=k>>16;
        state=k|1U;
    }
    float real(){
        state^=state<<13;
        state^=state>>17;
        state^=state<<5;
        return (state>>8)*(1.f/16777216.f);
    }
};
struct Frame {
    V x,y,z;
    explicit Frame(V n):z(n){
        x=unit(cross(n,fabsf(n.y)>.96f?V{0,0,1}:V{0,1,0}));
        y=cross(n,x);
    }
    V cosine(float u,float v)const{
        float r=sqrtf(u),a=v*(2.f*pi);
        return x*(r*cosf(a))+y*(r*sinf(a))+z*sqrtf(positive(1.f-u));
    }
};
static float solarCutoff=-24.f,receiverZ=.014f;
static V sun=unit(V{-.71782f,.64633f,.25882f});
static V sunColor=V{1,.474f,.156f}*(5.6f/pi);
inline RTCRay ray(V p,V n,float distance){
    RTCRay r;
    r.org_x=p.x;r.org_y=p.y;r.org_z=p.z;r.tnear=.00036f;
    r.dir_x=n.x;r.dir_y=n.y;r.dir_z=n.z;r.time=0;
    r.tfar=distance;r.mask=~0u;r.id=0;r.flags=0;
    return r;
}
struct Hit {
    V rgb; float distance;
};
class Set {
    RTCDevice device;
    RTCScene scene;
    Buffer data;
    vector<Face> indices;
    vector<Record> samples;
    vector<Lamp> lamps;
    vector<V> outgoing;
    vector<V> radiation;
    V *sky;
    bool work;
    int quality;
    double clock;
    bool open(V p,V d,float end)const{
        RTCRay r=ray(p,d,end);
        rtcOccluded1(scene,&r);
        return r.tfar>=0.f;
    }
    V environment(V d)const{
        if(work)return {.018f,.022f,.026f};
        int x=int((atan2f(d.x,d.y)/(2.f*pi)+.5f)*512.f);
        int y=int(acosf(std::clamp(d.z,-1.f,1.f))*256.f/pi);
        return sky[min(255,y)*512+(x&511)];
    }
    // Compute a ray's incident radiance by interpolating the previous pass.
    Hit trace(V p,V d,const vector<V>& colors,bool visible)const{
        RTCRayHit r;
        r.ray=ray(p,d,600.f);
        r.hit.geomID=RTC_INVALID_GEOMETRY_ID;
        rtcIntersect1(scene,&r);
        if(r.hit.geomID==RTC_INVALID_GEOMETRY_ID){
            V env=environment(d);
            return {visible?env:limit(env,6.f),600.f};
        }
        Face face=indices[r.hit.primID];
        float u=r.hit.u,v=r.hit.v;
        V color=colors[face.a]*(1.f-u-v)+colors[face.b]*u+colors[face.c]*v;
        if(visible){
            Material m=data.mats[int(data.v[face.a].mat)];
            color=color+m.albedo*m.power;
        }
        return {color,r.ray.tfar};
    }
    // Incident irradiance from each finite emitter includes its projected
    // solid angle. The spread term normalizes an area lamp's cosine lobe.
    float weight(const Lamp& l,V d)const{
        if(!l.kind)return 1.f;
        float c=-dot(l.n,d);
        if(c<=0.f)return 0.f;
        if(l.kind==2)return std::clamp((c-l.spot)/max(.01f,(1.f-l.spot)*.48f),0.f,1.f);
        return positive(c-l.invTan*sqrtf(positive(1.f-c*c)));
    }
    Transfer direct(const Record& r,RNG& rng,int extra=0)const{
        V result{};
        float skyExposure=0;
        const V p=r.p,n=r.n;
        if(!work&&dot(sun,n)>0&&p.y>solarCutoff){
            const Frame sp(sun);
            int count=1+quality/2+extra*2;
            for(int i=0;i<count;i++){
                V d=unit(sun+sp.x*((rng.real()-.5f)*.022f)+sp.y*((rng.real()-.5f)*.022f));
                if(open(p,d,220.f))skyExposure+=positive(dot(n,d))/count;
            }
            result=sunColor*skyExposure;
        }
        for(const auto& l:lamps){
            V delta=l.p-p;
            float q=dot(delta,delta);
            float nd=dot(n,delta);
            if(nd<=0||q<1.e-9f)continue;
            V dir=delta*(1.f/sqrtf(q));
            float base=weight(l,dir);
            if(base<1.e-7f&&q>l.radius2*18.f)continue;
            float amount=energy(l.color)*max(.06f,base)*dot(n,dir)/max(q,.0001f);
            if(amount<.00083f)continue;
            int count=1;
            if(amount>.095f)count+=quality+extra;
            else if(amount>.024f)count+=(quality+extra)/2;
            else if(amount>.006f)count+=(quality+extra)/4;
            if(q<l.radius2*5.f)count+=quality;
            float k=0.f;
            // Stratified samples on the emitting rectangle. A scrambled
            // golden-angle sequence is stable when light intensity changes.
            float start=rng.real();
            for(int i=0;i<count;i++){
                float u=(i+rng.real())/count;
                float v=start+.61803399f*i;
                v-=floorf(v);
                V a=delta+l.x*(u*2.f-1.f)+l.y*(v*2.f-1.f);
                float distance=length(a);
                V d=a/max(distance,1.e-6f);
                float ndl=positive(dot(n,d))*weight(l,d);
                if(ndl<=0.f||distance<.001f)continue;
                if(open(p,d,distance-.0009f)){
                    k+=ndl/(distance*distance+.079f*l.radius2+.00013f);
                }
            }
            result=result+l.color*(k/count);
        }
        return {limit(result,27.f),skyExposure};
    }
    V bounce(const Record& r,RNG& rng,const vector<V>& src,int n,float& occlusion)const{
        const Frame hemi(r.n);
        float t=rng.real();
        V total{};
        occlusion=0;
        for(int i=0;i<n;i++){
            V d=hemi.cosine((i+rng.real())/n,t);
            t+=.61803399f;t-=floorf(t);
            Hit h=trace(r.p,d,src,false);
            total=total+limit(h.rgb,4.1f);
            occlusion+=h.distance/(h.distance+.38f);
        }
        occlusion/=n;
        return total/float(n);
    }
    void report(const char* step)const{
        printf("%s (%.1f s)\n",step,omp_get_wtime()-clock);
        fflush(stdout);
    }
public:
    Set(Buffer buf,int count,Source* sources,V* sk,int fidelity,bool interior):data(buf),sky(sk),work(interior),quality(fidelity){
        clock=omp_get_wtime();
        device=rtcNewDevice("threads=3");
        scene=rtcNewScene(device);
        auto mesh=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
        samples.resize(data.n);
        vector<float> w(data.n);
        for(int i=0;i<data.nf;i++){
            Face f=data.faces[i];
            // Offset along the normal and slightly inside connected faces.
            // This keeps a vertex on a thin seam from sampling the other side.
            V a=data.v[f.a].p,b=data.v[f.b].p,c=data.v[f.c].p;
            V center=(a+b+c)/3.f;
            for(unsigned j:{f.a,f.b,f.c}){
                V d=center-data.v[j].p;
                samples[j].p=samples[j].p+unit(d)*min(.0025f,length(d)*.083f);
                w[j]+=1.f;
            }
            Material m=data.mats[int(data.v[f.a].mat)];
            if(m.ignore>0)continue;
            if(m.ignore<0&&max({a.z,b.z,c.z})<.02f&&min({a.z,b.z,c.z})>-.056f)continue;
            indices.push_back(f);
        }
        for(int i=0;i<data.n;i++){
            auto v=data.v[i];
            samples[i]={v.p+samples[i].p/max(1.f,w[i])+v.n*.00071f,v.n};
        }
        rtcSetSharedGeometryBuffer(mesh,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,data.v,0,sizeof(Vertex),data.n);
        rtcSetSharedGeometryBuffer(mesh,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,indices.data(),0,sizeof(Face),indices.size());
        rtcCommitGeometry(mesh);
        rtcAttachGeometry(scene,mesh);
        rtcReleaseGeometry(mesh);
        rtcCommitScene(scene);
        for(int i=0;i<count;i++){
            auto l=sources[i];
            float a=min(pi*.5f,l.spread*.5f);
            float inv=a>=pi*.499f?0:1.f/tanf(a);
            float k=l.kind==1?1.f/(pi*pi*max(.088f,1.f-a*inv)):1.f/(4.f*pi*pi);
            lamps.push_back({l.pos,l.right,l.up,l.aim,l.tint*(l.watt*k),int(l.kind),inv,dot(l.right,l.right)+dot(l.up,l.up),cosf(a)});
        }
        report("Visibility scene ready");
    }
    ~Set(){rtcReleaseScene(scene);rtcReleaseDevice(device);}
    void solve(Sample* output,int passes){
        int n=data.n;
        vector<Transfer> source(n);
        outgoing.resize(n);
        radiation.resize(n);
        #pragma omp parallel for schedule(dynamic,256)
        for(int i=0;i<n;i++){
            RNG rng(i+4325);
            source[i]=direct(samples[i],rng);
        }
        report("Direct irradiance");
        for(int pass=0;pass<=passes;pass++){
            #pragma omp parallel for schedule(dynamic,128)
            for(int i=0;i<n;i++){
                const Material m=data.mats[int(data.v[i].mat)];
                const V reflectance=m.albedo*(.918f-.46f*m.metal);
                V light=source[i].direct;
                float visibility=.7f;
                if(pass>0){
                    RNG rng(i+45874+345209*pass);
                    int count=(8+quality*3)*(pass==passes?2:1);
                    V indirect=bounce(samples[i],rng,outgoing,count,visibility);
                    light=light+indirect;
                }
                float minimum=work?.038f:.041f;
                light=light+V{.75f,.87f,1.f}*(minimum*visibility);
                radiation[i]=limit(light*reflectance,2.6f);
                output[i]={light,visibility};
            }
            radiation.swap(outgoing);
            if(pass>0)report("Diffuse bounce");
        }
    }
    void receivers(int n,Record* points,Sample* lighting,Sample* out){
        // Resume a completed diffuse solve and evaluate a higher-resolution
        // light map only on surfaces where contacts are important.
        outgoing.resize(data.n);
        for(int i=0;i<data.n;i++){
            const Material m=data.mats[int(data.v[i].mat)];
            outgoing[i]=limit(lighting[i].irradiance*m.albedo*(.918f-.46f*m.metal),2.6f);
        }
        #pragma omp parallel for schedule(dynamic,64)
        for(int i=0;i<n;i++){
            RNG rng(i+54321);
            auto p=points[i];
            if(dot(p.n,p.n)<.1f){out[i]={};continue;}
            float visibility;
            V irr=direct(p,rng,quality).direct;
            irr=irr+bounce(p,rng,outgoing,15+quality*4,visibility);
            out[i]={irr+V{.031f,.036f,.042f}*visibility,visibility};
        }
        report("Receiver light maps");
    }
    void floors(int w,int h,Zone z,Sample* image){
        #pragma omp parallel for schedule(dynamic,64)
        for(int i=0;i<w*h;i++){
            RNG rng(i+32920);
            V pos={z.x0+((i%w)+.5f)*(z.x1-z.x0)/w,z.y0+((i/w)+.5f)*(z.y1-z.y0)/h,receiverZ};
            Record point={pos,{0.f,0.f,1.f}};
            float visibility;
            V irr=direct(point,rng,quality).direct;
            irr=irr+bounce(point,rng,outgoing,13+quality*4,visibility);
            image[i]={irr+V{.04f,.048f,.055f}*visibility,visibility};
        }
        report("Ground irradiance");
    }
    void probe(V position,int width,int height,V* image){
        #pragma omp parallel for schedule(dynamic,256)
        for(int i=0;i<width*height;i++){
            V value{};
            int count=quality>=5?2:1;
            for(int u=0;u<count;u++)for(int v=0;v<count;v++){
                float theta=((i%width+(u+.5f)/count)/width-.5f)*2.f*pi;
                float a=(i/width+(v+.5f)/count)/height*pi;
                V d={sinf(a)*sinf(theta),sinf(a)*cosf(theta),cosf(a)};
                Hit h=trace(position,d,outgoing,true);
                value=value+h.rgb;
            }
            image[i]=value/float(count*count);
        }
        report("Reflection probe");
    }
};

extern "C" void render(int threads,int quality,int room,int n,Vertex* vertices,int nf,Face* indices,
    Material* materials,int lamps,Source* sources,V* sky,int width,int height,Zone* bounds,int probes,int res,V* centers,
    Sample* out,Sample* floor,V* maps){
    omp_set_num_threads(threads);
    Set scene({n,vertices,nf,indices,materials},lamps,sources,sky,quality,room==1);
    scene.solve(out,quality>2?3:2);
    scene.floors(width,height,*bounds,floor);
    for(int i=0;i<probes;i++)scene.probe(centers[i],res,res/2,maps+(res*res/2)*i);
}
extern "C" void receivers(int threads,int quality,int room,int n,Vertex* vertices,int nf,Face* indices,
    Material* materials,int lamps,Source* sources,V* sky,int count,Record* points,Sample* lighting,Sample* out){
    omp_set_num_threads(threads);
    Set scene({n,vertices,nf,indices,materials},lamps,sources,sky,quality,room==1);
    scene.receivers(count,points,lighting,out);
}
extern "C" void daylight(const V* direction,const V* tint,float cutoff,float receiver){
    solarCutoff=cutoff;
    receiverZ=receiver;
    sun=unit(*direction);
    sunColor=*tint;
}
