"""Cabin and subfloor. Local +X points out through the side opening."""
from stage import *
from sport import inside, honey, shaft, window, ENTRY, DECK, MOUTH, passage

HEIGHT=1.996
HATCH=(-1.66,1.29)
HOLE=.3048
WALL_R=3.61
CHAMBERS=6
A=pi/CHAMBERS
panel=paint('Pewter recess','767f81',.67,.34)
anodized=paint('Darkened pewter','525d61',.69,.393)
film=paint('Polished pewter','929a9d',.83,.30)
graphite=paint('Emitter plates','26292b',.54,.291)
liner=paint('Emitter liner','171a1d',.29,.41)
ink=paint('Imagined symbols','beefff',.1,.22,2.51)
scan=paint('Arch edge','3babe9',.24,.23,2.1)
screen=paint('Blue strip','123595',.55,.46,.96)

def reactor(demo=False):
    # 18 inch square base, hemispherical cap. Everything underneath is exhibit design.
    box((0,0,.03175),(.4572,.4572,.0635),film,.022)
    lathe([(.187,.051),(.176,.061),(.149,.063),(.142,.076),(.138,.081),(.117,.088)],shaft,88,caps=True)
    lathe([(.128*cos(a)+.00001,.087+.128*sin(a)) for a in np.linspace(0,pi/2,32)],film,88,caps=True)
    if not demo:
        # Vendittelli describes a 3-inch tube flaring over the dome. The
        # contact skirt and upper fillet are our interpretation.
        lathe([(.108,.149),(.109,.155),(.098,.166),(.081,.184),(.059,.213),(.048,.236),
               (.041,.286),(.0381,.369),(.0381,1.598),(.043,1.73),(.053,1.81),
               (.064,1.90),(.085,1.944),(.115,1.972),(.191,1.997),(.239,2.011)],shaft,64,caps=True)

def waveguides():
    for t in pi+np.arange(3)*tau/3:
        with group(rot=(0,0,t)):
            with group((1.91,0,0),name='Amplifier heads'):
                ob=box((0,0,.129),(.586,.513,.287),inside,.091)
                ob.modifiers[0].segments=12
                for poly in ob.data.polygons:poly.use_smooth=True
            with group((1.91,0,-.054),name='Emitters'):
                lathe([(.071,-.302),(.072,-.211),(.078,-.195),(.083,-.153),(.101,-.123),(.15,-.090),(.215,-.074)],inside,72,caps=True)
                ball((0,0,-.274),.101,film,48)
                with group((0,0,-.286),(0,radians(-5),0)):
                    cylinder_unit()

def cylinder_unit():
    # Lazar, Art Bell (1997), 1:46:11 and 2:12:41. The 2 × 4 ft emitter
    # has a dark plated exterior and a hollow bore. The plate count, reveal
    # widths, retaining lips, tilt and exact section are exhibit choices.
    profile=[(.006,-.033),(.232,-.033),(.261,-.043),(.276,-.061),(.280,-.091),
             (.28,-1.188),(.277,-1.209),(.279,-1.217),(.285,-1.2192),
             (.292,-1.2192),(.298,-1.214),(.301,-1.206),(.301,-1.183),
             (.297,-1.176),(.297,-.077),(.302,-.066),(.302,-.043),(.294,-.029),
             (.261,-.011),(.123,-.004),(.093,0),(.006,0)]
    lathe(profile,liner,96,caps=True)
    for z in (-1.186,-.051):
        ring((0,0,z),.301,.002,anodized,n=72)
    for i in range(12):
        a=i*tau/12
        lathe([(.298,-1.177),(.302,-1.175),(.3048,-1.17),(.3048,-.078),
               (.303,-.075),(.298,-.071)],graphite,11,span=(a+.004,a+tau/12-.004))
    # In the filmmaker's account, the support projects into the shell.
    cyl((0,0,-.154),.037,.302,anodized,48,bevel=.005)

def seat():
    # Smooth superelliptical sections produce a small single-piece seat, including its stem.
    rings=[(.00,.244,.23,.00,0),(.017,.188,.164,0,0),(.049,.137,.117,.009,0),
           (.094,.123,.098,.02,0),(.145,.126,.106,.028,.025),(.196,.149,.153,.021,.056),
           (.231,.195,.202,.009,.087),(.259,.231,.225,.002,.091),(.29,.237,.23,.001,.085),
           (.311,.229,.219,.002,.089),(.323,.203,.183,-.009,.09),(.328,.186,.131,-.027,.04),
           (.327,.149,.094,-.049,.021),(.326,.023,.016,-.071,0)]
    def loft(seq):
        pts=[]
        for z,w,d,dx,wrap in seq:
            for t in np.linspace(0,tau,48,endpoint=False):
                x=dx+d*np.sign(cos(t))*abs(cos(t))**.636
                y=w*np.sign(sin(t))*abs(sin(t))**.65
                level=z+wrap*abs(sin(t))**3
                # Nominal 18 in seat / 24 in back from the JFI drawing notes.
                h=.4572*min(1,level/.326)+.1524*max(0,(level-.326)/.408)
                pts.append((x*.86,y*.965,h))
        f=quads(48,len(seq),True)
        f+=[tuple(range(47,-1,-1)),tuple(range(len(pts)-48,len(pts)))]
        m=mesh(pts,f,inside,True)
        sub=m.modifiers.new('Round fillet','SUBSURF')
        sub.levels=1
        sub.render_levels=2
    loft(rings)
    loft([(.206,.103,.031,.129,0),(.24,.165,.051,.137,0),(.309,.213,.072,.161,.012),
          (.394,.206,.069,.185,0),(.488,.182,.059,.215,0),(.645,.176,.054,.239,0),
          (.695,.16,.049,.243,0),(.726,.122,.036,.246,0),(.734,.026,.021,.249,0)])

