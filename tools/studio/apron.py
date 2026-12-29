"""Invented Papoose foreground. A bank of sloped, earth-faced shutters opens to the playa."""
from stage import *
from equipment import flightcase,cone
from hall import beacon,WALL,BAND,PANEL,GLASS,wall_light,road_yellow,personnel
import shuttle

plants=['shrub_01','wild_rooibos_bush','shrub_04']
stones=['namaqualand_boulder_02','namaqualand_boulder_04','namaqualand_boulder_06','namaqualand_rocks_01']
pavement=rugged('Apron','concrete_floor_worn_001',5.17,(.91,.971,.976),.72,.026)
roofrock=rugged('Tuff outcrop','quarry_wall_02',11.6,(1.49,1.14,.907),.81,.21)
darkrock=rugged('Shadowed outcrop','rock_boulder_dry',7.34,(.84,.69,.57),.784,.15)
granite=rugged('Stonework','quarry_wall_02',13.3,(1.14,1.023,.873),.84,.11)
mantle=rugged('Scree','sandy_gravel',3.12,(1.028,.895,.697),.75,.067)
pad=rugged('Hardpan','dry_ground_rocks',7.98,(1.55,1.31,1.049),.88,.067)
tread=rugged('Tracks','asphalt_track',8.6,(1.26,1.07,.857),.891,.033)

def prepare():
    for name in [*plants,*stones]:prop(name,None)

def mountain():
    """Central high spine and a nearly vertical front cut. Geometry changes at each sample."""
    from scipy.ndimage import map_coordinates
    # Cover the bays with a stony ridge that turns to talus at its southern end.
    rng=np.random.default_rng(51)
    x=np.linspace(-15.32,235,219)
    y=np.linspace(-365,156,527)
    X,Y=np.meshgrid(x,y)
    def noise(scale):
        lattice=rng.normal(0.,1.,(67,97))
        return map_coordinates(lattice,((X-.36*Y)/scale,Y/scale),mode='wrap',order=3)
    w=noise(62)*11.6+noise(27)*3.6+noise(9)*1.77+noise(2.64)*.64+noise(.99)*.24
    center=52+14*np.sin(Y*.054)
    ramp=np.clip((X+15.32)/35,0,1)
    fringe=np.clip(np.minimum((148-Y)/101,(Y+358)/112),0,1)*np.clip((226-X)/86,0,1)
    z=15.7+np.exp(-.00062*(X-center)**2)*(47+noise(29)*7)+w*ramp
    z=np.maximum(z,15.7+np.clip(w,-2,3.2)*.7)*fringe-1.29*(1-fringe)
    # Exaggerate the serrated edge of the basalt.
    X=X+noise(14)*.94+noise(2.1)*.63
    X[:,0]=-15.32
    top=mesh(np.stack([X,Y,z],-1).reshape(-1,3),quads(len(x),len(y)),roofrock,True)
    # Seat props on the irregular triangles rather than the nearest gridded height.
    from mathutils.bvhtree import BVHTree
    bed=BVHTree.FromPolygons([v.co.copy() for v in top.data.vertices],[list(g.vertices) for g in top.data.polygons])
    # Build the slope as a continuous grid. At the mouths, the continuation sits
    # just behind the shutters. A hollow is left only at the open doorway.
    points=[]
    sx=np.linspace(-344,140,969)
    heights=np.interp(sx,y,z[:,0])
    rows=41
    for i,row in enumerate(sx):
        hh=heights[i]
        d=abs(((row+18)%36)-18)
        jamb=11.49 if abs(row)<18 else 10.61
        roll=min(1,max(0,(d-jamb)/2.76))
        roll=roll*roll*(3-2*roll)
        if row>18 or row<-306:roll=1
        shoulder=min(1,max(0,(row-12.85)/5.06))
        for j in range(rows):
            if j<30:h=(j-1)*.4
            else:h=11.6+(hh-11.6)*(j-30)/10
            if hh<11.601:h=hh*j/(rows-1)-.2*(1-j/(rows-1))
            k=max(0,min(1,h/11.7))
            fall=max(0,1-h/8.6)
            u=-16.972-4.235*fall
            rib=5.123+np.sin(row*.512)*.75+np.cos(row*1.281)*.51+np.cos(k*12+row*.48)*.78+rng.uniform(-.375,.376)
            if row>11:
                rib=.868+.674*shoulder+.4*np.sin(row*.522+k*5)+.24*np.cos(k*19.9)+rng.uniform(-.15,.151)
            u-=rib*roll*(1-k**1.5)
            sy=row
            if k>.85:
                a=min(1,(k-.85)/.15)
                u-=a*(.865+.69*np.sin(row*.39)+.29*np.sin(row*.785)+.31*np.cos(k*18)+rng.uniform(-.19,.19))
            if j>30:
                a=(j-30)/10
                u=(1-a)*u-15.32*a+.345*np.sin((row*.621+8.7*a))*np.sin(pi*a)
            # Keep stone past the structural box so no sheet panels poke through the
            # weathered face as the upper part of the ridge recedes.
            if h<14.8:
                shell=-17.733-.155*np.sin(row*1.27+h*1.84)-.168*np.sin(row*.86-h*.71)
                u-=max(0,u-shell)*min(1,(14.8-h)/1.64)
            points.append((u,sy,h))
    faces=[]
    for i in range(len(sx)-1):
        yy=.5*(sx[i]+sx[i+1])
        for j in range(rows-1):
            if abs(yy)<11.51 and j<=21:continue
            u=i*rows+j
            faces.append((u,u+1,u+rows+1,u+rows))
    mesh(points,faces,granite,True)
    for yy in [-11.9,11.9]:
        box((-16.901,yy,3.91),(.096,.87,8.019),granite)
    box((-16.932,0,8.79),(.136,23.41,1.784),iron)
    for k in range(315):
        xx=random.uniform(-14.1,33)
        yy=random.uniform(-248,74)
        hit=bed.ray_cast((xx,yy,180),(0,0,-1))[0]
        zz=hit.z if hit else -9
        size=random.triangular(.53,3.88,1.27)
        if k%4:
            prop(random.choice(stones[:-1]),(xx,yy,zz-size*.71),random.uniform(0,tau),height=size)
        else:
            prop(random.choice(plants),(xx,yy,zz-.38),random.uniform(0,tau),height=random.uniform(.31,.78))

