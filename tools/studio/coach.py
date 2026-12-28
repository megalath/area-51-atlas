"""Original shuttle interior. The stopped vehicle looks down a fictional stretch of playa."""
from stage import *
import environment
from workshop import cuboids, vent, label, FRONT, serial, flat, panel, graphite
from shuttle import enamel, fleet, rubber
from equipment import flightcase

# The real-time mesh preserves the silhouette with a lighter tessellation.
real_time=False

plastic=aged('Door cards','5e605a',.21,.54,.43,'scuffed_cement',1.9)
shadow=aged('Textured vinyl','191f22',.04,.38,.64)
ceiling=aged('Pressed alloy','abafa7',.32,.39,.31,'painted_concrete_02',1.71)
casing=aged('Coach interior blue','374b55',.13,.47,.44)
blacked=aged('Blackout panel','162a3f',.06,.64,.45,'factory_wall',1.49)
obsidian=paint('Dark windscreen','070e13',.38,.201,0,.31)
cloth=aged('Seat insert','2a4152',.04,.69,.58)
blue=aged('Textured leather','274152',.04,.43,.32)
pipe=aged('Tubular steel','98a2a5',.78,.227)
tan=aged('Warm trim','ac8558',.33,.39,.48)
ambered=paint('Side reading light','ffe1b2',.1,.3,11)
brass=aged('Yellow hand holds','d6a337',.37,.36,.52)
redled=paint('Pilot light','f36522',.23,.4,2.8)
lampglass=paint('Milk glass','f2f2d9',.16,.42,5)
clockface=paint('Instrument panel','101616',.17,.28)
mirror=paint('Aged mirror','b5c0c1',1,.115)
zipper=aged('Seam','27333a',.32,.51)
dust=aged('Dust','97856e',.07,.81,.91)
buckle=paint('Safety webbing','282421',.04,.77)

def finish():
    for m in [shadow,cloth,blue,plastic]:
        coord=tex_co(m)
        pores=noise(m,coord,302,5,.48)
        broad=noise(m,coord,7,5,.68)
        fg=mathop(m,'MULTIPLY',pores,2)
        b=bsdf(m)
        old=b.inputs['Base Color'].links[0].from_socket
        wire(m,product(m,old,product(m,fg,ramp(m,broad,.354,1.338),.76),.716),b.inputs['Base Color'])
        wire(m,ramp(m,pores,.26,.523),b.inputs['Roughness'])
        bump(m,pores,.00068,.52)
    # A thin sky-coloured side-light in the gap at the top of each screen.
    m=paint('Weatherstrip light','ffe2ad',.04,.39,8)
    return m

def superellipse(angle,a,b,e=.26):
    def s(t):return (1 if t>0 else -1)*abs(t)**e
    return a*s(cos(angle)), b*s(sin(angle))

def upholstery(w,h,d,mat,seat=False):
    n,rows=(24,10) if real_time else (96,41)
    verts=[]
    for i,a in enumerate(np.linspace(-pi/2,pi/2,rows)):
        f=max(.002,cos(a)**.29)
        y=(d/2)*(1 if a>0 else -1)*abs(sin(a))**.54
        for t in np.linspace(0,tau,n,endpoint=False):
            x,z=superellipse(t,w*f/2,h*f/2,.247)
            dent=(.00055*cos(z*61+t*10)+.00103*sin(t*4+z*22))*cos(t*4.1)*f**3
            verts.append((x*(.987+z*.083),y+dent,z))
    faces=quads(n,rows,True)+[tuple(range(n-1,-1,-1)),tuple(range((rows-1)*n,rows*n))]
    mesh(verts,faces,mat,True)
    if real_time:return
    for y in [-.27*d,.31*d]:
        path=[]
        for t in np.linspace(0,tau,94):
            x,z=superellipse(t,w*.477,h*.477,.245)
            path.append((x*(.986+z*.083),y,z))
        cable(path,.0018,zipper,False)

