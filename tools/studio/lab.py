"""Original period interiors. The exhibit aligns entrances but compresses the route."""
from workshop import *
from cabin import reactor, cylinder_unit

H=3.26
WHITE=aged('Porcelain white','e2e5e1',0,.64)
slats=aged('Duct steel','6f7672',.81,.4)
oak=aged('Cork','9f714f',.04,.82,.65,'aerial_ground_rock',.74)
darkred=aged('Brick red','76281d',.22,.52)
marker=paint('Chalk','b6bbab',0,.83)
tape=aged('Tape','d3c68a',0,.56)
inkblue=paint('Binder ink','142455',0,.74)
rule=aged('Graph lines','94b0ae',0,.61)
teal=aged('File blue','1e3655',.11,.61)
blue=aged('Dusted file blue','263959',.06,.54)
denim=aged('Navy card','1f3558',.03,.67)
dblue=aged('Deep file blue','1b2a4b',.12,.57)
sea=aged('Faded file blue','293f68',.02,.62)
cobalt=paint('Sky stripe','63abd1',.09,.28)
blackout=paint('Marker','343739',0,.37)
smoke=paint('Glass dark','101c20',.62,.22)
scanbed=paint('Reader screen','79c9c0',.24,.2,.54)
sodium=paint('Yellow exit','f4ddb2',.19,.25,3.5)

# Vendittelli recalls discussing the off-white lab paint and clean
# equipment with Lazar. The two greens belong to the corridor account.
lab_paint=aged('Lab eggshell','e8e0cb',.032,.657,.237,'painted_concrete_02',2.75)
# S4TX (two-tone green cinder block). Recess and course size are
# illustrative. Use the same narrow, staggered joints in both renderers.
mortar=[paint('Sage mortar','3c5549',.06,.69),paint('Upper mortar','919d85',.02,.84)]
def courses(w,zmin=.146):
    pitch=.2032
    for index,y in enumerate([-.011,-.002]):
        data=[];quads=[]
        def joint(x0,z0,x1,z1):
            z0=max(z0,zmin)
            x0=max(x0,-w*.5);x1=min(x1,w*.5)
            if x1-x0<.001 or z1-z0<.001:return
            k=len(data)
            data.extend([(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)])
            quads.append((k,k+1,k+2,k+3))
        for i in range(8*index,8*(index+1)):
            z=i*pitch
            if i not in [0,8]:joint(-w*.5,z-.0045,w*.5,z+.0045)
            for x in np.arange(-w*.5+(1+i%2)*pitch,w*.5,2*pitch):
                joint(x-.004,z+.0045,x+.004,min(z+pitch-.0045,H-.108))
        if data:mesh(data,quads,mortar[index])

def segment(w,lab):
    box((0,.056,H/2),(w,.112,H),lab_paint if lab else wall)
    if not lab:box((0,-.004,.806),(w,.01,1.612),lower)
    box((0,-.011,.072),(w,.022,.144),lining,.004)
    if not lab:box((0,-.006,1.624),(w,.013,.034),stripe,.002)
    box((0,-.01,H-.07),(w,.022,.09),panel,.004)
    if not lab:courses(w)
    else:cuboids([((x,-.002,2.404),(.003,.001,1.522)) for x in np.arange(-w/2+1.55,w/2,1.55)],stencil)

def portal(name,width=1.18,open=False,color=enamel,h=2.246,clockwise=False,lab=False):
    if name=='STAFF EXIT':h=2.218
    for k in [-1,1]:
        box((k*width/2,.06,h/2),(.104,.188,h),stripe,.007)
        box((k*width/2,-.037,h/2),(.048,.027,h),panel,.004)
    box((0,.057,h),(width+.11,.197,.114),stripe,.006)
    box((0,-.049,h+.231),(.72,.077,.186),carbon,.008)
    if name:label(name,(0,-.089,h+.231),.681,.145,bone,serial,.54)
    if not open:
        box((0,.015,h/2),(width-.059,.063,h-.08),color,.013)
        box((0,-.018,.164),(width-.124,.013,.217),steel,.003)
        if name!='STAFF EXIT':
            box((.21,-.023,1.672),(.229,.036,.547),lining,.013)
            box((.21,-.044,1.672),(.194,.011,.508),smoke,.004)
            cuboids([((.21,-.05,1.49+j*.042),(.189,.002,.0016)) for j in range(10)],iron)
        box((.368,-.028,1.033),(.071,.032,.253),steel,.007)
        cyl((.368,-.068,1.033),.029,.093,chrome,24,FRONT)
        box((.316,-.111,1.034),(.158,.026,.03),chrome,.009)
        for z in [.33,1.08,1.88]:
            cyl((-(width-.093)/2,-.039,z),.015,.142,steel,16)
        if name in ['HANGAR  01','PROPULSION','SECURITY']:
            label('RESTRICTED',(-.162,-.021,1.612),.354,.098,darkred,bone,.395)
            label('AUTHORIZED PERSONNEL ONLY',(-.162,-.021,1.53),.354,.069,flat,black,.27)
    else:
        box((0,.06,.012),(width,.28,.024),steel,.005)
        if name:
            box((width/2+.189,-.06,h*.89),(.118,.106,.205),carbon,.004)
            box((width/2+.189,-.117,h*.89),(.075,.021,.126),orangeled,.008)
    box((0,.056,(H+h)/2),(width,.112,H-h),lab_paint if lab else wall)
    if not lab:courses(width,h+.068)

def wallrun(x,y,rot,width,doors=(),lab=False):
    with group((x,y,0),(0,0,rot)):
        current=-width/2
        for a,w,name,opening in [*doors,(width/2,0,'',False)]:
            left=a-w/2
            length=left-current
            if length>EPS:
                with group(((current+left)/2,0,0)):segment(length,lab)
            if w:
                with group((a,0,0)):portal(name,w,opening,lab=lab)
            current=a+w/2