def furnishings():
    with group((0,0,.001),name='Reactor'):
        reactor()
    # The backs are on the +X side of the loft. All three faces therefore
    # point along local +Y, to the right of someone entering through +X.
    # Common direction from the 1997 Bell interview, heading inferred.
    for a in [pi/3,pi,5*pi/3]:
        with group((.987*cos(a),.987*sin(a),0),(0,0,-pi/2),name='Seats'):
            seat()
    waveguides()

def deck():
    # Parameterise both boundaries about the same ray from the hatch center.
    # This gives a watertight hole without boolean seams in the reflective floor.
    n=240
    rows=[(HOLE,-.118),(HOLE,-.039),(HOLE+.005,-.014),(HOLE+.018,-.004),(HOLE+.04,0),(HOLE+.12,0),(None,0)]
    a,b=HATCH
    verts=[]
    for radius,z in rows:
        for theta in np.linspace(0,tau,n,endpoint=False):
            c,s=cos(theta),sin(theta)
            d=a*c+b*s
            t=radius or -d+sqrt(d*d+3.652**2-a*a-b*b)
            verts.append((a+t*c,b+t*s,z))
    ob=mesh(verts,quads(n,len(rows),True,True),inside,True)
    # Underfloor ceiling follows the same aperture.
    verts=[]
    for r in [HOLE,3.699]:
        for theta in np.linspace(0,tau,n,endpoint=False):
            c,s=cos(theta),sin(theta)
            d=a*c+b*s
            t=r if r==HOLE else -d+sqrt(d*d+r**2-a*a-b*b)
            verts.append((a+t*c,b+t*s,-.118))
    mesh(verts,quads(n,2,True),anodized,True)
    with group(name='Lower lining'):
        lathe([(.002,-1.742),(1.68,-1.735),(2.12,-1.65),(2.73,-1.471),(3.34,-1.368),
           (3.581,-1.22),(3.657,-1.01),(3.697,-.48),(3.7,-.11)],inside,180,caps=False,rev=True)

def honeycomb(opened=False):
    # Real hexagonal cell walls with a thin rolled edge.
    radius=.0223
    pts,faces=[],[]
    x0,y0=HATCH
    for i in range(-11,12):
        for j in range(-10,11):
            x=radius*1.5*i
            y=radius*sqrt(3)*(j+(i%2)*.5)
            if x*x+y*y>(HOLE+.018)**2:continue
            start=len(pts)
            for r,z in [(radius,-.083),(radius,-.005),(radius-.003,-.005),(radius-.003,-.083)]:
                for a in np.arange(6)*pi/3:
                    px=x+r*cos(a)
                    if opened:px=-HOLE+(px+HOLE)*.109
                    pts.append((x0+px,y0+y+r*sin(a),z))
            faces.extend([tuple(i+start for i in f) for f in quads(6,4,True)])
    mesh(pts,faces,honey)
    ring((x0,y0,-.01),HOLE+.005,.008,film,n=96)

def arch_graphic():
    # A narrow patch of original ellipse-and-dot glyphs. These convey no information.
    box((-3.48,.945,.792),(.04,.389,1.08),screen,.026)
    rng=random.Random(51)
    for i in range(16):
        z=.298+.064*i
        for k in range(5):
            y=.806+.066*k
            if rng.random()>.24:
                v=[(-3.458,y+.016*cos(t)+(-1)**i*.008*sin(t),z+.022*sin(t)) for t in np.linspace(0,tau,17)]
                cable(v,.0023,ink,False)
                if rng.random()>.51:ball((-3.458,y,z),.004,ink,8)
    # The traveling highlight is projected at runtime by src/systems.ts.
    lamp((-3.402,1.01,.85),.61,'47bfff',.47,(-1.14,1.3,.6),.14)

