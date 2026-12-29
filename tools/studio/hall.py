"""The S-4 bay is an original stage, using Andrews' details and Lazar's interviews."""
from stage import *
import environment
import sport

SIDE=16.8
END=18
ROOF=12.6
WALL=aged('Green-grey enamel','45575b',.33,.45,.64)
BAND=aged('Faded teal stripe','293e43',.23,.51,.51)
PANEL=rugged('Formwork','concrete_wall_009',3.9,(.72,.75,.74),.7,.006)
GIRDER=aged('Girders','343c3c',.44,.44,.65)
FASCIA=aged('Ribbed cladding','747875',.5,.54,.65)
CRANE=aged('Travelling hoist','c48320',.39,.5,.7)
GLASS=paint('Smoked wired glass','0d161e',.48,.23,coat=.18)
STRIP=paint('Fluorescent lamps','cce7ff',.02,.26,52)
hot=paint('Tungsten filament','ffd2a1',.1,.3,88)

def concrete(tint=None,study=False):
    m=paint('Workshop slab','807a71',.048,.488) if study else paint('Worn epoxy' if not tint else 'Scuffed stripe',tint or '5b6061',.065,.31)
    p=tex_co(m)
    coarse=texture(m,p,'garage_floor',scale=12.5,proj='FLAT')
    fine=texture(m,p,'concrete_floor_worn_001',scale=4.1,proj='FLAT')
    scratches=texture(m,p,'hangar_concrete_floor',scale=8.34,proj='FLAT')
    stains=noise(m,p,.225,5,.64)
    sh=ramp(m,stains,.26,1.21,.12,.74)
    cement=product(m,coarse,sh)
    cement=product(m,cement,ramp(m,fine,.53,1.43,.07,.45),.74)
    cement=product(m,cement,ramp(m,scratches,.41,1.43,.05,.46),.64)
    cement=product(m,cement,(.91,.823,.725) if study else (.45,.55,.66))
    if tint:
        wear=ramp(m,mathop(m,'ADD',mathop(m,'MULTIPLY',fine,2.2),scratches),.04,.99,.158,.212)
        pigment=product(m,tint,ramp(m,scratches,.43,1.13,.012,.052))
        cement=product(m,cement,pigment,wear,'MIX')
    wire(m,cement,bsdf(m).inputs['Base Color'])
    grain=texture(m,p,'concrete_floor_worn_001','Rough',scale=4.1,proj='FLAT')
    gloss=mathop(m,'ADD',grain,mathop(m,'MULTIPLY',stains,.78))
    # A less polished slab under the low work lights in the evening study.
    finish=ramp(m,gloss,.312,.535,.7,1.15) if study else ramp(m,gloss,.115,.377,.7,1.15)
    wire(m,finish,bsdf(m).inputs['Roughness'])
    grit=texture(m,p,'hangar_concrete_floor','Displacement',scale=8.34,proj='FLAT')
    bump(m,mathop(m,'ADD',grit,mathop(m,'MULTIPLY',fine,.31)),.007,.57)
    return m

ground=concrete()
road_yellow=concrete('ffb321')
road_white=concrete('e5dec6')