def lighting(pos,lumens=59,rot=0,tone='dcefff',size=1.46):
    with group(pos,(0,0,rot)):
        glow=fluorescent if lumens>0 else panel
        box((0,0,0),(size,.35,.104),panel,.014)
        box((0,0,-.052),(size-.03,.33,.024),iron,.004)
        for i in [-.089,0,.089]:
            tube((-size/2+.042,i,-.079),(size/2-.042,i,-.079),.022,glow)
        cuboids([((t,0,-.093),(.007,.33,.02)) for t in np.linspace(-size/2+.049,size/2-.049,13)],slats)
        if lumens:lamp((0,0,-.107),lumens,tone,size-.099,(0,0,-4),.288,spread=2.73)

def tilework(xlo,ylo,xhi,yhi):
    x=(xlo+xhi)/2;y=(ylo+yhi)/2
    w=xhi-xlo;l=yhi-ylo
    box((x,y,-.11),(w,l,.22),floor)
    box((x,y,H+.076),(w,l,.152),wall)
    floorlines=[];ceiling=[]
    for k in np.arange(xlo,xhi,.612):
        floorlines.append(((k,y,EPS),(.0026,l,EPS)))
        ceiling.append(((k,y,H-.009),(.021,l,.022)))
    for k in np.arange(ylo,yhi,.612):
        floorlines.append(((x,k,.0004),(w,.0026,EPS)))
        ceiling.append(((x,k,H-.0091),(w,.021,.021)))
    cuboids(floorlines,iron)
    cuboids(ceiling,slats)

def sprinkler(x,y):
    tube((x,y,H-.01),(x,y,H-.121),.019,redline)
    cyl((x,y,H-.11),.033,.009,chrome,18)

def switch(pos):
    with group(pos):
        box((0,-.009,0),(.105,.02,.154),panel,.008)
        for k in [-1,1]:
            box((k*.023,-.027,.012),(.019,.022,.049),ivory,.003)
            cyl((0,-.023,k*.055),.003,.002,steel,12,FRONT)

def wallgear(x,origin,z,rot):
    with group((x,origin,z),(0,0,rot)):
        tube((0,-.067,.04),(0,-.067,H-z),.018,steel)
        box((0,-.051,0),(.149,.119,.25),iron,.01)
        box((0,-.114,0),(.158,.017,.27),slats,.006)
        for k in [-1,1]:
            box((0,-.121,k*.065),(.054,.015,.071),panel,.004)
            for i in [-1,1]:box((i*.011,-.13,k*.065+.006),(.003,.003,.021),graphite)

def corkboard(w=1.6,h=.861):
    box((0,-.027,0),(w,.047,h),iron,.005)
    box((0,-.054,0),(w-.03,.023,h-.03),oak,.007)
    for j in range(int(w/.258)):
        x=-w/2+.145+j*.253
        z=random.uniform(-.066,.208)
        col=random.choice((graph,paper,sand))
        with group((x,-.069,z),(0,random.uniform(-.12,.11),0)):
            box((0,0,0),(.216,.004,.279),col,.001)
            label(random.choice(['NOTICE','SAFETY','STORES','INVENTORY','SHIFT  B']),(0,-.003,.092),.167,.027,col,serial,.66)
            cuboids([((-k*.001,-.0024,.054-k*.011),(.16-.002*k,.0005,.0018)) for k in range(12)],stencil)
            cyl((0,-.009,.128),.007,.011,red,12,FRONT)

# D24, 1:26:32-1:28:20. Coming from the scanner the lab is on
# the left, with two corridor entrances. It also has its own hangar door.
# Keep bench coordinates in room space to align both cabinet studies.
LAB_ORIGIN=(17.735,19.25,0)
NURSE_OFFSET=(2.46,-15.8,0)
LAB_DOORS=(-8.05,-2.80)
HALL_END=29.62

def open_pair():
    # Double leaves folded back against the jambs. Narrow glazed
    # vision lights, crash bars and kick plates are design choices.
    for side in [-1,1]:
        with group((19.253+.806*side,-9.959,0),(0,0,side*pi/2)):
            box((0,0,1.11),(.799,.055,2.181),enamel,.009)
            box((0,-.036,.17),(.77,.013,.234),steel,.002)
            box((0,-.04,1.602),(.357,.022,.637),stripe,.012)
            box((0,-.057,1.602),(.309,.016,.602),smoke,.005)
            box((0,-.063,1.018),(.676,.088,.057),iron,.008)
            box((0,-.108,1.018),(.61,.025,.041),steel,.008)
            for z in [.29,1.19,1.97]:
                cyl((-.387*side,0,z),.023,.146,chrome,16)

def laboratory_walls(cabinet):
    doors=[] if cabinet else [(1.876,1.178,'HANGAR  01',False)]
    wallrun(20.826,-5.39,pi/2,9.03,doors,lab=True)
    wallrun(24.698,-9.84,pi,7.831,lab=True)
    paired=sorted((LAB_ORIGIN[1]-y-24.698,1.23,'EXIT',True) for y in LAB_DOORS)
    wallrun(24.698,-.921,0,7.831,paired,lab=True)
    wallrun(28.567,-5.39,-pi/2,9.03,lab=True)
    box((24.698,-5.39,H-.001),(7.769,8.919,.002),lab_paint)

