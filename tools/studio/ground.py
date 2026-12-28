"""Accumulated rubber and fluid over the concrete on the aircraft stands.
The pattern is procedural. Draw wheel paths in metres, independent of slab borders.
"""
from stage import *

def ground_pass():
    import cv2
    root=OUT/'textures'
    root.mkdir(exist_ok=True)
    dest=root/'apron3.png'
    if dest.exists():return dest
    N=4096
    rng=np.random.default_rng(4007)
    # Each texel covers 1.5625 cm. Vertical UV increases toward +Y.
    surface=np.zeros((N,N),np.uint8)
    def page(points):
        return np.int32(np.array([N/2,N/2])+np.asarray(points)*np.float32([64,-64]))
    def stroke(coords,density,width):
        pts=page(coords)
        cv2.polylines(surface,[pts],False,int(density),max(1,round(width*64)),lineType=cv2.LINE_AA)
    def marks(path,spacing,width,n=1):
        raw=np.asarray(path)
        tang=np.gradient(raw,axis=0)
        normal=np.stack([-tang[:,1],tang[:,0]],axis=1)
        normal/=np.maximum(1e-6,np.linalg.norm(normal,axis=1)[:,None])
        for side in (-1,1):
            for j in range(n):
                offset=side*(spacing*.5+(j-(n-1)*.5)*width*1.52)
                p=raw+normal*offset
                stroke(p,rng.uniform(19,30),width*1.28)
                for _ in range(21):
                    st=rng.integers(0,len(p)-5)
                    end=st+rng.integers(5,len(p))
                    d=p+normal*rng.uniform(-.51,.51)*width
                    stroke(d[st:end],rng.uniform(9,76),width*rng.uniform(.027,.31))
    def tracks(x,y,theta,r,arc,gauge,d,n=1):
        a=np.linspace(theta,theta+arc,112)
        points=np.stack([x+r*np.sin(a),y-r*np.cos(a)],axis=1)
        marks(points,gauge,d,n)
    # Stretches of dark patch and intermittent rubber.
    for i in range(5):
        yy=rng.uniform(-2.4,2.4)
        x=rng.uniform(-5,11)
        tracks(x,-18+yy,-1.39,8+yy,.891,1.62,.172)
    for i in range(4):
        tracks(-21+rng.uniform(-1.5,1.5),-16,3.16,rng.uniform(8,11),2.09,1.813,.21)
    tracks(-13.561,-7.021,.374,8.574,1.337,1.61,.189)
    tracks(2.36,4.113,-2.71,28.292,2.97,1.873,.166)
    tracks(-16.81,-14.41,1.91,6.115,1.203,1.612,.211)
    tracks(-12.974,-5.84,-1.437,12.76,1.416,1.572,.173)
    for i in range(11):
        x=np.linspace(-4.7 if i%2 else 1.31,38,113)
        y=rng.normal(0,.198)+(x-11)**2*rng.uniform(-.002,.002)
        marks(np.stack([x,y],axis=1),5.26,.298,2)
    for i in range(6):
        x=np.linspace(-12.2,18,115)
        y=rng.normal(0,.148)+(x+11)**2*rng.uniform(-.001,.001)
        marks(np.stack([x,y],axis=1),.49,.193)
    for i in range(160):
        x,y=page([rng.normal(-4,7),rng.normal(-5,8)])
        cv2.ellipse(surface,(x,y),(rng.integers(1,24),rng.integers(1,10)),rng.uniform(-180,180),0,360,rng.uniform(28,112),-1,cv2.LINE_AA)
    soft=cv2.GaussianBlur(surface,(0,0),3.6)
    # Layer a few clusters of black spots left by old equipment.
    for xx,yy in [(-.217,-3.172),(-.113,3.121),(-11.716,0),(-13.22,-12.882),(-14.849,-19.513),(-19.018,-6.337),(-8.281,-3.885)]:
        for i in range(68):
            x,y=page([rng.normal(xx,.22),rng.normal(yy,.286)])
            cv2.circle(surface,(x,y),int(rng.pareto(3.74)*4.2)+1,rng.uniform(53,145),-1,cv2.LINE_AA)
    blend=cv2.addWeighted(surface,.571,soft,.72,0)
    cv2.imwrite(str(dest),blend)
    return dest

def rubber_stains(m):
    source=ground_pass()
    co=tex_co(m)
    uv=node(m,'VectorMath')
    uv.operation='SCALE'
    uv.inputs['Scale'].default_value=1/64
    wire(m,co,uv.inputs[0])
    offset=node(m,'VectorMath')
    offset.operation='ADD'
    wire(m,uv.outputs[0],offset.inputs[0])
    offset.inputs[1].default_value=(.5,.5,0)
    tex=node(m,'TexImage')
    tex.image=img(str(source),True)
    tex.extension='CLIP'
    wire(m,offset.outputs[0],tex.inputs[0])
    f=mathop(m,'MULTIPLY',tex.outputs[0],ramp(m,noise(m,co,28.641,5),.01,1.927,.272,.649))
    f=mathop(m,'MINIMUM',f,.87)
    val=bsdf(m).inputs['Base Color']
    base=val.links[0].from_socket
    variation=ramp(m,noise(m,co,.174,5),(.72,.79,.83),(1.27,1.16,1.1),.245,.68)
    color=product(m,product(m,base,variation),(.093,.111,.14),f)
    wire(m,color,val)
    low=mathop(m,'MULTIPLY',f,.3)
    wire(m,mathop(m,'SUBTRACT',ramp(m,noise(m,co,3.46,4),.545,.826,.22,.715),low),bsdf(m).inputs['Roughness'])