def floor(study=False):
    box((0,0,-.14),(33.6,36,.275),ground)
    for x in range(-15,16,5):
        box((x,0,-.002),( .014,36,.0016),carbon)
    for y in range(-15,16,5):
        box((0,y,-.002),(33.6,.014,.0016),carbon)
    for side in [-1,1]:
        if not study:
            # Painted safety box, a central towing lane and broken marks.
            box((side*9,0,.0001),(.115,19.1,.002),road_yellow)
            box((0,side*9.5,.0001),(18,.115,.002),road_yellow)
            box((side*1.62,side*13.75,.001),(.109,8.5,.002),road_yellow)
            box((-12.84,side*8.2,.001),(7.61,.15,.002),road_yellow)
            box((side*12.85,0,.0002),(.084,36,.002),road_white)
            for i in range(18):
                box((side*9.33,-8.5+i,.001),(.07,.52,.002),road_white)
        for i in range(-3,4):
            for v in [-1,1]:
                x=side*7.48
                y=i*4.65
                if v<0:x,y=y,x
                if abs(y)>17:continue
                cyl((x,y,-.004),.104,.011,carbon)
                ring((x,y,.001),.091,.005,steel,n=24)
                ring((x,y,.001),.055,.012,iron,n=24)
                box((x,y,.009),(.026,.125,.015),steel,.003)
        if study:continue
        for y in range(11,18,2):
            box((0,y*side,.0002),(.11,.63,.001),road_white)
    if study:return
    for sign_y in [-1,1]:
        for k in range(-8,9):
            if abs(k)>2:
                box((k,sign_y*9.82,.0002),(.17,.54,.002),road_yellow,rot=(0,0,pi/4))
    for k in range(-4,5):
        box((-15.52,k*2,.001),(.09,1.22,.003),steel)
    for k in range(-34,35):
        box((-15.51,k*.26,.004),(.113,.018,.004),carbon)
    for y in [-9.78,9.78]:
        sign('KEEP CLEAR',(0,y,.003),.31,road_yellow,rot=ZERO,width=.81,spacing=1.22)

def corrugated(x,y,z,w,h,mat,pitch=.15,depth=.054):
    # Normals face toward local -Y.
    pts=[]
    n=round(w/pitch)
    for u in range(n):
        for j,d in [(0,0),(.22,0),(.33,1),(.86,1),(.98,0)]:
            pts.append((x-w/2+w*(u+j)/n,y-depth*d))
    pts.append((x+w/2,y))
    mesh([(px,py,z+sgn*h/2) for sgn in [-1,1] for px,py in pts],quads(len(pts),2),mat)

def wall_light(x,y,z,cold=False,size=1,lit=True):
    with group((x,y,z),scale=size):
        box((0,0,0),(1.25,.29,.26),carbon,.025)
        box((0,-.132,-.08),(1.12,.13,.11),STRIP if cold else tungsten,.024)
        for i in [-1,1]:box((i*.57,-.16,-.07),(.032,.09,.14),iron)
        if lit:lamp((0,-.27,-.15),206,'b7deff' if cold else 'ffab54',1.2,(0,-1,-3),.22,2.5)

def beacon(x,y,z,lit=True):
    box((x,y,z),(.28,.48,.12),carbon,.02)
    cyl((x,y-.1,z+.094),.098,.113,black)
    cyl((x,y-.1,z+.224),.082,.18,pilot if lit else red,bevel=.024)
    ring((x,y-.1,z+.169),.085,.009,iron)
    if lit:lamp((x,y-.15,z+.24),7,'ff3214',.09)

def rail(a,b,y,z,spacing=1.63,color=ochre):
    n=max(1,round((b-a)/spacing))
    for x in np.linspace(a,b,n+1):
        tube((x,y,z),(x,y,z+1.12),.034,color)
        box((x,y,z+.03),(.118,.118,.06),iron)
    for h in [.54,1.12]:tube((a-.031,y,z+h),(b+.031,y,z+h),.034,color)

def catwalk(a,b,y,z=5.1):
    box(((a+b)*.5,y-.79,z-.138),(b-a,1.57,.25),iron,.012)
    box(((a+b)*.5,y-1.58,z-.063),(b-a,.038,.17),ochre)
    for x in np.linspace(a+.5,b-.5,max(2,round((b-a)/2))):
        linebox((x,y,z-1.15),(x,y-1.48,z-.23),.12,GIRDER)
        box((x,y-.84,z-.24),(.14,1.7,.15),GIRDER)
    rail(a,b,y-1.52,z)
    for x in [a,b]:
        for h in [.54,1.12]:tube((x,y-.05,z+h),(x,y-1.52,z+h),.031,ochre)
    for x in np.arange(a+.7,b,5.15):
        wall_light(x,y-1.03,z-.39,cold=False,size=1.15)