def setplan(cabinet=False):
    tilework(7.56,-18.32,29.04,HALL_END+.24)
    wallrun(18.82,-18,pi,3.76,[(0,1.125,'STAFF EXIT',False)])
    wallrun(18.82,-14.67,0,3.76,[(.42,1.24,'SECURITY',True)])
    wallrun(18.82,-10.5,0,3.76,[(.433,1.76,'ACCESS',True)])
    wallrun(18.82,-10.372,pi,3.76,[(-.433,1.76,'EXIT',True)])
    open_pair()
    wallrun(18.82,HALL_END,0,3.76,[(0,1.37,'EXIT',False)])
    with group((18.82,HALL_END,0)):
        box((0,-.143,2.497),(.596,.06,.241),redline)
        sign('EXIT',(0,-.18,2.499),.14,hotwhite)
    center=(HALL_END-18.05)/2
    span=HALL_END+18.05
    left=[(-14.05,.996,'MAINTENANCE',False),*((y,1.23,'PROPULSION',True) for y in LAB_DOORS),
          (4.65,1.29,'HANGAR  01',False),(13.37,1.29,'HANGAR  01',False),
          (20.57,1.27,'',False),(26.52,1.26,'',False)]
    right=[(-13.64,1.04,'LOCKERS',False),(-6.85,1.68,'MEDICAL',True),
           (4.6,1.15,'BRIEFING',True),(8.81,1.23,'OFFICE',False),
           (12.95,1.11,'RESTROOM',False),(16.83,1.52,'LUNCHROOM',False),
           (22.75,1.16,'',False),(27.01,1.16,'',False)]
    wallrun(16.94,center,pi/2,span,[(y-center,w,n,b) for y,w,n,b in left])
    wallrun(20.70,center,-pi/2,span,[(center-y,w,n,b) for y,w,n,b in reversed(right)])
    # A short right-hand passage, immediately beyond check-in.
    wallrun(22.008,-7.69,pi,2.53)
    wallrun(22.008,-6.01,0,2.53)
    wallrun(23.16,-6.85,-pi/2,1.69,[(0,1.10,'MEDICAL',True)])
    lighting((21.998,-6.85,3.124),39,0,'f1f8e4',1.21)
    for yy,n,x in [(-7.48,'<    LAB',17.81),(-7.64,'MEDICAL    >',19.83),
                    (1.93,'BRIEFING    >',19.86),(3.17,'<    HANGAR',17.81)]:
        with group((x,yy,2.438)):
            for k in [-.524,.524]:tube((k,0,.121),(k,0,H-2.438),.013,steel)
            box((0,0,0),(1.32,.091,.269),graphite,.016)
            label(n,(0,-.052,0),1.262,.215,graphite,lightbox,.61)
    for i in range(4):
        x=17.112+i*.143
        col=[steel,iron,steel,darkred][i]
        tube((x,-9.99,3.03),(x,HALL_END-.2,3.03),.064,col)
    for i,y in enumerate(np.arange(-8.83,HALL_END-.2,2.93)):
        cuboids([((17.336,y,2.939),(.791,.049,.05)),((20.269,y,2.758),(.853,.044,.043))],steel)
        for x in [17.595,19.966]:
            tube((x,y,2.801),(x,y,H),.012,steel)
        box((20.31,y,2.98),(.66,2.89,.412),slats,.032)
        box((20.31,y+1.447,2.98),(.681,.03,.435),iron,.007)
        if i%2:
            with group((19.978,y,2.98),(0,0,-pi/2)):vent((0,0,0),.8,.24,10,iron)
        lighting((18.812,y,3.11),[84,33,53,75,41,0,80,49,80,68,42,0,74,58][i],pi/2,'d4f5ff',1.74)
        if min(abs(y-.2-d) for d,_,_,_ in left)>.91:wallgear(16.94,y-.2,1.244,pi/2)
    for y in [-6.97,4.07]:
        lamp((18.72,y,2.105),38,'ffca85',.21,(20.9,y-.15,1.68),beam=2.17)
    for x in [17.64,20.056]:
        box((x,(HALL_END-10.29)*.5,.002),(.076,HALL_END+10.1,.001),ochre)
    lighting((18.62,-16.2,3.138),86,0,'fff2d8')
    lighting((19.3,-12.02,3.15),62,pi/2,'c6eaff')
    lamp((17.688,-12.205,2.276),29,'ffbc7c',.244,(18.26,-11.68,1.192),.422,spread=2.03)
    lamp((19.368,-11.014,2.029),6.6,'ff582b',.128,(20.596,-11.62,1.41),spread=2.9)
    with group(LAB_ORIGIN,(0,0,-pi/2)):laboratory_walls(cabinet)
    # Briefing room.
    wallrun(20.826,5.059,pi/2,4.54,[(-.459,1.15,'EXIT',True)])
    wallrun(22.966,2.84,pi,4.4)
    wallrun(22.966,7.291,0,4.4)
    wallrun(25.11,5.059,-pi/2,4.54)
def badge_card():
    # An unsigned, fictional prop. No identity or credential.
    box((0,0,.0018),(.072,.105,.0036),badge,.0016)
    box((0,0,.00021),(.071,.104,.0004),inkblue,.00016)
    for width,col in [(.022,inkblue),(.034,cobalt)]:
        x=-.035;y=.051;a=width;b=a+.008
        mesh([(x,y-a,.0039),(x+a,y,.0039),(x+b,y,.0039),(x,y-b,.0039)],[(0,1,2,3)],col)
    sign('ATLAS',(.009,.021,.0044),.007,inkblue,ZERO,width=.79)
    sign('VISITOR',(.001,.004,.0044),.0095,inkblue,ZERO,width=.83)
    sign('EXHIBIT PROP',(0,-.009,.0044),.0048,graphite,ZERO,width=.84)
    sign('S-4',(.006,-.034,.0044),.012,inkblue,ZERO,width=.79)
    star=[(-.017+r*cos(t),-.033+r*sin(t),.0044) for i,t in enumerate(np.arange(10)*pi/5+pi/2) for r in [.007 if i%2==0 else .0032]]
    mesh(star,[tuple(range(10))],graphite)
    box((.014,.043,.004),(.018,.006,.002),iron,.002)
    box((.014,.058,.007),(.012,.03,.007),steel,.001)