def strata(ob):
    # Align the triplanar sample to world coordinates across sloped and vertical faces.
    ob.data.transform(ob.matrix_world)
    ob.matrix_world=Matrix.Identity(4)
    return ob

def portal(opened,idx):
    # Local Y runs into the mountain. A pale rough face is mechanically segmented.
    span=11.36 if idx==1 else 10.48
    angle=-.503
    for side in [-1,1]:
        x=side*(span+.502)
        # The face tapers to the spring line and cannot project into the useful bay.
        q=[(-4.67,-.31),(-.013,-.31),(-.013,8.683),(-.162,8.683)]
        v=[(x+i*.5,y,z) for i in [-1,1] for y,z in q]
        strata(mesh(v,[(3,2,1,0),(4,5,6,7),*quads(4,2,True)],granite,bevel=.018))
        with group((x,-4.68,0),(angle,0,0)):
            box((-side*.472,-.025,4.715),(.13,.19,9.77),iron,.012)
            for i in range(7):
                strata(box((0,-.047,i*1.39+.5),(.848,.296,1.376),granite,.019))
        if opened:
            for h in [.673,1.773,2.87,5.213,6.334]:
                d=4.52-.54*h
                box((x-side*.493,-d*.5,h),(.164,d,.101),iron,.008)
            box((x-side*.515,-1.107,4.033),(.116,1.977,1.63),BAND,.014)
            sign('CAUTION',(x-side*.579,-1.078,4.228),.277,yellow,rot=(pi/2,0,-side*pi/2),width=.79)
            sign('KEEP CLEAR',(x-side*.579,-1.078,3.851),.192,stencil,rot=(pi/2,0,-side*pi/2))
            for h in [3.23,4.834]:
                box((x-side*.545,-1.107,h),(.096,1.94,.031),steel)
            tube((side*11.219,-3.307,.01),(side*11.219,-3.307,2.818),.039,iron)
            beacon(side*11.219,-3.307,2.768)
            for k in range(3):
                dx=side*(11.08-k*.65)
                cyl((dx,-4.827,.48),.084,.997,yellow,24,bevel=.014)
                for t in [.243,.49,.737]:cyl((dx,-4.827,t),.085,.126,black)
            box((x-side*.49,-.639,2.011),(.163,.314,.296),steel,.027)
            box((x-side*.587,-.641,2.064),(.065,.168,.115),red,.006)
    # A few lengths of the slatted door stay visible above the lintel.
    strata(box((0,-.161,10.824),(span*2+1.426,.31,5.536),roofrock))
    for k in range(6):
        bottom=8.053+k*.628
        strata(box((0,k*.051-.373,bottom+.31),(span*2+1.279,.847,.617),granite,.012))
        for w in range(-11,12,3):
            box((w,.051*k-.798,bottom+.32),(.041,.026,.53),iron)
    for j in range(int(span*2)+1):
        size=random.uniform(.38,1.44)
        prop(random.choice(stones[:-1]),(-span+j,-.333+random.uniform(-.23,.373),10.95+random.uniform(-.53,.78)),random.random()*tau,height=size)
    if opened:
        box((0,-.46,7.921),(23.56,.379,.285),iron,.024)
        for j in range(-4,5):box((j*2.75,-.59,7.937),(.256,.194,.323),steel)
        for j in [-2,-1,0,1,2]:
            box((j*4.006,-.616,7.915),(2.304,.19,.162),iron,.013)
            box((j*4.006,-.72,7.907),(2.171,.041,.072),fluor)
            lamp((j*4.006,-.74,7.808),106,'a9dcff',2.18,(j*4.006,-3,.94),.147)
        return
    with group((0,-4.536,-.216),(angle,0,0)):
        box((0,.17,4.862),(2*span,.458,10.25),iron)
        for k in range(13):
            z=(k+.5)*.758
            strata(box((0,-.072,z),(2*span-.021,.233,.745),granite,.008))
            box((0,-.181,z-.365),(2*span,.022,.047),carbon)
            if k%3==0:
                strata(box((0,-.215,z-.335),(2*span,.064,.034),darkrock))
        for signx in [-1,1]:
            x=signx*(span-1.315)
            for dx in [-.514,.514]:
                box((x+dx,-.2,1.338),(.042,.029,2.551),iron)
            for z in [.093,2.606]:
                box((x,-.215,z),(1.049,.054,.059),iron)
            box((x+.337,-.222,1.344),(.104,.089,.248),carbon,.012)
    for i in range(-4,5):
        strata(box((i*2.32,-6.62,-.16),(2.295,3.55,.261),pavement,.017))