def column(x,y,h=ROOF):
    box((x,y-.28,h/2),(.64,.59,h),GIRDER)
    for yy in [y-.07,y-.58]:
        box((x,yy,h/2),(.82,.062,h),iron,.01)
    for z in [1.64,4.46,8.76,11.81]:
        box((x,y-.619,z),(.53,.04,.36),iron)
        for k in [-1,1]:
            for j in [-1,1]:
                cyl((x+.198*k,y-.651,z+.12*j),.038,.04,steel,6,(pi/2,0,0))
    box((x,y-.35,.77),(.88,.83,1.55),ochre,.025)
    for z in [.28,.88,1.48]:box((x,y-.35,z),(.89,.84,.19),carbon)

def personnel(x,y,z,number=''):
    with group((x,y,z)):
        box((0,0,1.25),(1.52,.19,2.52),GIRDER,.022)
        box((0,-.11,1.185),(1.31,.06,2.37),WALL,.016)
        box((0,-.144,.17),(1.29,.01,.31),steel)
        box((0,-.158,1.04),(1.21,.096,.081),steel,.012)
        for s in [-1,1]:
            for v in [.36,1.88]:box((.655*s,-.16,v),(.065,.038,.19),steel)
        if number:sign(number,(0,-.163,1.76),.232,stencil)
        box((0,-.19,2.62),(.68,.20,.24),carbon,.015)
        sign('EXIT',(0,-.298,2.615),.151,pilot)
        lamp((0,-.41,2.56),4,'ff330e',.2)

def wicket(x,y,number):
    """A person-sized steel door set into the larger moving panel (LV26).
    The kick plate, crash bar and frame finish are exhibit details."""
    with group((x,y,0)):
        w=1.117;h=2.158
        box((0,0,h/2+.028),(w+.183,.104,h+.081),carbon,.005)
        box((0,-.055,h/2+.028),(w,.039,h),WALL,.008)
        for side in [-1,1]:
            edge=side*(w+.071)/2
            box((edge,-.071,h/2+.022),(.062,.055,h+.064),steel,.004)
            for z in [.31,1.08,1.898]:
                if side<0:box((edge+.041,-.092,z),(.074,.036,.169),iron,.003)
                else:cyl((edge,-.098,z),.007,.009,chrome,10,(pi/2,0,0))
        box((0,-.071,h+.057),(w+.13,.055,.064),steel,.004)
        box((0,-.073,.166),(w-.028,.011,.232),steel)
        box((0,-.106,1.038),(w-.115,.077,.107),GIRDER,.009)
        box((0,-.161,1.038),(w-.262,.044,.076),steel,.011)
        box((0,-.101,.031),(w+.13,.198,.047),iron,.004)
        sign(number,(0,-.082,1.64),.19,stencil,width=.84)

