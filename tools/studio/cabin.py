"""Cabin and subfloor. Local +X points out through the side opening."""
import json, math
from stage import *
from sport import inside, honey, shaft, window, ENTRY, DECK, MOUTH, passage

HEIGHT=1.996
layout=json.loads(Path(__file__).with_name('deck.json').read_text())
emitter=json.loads(Path(__file__).with_name('emitter.json').read_text())
HATCH=layout['hatch']
HOLE=layout['radius']
WALL_R=3.61
CHAMBERS=layout['bays']
APERTURE=layout['activeArch']
VIEW=tau*APERTURE/CHAMBERS
POSITIONS=tuple(map(radians,layout['stationAngles']))
A=pi/CHAMBERS
panel=paint('Pewter recess','767f81',.67,.34)
anodized=paint('Darkened pewter','525d61',.69,.393)
film=paint('Polished pewter','929a9d',.83,.30)
graphite=paint('Emitter plates','26292b',.54,.291)
liner=paint('Emitter liner','171a1d',.29,.41)
tiles=paint('Copper-colored insets','bb734a',.73,.33)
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
    for i,t in enumerate(POSITIONS):
        with group(rot=(0,0,t)):
            with group((layout['headRadius'],0,0),name='Amplifier heads'):
                ob=box((0,0,.129),(.586,.513,.287),inside,.091)
                # Preserve a selectable block in the 3D study. The end chosen
                # here is illustrative. The 1997 account does not identify it.
                if i==2:ob['study']='Inspection block'
                ob.modifiers[0].segments=12
                for poly in ob.data.polygons:poly.use_smooth=True
            with group((layout['headRadius'],0,-.054),name='Emitters'):
                lathe([(.071,-.302),(.072,-.211),(.078,-.195),(.083,-.153),(.101,-.123),(.15,-.090),(.215,-.074)],inside,72,caps=True)
                ball((0,0,-.274),.101,film,48)
                with group((0,0,-.286),(0,radians(-5),0)):
                    cylinder_unit()

def cylinder_unit():
    # Lazar, Art Bell (1997), 1:46:11 and 2:12:41. The 2 × 4 ft emitter
    # has a dark plated exterior and a hollow bore. The plate count, reveal
    # widths, retaining lips, tilt and exact section are exhibit choices.
    lathe(emitter['liner'],liner,96,caps=True)
    for z in (-1.186,-.051):
        ring((0,0,z),.301,.002,anodized,n=72)
    count,gap=emitter['plates'],emitter['gap']
    for i in range(count):
        a=i*tau/count
        lathe(emitter['plate'],graphite,11,span=(a+gap,a+tau/count-gap))
        # Lazar describes copper-colored plates on the inside in JRE #2479,
        # 1:40:24. No arrangement or material was specified. Eight short
        # inward-facing panels per sector leave the hollow center open.
        inset=emitter['insets']
        r0,r1=inset['radii']
        for j in range(inset['rows']):
            top=inset['top']-j*inset['pitch']
            end=top-inset['height']
            lathe([(r0,top),(r1,top-.004),(r1,end+.004),(r0,end)],
                  tiles,5,span=(a+inset['gap'],a+tau/count-inset['gap']))
    # In the filmmaker's account, the support projects into the shell.
    cyl((0,0,-.154),emitter['pipeRadius'],-.003-emitter['pipeEnd'],anodized,48,bevel=.005)