def seat(single=False,hand=1):
    # Local forward is the direction of the driver.
    w=.43 if single else .867
    for k in [-1,1]:
        x=k*(w/2-.093)
        box((x,0,.196),(.039,.363,.348),carbon,.012)
        box((x,0,.019),(.084,.416,.036),steel,.005)
        tube((x,-.204,.174),(x,.201,.311),.013,pipe)
    box((0,0,.367),(w,.491,.076),casing,.027)
    with group((0,0,.453),(-pi/2+.083,0,0)):
        upholstery(w-.016,.476,.111,blue,True)
    with group((0,-.199,.737),(.109,0,0)):
        upholstery(w-.021,.741,.138,blue)
        for j in ([0] if single else [-1,1]):
            with group((j*w*.243,.071,.024)):
                upholstery(.317,.456,.036,cloth)
                for k in range(4):
                    box((-.089+k*.062,.018,0),(.002,.006,.396),zipper,.001)
                with group((0,.011,.24)):
                    upholstery(.338,.163,.087,blue)
        # The aisle surface gets a textured kick panel, fasteners and seat pocket.
        box((0,-.066,-.048),(w-.079,.032,.482),casing,.014)
        box((0,-.082,.134),(w-.105,.014,.056),plastic,.006)
        for k in [-1,1]:
            for j in [-1,1]:
                cyl((k*(w/2-.063),-.089,.121*j),.005,.012,chrome,12,FRONT)
        box((0,-.099,-.114),(w-.168,.038,.173),shadow,.016)
        box((0,-.107,-.031),(w-.165,.023,.029),blue,.006)
        for x in [-1,1]:
            dx=x*(w/2-.103)
            tube((dx,.015,.311),(dx,-.048,.403),.012,pipe)
        tube((.104-w/2,-.048,.405),(w/2-.104,-.048,.405),.013,pipe)
        tube((.135-w/2,-.048,.405),(w/2-.135,-.048,.405),.017,shadow)
    x=-hand*(w/2-.017)
    tube((x,-.108,.332),(x,-.17,.563),.016,chrome)
    box((x+.025*hand,-.006,.595),(.059,.412,.049),black,.021)
    box((x,.131,.519),(.036,.047,.069),buckle,.003,(0,hand*.16,0))
    box((x,.135,.555),(.027,.029,.012),red,.004)

def dashboard():
    # The cabin is stationary. Driver's station faces the front screen.
    box((0,4.776,1.143),(2.332,.476,.349),casing,.062)
    box((-.57,4.669,1.447),(1.047,.64,.361),shadow,.081)
    box((.519,4.802,1.506),(1.133,.365,.217),enamel,.027)
    with group((-.586,4.32,1.527),(-.238,0,0)):
        box((0,0,0),(.942,.091,.248),plastic,.026)
        box((0,-.054,0),(.793,.021,.216),carbon,.011)
        for j in range(5):
            x=-.307+j*.15
            r=.076 if j in [1,2] else .051
            cyl((x,-.069,.033),r,.019,steel,36,FRONT,.004)
            cyl((x,-.082,.033),r-.009,.016,clockface,32,FRONT)
            v=random.uniform(.04,2)
            tube((x,-.094,.033),(x+r*.64*cos(v),-.094,.033+r*.63*sin(v)),.002,orange)
            for a in np.arange(11)*pi/10:
                box((x+r*.74*cos(a),-.092,.033+r*.74*sin(a)),(.0017,.001,.0046),ivory,0,(0,pi/2-a,0))
        for j in range(11):
            box((-.351+.066*j,-.073,-.068),(.048,.039,.024),black,.004)
            if j<3:box((-.351+.066*j,-.092,-.068),(.026,.004,.019),redled,.004)
    with group((-.593,4.001,1.67),(.786,0,0)):
        ring((0,0,0),.235,.017,black)
        cyl((0,0,-.059),.068,.119,carbon,24,bevel=.009)
        cyl((0,0,.004),.042,.017,ivory,24,bevel=.003)
        for k in range(3):
            a=k*tau/3
            linebox((0,0,-.036),(.235*cos(a),.235*sin(a),0),.034,black,.015,.002)
        cyl((0,0,-.298),.033,.579,steel)
    tube((-.113,3.702,.987),(-.139,3.643,1.534),.014,steel)
    ball((-.139,3.643,1.534),.034,black)
    with group((-.637,3.563,.987)):seat(True)
    # Painted steel barrier, safety rail and a clipped route card.
    for side in [-1,1]:
        x=side*.732
        y=3.104 if side<0 else 1.886
        box((x,y,1.417),(.832,.06,.86),plastic,.026)
        box((x,y-.034,1.42),(.743,.016,.746),casing,.007)
        for k in [-1,1]:
            tube((x+k*.412,y,.906),(x+k*.412,y,1.973),.019,pipe)
        tube((x-.412,y,1.964),(x+.412,y,1.964),.018,pipe)
        tube((x-.41,y,1.849),(x+.41,y,1.849),.013,brass)
        tube((side*.32,y,1.87),(side*.32,y,2.841),.019,pipe)
        if side<0:
            label('KEEP  AISLE  CLEAR',(x,y-.052,1.715),.601,.106,flat,serial,.52)
            label('NO  SMOKING',(x,y-.053,1.438),.554,.153,flat,red,.49)
    # Rear-view mirror.
    tube((0,4.869,2.735),(-.195,4.542,2.518),.014,carbon)
    with group((-.195,4.542,2.515),(.073,0,.246)):
        box((0,0,0),(.588,.043,.177),black,.019)
        box((0,-.022,0),(.555,.009,.142),mirror,.004)
    label('41 - 07',(.693,4.581,1.488),.426,.151,fleet,bone,.612)