def baywall(back=False,study=False):
    # Partition between bays, recessed sliding door, service walkway
    box((0,.19,ROOF/2),(34,.33,ROOF),PANEL)
    box((0,-.018,2.36),(34,.069,4.72),WALL)
    box((0,-.066,1.28),(34,.04,2.56),BAND)
    box((0,-.098,2.63),(34,.035,.13),ochre)
    corrugated(0,-.011,10.7,34,3.81,FASCIA)
    for side in [-1,1]:
        x=side*4.69
        box((x,-.16,4.4),(9.32,.26,8.8),BAND)
        corrugated(x,-.31,4.4,9.27,8.67,WALL,.174)
        for k in range(6):box((x,-.393,k*1.63+.33),(9.16,.1,.099),iron)
        for k in [-4.56,-2.25,0,2.25,4.56]:
            box((x+k,-.405,4.36),(.13,.147,8.7),iron)
        box((x,-.46,1.17),(9.22,.055,2.096),BAND)
        box((x,-.50,2.3),(9.24,.039,.073),ochre)
        # Large X braces above the stripe. Keep the pedestrian frame
        # below the moving brace so the door remains visibly usable.
        for d in [-1,1]:
            linebox((x-4.46,-.511,5.562-2.821*d),(x+4.46,-.511,5.562+2.821*d),.133,steel,.087)
        if side==1:wicket(x-1.095,-.572,'12' if not back else '14')
        for z in [3.33,9.34]:
            beacon(9.27*side,-.64,z)
        for x1 in [9.77,16.22]:column(side*x1,-.04)
        personnel(12.57*side,-.093,0,'14' if back else '12')
        catwalk(10.14 if side>0 else -15.81,15.81 if side>0 else -10.14,-.11,4.43)
        if study and side==1:
            # The number on the wall comes from the public FILM preview.
            # Its position and size are choices for this interpretation.
            mark=aged('Aged limewash','c8c5ba',.088,.668,.51)
            box((12.9,-.088,6.68),(5.57,.1,3.92),WALL)
            ring((11.415,-.153,7.14),1.256,.051,mark,(pi/2,0,0),84)
            sign('41',(11.415,-.155,7.139),1.646,carbon,width=.906)
        elif not study:
            box((side*12.9,-.088,6.68),(5.57,.1,3.9),BAND)
            label=('01' if side<0 else 'S-4') if not back else ('S-4' if side<0 else '04')
            sign(label,(side*12.91,-.145,6.95),1.94,stencil,width=.87)
            sign('RESTRICTED',(side*12.9,-.147,5.68),.196,stencil,spacing=1.35)
        wall_light(side*12.84,-.32,8.73,True,1.9)
        for i in range(5):
            x=side*((15.27 if study and side==1 else 10.47)+i*.121)
            tube((x,-.17,4.4),(x,-.17,12.3),.048,steel)
        for i in range(2):
            x=side*(4.71+i*3.51)
            wall_light(x,-.94,8.87,i!=1,1.47)
        for j in range(4):
            x=side*(2.03+j*3.86)
            box((x,-.31,10.84),(3.23,.64,1.19),carbon)
            for k in range(7):
                box((x,-.682,10.36+k*.15),(3.11,.126,.045),steel,rot=(.4,0,0))
    for h in [8.51,9.32]:
        box((0,-.39,h),(19.68,1,.168),iron)
    box((0,-.50,4.37),(.12,.08,8.66),black)
    box((0,-.51,8.9),(19.6,.49,.75),GIRDER)
    for i in range(4):
        tube((-16,-.8,9.53+.15*i),(16,-.8,9.53+.15*i),.062,steel if i<3 else red)
    for x in range(-16,17,2):box((x,-.848,9.76),(.072,.11,.78),iron)

def outerwall():
    # The raised, rock-faced door leaves an opening to the playa.
    for side in [-1,1]:
        box((side*14.89,.17,6.3),(6.4,.54,12.6),PANEL)
        corrugated(side*14.89,-.12,7.72,6.4,9.4,FASCIA)
        for x in [11.86,15.81]:
            column(x*side,-.11)
        for k in range(4):
            tube((side*(11.49+k*.11),-.41,0),(side*(11.49+k*.11),-.41,9),.053,steel)
        beacon(side*11.46,-.84,3.18)
        personnel(side*13.68,-.21,0,'03')
    box((0,0,10.28),(24,.48,4.84),BAND)
    for h in np.arange(7.95,12.5,.32):box((0,-.22,h),(23.3,.21,.263),iron)
    box((0,-.12,7.9),(23.42,.82,.28),ochre)
    for x in range(-11,12,2):box((x,-.36,10.36),(.09,.1,4.86),steel)
    for x in [-9,-3,3,9]:wall_light(x,-.61,8.3,True,1.55)