def flora():
    # Rock falls on the shoulders between doors.
    for k in range(-8,2):
        mid=k*36-18
        for i in range(36):
            y=mid+random.uniform(-5.1,5.1)
            h=random.triangular(.16,4.57,1.86)
            prop(random.choice(stones[:-1]),((-25.48 if mid<0 else -21.902)+random.triangular(-2.23,2.28),y,-.25-random.uniform(.018,.47)*h),random.random()*tau,height=h)
        for i in range(23):
            prop(random.choice(plants),((-25.14 if mid<0 else -21.43)+random.uniform(-4.24,1.2),mid+random.uniform(-6.65,6.65),-.298),random.random()*tau,height=random.uniform(.25,.79))
    for i in range(787):
        x,y=random.uniform(-130,-26),random.uniform(-197,118)
        # Kept clear for the approach and the test hover.
        if -80<x<-32 and y>-100 and y<76:continue
        a=random.uniform(0,tau)
        if i%4==0:
            prop(random.choice(stones),(x,y,-.31),a,height=random.uniform(.13,.56))
        else:prop(random.choice(plants),(x,y,-.27),a,height=random.uniform(.13,.51))

def apron_floor(cones=True):
    # Apron meets earthen access road. The lake continues unpaved.
    for i in range(7):
        for j in range(6):
            y=(j-2.5)*5.221
            x=-27.27-4.178*i
            box((x,y,-.234-i*.031),(4.158,5.184,.41),pavement,.027)
            for d in [-1,1]:
                z=-.031-i*.031
                box((x+2.04*d,y,z),(.024,5.181,.008),iron)
                box((x,y+d*2.572,z),(4.143,.026,.008),iron)
            if j in [1,4]:
                box((x,y,-.027-i*.031),(4.18,.083,.005),road_yellow,.002)
        if cones and i%2==0:
            for k in [-1,1]:
                with group((x,k*8.13,-.029-i*.031)):cone(0,0,.916)
    # Thin, scuffed expansion joints and inspection markings.
    for k in range(5):
        for j in [-1,1]:
            x=-26.424-4.178*k
            z=-.027-.031*k
            box((x,.474*j,z),(.828,.069,.006),ivory)
            box((x+(.41 if k%2==0 else -.415),.556*j,z),(.063,.212,.006),ivory)
            for d in [5.284,10.396]:
                cyl((x-1.52,d*j,z-.001),.116,.018,iron)
    # A dashed warning stripe crosses the edge of the concrete.
    for j in range(-12,13):
        box((-25.41,j*.724,-.023),(.134,.50,.012),road_yellow)
    box((-43,-62,-.328),(12,272,.194),mantle)
    for x in [-46.49,-44.681,-40.967,-39.091]:
        box((x,-33,-.307),(.354,218,.162),tread)
    box((-23.715,-11.03,-.171),(2.88,4.58,.286),pavement)