def vault(clear=False,lod=1):
    # A single, tangent-continuous ceiling across six vaulted recesses.
    n=48
    module=2*A
    verts=[]
    faces=[]
    feature=[]
    gate=[]
    for i in range(n*CHAMBERS):
        a=(i/n-.5)*module
        v=abs((i%n)/n*2-1)
        pilaster=np.exp(-((1-v)/.214)**2)
        side=3.785-.936*pilaster
        top=1.576-.119*v**2-.82*pilaster
        profile=[(side-.47,-.014),(side-.386,.002),(side-.28,.018),(side-.19,.047),
                 (side-.116,.096),(side-.059,.16),(side-.019,.23),(side-.003,top*.403),
                 (side,top*.56),(side-.019,top*.68),(side-.071,top*.79),(side-.16,top*.891),
                 (side-.307,top*.961),(side-.481,top),
                 (3.044-.865*pilaster,1.645-.71*pilaster-.076*v**2),
                 (2.821-.725*pilaster,1.702-.552*pilaster-.059*v**2),
                 (2.566-.564*pilaster,1.763-.348*pilaster-.043*v**2),
                 (2.27-.375*pilaster,1.825-.195*pilaster-.028*v**2),
                 (1.81-.123*pilaster,1.886-.067*pilaster),(1.25,1.931-.008*pilaster),
                 (.72,1.973),(.456,1.983),(.195,HEIGHT),(.001,HEIGHT)]
        verts.extend((r*cos(a),r*sin(a),h) for r,h in profile)
    levels=len(profile)
    for i in range(n*CHAMBERS):
        k=i//n
        t=i%n
        for j in range(levels-1):
            if k==0 and 14<=t<34 and j<13:continue
            u=i*levels+j
            b=((i+1)%(n*CHAMBERS))*levels+j
            if k==3 and 7<=t<41 and j<13:
                if clear:continue
                feature.append(len(faces))
            faces.append((u,u+1,b+1,b))
    # Weld the cutout to the same elliptical section used for the passage.
    rim=[14*levels+j for j in range(14)]
    rim+=[i*levels+13 for i in range(15,34)]
    rim+=[34*levels+j for j in range(13,-1,-1)]
    loop=rim
    for t in [.09,.205,.395,.64,.881,1]:
        layer=[]
        for i,(y,z) in zip(rim,passage(MOUTH)):
            x0,y0,z0=verts[i]
            u=t*t*(3-2*t)
            layer.append(len(verts))
            verts.append((x0+(MOUTH-x0)*t,y0+(y-y0)*u,z0+(z-z0)*u))
        for j in range(len(loop)-1):
            faces.append((loop[j],layer[j],layer[j+1],loop[j+1]))
        loop=layer
    ob=mesh(verts,faces,inside,True)
    ob.data.materials.append(window)
    for f in feature:ob.data.polygons[f].material_index=1
    if clear:arch_graphic()

def utility_lights():
    from equipment import lampstand
    # The two yellow banks are portable equipment, with cords leading out the side opening.
    for j in [-1,1]:
        lampstand((1.908,j*1.253,0),angle=(-1.15 if j==1 else -1.96),height=.799,spots=4,watts=6 if j>0 else 8,color='ffce95',tilt=-.79)
        cable([(3.935,j*.502,.01),(3.6,j*.395,.012),(3.04,j*.52,.013),(2.596,j*1.185,.013),
               (2.241,j*1.641,.015),(1.891,j*1.55,.017)],.012,black if j<0 else cadmium)
        lamp((1.07,j*1.1,1.81),11 if j>0 else 15,'ffd6a8',1.48,(0,j*.28,.22),.68)
    lamp((-1.91,1.84,1.39),3.1,'b9d7fc',.64,(-1.65,1.28,0),.24)
    lamp((-2.9,.25,1.179),7,'ffddbb',.87,(-1.72,.57,.22),.37)
    lamp((-1.79,-.65,1.81),9,'b3d6ff',1.79,(-.3,-.23,.2),.871)
    lamp((-2.639,1.048,.8),4,'99d2ff',.68,(0,.53,.83),.31)
    lamp((3.69,-.1,1.08),16,'98ccfa',1.1,(.22,.06,.39),.46)
    lamp((5.72,0,.91),9,'aecdea',.84,(6.49,.03,.01),.27)
    lamp((0,.32,-.222),12,'adcbec',.56,(.66,1.42,-1.11),.83)
    lamp((-2.25,-.76,-1.13),14,'ffd49e',.66,(0,0,-.85),.36)
    lamp((-2.34,1.58,-.18),11,'b0d6ff',.72,(-.13,1.1,-1.1),.21)
    lamp((.43,2.355,-.532),4.1,'c3dcff',.48,(-.52,-1.72,-.956),.76)
    lamp((.43,-3.39,-.956),6,'72b3ec',1.74,(-.11,1.27,-.83),.155)
    lamp((2.76,0,-.91),7,'adc8e3',.87,(0,0,-.66),.67)

def construct(clear=False,opened=False,lights=True,lod=1):
    with group((0,0,DECK),(0,0,ENTRY)):
        with group(name='Middle deck'):deck()
        with group(name='Inner arches'):vault(clear,lod)
        with group(name='Hatch'):honeycomb(opened)
        furnishings()
        if lights:
            with group(name='Portable lights'):utility_lights()
    if clear:
        for ob in scene.objects:
            if ob.get('section') in ['Upper hull','Belly']:ob.visible_camera=False