def labwall():
    box((0,.24,6.3),(36,.42,12.6),PANEL)
    box((0,-.065,2.3),(36,.164,4.6),WALL)
    box((0,-.162,1.2),(36,.073,2.4),BAND)
    box((0,-.175,2.48),(36,.06,.12),ochre)
    corrugated(0,-.045,10.61,36,4.16,FASCIA)
    for x in range(-16,17,4):
        column(x,-.21)
        box((x,-.24,6.69),(3.37,.29,2.39),carbon,.038)
        box((x,-.405,6.69),(3.2,.08,2.23),GLASS,.015)
        for k in range(9):
            box((x,-.47,5.67+k*.25),(3.2,.142,.03),steel,rot=(.28,0,0))
        for w in [-.81,0,.81]:box((x+w,-.51,6.68),(.044,.12,2.29),carbon)
        wall_light(x,-.23,8.39,True)
    catwalk(-16.92,16.95,-.81,4.57)
    for x in [-13.44,-4.66,6.95,14.36]:personnel(x,-.23,0,'LAB')
    for i in range(5):
        tube((-17,-.93,8.86+.155*i),(17,-.93,8.86+.155*i),.058,steel if i!=3 else red)
    for z in [10.03,10.92]:
        tube((-17,-.84,z),(17,-.84,z),.38,steel)
        for x in np.arange(-16,17,1.1):ring((x,-.84,z),.382,.029,iron,(0,pi/2,0),24)

def build_shell(study=False):
    with group((0,END,0)):baywall(study=study)
    import annex
    annex.build()
    with group((-SIDE,0,0),(0,0,pi/2)):outerwall()
    with group((SIDE,0,0),(0,0,-pi/2)):labwall()

def roof():
    box((0,0,12.7),(34,36,.2),iron)
    for x in np.arange(-16.4,16.5,.46):box((x,0,12.53),(.139,36,.17),GIRDER)
    for i,y in enumerate(np.arange(-17.6,18,5)):
        for h in [10.93,12.31]:
            box((0,y,h),(33.6,.29,.27),GIRDER)
            for dz in [-.14,.14]:box((0,y,h+dz),(33.6,.46,.034),iron)
        for k in range(-12,12):
            x=k*1.37
            a=(x,y,11+(k%2)*1.21)
            b=(x+1.37,y,11+((k+1)%2)*1.21)
            linebox(a,b,.14,iron,.167)
            box(a,(.4,.32,.36),iron)
        for x in [-12.41,12.41]:
            box((x,y,10.81),(.22,5.09,.45),GIRDER)
    for i in range(4):
        x=-8.21+i*.27
        tube((x,-18,11.67),(x,18,11.67),.106,red if i==2 else steel)
    for y in np.arange(-16.4,17,2.5):
        for x in [-8,7.65]:
            box((x,y,11.51),(1.36,.13,.14),iron)
            for side in [-1,1]:tube((x+side*.57,y,11.5),(x+side*.57,y,12.53),.033,steel)
    for x in [7.39,7.88]:
        tube((x,-18,11.87),(x,18,11.87),.2,steel)
        for y in range(-17,18,1):ring((x,y,11.87),.20,.02,GIRDER,(pi/2,0,0),24)
    for x in [-13,-5.4,0,5.4,13]:
        for y in [-12.5,-6.65,0,6,12.5]:
            if x==0 and y in [-6.65,6,12.5]:continue
            if y==0 and abs(x)>0:continue
            h=9.83
            for x0 in [x-1.12,x+1.12]:
                tube((x0,y,h),(x0,y,12.42),.014,steel)
            box((x,y,h),(2.94,.51,.178),steel,.017)
            for v in [-.143,0,.143]:
                tube((x-1.37,y+v,h-.129),(x+1.37,y+v,h-.129),.041,STRIP,10)
            lamp((x,y,h-.215),142 if abs(x)<11 else 252,'c1e4fc',2.84,(x,y,0),.47,2.48)
    # Crane bridge, suspended feed and chain.
    for x in [-14,14]:
        box((x,0,9.52),(.49,36,.59),GIRDER)
        box((x,0,9.82),(.3,36,.13),steel)
    y=13.25
    for offset in [-.69,.69]:
        box((0,y+offset,9.2),(28.95,.48,.94),CRANE,.014)
        for z in [8.72,9.69]:box((0,y+offset,z),(28.97,.63,.078),CRANE)
        for x in range(-14,15):
            if -1<=x<=1:continue
            box((x,y+offset,9.21),(.042,.585,.91),ochre)
    sign('10 TON',(0,y-.938,9.21),.411,black,width=.88,spacing=1.05)
    box((8.55,y,8.83),(2.46,2.17,.52),iron,.03)
    for x in [8.35,8.6]:
        tube((x,y,8.67),(x,y,6.54),.024,black)
    box((8.475,y,6.44),(.46,.24,.57),yellow,.06)
    ring((8.47,y,6.05),.178,.04,carbon,(pi/2,0,0))
    for x in np.arange(-13,7.8,1.5):
        cable([(x,y-.98,8.74),(x+.75,y-.97,8.13),(x+1.5,y-.98,8.74)],.025,black)