def seat():
    # One continuous skin, rolling from the flared root of the pedestal
    # up around the raised back into the pan. No intersecting cushion mesh.
    # Each ring is (z, half-width, half-depth, offset, back lift, side lift).
    rings=[
        (-.004,.273,.244,.000,0,0),(.000,.252,.218,.000,0,0),
        (.009,.211,.174,.000,0,0),(.037,.167,.138,.009,0,0),
        (.084,.135,.101,.018,0,0),(.144,.117,.084,.026,0,0),
        (.206,.116,.086,.033,.002,.005),(.258,.125,.103,.036,.007,.009),
        (.314,.154,.137,.029,.027,.014),(.362,.187,.171,.019,.054,.022),
        (.392,.211,.193,.009,.093,.027),(.414,.223,.205,.004,.125,.032),
        (.435,.229,.211,.002,.150,.033),(.451,.229,.212,.001,.156,.033),
        (.461,.221,.209,-.002,.150,.031),(.467,.217,.198,-.006,.141,.024),
        (.470,.208,.185,-.013,.116,.021),(.466,.191,.170,-.023,.056,.016),
        (.463,.172,.151,-.032,.020,.011),(.459,.151,.131,-.040,.006,.006),
        (.457,.117,.105,-.042,.001,.002),(.457,.055,.052,-.044,0,0),
        (.457,.019,.017,-.044,0,0)]
    n=56
    pts=[]
    for z,w,d,dx,lift,flank in rings:
        for a in np.linspace(0,tau,n,endpoint=False):
            u=math.copysign(abs(cos(a))**.68,cos(a))
            v=math.copysign(abs(sin(a))**.68,sin(a))
            back=max(0,min(1,(u-.22)/.69))
            back=back*back*(3-2*back)
            crown=back*(1-.245*v**4)
            x=dx+d*u+lift*.312*crown
            h=z+lift*crown+flank*v**4
            pts.append((x,w*v,h))
    faces=quads(n,len(rings),True)
    faces+=[tuple(range(n-1,-1,-1)),tuple(range(len(pts)-n,len(pts)))]
    skin=mesh(pts,faces,inside,True)
    sub=skin.modifiers.new('Continuous curve','SUBSURF')
    sub.levels=1
    sub.render_levels=2

def furnishings():
    with group((0,0,.001),name='Reactor'):
        reactor()
    # In the Bell interview the seats face one way. In the archive they
    # face the same arch. Align our forward axis with the right-hand arch.
    # The aft seat looks past the post, the other two are offset either side.
    radius=layout['seatRadius']
    for a in POSITIONS:
        with group((radius*cos(a),radius*sin(a),0),(0,0,VIEW-pi),name='Seats'):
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
    radius=layout['cell']
    pts,faces=[],[]
    x0,y0=HATCH
    for i in range(-11,12):
        for j in range(-10,11):
            x=radius*1.5*i
            y=radius*sqrt(3)*(j+(i%2)*.5)
            if x*x+y*y>(HOLE+.018)**2:continue
            # The notch described at 2:10:36 in the 1997 interview. Its
            # dimensions are illustrative. It is open through the cells.
            if x>layout['notch'][0] and abs(y)<layout['notch'][1]:continue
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
    sym=layout['symbols']
    x,y0,z0=sym['x'],sym['y'],sym['z']
    box((x,y0,z0),(.024,sym['width'],sym['height']),screen,.011)
    rng=random.Random(51)
    for i in range(16):
        z=.298+.064*i
        for k in range(5):
            y=y0+.066*(k-2)
            if rng.random()>.24:
                v=[(x+.016,y+.016*cos(t)+(-1)**i*.008*sin(t),z+.022*sin(t)) for t in np.linspace(0,tau,17)]
                cable(v,.0023,ink,False)
                if rng.random()>.51:ball((x+.016,y,z),.004,ink,8)
    # The traveling highlight is projected at runtime by src/systems.ts.
    lamp((x+.036,y0,.85),1.21,'47bfff',.47,(-1.14,1.3,.6),.14)

def vault(clear=False,lod=1,marks=True,blue=False):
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
            if k==APERTURE and 7<=t<41 and j<13:
                # The later description makes one half opaque blue. Keep
                # that half of the actual curved arch to receive the light.
                if clear and not (blue and t<24):continue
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
    ob.data.materials.append(paint('Opaque blue','1656ba',.18,.405,.576) if blue else window)
    for f in feature:ob.data.polygons[f].material_index=1
    if blue:
        # The independently drawn dark symbols tilt in this opening at runtime.
        with group(rot=(0,0,VIEW-pi)):
            lamp((-3.18,.61,.75),1.82,'367de9',.78,(-1.21,.4,.83),.76)
    elif clear and marks:
        with group(rot=(0,0,VIEW-pi)):arch_graphic()

