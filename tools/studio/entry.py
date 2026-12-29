"""Staff arrival. A separate, unmarked cut on the dry lake.

The little door, its camera and the desk beyond are recalled features.
Placement, materials, bus parking and hardware dimensions are exhibit choices.
Local +Y points into the cut. Turn the whole set to catch late afternoon sun.
"""
from stage import *
from apron import strata,prepare,granite,stones,plants
import shuttle,environment

door=aged('Dusty olive steel','747c72',.36,.45,.54,'scuffed_cement',1.92)
trim=aged('Entrance frame','40403c',.54,.425,.51)
skirt=aged('Scuffed kick plate','676255',.6,.464,.51,'garage_floor',1.91)
oxidized=aged('Oxidized fasteners','6c432b',.41,.63,.62)
cover=aged('Camera hood','e6e5dc',.26,.39,.28)
lens=paint('Coated camera glass','163546',.61,.078,coat=.8)
forming=rugged('Shuttered concrete','concrete_floor_worn_001',2.86,(1.23,1.19,1.12),.88,.014)
foot=rugged('Worn doorstep','concrete_floor_worn_001',1.84,(1.29,1.207,1.14),.83,.014)
cut=paint('Form joints','473b34',.03,.778)
mantle=rugged('Verge gravel','sandy_gravel',3.12,(1.028,.895,.697),.75,.067)
front=(pi/2,0,0)

def watch():
    # Stationary 1980s box camera with an overhanging white sunshield.
    box((0,-.074,2.586),(.15,.044,.2),steel,.006)
    for a in [-1,1]:
        for b in [-1,1]:cyl((a*.053,-.102,2.586+b*.07),.0075,.021,iron,6,front)
    tube((0,-.088,2.576),(0,-.408,2.576),.022,iron)
    tube((0,-.088,2.498),(0,-.347,2.567),.012,steel)
    cyl((0,-.397,2.632),.033,.123,iron,12)
    cyl((0,-.397,2.682),.035,.114,steel,20,(0,pi/2,0))
    with group((0,-.393,2.771),(radians(29),0,-.112)):
        box((0,0,0),(.163,.389,.144),cover,.012)
        box((0,-.196,-.003),(.147,.012,.121),iron,.006)
        box((0,-.203,-.003),(.127,.009,.101),black,.003)
        cyl((0,-.207,-.005),.038,.014,carbon,32,front)
        cyl((0,-.215,-.005),.027,.004,lens,36,front)
        ring((0,-.218,-.005),.028,.0018,steel,front,36)
        box((0,-.033,.091),(.209,.503,.015),cover,.006)
        for a in [-1,1]:
            box((a*.099,-.024,.055),(.011,.481,.073),cover,.004)
            for b in [-1,1]:cyl((a*.084,b*.131,-.032),.005,.009,steel,8,(0,pi/2,0))
    cable([(.036,-.208,2.821),(.084,-.148,2.807),(.14,-.129,2.501),
           (.069,-.102,2.466),(.039,-.092,2.522)],.007,black)
    # The supply disappears into the reveal.
    tube((.054,-.07,2.573),(.379,-.07,2.573),.012,steel)
    cyl((.388,-.071,2.573),.043,.051,iron,12,front)
    for x in [.181,.332]:box((x,-.084,2.573),(.021,.02,.046),steel,.003)

def wicket():
    # Poured concrete jamb, shallow rebate and the single steel leaf.
    box((0,.445,1.482),(1.89,1.02,2.989),forming,.023)
    for a in [-1,1]:
        for z in [.222,1.35,2.811]:
            cyl((a*.79,-.068,z),.019,.005,cut,16,front)
            cyl((a*.79,-.071,z),.012,.003,trim,14,front)
        for z in [.646,1.687,2.369]:
            box((a*.797,-.066,z),(.286,.003,.005),cut)
        box((a*.597,-.162,1.126),(.122,.216,2.268),trim,.009)
        box((a*.551,-.273,1.117),(.041,.02,2.217),iron,.003)
        box((a*.597,-.279,1.117),(.014,.014,2.217),door,.002)
    box((0,-.17,2.232),(1.304,.212,.119),trim,.007)
    box((0,-.219,1.098),(1.103,.045,2.189),carbon,.003)
    box((0,-.253,1.091),(1.058,.036,2.127),door,.005)
    box((0,-.277,.167),(.977,.012,.216),skirt,.003)
    for k in range(5):
        for z in [.076,.252]:cyl((-.465+k*.233,-.285,z),.004,.006,chrome,8,front)
    box((0,-.298,.015),(1.099,.142,.036),steel,.005)
    for z in [.249,1.115,1.961]:
        for k in [-1,0,1]:
            cyl((.535,-.289,z+.05*k),.014,.048,oxidized if k==0 else steel,16)
        box((.511,-.277,z),(.043,.009,.144),skirt,.004)
    box((-.431,-.279,1.026),(.096,.017,.278),skirt,.01)
    for z in [.907,1.143]:
        for x in [-.464,-.399]:cyl((x,-.291,z),.004,.009,steel,6,front)
    cyl((-.43,-.299,1.095),.023,.044,chrome,24,front)
    box((-.43,-.322,1.095),(.003,.002,.012),black)
    cyl((-.43,-.326,.986),.024,.101,steel,20,front)
    box((-.368,-.375,.986),(.174,.034,.034),chrome,.012)
    box((-.288,-.349,.986),(.025,.059,.032),chrome,.009)
    box((0,-.371,2.32),(1.369,.275,.04),iron,.006,(.086,0,0))
    box((0,-.504,2.291),(1.369,.015,.053),skirt,.003)
    watch()
    box((0,-.788,-.032),(1.622,1.52,.091),foot,.014)
    box((0,-.742,.014),(1.614,.006,.003),cut)