def door():
    # The door well drops to a lower step.
    for k in [-1,1]:
        y=2.47+k*.228
        box((1.136,y,1.631),(.087,.454,2.10),carbon,.026)
        for z in [1.108,2.076]:
            box((1.086,y,z),(.056,.398,.904),rubber,.024)
            box((1.057,y,z),(.012,.329,.829),obsidian,.005)
            box((1.048,y,z),(.012,.283,.789),blacked,.004)
        tube((1.058,y,1.104),(1.058,y,2.196),.021,brass)
        for z in [1.109,2.189]:
            tube((1.058,y-.172,z),(1.058,y+.178,z),.015,pipe)
    tube((1.049,3.032,1.038),(1.049,3.032,2.724),.02,brass)
    box((.739,2.489,.976),(.833,.963,.027),graphite,.006)
    cuboids([((.491+.013*k,2.489,.991),(.007,.909,.004)) for k in range(44)],shadow)
    box((.389,2.489,.997),(.083,.952,.018),ochre,.003)
    box((1.014,2.506,2.683),(.124,1.132,.163),enamel,.027)
    sign('WATCH YOUR STEP',(.949,2.51,2.681),.071,red,rot=(pi/2,0,-pi/2))
    box((1.016,2.528,1.073),(.023,.361,.046),ambered,.007)
    lamp((.951,2.485,1.078),.336,'ff9c44',.263,(.107,2.481,.924),sy=.048)
def shade(i,side,leak):
    # Narrow seals sit in front of the rubber window gasket.
    with group((side*1.153,-4.441+.785*i,2.184),(0,0,-side*pi/2)):
        box((0,0,0),(.782,.064,1.041),plastic,.021)
        box((0,-.027,.005),(.759,.052,.99),carbon,.023)
        box((0,-.055,.006),(.717,.036,.953),black,.017)
        box((0,-.071,.011),(.674,.018,.911),obsidian,.009)
        box((0,-.076,.215),(.701,.046,.032),pipe,.005)
        if i<11:
            # A fitted opaque panel over each cabin window.
            box((0,-.101,.021),(.698,.039,.933),blacked,.016)
            for k in [-1,1]:
                box((k*.346,-.106,.012),(.018,.044,.938),shadow,.005)
                for z in [-.378,0,.387]:
                    cyl((k*.346,-.131,z),.004,.007,steel,12,FRONT)
            if i in (0,4,8,10):
                box((0,-.095,.479),(.573,.012,.003),leak)
                if side<0:lamp((0,-.14,.48),.22,'ffb367',.47,(0,-1.22,.09),.015,spread=1.83)
            box((0,-.125,-.399),(.118,.013,.041),casing,.005)
            box((0,-.142,-.4),(.047,.019,.019),rubber,.002)
        else:
            # The driver has sight of the mirrors, seen as dark glass.
            box((0,-.069,-.359),(.704,.051,.034),fleet,.008)