def hand_reader():
    box((0,0,.11),(.536,.396,.229),panel,.028)
    box((0,-.169,.174),(.51,.077,.11),cool,.014)
    with group((0,-.035,.232),(.105,0,0)):
        box((0,0,0),(.487,.31,.054),steel,.018)
        box((-.065,0,.024),(.267,.262,.023),black,.01)
        box((-.065,0,.037),(.251,.246,.012),scanbed,.005)
        pts=[(-.034,-.077),(-.052,-.05),(-.095,-.007),(-.093,.002),(-.08,.006),(-.053,-.012),
            (-.063,.079),(-.055,.087),(-.048,.084),(-.031,.023),(-.027,.097),(-.016,.103),(-.009,.098),
            (-.004,.026),(.004,.083),(.012,.088),(.02,.077),(.017,.014),(.033,.058),(.043,.06),(.049,.049),(.042,-.019),(.029,-.077)]
        cable([(x-.06,y,.0445) for x,y in [*pts,pts[0]]],.00143,cool,False)
        for x,y in [(-.058,.008),(-.033,.046),(-.002,.048),(.025,.036),(.032,-.058)]:
            cyl((x-.06,y,.057),.0036,.028,chrome,16,bevel=.002)
        sign('PLACE HAND',(-.063,-.097,.044),.010,cool,ZERO)
        box((.138,.074,.031),(.129,.074,.012),coffee,.003)
        sign('READY',(.135,.074,.038),.017,greenled,ZERO,font='LiberationMono-Regular')
        for k in range(3):
            cyl((.099+.039*k,.007,.033),.008,.012,[orangeled,redline,greenled][k],18,bevel=.002)
            for i in range(3):
                box((.099+.039*k,-.04-i*.029,.032),(.033,.023,.013),graphite,.003)
                sign(str(3*i+k+1),(.099+.039*k,-.04-i*.029,.039),.009,bone,ZERO)
    box((0,.175,.371),(.361,.101,.478),panel,.022)
    box((-.046,.048,.561),(.338,.328,.089),panel,.025)
    box((-.046,.038,.518),(.32,.304,.027),cool,.013)
    box((-.061,.008,.503),(.245,.181,.012),lightbox,.005)
    label('GEOMETRY    READER',(-.056,-.118,.558),.226,.035,badge,serial,.55)
    lamp((-.06,0,.494),.81,'95efff',.173,(-.072,-.036,.22),.096,spread=1.79)
    box((-.009,-.201,.061),(.39,.015,.037),graphite,.006)
    box((-.039,-.211,.065),(.108,.009,.015),black,.004)
    for k in range(2):
        cable([(.211,.151,.09),(.317,.154,.029),(.298,.279,.013),(.319,.43,-.052),(.211,.426,-.43),(0,.44,-.865)],.007,wiremat)

def vestibule():
    # Looking back, the smaller desk room precedes the hand reader.
    prop('metal_office_desk',(18.09,-15.876,.001),pi,.9)
    with group((18.086,-15.185,.003),(0,0,-.131)):chair()
    with group((18.112,-15.991,.714),(0,0,pi)):
        handset()
        clipboard((.358,-.117,.002),.07)
        mug(-.32,.005)
    with group((20.338,-17.52,.003),(0,0,pi/2)):filing()
    with group((17.539,-17.97,1.763),(0,0,pi)):corkboard(1.013,.733)
    prop('wall_clock',(19.091,-17.917,2.678),pi,height=.341)
    # Reader, badge and badge return tray.
    with group((18.322,-11.795,.001),(0,0,.245)):
        bench(1.646,.759,.882,False,col=enamel)
        with group((.086,-.001,.883)):hand_reader()
        with group((.282,-.269,.886),(0,0,-.286),scale=1.08):badge_card()
        mug(-.574,.051,carbon)
        clipboard((-.357,-.076,.881),.222)
        box((-.263,.334,.637),(.436,.067,.195),iron,.008)
        label('BADGE   RETURN',(-.263,.291,.632),.356,.075,ivory,carbon,.43)
    wallgear(16.94,-11.705,.589,pi/2)
    with group((17.115,-10.52,0)):
        wallgear(.12,0,1.021,0)
        prop('wall_clock',(.532,-.045,2.398),height=.414)
        label('PERSONNEL',(.578,-.014,1.973),.896,.178,darkred,bone,.6)
        label('CHECK IN HERE',(.578,-.013,1.81),.896,.149,flat,serial,.52)
        prop('security_camera_01',(1.201,-.147,2.809),angle=-.261,height=.231)
        tube((.569,-.01,1.432),(.569,-.01,1.782),.0116,steel)
        box((.569,-.059,1.426),(.212,.088,.189),graphite,.016)
        vent((.569,-.105,1.458),.182,.11,6,iron)
        cyl((.568,-.116,1.373),.012,.029,greenled,18,FRONT)
    with group((20.666,-11.42,1.703),(0,0,-pi/2)):
        label('S - 4',(0,0,.196),.806,.418,stripe,lightbox,.686)
        label('CHECKPOINT',(0,0,-.113),.806,.146,panel,serial,.65)
        switch((-.55,.012,-.349))
        vent((-.09,.012,.963),1,.338,11,slats)
    switch((18.246,-14.537,1.446))
    prop('power_box_01',(17.156,-13.12,.824),pi/2,height=.536)
    with group((20.142,10.01,.003),(0,0,-pi/2)):filing(.66,.625,3)
    with group((16.953,-.71,1.899),(0,0,pi/2)):corkboard(1.3,.716)
    prop('industrial_storage_cart',(17.454,-4.76,.006),pi/2)
    prop('cardboard_box_01',(17.839,.183,.006),.13)
    prop('tool_cart',(20.18,1.9,.004),pi/2)
    for yy in [-2.293,2.665,11.335]:
        prop('power_box_01',(20.47,yy,1.16),-pi/2,height=.46)
    prop('security_camera_01',(17.277,2.897,2.56),pi/2,height=.285)

def poster():
    # Original paper design. The reported wording is in the Andrews notes.
    box((0,-.005,0),(.66,.009,.924),paper,.003)
    box((0,-.01,.015),(.598,.004,.82),cool)
    for i,c in enumerate([darkred,orange,ochre,sand]):
        cyl((0,-.016-i*.002,.083),.244-i*.022,.002,c,80,FRONT)
    with group((0,-.025,.094),(0,0,.094)):
        ball((0,0,.025),.092,graph,48,(1,.035,.68))
        ball((0,-.011,.011),.271,graph,48,(1,.017,.121))
        ball((0,-.014,.0),.233,cool,48,(1,.017,.112))
        ball((0,-.018,-.016),.171,graph,48,(1,.017,.071))
    sign("THEY'RE",(.0,-.022,-.213),.085,graph,width=.86)
    sign('HERE!',(.007,-.022,-.327),.115,ochre,width=.94)
    for i in [-1,1]:
        for j in [-1,1]:
            box((i*.286,-.015,j*.415),(.104,.013,.033),tape,.002,(0,i*j*.84,0))