def utility_lights(lod,fill_light=True):
    from equipment import lampstand
    # Two low portable stands behind the central assembly and to the
    # left of the offset one. Power leads run back down the entry passage.
    for i,(x,y) in enumerate(layout['lamps']):
        lampstand((x,y,.001),angle=-.443 if not i else 2.956,height=.704,spots=4,
                  watts=5.9 if not i else 5.73,color='ffe0bb' if i else 'ffcb91',tilt=-.928,halogen=True,detail=lod)
    cable([(3.935,-.502,.014),(3.55,-.438,.014),(3.16,-.528,.014),(2.703,-1.034,.011),
           (2.481,-1.542,.012),(1.956,-1.881,.012),(1.514,-2.127,.013),(1.29,-2.11,.02)],.012,black)
    cable([(3.94,.502,.014),(3.59,.425,.014),(3.04,.499,.014),(2.59,.979,.014),
           (2.13,1.42,.014),(1.68,2.064,.013),(.797,2.398,.013),(-.217,2.448,.012),
           (-1.044,2.314,.012),(-1.796,1.947,.013),(-2.307,1.23,.014),(-2.601,.84,.014),
           (-2.709,.285,.014),(-2.548,-.383,.012),(-2.528,-.767,.013),(-2.435,-.987,.026)],.011,cadmium)
    # Keep the practical lights, reflector geometry, cables, spill through the
    # hatch and material response identical in the two cabin exposures.
    if not fill_light:return
    # Simulated diffuse bounce. Keep the softboxes out of metal reflections.
    def fill(*args):
        lamp(*args,specular=0)
    lamp((1.07,1.1,1.78),7.02,'ffdda6',1.37,(0,.28,.22),.71,shape='ELLIPSE')
    lamp((1.02,-1.21,1.59),11.4,'ffcd97',1.25,(0,-.28,.22),.81,shape='ELLIPSE')
    fill((-1.91,-1.84,1.32),5.3,'c5d9fc',.64,(-1.65,-1.28,0),.24)
    lamp((-2.91,.25,1.199),5.24,'ffddb3',1.029,(-1.72,.57,.22),.47,shape='ELLIPSE')
    lamp((-1.51,-.43,1.75),10.7,'b3d6ff',2.04,(-.3,-.23,.2),.761,shape='ELLIPSE')
    lamp((-2.442,1.518,1.09),5.48,'a5cdff',.916,(0,.53,.83),.642,shape='ELLIPSE')
    lamp((3.69,-.1,1.08),16,'98ccfa',1.1,(.22,.06,.39),.46)
    lamp((5.72,0,.91),9,'aecdea',.84,(6.49,.03,.01),.27)
    # Keep the full footprint of the area source below the deck. With
    # the inclined normal its vertical span reaches above the light origin.
    lamp((0,.32,-.468),10.1,'adcbec',.56,(.66,1.42,-1.11),.561,shape='ELLIPSE')
    lamp((-2.25,-.76,-1.13),14,'ffd49e',.66,(0,0,-.85),.36)
    lamp((-2.34,1.58,-.18),11,'b0d6ff',.72,(-.13,1.1,-1.1),.21)
    lamp((.43,2.355,-.532),4.1,'c3dcff',.48,(-.52,-1.72,-.956),.76)
    lamp((.43,-3.39,-.956),6,'72b3ec',1.74,(-.11,1.27,-.83),.155)
    lamp((2.76,0,-.91),7,'adc8e3',.87,(0,0,-.66),.67)

def construct(clear=False,opened=False,lights=True,lod=1,fill_light=True,marks=True,blue=False):
    with group((0,0,DECK),(0,0,ENTRY)):
        with group(name='Middle deck'):deck()
        with group(name='Inner arches'):vault(clear,lod,marks,blue)
        with group(name='Hatch'):honeycomb(opened)
        furnishings()
        if lights:
            with group(name='Portable lights'):utility_lights(lod,fill_light)
    if clear:
        for ob in scene.objects:
            if ob.get('section') in ['Upper hull','Belly']:ob.visible_camera=False