def rack(side):
    with group((side*.852,-.612,2.682)):
        box((0,0,0),(.575,8.038,.058),casing,.018)
        box((-side*.29,0,0),(.036,8.067,.104),pipe,.012)
        box((side*.067,0,-.043),(.42,8.066,.067),plastic,.018)
        tube((-side*.28,-4.036,.079),(-side*.28,4.031,.079),.0082,chrome)
        tube((-side*.279,-4.031,.133),(-side*.279,4.031,.133),.0062,chrome)
        for y in np.linspace(-3.998,3.998,11):
            tube((-side*.28,y,.014),(-side*.28,y,.208),.011,pipe)
            linebox((-side*.286,y,.018),(side*.199,y,.231),.045,pipe,.027,.006)
            box((side*.066,y,-.076),(.434,.021,.023),steel,.003)
            # A round reading spot and a swivelling vent.
            if y<-3.7:continue
            for j in [-1,1]:
                p=(side*.008,y+j*.148,-.094)
                cyl(p,.056,.046,iron,24,bevel=.009)
                cyl((p[0],p[1],-.113),.041,.017,black,24,bevel=.006)
                if j<0:
                    cyl((p[0],p[1],-.122),.032,.011,ambered,24,bevel=.004)
                    lamp((p[0],p[1],-.131),2.49,'ffbd7a',.092,(p[0]+.32*side,p[1]-.219,-1.76),spread=1.55,shape='DISK')
                else:
                    ball((p[0],p[1],-.121),.04,plastic,16,(1,1,.65))
                    cyl((p[0],p[1],-.146),.019,.014,shadow,16)
        for i in range(5):
            y=-3.45+i*1.629
            box((-side*.216,y,-.075),(.052,.247,.036),carbon,.007)
            box((-side*.216,y,-.095),(.039,.191,.012),lampglass,.005)