def golfball(pos):
    coat=paint('Dimpled golf ball','efeee5',.04,.31,coat=.24)
    dimples=node(coat,'TexVoronoi')
    dimples.inputs['Scale'].default_value=255
    dimples.inputs['Randomness'].default_value=.15
    wire(coat,tex_co(coat),dimples.inputs['Vector'])
    bump=node(coat,'Bump')
    bump.inputs['Strength'].default_value=.66
    bump.inputs['Distance'].default_value=.00028
    wire(coat,ramp(coat,dimples.outputs['Distance'],.0,.99,.08,.447),bump.inputs['Height'])
    wire(coat,bump.outputs[0],bsdf(coat).inputs['Normal'])
    ball(pos,.02134,coat,48)

def test_bench():
    with group((24.563,-5.387,.002)):
        bench(3.009,1.31,.913,True,col=cool,mat=table)
        prop('metal_toolbox',(-1.03,-.12,.283),-.134,height=.338)
        prop('cardboard_box_01',(.982,.023,.282),.197,height=.386)
        with group((0,0,.914)):
            box((0,-.16,.003),(1.249,.932,.007),felt,.003)
            with group((.012,-.17,.007),(0,0,-.161)):
                reactor(demo=True)
            with group((-.921,.025,0),(0,0,.23),scale=1.22):
                scope()
                with group((0,.022,.277)):meter()
            with group((-.831,-.473,.004),(0,0,.109),scale=.843):meter(mint,False)
            prop('industrial_microscope',(1.127,.185,.002),-.427,height=.595)
            with group((.575,.275,.006),(0,0,-.276)):desk_lamp((0,0,0),aim=(-.517,-.498,.029),hue='ffc582',power=25.1,mat=graphite)
            with group((1.349,.429,.002),(0,0,-.34),scale=.536):meter(ivory,False)
            clipboard((.58,-.39,.009),-.273)
            golfball((.291,-.488,.02834))
            prop('combination_wrench',(1.108,-.196,.008),.551)
            prop('small_oil_can_01',(1.408,.166,.004),1.619,scale=.71)
            coaster((.912,-.371,.006),.42)
            pencil((-.421,-.507,.009),1.03,redline)
            prop('binder_notebook',(-.983,.424,.001),-.048,scale=.98)
            for i in [-1,1]:
                c=wiremat if i==1 else cadmium
                cable([(-.733+i*.038,-.625,.043),(-.736+i*.038,-.672,.036),(-.698+i*.038,-.726,-.114),(-.512+i*.048,-.737,-.147+i*.062),
                        (-.411+i*.031,-.681,-.011),(-.426+i*.031,-.649,.012),(-.384+i*.024,-.562,.013),(-.362+i*.016,-.384,.017),(-.441+i*.024,-.182,.016),(-.459+i*.056,.014,.018),
                        (-.332+i*.076,.207,.022),(-.072+i*.049,.364,.013)],.0042,c)
                cyl((-.072+i*.049,.362,.011),.007,.067,carbon,16,FRONT)
                cable([(-.99,.261,.136),(-1.107,.452,.026),(-1.178,.58,.028),(-1.307,.633,.024),(-1.254+i*.052,.771,-.152),(-.741,.728,-.897)],.009,c)
    for x,y in [(22.635,-5.369),(26.429,-5.745)]:
        with group((x,y,.003)):stool(fabric)
    # Key and kick on the hemispherical plate.
    lamp((23.74,-5.961,2.293),14.2,'a0deff',.406,(24.58,-5.544,1.04),.212,spread=1.91)

def filing_cabinet():
    """A stand-in for the cabinet in Vendittelli’s early layout (LV26).
    Its dimensions, enamel, vents and locks are our interpretation."""
    finish=aged('Storage enamel','908f7e',.367,.413,.28)
    with group((20.89,-3.514,.006),(0,0,pi/2)):
        box((0,-.271,.063),(1.161,.492,.123),graphite,.007)
        box((0,-.278,1.028),(1.235,.538,1.849),finish,.018)
        box((0,-.554,1.026),(1.173,.028,1.754),lining,.003)
        box((0,-.281,1.957),(1.248,.558,.033),finish,.007)
        for j in [-1,1]:
            x=j*.293
            box((x,-.576,1.026),(.577,.048,1.737),finish,.009)
            # Recessed thumb pulls, punched vents and a card frame.
            box((j*.062,-.604,1.05),(.087,.012,.206),steel,.007)
            box((j*.062,-.613,1.05),(.074,.015,.193),carbon,.008)
            for z in [1.106,.994]:
                tube((j*.062,-.619,z),(j*.062,-.654,z),.011,steel)
            tube((j*.062,-.654,.994),(j*.062,-.654,1.106),.011,steel)
            cyl((j*.062,-.618,1.204),.019,.04,chrome,24,FRONT)
            box((j*.062,-.641,1.204),(.004,.004,.021),black)
            for z in [.323,1.661]:
                for i in range(5):
                    zz=z+.027*i
                    box((x,-.602,zz),(.379,.013,.011),graphite,.003)
                    box((x,-.612,zz+.008),(.396,.023,.008),finish,.004)
            for z in [.381,.993,1.724]:cyl((j*.582,-.576,z),.012,.083,chrome,16)
            box((x,-.609,1.504),(.183,.022,.066),steel,.006)
            box((x,-.621,1.504),(.151,.003,.042),bone)
            for d in [-1,1]:cyl((x+d*.083,-.622,1.508),.004,.004,chrome,12,FRONT)
            box((x-.016,-.624,1.501),(.071,.002,.009),inkblue)