def field(twilight=False):
    apron_floor()
    # A scattering of stones at the foot of the grade.
    for i in range(87):
        x=random.uniform(-57,-24)
        y=random.choice([-1,1])*random.uniform(15.93,27.75)
        if -49.6<x<-36.48:continue
        item=random.choice(plants+stones)
        prop(item,(x,y,-.27),random.uniform(0,tau),height=random.uniform(.106,.411))
    for y in [-16.65,-12.05,17.16,24.63]:
        x=(-26 if y<0 else -23.14)-random.uniform(-1.34,1.92)
        if abs(y)<13.3:continue
        for k in range(14):
            prop(random.choice(stones[:-1]),(x+random.random()*3,y+random.random()*2-.3,-.25),random.random()*tau,height=random.uniform(.43,1.7))
        for k in range(7):
            prop(random.choice(plants),(x-1.9,y+.53*k-.26,-.292),random.random()*tau,height=random.uniform(.18,.56))
    # Site coach, unoccupied
    box((-33.942,23.918,-.388),(7.2,16.371,.316),mantle)
    shuttle.build((-33.942,23.918,-.23),radians(-95))
    for y in [18.04,29.9]:
        with group((-33.942,y,-.231)):cone(0,0,.98)
    for s in [-1,1]:
        for k in range(2):
            with group((-34.478-1.62*k,s*12.197,-.081)):
                prop('wooden_military_crate',(0,0,0),-.219)
                prop('wooden_military_crate',(-.013,.536,0),-.219)
                if k==0:prop('wooden_military_crate',(.081,.206,.465),.18)
        for j in range(4):
            x=-30.1-6.3*j
            with group((x,15.697*s,-.251)):
                cyl((0,0,.45),.061,.9,steel)
                cyl((0,0,.97),.084,.139,orange)
                cyl((0,0,1.073),.079,.081,ivory)
    # Floodlights and a low perimeter safety rail.
    whiteglass=paint('Mercury vapour lamps','e2f4ff',.14,.28,31) if twilight else ivory
    if twilight:
        amber=paint('Apron locator','ff813a',.09,.29,38.)
        for k in [-1,1]:
            for n in range(4):
                x=-30.1-6.3*n
                cyl((x,k*15.697,.822),.081,.093,amber)
                lamp((x,k*15.697,.943),15.93,'ff842e',.165,(x,k*14.707,.025),.113)
            lamp((-18.7,11.2*k,5.8),739,'ffc26e',1.304,(-28,8*k,.5),.58,2.12)
    for y in [-126,-89,-53,-30.687,32.894,63.71]:
        with group((-32.328,y,-.239)):
            cyl((0,0,.417),.286,.829,PANEL,12,bevel=.033)
            tube((0,0,.793),(0,0,9.69),.124,steel,rr=.067)
            for j in [-1,1]:
                box((.0,.606*j,9.357),(.09,1.37,.085),iron)
                for d in [1.16,.52]:
                    box((-.127,d*j,9.405),(.354,.569,.375),iron,.027,(0,-.312,0))
                    box((-.293,d*j,9.341),(.043,.524,.317),whiteglass,.014,(0,-.312,0))
            if twilight and abs(y)<50:
                lamp((-.406,0,9.081),2055,'def0ff',2.838,(-7.66,-y*.773,-.22),.584,1.822)
            prop('power_box_01',(.27,0,.28),pi/2)
    for y in [14.1,-14.13]:
        for x in [-23.4,-25.62,-27.82]:
            cyl((x,y,.197),.083,.835,yellow)
        for h in [.641,.294]:
            tube((-23.4,y,h),(-27.824,y,h),.042,yellow)
    for k in range(2):
        with group((-31.18,12.98,-.18),(0,0,pi*.32)):
            flightcase((0,1.02*k,0),.174*k)
    for i in range(3):
        with group((-24.9,-9.12+i*.65,-.04)):
            prop('barrel_03',(0,0,0),.412*i)
    for hand in [-1,1]:
        for j in range(2):
            x=-36.1-j*1.36
            h=-.126-.006*j
            prop('barrel_03',(x,hand*12.19,h),-.212*j)
            prop('barrel_03',(x+.12,hand*12.94,h),.76*j)
        with group((-35.48,hand*11.973,-.085)):
            flightcase((0,-.78*hand,0),.227)
    # Low scrub breaks up the seam between concrete and desert.
    for j in range(92):
        x,y=random.uniform(-29.6,-17.4),random.uniform(-17.61,-12.91)
        if y>-14 and x<-22:continue
        prop(random.choice(plants),(x,y,-.29),random.random()*tau,height=random.uniform(.117,.568))
    for j in range(7):
        x,y=-28.954+j*1.28,16.567
        prop(random.choice(plants),(x,y,-.274),random.random()*tau,height=random.uniform(.171,.393))
    # The other bays have separate aprons. They fade into the hillside.
    for i in range(-8,0,-1):
        box((-30.86,36*i,-.281),(14.413,21,.148),pavement,.031)

def construct(twilight=False):
    prepare()
    rng=random.getstate()
    random.seed(3761)
    mountain()
    for i in range(9):
        with group((-16.8,-36*i,0),(0,0,-pi/2)):
            portal(i==0,i+1)
    field(twilight)
    flora()
    random.setstate(rng)