def construct(props=True,empty=False,twilight=False,study=False,preflight=False):
    # Blender builds only one stage per process. The same materials are
    # read by the adjoining bays, the Walk export and the reflection pass.
    global WALL,BAND,ground
    if study:
        WALL=aged('Matte shop wall','aaa79e',.143,.632,.725)
        BAND=aged('Shop wainscot','757674',.214,.57,.519)
        ground=concrete(study=True)
    if props:
        for item in 'vintage_video_camera combination_wrench oil_tin small_oil_can_01 portable_welding_cart tool_cart barrel_03 wooden_military_crate industrial_storage_cart propane_tank metal_toolbox cardboard_box_01 vintage_radio_transceiver old_military_crate utility_box_02 power_box_01 security_camera_01'.split():
            prop(item,None)
    if twilight:
        # Tape 2 places the flight at twilight. Direct sun is already below the ridge.
        environment.sky('qwantani_dusk_2_puresky',159,.191)
        if not preflight:environment.terrain(blue=True)
        lamp((-14,1,5),583,'9db9ec',16,(1,-2,3),5,2.5)
    else:
        environment.sky('wasteland_clouds_puresky',141,.45)
        environment.terrain()
        environment.warm_sun(15,138,5.6)
        lamp((-14,1,5),1900,'ffcc92',16,(1,-2,3),5,2.5)

    lamp((-4.5,-5.8,.98),115,'90b9d7',3,(0,0,.58),.8,2.51,specular=0)
    lamp((5.6,-6.14,1.2),125,'ffd4a4',2,(1,0,.42),.92,2.53,specular=0)
    lamp((0,-5.8,.24),120,'e3f1ff',4.8,(0,0,.42),.19,2.34)
    lamp((-3.7,-3.7,.68),47,'ffd19a',3.8,(0,0,.33),.50,2.55)
    if not empty:
        sport.exterior()
        sport.tunnel()
    floor(study)
    build_shell(study)
    roof()
    infrastructure(study,preflight)
    if props:
        import equipment
        equipment.dress(study,preflight)
        equipment.threshold()
        equipment.inspection_unit((10.46,-7.45,0),-.85)