def workroom_exit():
    """The director recalls four corrections during Lazar's review. The
    spacing, style of the sink and left relative to the door are inferred."""
    with group((20.84,-4.632,1.429),(0,0,pi/2)):
        for x in [-.159,-.091,-.023,.142]:
            tube((x,-.065,.224),(x,-.065,H-1.429),.018,steel)
            for h in [.84,1.443]:
                cyl((x,-.065,h),.024,.046,iron,12)
        box((0,-.057,0),(.504,.136,.867),slats,.012)
        box((0,-.13,0),(.474,.029,.827),graphite,.008)
        box((0,-.149,.045),(.438,.012,.519),carbon,.003)
        for s in (-1,1):
            for j in range(10):
                h=.265-j*.048
                box((s*.069,-.16,h),(.132,.027,.041),black,.003)
                box((s*.039,-.181,h),(.026,.024,.025),lining,.002)
                box((s*.182,-.158,h),(.068,.009,.043),paper)
                if j!=3:box((s*.185,-.164,h),(.043,.002,.006),graphite)
            for h in [-.348,.346]:
                cyl((s*.21,-.146,h),.0048,.006,chrome,10,FRONT)
        label('PANEL   B',(0,-.152,.355),.247,.055,bone,black,.51)
        label('DANGER',(0,-.152,-.272),.184,.063,darkred,bone,.53)
        switch((.327,-.014,-.183))

    # Shallow service basin, drain and a high curved spout.
    with group((20.852,-5.752,.902),(0,0,pi/2)):
        for s in [-1,1]:
            tube((s*.148,-.067,-.889),(s*.148,-.067,.116),.014,steel)
            box((s*.305,-.243,-.126),(.088,.405,.171),panel,.012)
            linebox((s*.301,-.081,-.473),(s*.301,-.396,-.156),.045,slats)
        box((0,-.045,-.017),(.843,.096,.423),WHITE,.023)
        box((0,-.296,-.166),(.66,.404,.041),WHITE,.021)
        box((0,-.513,-.078),(.711,.063,.228),WHITE,.021)
        for s in [-1,1]:
            box((s*.339,-.269,-.077),(.091,.508,.228),WHITE,.018)
            cyl((s*.14,-.084,.091),.026,.105,chrome,20,FRONT)
            cyl((s*.14,-.149,.091),.038,.035,steel,16,FRONT,.004)
            cyl((s*.14,-.17,.091),.017,.009,red if s<0 else inkblue,16,FRONT)
        cyl((0,-.334,-.141),.038,.009,carbon,16)
        cable([(0,-.045,.102),(0,-.118,.165),(0,-.164,.292),(0,-.27,.303),(0,-.339,.208)],.0125,chrome)
        cable([(0,-.31,-.177),(0,-.31,-.42),(0,-.246,-.49),(0,-.189,-.388),(0,0,-.373)],.027,steel)
        with group((.063,-.013,1.199)):corkboard(1.191,.65)
    with group((21.237,-2.288,.006),(0,0,pi/2)):filing(.58,.65,4,cool)
    lamp((21.97,-3.411,2.566),12.2,'e7e1cc',.61,(20.89,-3.88,1.71),.344,spread=2.64)

def paired_desks():
    """Two people would face one another. Keep the gap by the exit open."""
    for side in [-1,1]:
        with group((22.755+side*.454,-8.666,.006),(0,0,-side*pi/2)):
            h=prop('metal_office_desk',(0,0,0),scale=.934)[2]+.003
            with group((0,-.832,.001),(0,0,pi+side*.188)):chair()
            with group((0,0,h)):
                if side<0:
                    with group((.514,.121,.001),(0,0,-.06)):terminal(False)
                    prop('binder_notebook',(-.449,-.121,.004),.16,scale=.82)
                    mug(-.61,.136)
                else:
                    with group((.663,.138,.003),(0,0,-.29)):handset()
                    prop('office_notepads',(-.633,-.103,.004),-.306,scale=.545)
                    desk_lamp((-.61,.207,.005),(.384,-.294,.016),'ffc881',6.6,graphite)
                    coaster((.282,-.144,.001))
                with group((-.079,-.107,.003),(0,0,side*.183)):
                    paperpad()
                    pencil((.081,-.021,.01),-.201)

def workroom():
    test_bench()
    # One instrument bench fits between the two entrances.
    with group((24.611,-1.424,.002)):
        bench(2.388,.882,.882,True)
        with group((0,0,.883)):
            with group((.31,.127,.003),(0,0,-.12)):terminal()
            with group((-.187,-.146,.009)):handset()
            mug(.878,-.107)
            prop('office_notepads',(-.758,-.06,0),-.05,scale=.698)
            with group((-.991,.267,.002)):desk_lamp((0,0,0),(.38,-.62,.077),power=8.3)
            for j in [-1,1]:
                tube((j*1.094,.393,0),(j*1.094,.393,1.75),.021,steel)
                switch((j*.89,.408,.252))
            box((0,.212,.853),(2.351,.396,.027),panel,.006)
            lighting((0,.145,.834),17,0,'f2f8ff',1.852)
            prop('cardboard_box_01',(.532,.182,.871),-.026,height=.265)
        prop('cardboard_box_01',(-.644,.071,.281),.068,height=.291)
    with group((23.793,-2.331,.003),(0,0,pi-.328)):chair()
    with group((25.392,-2.307,.005)):stool()
    with group((24.47,-.995,2.282)):poster()
    prop('wall_clock',(25.191,-.978,2.428),height=.326)
    workroom_exit()
    with group((28.507,-4.582,2.034),(0,0,-pi/2)):
        box((0,0,0),(3.455,.072,1.43),steel,.009)
        box((0,-.041,0),(3.409,.029,1.38),board,.006)
        box((0,-.096,-.67),(3.446,.155,.048),slats,.007)
        for x,k in [(-.974,6),(-.241,3)]:
            for i in range(k):
                ring((x,-.058,.181),.105+i*.037,.0026,marker,FRONT,48)
        for t in [0,tau/3,2*tau/3]:
            x=-.24+.277*cos(t);z=.18+.277*sin(t)
            ring((x,-.059,z),.045,.0021,marker,FRONT,32)
            linebox((-.242,-.059,.18),(x,-.059,z),.0027,marker)
        for i in range(6):
            v=.631+i*.081
            cable([(x,-.052-v*.007,-.372+(.3-i*.027)*sin((x*v-.19)*4.43)) for x in np.linspace(.04,1.43,57)],.0025,marker,False)
        sign('01    /    ARRAY',(-.973,-.063,-.251),.048,marker)
        sign('V = 1.5',(.69,-.061,.436),.082,marker,font='LiberationSerif-Italic')
    prop('industrial_storage_cart',(27.917,-5.979,.006),pi/2)
    for y in [-7.226,-8.036,-8.846]:
        with group((28.144,y,.007),(0,0,-pi/2)):filing(.754,.794,6,enamel)
    paired_desks()
    prop('wall_clock',(22.394,-9.806,2.473),pi,height=.379)
    with group((26.17,-9.33,.004),(0,0,pi)):
        bench(3.18,.871)
        with group((0,0,.925)):
            # One horizontal unit on a separate table per tape 5, side B.
            # Placement and the two supports are exhibition choices.
            with group((.613,.039,.365),(0,pi/2,0)):cylinder_unit()
            for x in (-.391,.391):
                box((x,.039,.034),(.105,.693,.064),steel,.006)
                for i in (-1,1):
                    box((x,.039+i*.216,.101),(.101,.148,.076),lining,.014,(i*.679,0,0))
            with group((1.148,.035,0),(0,0,-.02)):scope()
            with group((-1.195,.054,.001)):meter()
            prop('metal_toolbox',(-.818,-.052,.001),.339,height=.19)
            lamp((.72,-.599,1.453),14.67,'ffd7aa',.76,(.092,.043,.33),.29)
            lamp((-.569,.236,.847),7.73,'b0d7ff',.48,(-.55,.016,.32),.21)
        with group((.24,.422,1.983)):corkboard(2.171,1.217)
    for i,y in enumerate([-2.725,-5.099,-7.726]):
        for j,x in enumerate([22.26,24.63,26.993]):
            lighting((x,y,3.141),[[61,51,29],[37,8,46],[58,29,39]][i][j],0,'e4f4ff',1.58)
    for x in (21.308,27.993):
        for j,y in enumerate([-8.323,-5.386,-2.452]):
            box((x,y,3.013),(.661,2.881,.421),slats,.029)
            box((x,y+1.469,3),(.668,.027,.426),steel,.009)
            box((x+.392,y,3.004),(.08,2.95,.095),powder,.008)
    for x in [21.992,22.091,27.318]:
        tube((x,-9.79,3.106),(x,-1.004,3.106),.038,darkred if x>22 else carbon)
    for y in [-9.1,-3.02]:sprinkler(24.88,y)