def inside(leak):
    # Floor and longitudinal anti-slip ribs.
    box((0,0,.841),(2.425,10.148,.246),shadow,.014)
    box((0,-.286,.97),(.577,9.406,.021),rubber,.004)
    cuboids([((.014*x,-.296,.983),(.008,9.316,.007)) for x in range(-19,20)],shadow)
    for side in (-1,1):
        box((side*.293,-.442,.98),(.026,8.856,.023),steel,.004)
        for n in range(21):
            cyl((side*.293,-4.765+.417*n,.993),.005,.003,graphite,8)
        box((side*1.18,0,1.332),(.117,10.056,.819),casing,.028)
        box((side*1.12,0,1.459),(.027,9.991,.405),dust,.011)
        for z in [1.075,1.219,1.648,1.691]:
            box((side*1.102,0,z),(.046,9.979,.029),pipe,.004)
        box((side*1.199,0,2.25),(.088,10.16,1.005),enamel,.023)
        box((side*1.123,0,2.789),(.251,10.054,.239),enamel,.081)
        for i in range(12):
            if side==1 and i==9:continue
            shade(i,side,leak)
        rack(side)
        # Overlapping chases along the oblong roof.
        with group((side*.646,-.034,2.832),(0,side*.235,0)):
            box((0,0,0),(.763,10.097,.064),ceiling,.024)
            for a in [-.224,.018,.273]:
                box((a,0,-.042),(.013,9.903,.019),steel,.003)
            cuboids([((.01,y,-.041),(.74,.018,.027)) for y in np.arange(-4.88,4.917,.81)],panel)
        tube((side*.302,-4.704,2.767),(side*.302,3.103,2.767),.016,pipe)
        for y in [-4.71,-2.392,0,1.88,3.11]:
            tube((side*.302,y,2.762),(side*.302,y,2.919),.009,chrome)
        for i in range(10 if side<0 else 9):
            y=-4.541+i*.758
            with group((side*.711,y,.979),name='Seat'):seat(hand=side)
    # Top, ventilation and centerline lights.
    box((0,0,2.934),(2.356,10.162,.106),ceiling,.033)
    box((0,-.043,2.877),(.578,10.0,.037),panel,.015)
    for y in [-4.329,-2.1,.223,2.388,4.146]:
        with group((0,y,2.848)):
            box((0,0,0),(.205,1.38,.056),plastic,.018)
            box((0,0,-.029),(.173,1.332,.028),pipe,.013)
            box((0,0,-.046),(.118,1.277,.021),lampglass,.008)
            for v in [-.484,.484]:
                box((0,v,-.057),(.152,.027,.015),steel,.004)
            lamp((0,0,-.064),7.8,'deecff',.121,(-.12,0,-2.27),1.198,spread=2.498)
        with group((0,y-.877,2.851),(pi/2,0,0)):
            # The opening has its grille on the underside of the panel.
            vent((0,0,0),.52,.278,9,plastic)
    # Front and rear walls.
    box((0,-5.011,1.863),(2.307,.172,2.242),plastic,.058)
    with group((0,-4.919,2.163),(0,0,pi)):
        label('EMERGENCY   EXIT',(0,0,.54),.977,.135,flat,red,.626)
        for k in [-1,1]:
            box((k*.526,-.039,.076),(.964,.068,.752),shadow,.032)
            box((k*.526,-.076,.076),(.921,.019,.691),blacked,.009)
            box((k*.957,-.108,.12),(.028,.045,.21),red,.006)
        vent((0,-.019,-.437),.889,.147,5,iron)
    box((0,5.009,2.832),(2.344,.144,.346),casing,.036)
    box((0,5.008,1.149),(2.515,.201,.921),casing,.021)
    for side in [-1,1]:
        x=side*1.08
        box((x,4.972,2.126),(.176,.192,1.344),carbon,.039)
        box((x,4.932,2.134),(.147,.215,1.287),rubber,.026)
        tube((x,4.76,2.28),(x*1.239,5.341,2.451),.016,steel)
        box((x*1.253,5.341,2.309),(.211,.086,.456),shadow,.033)
        box((x*1.253,5.299,2.309),(.187,.012,.42),mirror,.006)
        tube((side*.891,5.077,1.582),(side*.272,5.094,1.921),.011,carbon)
        linebox((side*.257,5.104,1.666),(side*.264,5.104,2.292),.021,black,.01)
    box((0,4.992,2.066),(.065,.095,1.287),carbon,.022)
    for z in [1.606,2.672]:box((0,4.988,z),(2.248,.127,.084),shadow,.023)
    label('PLEASE   REMAIN   SEATED',(0,4.928,2.739),1.168,.112,bone,serial,.681)
    dashboard()
    door()
    flightcase((.718,3.609,.997),-.113,(.649,.551,.421))
    for y in [-3.656,-.831,.714,1.48]:
        for x in [-.392,.392]:
            cyl((x,y,1.138),.037,.044,graphite,16,FRONT)
    # A warm wash over the aisle floor, supplemented by the task lights.
    lamp((.343,4.92,2.18),48,'ffd5a2',1.65,(0,-1.152,1.266),.736,spread=2.291)
    lamp((.221,-.759,2.618),5.1,'adc9e4',.38,(0,2,1.203),.286,spread=2.814)
    lamp((0,1.269,2.676),8.88,'b3c9df',.517,(0,-4,1.711),.258,spread=2.816)
    lamp((-.717,-3.981,2.43),8,'82aec6',.481,(0,2,1.79),.936,spread=2.18)
    lamp((-.512,2.141,2.484),1.07,'ffba81',.3,(-1.07,1.245,1.53),.051)