def infrastructure(study=False,preflight=False):
    # An inspection gallery, retro lamps and secondary services.
    for signx in [-1,1]:
        with group((0,END*signx,0),(0,0,0 if signx==1 else pi)):
            for i in range(6):
                y=-.83-i%2*.09
                z=3.26+.169*i
                if signx<0:continue
                tube((-9.02,y,z),(-6.7,y,z),.054,steel)
                tube((6.72,y,z),(9.02,y,z),.054,steel)
            for j in [-1,1]:
                if signx<0:continue
                for h in [3.42,7.14]:
                    xx=14.49 if study and j==1 and h>5 else 10.83*j
                    box((xx,-.26,h),(.71,.48,.64),iron,.027)
                    box((xx,-.517,h),(.46,.108,.41),ochre,.02)
                    for x in [-1,1]:cyl((xx+.12*x,-.6,h),.048,.062,pilot if x==1 else carbon,12,(pi/2,0,0))
                for x in [6.68,8.39]:
                    box((j*x,-.53,5.02),(.87,.18,2.78),BAND,.024)
                    for k in range(11):
                        box((j*x,-.652,3.84+.239*k),(.84,.18,.081),iron,rot=(.58,0,0))
                for x in [6.012,8.96]:
                    tube((x*j,-.64,.25),(x*j,-.64,8.34),.052,steel)
                for x in (range(6) if signx==1 else range(3,5)):
                    jx=(.91+x*1.95)*j
                    box((jx,-.64,3.02),(.236,.143,.73),ochre)
                    box((jx,-.71,3.09),(.144,.051,.51),carbon)
                    for z in [2.81,3.35]:box((jx,-.747,z),(.053,.083,.062),steel)
            for k in range(3):
                cable([(-15,-1.11-.05*k,10.28),(-10,-1.27,9.86-.18*k),(-4,-1.1,10.6),(3,-1.04,10.07-.17*k),(10,-.95,10.36),(15,-1,10.11-.1*k)],.035,wiremat)
    for j in [-1,1]:
        for k in range(2):
            x=j*(9.65+.74*k)
            tube((x,-17,10.237),(x,17,10.237),.345,steel,32)
            for y in range(-17,18):
                ring((x,y,10.237),.349,.025,iron,(pi/2,0,0),32)
            for y in [-15,-11,-7,-3,1,5,9,13]:
                box((x,y,9.847),(.871,.085,.08),GIRDER)
                for side in [-1,1]:tube((x+.381*side,y,9.88),(x+.381*side,y,11),.019,chrome)
    for x in [-10.36,-3.66,3.66,10.36]:
        for y in [-13.25,-.85,8]:
            with group((x,y,8.19 if abs(x)>8 else 8.31)):
                tube((0,0,.416),(0,0,2.62),.021,iron)
                cable([(0,.03,.42),(.05,.08,.66),(.11,.035,1.07),(.04,.041,1.79),(.07,.077,2.61)],.014,black)
                lathe([(.48,.01),(.472,.108),(.198,.297),(.153,.331),(.14,.497),(.135,.531),(.032,.565)],carbon,40,caps=True)
                for z in [.36,.395,.43,.465]:cyl((0,0,z),.16,.015,steel,28)
                ring((0,0,.011),.481,.018,iron)
                cyl((0,0,-.017),.44,.026,hot,40)
                for k in [-.3,-.155,0,.155,.3]:
                    v=sqrt(.446**2-k**2)
                    tube((k,-v,-.041),(k,v,-.041),.008,carbon,8)
                lamp((0,0,-.079),195 if abs(x)>8 else 31,'ffd6ab',.83,(0,0,-8),spread=1.85,shape='DISK')
    if not preflight:inspection_riser()
    # Hose and power drops breaking up the clear span.
    # Hose and power drops breaking up the clear span.
    for x,y in [(-11.6,7.8),(-9.49,-12.72),(13.62,1.35),(9.65,14.42)]:
        with group((x,y,0)):
            box((0,0,8.6),(.39,.39,.73),yellow,.028)
            for i in [0,.112]:
                tube((i,0,10.25),(i,0,4.576),.026,wiremat)
            cable([(0,0,4.6),(-.111,.103,3.89),(-.06,-.044,3.23),(.147,.016,2.76),(.181,.05,3.37),(.032,.063,3.66),(-.03,0,3.21),(.091,-.007,2.05)],.027,wiremat)
            box((.091,0,2.03),(.127,.155,.32),ochre,.027)

def inspection_riser():
    # A small inspection riser supports the elevated starting view.
    box((0,-15.63,.417),(2.5,1.76,.823),GIRDER,.019)
    box((0,-15.63,.843),(2.56,1.82,.059),carbon,.014)
    for j in [-1,1]:
        for i in range(4):
            box(((1.405+i*.249)*j,-15.63,.34-.104*i),(.252,1.81,.813-.208*i),iron,.006)
            box(((1.507+i*.249)*j,-15.63,.746-.209*i),(.051,1.79,.013),ochre)
        box((1.226*j,-15.63,.878),(.063,1.79,.012),ochre)
    for i in range(-5,6):
        box((i*.207,-15.63,.877),(.13,1.78,.009),black)