def construct(cabinet=False):
    for name in ['security_camera_01','wall_clock','cardboard_box_01','metal_office_desk','metal_toolbox',
                 'office_notepads','vintage_radio_transceiver','industrial_microscope','power_box_01',
                 'binder_notebook','combination_wrench','small_oil_can_01','industrial_storage_cart','tool_cart']:
        prop(name,None)
    setplan(cabinet)
    vestibule()
    with group(LAB_ORIGIN,(0,0,-pi/2)):
        workroom()
        if cabinet:filing_cabinet()
    briefing()
    import infirmary
    with group(NURSE_OFFSET):infirmary.construct()
def packet(n,opened=False):
    # Untitled navy jackets on paper excerpts, mostly only a few pages.
    size=.291 if not opened else .304
    height=(random.uniform(.0024,.0045) if n%13 else random.uniform(.0065,.011)) if not opened else .0048
    off=(n%3-1)*.079
    cover=random.choice([teal,blue,denim,dblue,sea])
    box((0,0,.00032),(.233,size,.00064),cover,.00029)
    box((0,0,height*.51),(.224,.281,height-.00093),paper,.00033)
    box((off,size/2-.006,.00032),(.078,.031,.00064),cover,.00027)
    if not opened:
        box((0,0,height),(.233,size,.00069),cover,.00033)
        box((-.116,0,height/2),(.001,size,height),cover,.00038)
        return height+.00041
    # The open folder, graphic abstract of a side elevation and marginal notes.
    box((-.23,0,.0047),(.233,.304,.0032),cover,.001)
    box((-.236,.003,.0068),(.195,.265,.0017),graph,.0005,rot=(0,0,.024))
    box((-.236,-.019,.009),(.196,.22,.002),cover,.0007)
    with group((.004,0,height+.0007)):
        box((0,0,0),(.216,.279,.00072),graph,.00032)
        cuboids([((-.006,.114-y*.005,.00047),(.17-y*.004,.00135,.00016)) for y in range(5)],stencil)
        sign('F I G .   2    /    P R O F I L E',(-.047,.084,.00059),.0049,serial,ZERO,width=.93)
        cuboids([((0,y,.0005),(.182,.00053,.00013)) for y in [.123,.076,-.018,-.114]],serial)
        cuboids([((x,.03,.00045),(.00021,.077,.00009)) for x in np.arange(-.084,.085,.004)]
                +[((0,y,.00045),(.17,.00021,.00009)) for y in np.arange(-.008,.069,.004)],rule)
        with group((0,.022,.00068)):
            for k in [-1,1]:
                pts=[(0,.03),(.017,.029),(.023,.022),(.032,.02),(.037,.015),(.078,0),(.029,-.008),(.019,-.011),(0,-.011)]
                cable([(x*k,y,0) for x,y in pts],.00053,iron,False)
                cable([(.009*k,-.004,0),(.009*k,.011,0),(.022*k,.011,0),(.022*k,-.006,0)],.0003,iron,False)
            box((0,.005,0),(.0007,.049,.00021),serial)
        lines=[]
        for row in range(12):
            x=-.089
            while x<.063:
                w=random.uniform(.006,.028)
                y=-.035-row*.0051
                lines.append(((x+w/2,y,.00051),(w,.00126,.00017)))
                x+=w+.004
        cuboids(lines,stencil)
        with group((.019,-.019,.0004),(0,0,-.01)):
            cuboids([((x,y,.00043),(w,.005,.00014)) for x,y,w in [(-.04,-.026,.062),(-.015,-.051,.142),(.001,-.056,.112),(-.041,-.061,.092),(.016,-.021,.021)]],blackout)
        sign('ATLAS    /    EXHIBIT COPY',(0,-.125,.00072),.0046,serial,ZERO,font='LiberationMono-Bold')
        with group((.052,-.099,.00073),(0,0,.158)):
            sign('RESTRICTED',(0,0,0),.0054,darkred,ZERO)
            for i in [-1,1]:box((0,.004*i,0),(.043,.00051,.0001),darkred)
    with group((-.214,.022,.012),(0,0,-.04)):
        box((0,0,.0003),(.17,.121,.0006),sand,.0005)
        cuboids([((0,y,.00071),(.153,.00036,.00012)) for y in np.arange(-.045,.051,.0081)],teal)
        for k in range(3):
            ring((-.033,0,.001),.033-k*.008,.00049,graphite)
        for k in range(3):
            ring((-.033+.021*cos(k*tau/3),.021*sin(k*tau/3),.0015),.005,.00042,inkblue)
        sign('3 x 120',( .039,.007,.001),.009,inkblue,ZERO,font='LiberationSerif-Italic')
    return height+.001