def background():
    # Warm light through the front glass. No real route or approach is modeled.
    environment.sky('wasteland_clouds_puresky',111,.67)
    environment.warm_sun(12,119,5.21,'ffba73')
    environment.terrain()
    sandy=paint('Dusty road','aa7c52',.01,.886)
    p=tex_co(sandy)
    dustcolor=texture(sandy,p,'dry_ground_rocks',scale=4.35)
    gravel=texture(sandy,p,'sandy_gravel',scale=2.53)
    spots=noise(sandy,p,.74,5,.623)
    tint=product(sandy,dustcolor,(1.8,1.607,1.326))
    tint=product(sandy,tint,product(sandy,gravel,(1.53,1.116,.741)),.32,'MIX')
    shade=node(sandy,'Attribute')
    shade.attribute_name='Rut'
    tint=product(sandy,tint,ramp(sandy,shade.outputs['Fac'],.499,1.13))
    wire(sandy,product(sandy,tint,ramp(sandy,spots,.732,1.253,.281,.78)),bsdf(sandy).inputs['Base Color'])
    bump(sandy,texture(sandy,p,'sandy_gravel','Displacement',1.663),.024,.51)
    def line(y):
        return .14*sin(y*.127)+.061*sin(.469*y)+max(y-21,0)**1.39*.033
    # Continuous paired ruts with granular shoulders that merge into the playa.
    rng=np.random.default_rng(1374)
    pts=[];values=[]
    rows=163 if real_time else 761
    offset=np.linspace(-3.51,3.51,23 if real_time else 81)
    for y in np.linspace(-6,129,rows):
        q=abs(offset)
        rut=np.exp(-((q-.87-.017*sin(y*1.94))/.219)**2)
        shoulder=np.clip(q-2.,0,1)
        z=.038-.021*rut-.09*shoulder**1.5+rng.normal(0,.0046,len(q))+.006*sin(y*.61)
        values.extend(np.clip(.89-.497*rut+.017*np.cos(23*q)+rng.normal(0,.057,len(q)),0,1))
        x=offset+line(y)+rng.normal(0,.008,len(q))*(1+1.66*shoulder)
        pts.extend(zip(x,y+np.zeros(len(x)),z))
    track=mesh(pts,quads(len(offset),rows),sandy,True)
    track.data.attributes.new('Rut','FLOAT','POINT').data.foreach_set('value',np.float32(values))

    ground=rugged('Flatland','dry_ground_rocks',5.7,(1.549,1.295,1.149),.93,.028)
    box((0,0,-.124),(366,392,.241),ground)
    for j in [-1,1]:
        for i in range(158):
            y=random.uniform(5,134)
            x=line(y)+j*random.uniform(3.09,26)
            if i%3==0:
                h=random.uniform(.12,.77)
                prop(random.choice(['shrub_01','shrub_04']),(x,y,-.08),random.uniform(0,tau),height=h)
            else:
                h=random.uniform(.046,.416)
                prop('namaqualand_boulder_04',(x,y,-h*.296),random.uniform(0,tau),height=h)
    for s in [-1,1]:
        for y in (12.812,35,69):
            x=line(y)+s*3.116
            cyl((x,y,.436),.049,.876,bone,12)
            cyl((x,y,.798),.0495,.137,ochre,12)
            cyl((x,y,.709),.0495,.061,black,12)
    for j in [-1,1]:
        for i in range(56 if real_time else 317):
            y=random.uniform(5,59)
            x=line(y)+j*random.uniform(2.188,4.87)
            r=random.uniform(.043,.192)
            ball((x,y,.006),r,ground,9,(1.,1.31,.377))
    for i in range(34 if real_time else 160):
        y=random.uniform(4.66,36)
        ball((line(y)+random.uniform(-2.,2.),y,.032),random.uniform(.021,.064),dust,8,(1.,1.26,.35))

def construct():
    for k in ['shrub_01','shrub_04','namaqualand_boulder_04']:prop(k,None)
    leak=finish()
    inside(leak)
    background()