def bank(live):
    # A rough, sloping face. Compress the switch to the nearly vertical
    # recess by the door. Keep the rough rock surface beyond the jamb.
    from scipy.ndimage import map_coordinates
    rng=np.random.default_rng(1876)
    field=rng.normal(0.,1.,(127,71))
    def noise(x,z,k):
        return map_coordinates(field,(x/k+41.6,z/k-18.73),order=2,mode='wrap')
    n=158 if live else 276
    h=92 if live else 167
    def spread(k,span,slope):
        t=np.linspace(-1,1,2*k+1)
        return t*slope+(span-slope)*t**3
    x,t=np.meshgrid(spread(n,74,6),np.linspace(0,1,h))
    z=-.37+5*t+23*t**2
    # Serrated ridgeline drops away to the left of the cut.
    crown=np.clip(1+np.minimum(x+5,0)*.05,.16,1)
    z+=t**2*(noise(x,z,7.1)*2.9+noise(x,z,2.4)*1.4-12.5*(1-crown))
    f=noise(x,z,2.51)*.55+noise(x,z,.819)*.236+noise(x,z,.241)*.094
    if not live:f+=noise(x,z,.074)*.034
    y=-1.49+z*.494+np.maximum(z-4,0)*.37+f
    y+=np.maximum(0,-x-6.93)**1.13
    y-=np.clip((x-4)*.49,0,5.)
    # Keep the entire recessed entrance free including its mounting plate.
    bevel=np.maximum(np.abs(x)/.88,(z-.02)/2.91)
    extent=np.clip((bevel-.83)*2.,0.,1.)
    local=.273+f*.046
    y=np.maximum(y,np.maximum(local-extent*3.,.41-1.09*np.maximum(np.abs(x)-.81,0)-np.maximum(z-2.75,0)*.91))
    x+=extent*.072*noise(x,z,.55)
    verts=np.stack((x,y,z),axis=-1).reshape((-1,3))
    mesh(verts,quads(2*n+1,h),granite,True)
sage=paint('Desert scrub','757043',.03,.92)
twig=paint('Buckbrush','665a3c',.015,.94)

def shrub(x,y,h,seed):
    # Live view. Use solid branching blades because the mobile renderer
    # has no cutout foliage pass. The static plants use scanned leaves.
    rng=random.Random(seed)
    for color,count in ((twig,23),(sage,27)):
        verts,faces=[],[]
        def blade(a,b,w):
            j=len(verts)
            off=Vector((w*cos(t),w*sin(t),0))
            d=Vector((0,0,w))
            verts.extend((a-off,a+off,a+d,b+off*.23,b-off*.23))
            faces.extend(((j,j+1,j+3),(j+3,j+4,j),(j+2,j,j+4),(j+2,j+4,j+3),(j+3,j+1,j+2)))
        for _ in range(count):
            t=rng.random()*tau
            r=rng.uniform(.21,.77)*h
            root=Vector((x-.034*sin(t),y+.034*cos(t),-.051))
            tip=root+Vector((-r*sin(t),r*cos(t),h*(1.-r/h*.54)*rng.uniform(.62,1.19)))
            blade(root,tip,h*.019)
            for s in [-1,1]:
                a=root.lerp(tip,.67)
                blade(a,tip+Vector((s*.134*cos(t),s*.134*sin(t),.111))*h,h*.038)
        mesh(verts,faces,color)