def briefing():
    with group((22.934,5.09,.003)):
        bench(2.235,1.23,.757,False,col=enamel,mat=table)
        with group((0,0,.759)):
            # Seven stacks hold 120 closed folders. The 121st is open.
            positions=[(-.914,.25),(-.581,.306),(-.245,.302),(.66,.372),(.923,.006),(.569,-.192),(-.866,-.237)]
            for j,(x,y) in enumerate(positions):
                angle=[-.19,.018,.033,-.068,.047,.107,-.106][j]
                with group((x,y,0),(0,0,angle)):
                    z=.002
                    for k in range(18 if j==6 else 17):
                        with group((random.uniform(-.011,.011),random.uniform(-.017,.017),z),(0,0,random.uniform(-.043,.046))):
                            z+=packet(1+j*17+k)
            box((-.077,-.233,.0045),(.865,.586,.009),felt,.004)
            with group((.081,-.269,.011),(0,0,-.083)):packet(121,True)
            pencil((.244,-.297,.0098),-.222,ochre)
            pencil((-.312,-.119,.0098),.042,iron)
            with group((.397,.304,.002),(0,0,1.968)):
                desk_lamp((0,0,0),(-.346,.544,.004),'ffc78e',10.32,carbon)
            cable([(.351,.31,.011),(.308,.413,.006),(.424,.596,.013),(.432,.702,-.104),(-.027,.676,-.746),(.755,.96,-.755),(1.86,1.119,-.755)],.0045,wiremat)
            coaster((-.594,-.184,.001),.94)
            box((-.532,-.238,.004),(.031,.012,.004),ivory,.001)
            for x,y in [(-.583,.052),(-.543,.06),(.298,-.122)]:
                with group((x,y,.012),(0,0,-.412)):
                    box((0,0,.006),(.033,.014,.013),black,.002)
                    for side in [-1,1]:
                        cable([(side*.012,-.01,.004),(side*.018,.014,.003),(side*.011,.021,.004),(side*.008,.018,.015),(side*.012,.007,.017)],.0009,chrome)
    with group((22.976,4.168,.004),(0,0,pi-.064)):chair(fabric)
    # Low ceiling lights, a vent and two empty filing cabinets.
    lighting((22.418,5.283,3.168),14.1,0,'e3f8ff',1.47)
    lighting((23.174,3.441,3.168),28.2,0,'cdeaff',1.649)
    prop('security_camera_01',(24.614,7.084,2.717),-.326,height=.241)
    prop('wall_clock',(22.852,7.235,2.122),height=.321)
    with group((22.914,7.267,2.896)):vent((0,0,0),1.39,.341,12,slats)
    for x in [21.439,22.014]:
        with group((x,6.897,.002)):filing(.568,.729,5,enamel)
    for x in [21.206,21.287]:tube((x,7.231,.108),(x,7.231,H),.018,slats)
    with group((24.656,5.95,.002),(0,0,-pi/2)):filing(.546,.637,2,powder)
    with group((24.662,5.909,.667),(0,0,-pi/2)):handset(black)
    wallgear(25.11,6.366,.436,-pi/2)
    box((25.022,6.011,2.143),(.167,.278,.48),steel,.018)
    box((24.915,6.011,2.192),(.076,.149,.149),graphite,.004)
    cyl((24.876,6.011,2.192),.052,.062,redline,18,(0,pi/2,0),.008)
    for y in [6.066,6.204]:tube((25.05,y,2.314),(25.05,y,H),.012,slats)
    with group((21.934,2.947,1.838),(0,0,pi)):vent((0,0,.626),.711,.289,14)
    with group((20.858,5.746,1.811),(0,0,pi/2)):
        label('READING ROOM',(0,0,0),.79,.163,stripe,stencil,.514)
        label('NO MATERIAL TO BE REMOVED',(0,0,-.162),.79,.143,sand,serial,.294)
        switch((-.123,0,-.424))
    lamp((23.567,6.419,2.794),5.3,'93cde3',.496,(22.957,7.382,1.602),sy=.314,spread=1.94)
# Return grille behind the viewer and an emergency kit near the vestibule.
    with group((23.49,2.883,.498),(0,0,pi)):
        box((.192,0,.0),(1.233,.09,.621),panel,.013)
        vent((.211,-.046,0),1.147,.58,23,enamel)
        for x in [-.411,.808]:
            for z in [-.239,.246]:cyl((x,-.053,z),.005,.016,steel,12,FRONT)
    for x in [23.722,23.953]:
        tube((x,2.91,.583),(x,2.91,H-.002),.026,steel)
        for z in [.702,1.177,2.37,3.229]:
            cyl((x,2.91,z),.034,.057,graphite,24,bevel=.004)
    with group((24.996,3.804,1.67),(0,0,-pi/2)):
        box((0,.016,.01),(.541,.196,.681),iron,.022)
        box((0,-.089,0),(.502,.032,.632),ivory,.008)
        box((0,-.11,.075),(.201,.008,.063),enamel)
        box((0,-.115,.075),(.063,.008,.201),enamel)
        label('FIRST AID',(0,-.108,-.108),.351,.081,ivory,enamel,.701)
    from equipment import extinguisher
    extinguisher((24.95,3.312,.006),-pi/2)
    wallgear(22.411,2.858,1.017,pi)
    wallgear(25.11,4.316,.443,-pi/2)