def ground(live):
    # The packed wheel paths form part of the level sand. Vary the track
    # edges with the same broad wear and small gravel as the ground.
    box((0,-8.2,-.118),(151,83,.225),mantle)
    if not live:
        coord=tex_co(mantle)
        separate=node(mantle,'SeparateXYZ')
        wire(mantle,coord,separate.inputs[0])
        offset=mathop(mantle,'ADD',separate.outputs[0],7.38)
        rough=mathop(mantle,'MULTIPLY',noise(mantle,coord,4.3),.39)
        offset=mathop(mantle,'ABSOLUTE',mathop(mantle,'ADD',offset,rough),0.)
        distance=mathop(mantle,'ABSOLUTE',mathop(mantle,'SUBTRACT',offset,1.119),0.)
        rut=ramp(mantle,distance,.92,0.,.079,.367)
        base=bsdf(mantle).inputs['Base Color']
        soil=base.links[0].from_socket
        dust=texture(mantle,coord,'dry_ground_rocks',scale=8.6)
        fade=mathop(mantle,'MULTIPLY',offset,.068)
        rougher=product(mantle,soil,product(mantle,dust,(1.32,1.162,.979)),ramp(mantle,fade,0.,1.,.179,.57),'MIX')
        wire(mantle,product(mantle,rougher,(.479,.416,.374),rut),base)
    rng=random.Random(92841)
    rock=[]
    for hand in (-1,1):
        for i in range(134):
            x=hand*(.891+rng.random()**1.43*17)
            y=-min(2.43,(abs(x)-.81)*.92)*rng.uniform(.08,1.46)
            if x< -6.01:y+=min((-x-6.01)*1.51,7.66)
            if x>6.17:y-=min((x-6.17)*.292,2.02)
            r=rng.triangular(.062,1.051,.116)*min(max(.362,abs(x)*.513-.328),1.)
            if i%9==1:r*=1.823
            rock.append((x,y,r))
    for i in range(180):
        x=rng.uniform(-14,14)
        y=rng.choice([rng.uniform(-16.62,-10.89),rng.uniform(-4.286,-.361)])
        if abs(x)<.867:continue
        rock.append((x,y,rng.uniform(.013,.157)))
    for i,(x,y,r) in enumerate(rock):
        # Draw from the same random sequence for the still and Walk. Only
        # pebble-sized objects are omitted from the interactive mesh.
        if i%5==0 and r>.256:
            shape,angle,h=rng.choice(plants),rng.random()*tau,min(r,.683)
            if live:shrub(x,y,h,i)
            else:prop(shape,(x,y,-.078),angle,height=h)
        else:
            shape,angle=rng.choice(stones[:-1]),rng.random()*tau
            if not live or r>.237:prop(shape,(x,y,-r*.31-.008),angle,height=r)
    for j,(x,y,h) in enumerate([(-1.65,-1.47,.443),(-2.43,-1.78,.601),(-3.87,-2.36,.283),
                               (1.75,-1.38,.436),(2.96,-2.31,.538),(5.,-2.36,.721)]):
        if live:
            shrub(x,y,h,711+j)
            continue
        prop(plants[1+j%2],(x,y,-h*.157),rng.random()*tau,height=h)
        for _ in range(5):
            prop(stones[-1],(x+rng.uniform(-.41,.56),y-rng.uniform(.26,.63),-.024),rng.random()*tau,height=rng.uniform(.034,.112))
    if live:return
    for i in range(175):
        x=rng.uniform(-42.2,45.7)
        y=rng.uniform(-34.49,-12.71)
        prop(rng.choice(plants+stones),(x,y,-.049),rng.random()*tau,height=rng.uniform(.12,.603))

def shuttle_door():
    # This is the only camera close to the passenger side of the parked bus.
    with group((4.5,-7.59,0),(0,0,pi)):
        box((4.571,-1.304,1.512),(.891,.061,2.422),shuttle.rubber,.025)
        for k in [-1,1]:
            x=4.573+k*.211
            box((x,-1.343,1.532),(.396,.04,2.274),shuttle.navy,.019)
            for z,h in [(.977,1.026),(2.102,1.075)]:
                box((x,-1.369,z),(.333,.02,h),steel,.022)
                box((x,-1.384,z),(.312,.019,h-.024),carbon,.016)
                box((x,-1.398,z),(.287,.018,h-.059),shuttle.opaque,.009)
        box((4.557,-1.351,.332),(.899,.179,.082),shuttle.fleet,.012)
        for k in range(3):box((4.549,-1.438,.335+.023*k),(.861,.009,.009),steel)

def construct(live=False):
    if not live:
        prepare()
        environment.sky('wasteland_clouds_puresky',141,.45)
        environment.warm_sun(15,138,5.6,'ffb76e')
        environment.terrain()
    with group(rot=(0,0,-pi/2)):
        bank(live)
        ground(live)
        wicket()
        shuttle.build((4.5,-7.59,0),pi)
        shuttle_door()
    # Cycles box projection uses face normals in object space and texture
    # coordinates in world space. Commit the 90° turn to the authored meshes.
    if not live:
        for ob in scene.objects:
            if ob.type=='MESH' and ob.data.users==1 and ob.name.startswith('Set'):
                strata(ob)
