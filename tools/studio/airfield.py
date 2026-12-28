"""Time-separated scenes at Groom Lake with original geometry and compressed distances."""
from stage import *
import environment, aircraft, shuttle
from workshop import cuboids, vent, label, graphite
from equipment import cone, flightcase
from airframe import wheel, bare, rubber, gasket, linen, cut, disks, pavement, HUB, closed, cockpit, putty, polished

cement=rugged('Ramp slabs','concrete_floor_worn_001',6.258,(1.453,1.284,1.089),.751,.013)
asphalt=rugged('Blacktop','asphalt_track',7.823,(1.48,1.282,1.16),.818,.011)
tarmac=rugged('Runway','hangar_concrete_floor',5.496,(1.28,1.19,1.121),.706,.009)
tirepaint=aged('Scuffed rubber marks','453930',0,.95,.82,'garage_floor',3.217)
sandy=aged('Blowing sand','d0b68e',.02,.818,.643,'dry_ground_rocks',6.695)
screen=paint('Garage glazing','273942',.538,.196,coat=.755)
glass=paint('Blue grey plate glass','364452',.68,.18,coat=.811)
lining=aged('Black trim','202528',.08,.689)
sheet=aged('Fluted sheet','a8aaa4',.546,.423,.556,'factory_wall',3.19)
sash=aged('Silvered frames','646f76',.652,.402,.439)
duct=aged('Zinc panels','b1afa5',.463,.427,.642)
claret=aged('Red paint','9d3523',.12,.431,.487)
warm=aged('Warm grey','c8c3aa',.23,.49)
biscuit=aged('Airport paint','dad5bf',.165,.446,.551)
white=aged('Chipped white','e5e7de',.29,.413,.469,'painted_concrete_02',1.378)
hand=aged('High visibility','db8b13',.236,.372,.466,'painted_concrete_02',1.879)
paintgreen=aged('Work trucks','445954',.296,.45,.491)
tinted=aged('Airside blue','153346',.195,.436,.412,'painted_concrete_02',1.645)

def markings(name,color):
    m=aged(name,color,.018,.681,.48,'concrete_slab_wall_02',2.461)
    link=bsdf(m).inputs['Base Color']
    wc=tex_co(m)
    val=texture(m,wc,'garage_floor','Displacement',scale=3.67,proj='FLAT')
    grit=noise(m,wc,111.776,3)
    scratch=mathop(m,'ADD',val,mathop(m,'MULTIPLY',grit,.343))
    mask=ramp(m,scratch,.09,1,.413,.594)
    wire(m,product(m,texture(m,wc,'concrete_floor_worn_001',scale=6.258),link.links[0].from_socket,mask,'MIX'),link)
    bump(m,val,.006,.53)
    return m

roadred=markings('Apron red','b64228')
roadgold=markings('Centerline','e5a523')
roadwhite=markings('Faded stripes','e7dfcc')
roadchar=markings('Tar','373430')

def flightline():
    from ground import rubber_stains
    for m in [cement,roadwhite,roadred,roadgold]:rubber_stains(m)
    # The six strips in the historical description represent 150 feet of width.
    # Only a fragment is staged here. The public tour contains no survey coordinates.
    box((0,0,-.144),(586,578,.205),asphalt)
    for i in range(6):
        y=116+(i-2.5)*7.62
        x=np.arange(-256,247,7.62)
        cuboids([((u+3.81*(i%2),y,-.135),(7.591,7.59,.256)) for u in x],tarmac)
    cuboids([((x,116,-.004),(8,.282,.013)) for x in np.arange(-247,257,15.24)],roadwhite)
    for d in [-22.469,22.469]:
        box((0,116+d,-.004),(503,.237,.012),roadwhite)
    # Staggered slabs at the gate and rough resilient filler in the joints.
    box((0,0,-.144),(132,119,.221),roadchar)
    for i in range(-13,14):
        for j in range(-11,12):
            x=5.181*i-.803
            y=j*5.181+1.031
            box((x,y,-.115),(5.161,5.161,.23),cement,.014 if abs(i)<=6 and abs(j)<=6 else 0)
    # Centerline and a sequence of parking bars. Scale cues for the nose gear.
    for s in [-1,1]:
        box((s*21.523,3.219,.003),(.164,109,.005),roadred)
        box((s*21.265,3.219,.003),(.121,109,.005),roadwhite)
    box((7.94,0,.006),(42.241,.213,.005),roadgold)
    for x,w in [(-12.34,4.03),(-14.72,3.69),(-16.461,2.998)]:
        box((x,0,.006),(.163,w,.006),roadgold)
        box((x-.19,0,.006),(.188,.162,.005),roadgold)
    cuboids([((x,-16.833,.003),(1.211,.106,.005)) for x in np.arange(-21,22,2.736)],roadwhite)
    for d in [-1,1]:
        box((0,-24.887+d*2.694,.003),(129,.118,.006),roadwhite)
    cuboids([((x,-24.887,.003),(1.704,.124,.006)) for x in np.arange(-64,64,4.728)],roadwhite)
    with group((-10.24,-10.21,.008)):
        for k in [-1,1]:
            box((k*1.316,0,0),(.095,4.33,.006),roadgold)
            box((k*1.316,2.134,0),(.792,.118,.006),roadgold)
        sign('STOP',(0,-1.571,.005),.436,roadwhite,ZERO,spacing=1.104)
        sign('07',(-7.689,10.316,.003),1.616,roadgold,(0,0,pi*.5),font='LiberationSans-Bold')
    for i in range(9):
        x=-10.218+(i-4)*.459
        box((x,-24.886,.008),(.261,5.146,.008),roadwhite)
    for k in range(5):
        x=-30.643+3.613*k
        box((x,-13.79,.005),(.089,5.374,.006),roadwhite)
    for j in range(48):
        x=(-.884+random.uniform(-12.,11.)) if j>17 else random.uniform(-2,10)
        y=random.uniform(-20,13) if j>17 else random.choice([-1,1])*2.61+random.uniform(-.58,.58)
        # Feathered grime streaks narrow to a point at each end.
        with group((x,y,.003),(0,0,random.uniform(-.06,.06))):
            w=random.uniform(.019,.083)
            l=random.uniform(.17,1.218)
            mesh([(-l,0,0),(-.67*l,-.36*w,0),(.17*l,-w,0),(l,.29*w,0),(-.39*l,.133*w,0)],[(0,1,2,3,4)],tirepaint)

    # Perforated covers and tie-down anchors flush with the slab.
    for x,y in [(-20.911,-17.67),(-13.064,-15.746),(-5.937,-12.006),(-13.264,-1.916),
            (-3.021,-5.627),(4.277,-1.801),(-27.229,-10.611),(-19.824,-6.881),(-8.999,3.1)]:
        with group((x,y,0)):
            cyl((0,0,.004),.161,.008,cut)
            ring((0,0,.008),.156,.011,bare)
            cyl((0,0,.009),.118,.006,graphite)
            tube((0,-.122,.012),(0,.122,.012),.016,sash)
            for j in range(6):
                t=j*pi/3
                cyl((cos(t)*.139,sin(t)*.139,.011),.011,.007,steel,6)
    for x in [-34.678,-19.223,-11.911,2.672,18.1]:
        with group((x,-20.982,.005)):
            box((0,0,0),(.819,.4,.009),cut,.004)
            box((0,0,.006),(.767,.36,.006),black)
            cuboids([((u,0,.015),(.021,.36,.014)) for u in np.arange(-.361,.371,.042)],bare)
            for y in [-.148,0,.148]:box((0,y,.013),(.741,.033,.013),sash)
    # A stop-line identifier, cable boxes and taxiway edge lights.
    for j in [-1,1]:
        for x in range(-228,228,24):
            y=62*j
            cyl((x,y,.096),.155,.24,sash,10)
            cyl((x,y,.256),.093,.214,tinted,10)
    for x,y,n in [(34.216,-17.23,'B'),(42.11,6.871,'A'),(-12.76,31.826,'C')]:
        with group((x,y,0),(0,0,pi/2 if y<0 else -.278)):
            box((0,0,.688),(2.02,.42,.829),cut,.066)
            for i in [-1,1]:cyl((i*.615,0,.191),.048,.382,sash)
            box((.413,-.211,.678),(1.139,.01,.753),hand)
            sign(n,(-.572,-.222,.69),.488,hand)
            sign('3',(.168,-.222,.69),.475,graphite)
            box((.653,-.224,.678),(.427,.007,.071),graphite)
            for k in [-1,1]:box((.801,-.224,.67+.073*k),(.241,.008,.066),graphite,0,(0,.788*k,0))

def airstairs():
    # A freestanding period stair at a nominal 2.567 m sill.
    z=aircraft.L1_SILL
    with group((aircraft.L1,-3.788,.0)):
        box((0,.954,z-.102),(1.421,1.829,.203),white,.029)
        box((0,.952,z+.008),(1.31,1.814,.029),pavement,.009)
        for yy in [1.067,1.796,.036]:
            box((0,yy,z+.027),(1.317,.15,.016),ochre,.004)
        cuboids([((0,t,z+.028),(1.282,.018,.016)) for t in np.arange(.149,1.739,.053) if abs(t-1.067)>.111],bare)
        box((0,1.902,z-.081),(1.371,.207,.157),rubber,.026)
        h=z/13;dy=.301
        for i in range(12):
            a=-(i+.5)*dy
            b=z-(i+1)*h
            box((0,a,b-.036),(1.228,dy+.02,.072),bare,.011)
            box((0,a-.115,b+.001),(1.228,.067,.008),roadgold,.001)
            box((0,a+.123,b+.038),(1.215,.034,h),white,.014)
            cuboids([((0,a-.043+t*.026,b+.001),(1.179,.011,.005)) for t in range(6)],cut)
        for k in [-1,1]:
            x=k*.652
            box((k*.719,.823,z+.403),(.103,1.629,1.082),white,.036)
            for a in [.118,1.519]:
                tube((x,a,z),(x,a,z+1.077),.042,disks)
            tube((x,.001,z+1.076),(x,1.647,z+1.076),.042,hand)
            # Scuffed bead along the stair sidewall.
            for shift,r,col in [(0,.167,white),(.699,.088,white),(1.02,.043,hand)]:
                a=(x,-3.674,.108+shift)
                b=(x,.049,z-.014+shift)
                if shift>1:tube(a,b,r,col)
                else:linebox(a,b,r,col,.201 if not shift else .546,.013)
            for i in range(5):
                y=-.917*i
                base=z+y*(h/dy)-.128
                tube((x,y,base-.117),(x,y,base+1.141),.044,bare)
                for off in [.299,.738]:
                    cyl((x+.048*k,y,base+off),.024,.015,graphite,10,(0,pi/2,0))
            for y in [-.348,1.398]:
                box((x*.872,y,z*.491),(.104,.149,z-.218),white,.012)
                box((x*.872,y,.337),(.134,.261,.533),steel,.013)
                linebox((x*.872,y,.891),(x*.872,y-.809,1.771),.072,bare,.095,.004)
            linebox((x*.883,1.392,2.289),(x*.883,-1.263,.338),.078,white,.084,.008)
            linebox((x*.883,-1.964,1.114),(x*.883,.323,.329),.078,white,.084,.008)
            box((x,-.303,.422),(.118,4.638,.191),white,.011)
            for y in [-1.849,.864]:
                with group((k*.716,y,.287),(0,0,pi/2)):wheel(.289,.162)
            box((x*1.064,-.536,1.73),(.143,1.647,.641),tinted,.02,(.581,0,0))
            with group((x*1.197,-.543,1.735),(.581,0,0)):
                sign('07',(0,0,0),.339,white,(pi/2,0,k*pi/2))
        box((0,-2.162,.431),(1.149,.114,.214),tinted,.018)
        for j in [-1,1]:
            tube((j*.472,-2.103,.363),(0,-4.25,.223),.045,steel)
        ring((0,-4.29,.221),.096,.019,steel)
        for k in [-1,1]:box((k*.537,-3.898,.037),(.219,.222,.073),rubber,.018)
def truck_body(col=hand,detail=True):
    # An original compact ground tug. Cowl, bumper and a single open driving station.
    box((0,0,.469),(3.749,1.741,.596),col,.116)
    box((.746,.0,.918),(1.951,1.718,.489),col,.133)
    box((.734,.0,1.17),(1.786,1.624,.046),putty,.019)
    box((-1.497,0,.936),(.694,1.69,.37),col,.107)
    box((-.591,0,.789),(1.045,1.421,.139),rubber,.058)
    box((-.286,.423,1.01),(.584,.612,.194),lining,.075)
    box((-.029,.423,1.303),(.132,.612,.585),lining,.038,(0,-.13,0))
    tube((-1.213,.421,1.078),(-.856,.421,1.296),.049,steel)
    ring((-.863,.421,1.31),.247,.018,black,(0,-.829,0))
    cyl((-.864,.421,1.31),.061,.081,steel,20,(0,-.829,0))
    for k in [-1,1]:
        box((k*1.86,0,.385),(.193,1.846,.256),rubber,.041)
        for y in [-.756,.756]:
            with group((k*1.157,y,.372)):
                wheel(.368,.307,hub=bare)
                box((0,0,.414),(.907,.493,.099),col,.014)
        with group((.867,k*.862,.979),(0,0,pi if k==1 else 0)):
            vent((0,0,0),1.156,.289,6,col)
            if detail:label('E - 22',(-1.919,0,-.422),.593,.19,col,graphite,.538)
        box((.017,.788*k,1.506),(.072,.058,1.306),col,.011)
        box((-1.143,.788*k,1.506),(.072,.058,1.306),col,.011)
        cyl((-1.837,k*.575,.921),.092,.074,iron,24,(0,pi/2,0))
        cyl((-1.88,k*.575,.921),.084,.022,bone,24,(0,pi/2,0))
        box((1.725,k*.613,.945),(.022,.26,.09),claret,.014)
        tube((-1.868,k*.61,.411),(-2.031,k*.61,.582),.031,steel)
    box((-.621,0,2.147),(1.608,1.803,.109),col,.071)
    box((-1.165,0,1.651),(.022,1.542,.919),screen,.008)
    box((-.034,0,1.688),(.041,1.552,.779),glass,.018)
    # Divided windshield, wiper, mirrors, lens rings and a grille.
    for y in [-.742,.0,.742]:
        box((-1.182,y,1.683),(.043,.041,.894),iron,.008)
    for z in [1.226,2.082]:
        box((-1.184,0,z),(.047,1.534,.039),cut,.004)
    box((-1.847,0,.94),(.027,.759,.321),rubber,.011)
    cuboids([((-1.861,u,.94),(.014,.02,.298)) for u in np.arange(-.326,.342,.061)],bare)
    for k in [-1,1]:
        y=k*.583
        ring((-1.895,y,.927),.098,.013,bare,(0,pi/2,0),n=24)
        linebox((-1.185,y,1.27),(-1.221,y-k*.196,1.766),.017,iron,.023)
        linebox((-1.228,y-k*.038,1.521),(-1.228,y-k*.31,1.837),.018,rubber,.019)
        tube((-1.129,.741*k,1.822),(-1.192,1.033*k,1.814),.019,iron)
        box((-1.198,1.045*k,1.83),(.076,.152,.283),rubber,.028)
        box((-1.154,1.044*k,1.83),(.021,.124,.253),bare,.013)
        box((-1.833,.828*k,.653),(.058,.113,.105),orange,.013)
    if detail:
        with group((-1.869,0,.59),(0,0,-pi/2)):
            label('TOW  4',(0,0,0),.478,.172,biscuit,cut,.54)
    cyl((-.243,.482,2.24),.146,.128,carbon)
    cyl((-.243,.482,2.362),.118,.156,orange,24,bevel=.031)
    tube((.324,-.676,1.09),(.324,-.676,1.891),.066,iron)
    cyl((.324,-.676,1.949),.081,.169,black,16)
    if detail:
        for y in [-.46,.0,.46]:
            linebox((.541,y,1.193),(1.503,y,1.193),.075,col,.046,.004)

def supply_cart(pos,angle=0,mat=tinted):
    with group(pos,(0,0,angle)):
        box((.013,0,.444),(2.526,1.223,.216),iron,.033)
        for k in [-1,1]:
            x=k*.859
            for j in [-.519,.519]:
                with group((x,j,.239)):wheel(.244,.153)
            box((x,0,.51),(.75,1.393,.093),mat,.029)
            box((k*1.028,0,.893),(.056,1.152,.818),mat,.016)
            tube((k*1.055,-.528,.696),(k*1.055,.528,.696),.025,chrome)
        box((0,0,.938),(2.122,1.063,.8),mat,.074)
        with group((.418,-.53,.994)):
            vent((0,0,0),.809,.528,10,mat)
            box((-1.015,0,.0),(.477,.026,.441),iron,.017)
            for x in [-1.083,-.938]:
                cyl((x,-.016,.072),.061,.022,ivory,24,HUB,.002)
                cyl((x,-.031,-.097),.044,.043,black,20,HUB,.004)
        for y in [-1,1]:
            tube((-1.067,.523*y,.347),(-2.197,0,.114),.047,steel)
            tube((-.966,.551*y,1.279),(.949,.551*y,1.279),.021,chrome)
            box((.0,.597*y,.463),(.97,.041,.087),claret,.016)
        ring((-2.269,0,.097),.101,.026,steel)
        box((0,0,1.375),(1.98,.866,.079),white,.017)
        for j in range(5):
            ring((.233,-.037,1.453+j*.023),.397+j*.012,.023,gasket)
        cable([(-.048,-.574,.979),(-.196,-.738,.687),(-.68,-.739,.051),(-.792,-.876,.037),
               (-.516,-1.609,.03),(.796,-1.152,.032),(1.898,-.914,.032)],.019,rubber)

def windsock(pos,angle=0,scale=1):
    with group(pos,(0,0,angle),scale=scale):
        tube((0,0,0),(0,0,7.611),.077,bare,rr=.059)
        for i in range(5):
            cyl((0,0,.657+i*1.269),.083,1.267,white if i%2 else claret)
        for j in range(3):
            a=j*tau/3
            tube((0,0,7.566),(.994,.421*cos(a),7.281+.421*sin(a)),.012,carbon)
        ring((.994,0,7.281),.421,.024,steel,(0,pi/2,0))
        for i in range(7):
            v=[]
            for x in np.linspace(i/7,(i+1)/7,13):
                for a in np.arange(32)*tau/32:
                    r=(.414-.263*x)*(1+.045*sin(39*x+a*2)+.022*cos(61*x+4*a))
                    v.append((.994+x*3.721,.027*sin(x*6)+r*cos(a),7.281-x*x*.914+.044*sin(x*7)+r*sin(a)))
            mesh(v,quads(32,13,True),orange if i%2==0 else white,True)
        cyl((0,0,7.866),.125,.291,pilot,12)

def hangar_facade(pos,angle,no,scale=1,lit=False):
    with group(pos,(0,0,angle),scale=scale):
        span=43.8;d=44.9
        box((0,d*.5,6.83),(span,d,13.66),duct,.118)
        for k in [-1,1]:
            box((11*k,d*.5,14.48),(22.59,d+.867,.171),sash,.027,(0,.115*k,0))
            # Fascia and upper panel field.
            for y in [-.244,d+.017]:
                box((11*k,y,14.337),(22.417,.261,.583),sash,.03,(0,.115*k,0))
                box((11*k,y,13.576),(22.119,.178,.283),sash)
            box((k*21.368,-.233,6.991),(1.733,.612,13.593),sash,.037)
            box((k*21.368,-.524,2.132),(1.76,.068,4.268),tinted,.018)
            cuboids([((k*21.91,y,6.526),(.112,.042,12.959)) for y in np.arange(.1,44.89,.281)],sheet)
            for j in range(8):
                y=2.46+5.632*j
                box((k*21.944,y,9.57),(.12,4.889,1.609),screen)
                cuboids([((k*22.007,y+v,9.57),(.071,.066,1.57)) for v in np.arange(-2.41,2.41,.66)],sash)
                box((k*22.041,y-2.739,6.817),(.214,.17,13.37),sash)
        mesh([(-21.9,-.191,13.65),(21.9,-.191,13.65),(0,-.191,15.676)],[(0,1,2)],sheet)
        box((0,-.19,6.19),(41.11,.116,12.323),carbon)
        for i in range(6):
            x=(i-2.5)*6.756
            depth=-.278-.077*min(i,5-i)
            box((x,depth,6.123),(6.739,.151,12.228),sheet,.019)
            cuboids([((x+u,depth-.094,6.123),(.041,.044,12.149)) for u in np.arange(-3.337,3.321,.229)],duct)
            box((x,depth-.139,1.138),(6.732,.083,2.212),tinted,.012)
            box((x,depth-.126,9.712),(6.685,.129,2.098),glass)
            cuboids([((x+k*.73,depth-.197,9.712),(.063,.075,2.143)) for k in range(-4,5)],sash)
            for z in [2.28,7.44,8.676,9.714,10.74]:
                box((x,depth-.211,z),(6.725,.097,.101),duct)
            box((x-3.302,depth-.143,6.156),(.119,.204,12.319),sash,.006)
            box((x,-.558,12.897),(.914,.304,.286),iron,.026)
            box((x,-.731,12.851),(.813,.092,.17),fluor if lit else linen)
        sign(no,(-3.31,-.811,5.334),3.321,tinted,width=.921)
        for y in [6,14,22,30,38]:
            box((0,y,15.781),(2.91,3.337,.739),sheet)
            box((0,y,16.196),(3.143,3.572,.144),sash)
        with group((15.491,-.564,0)):
            box((0,-.068,1.188),(1.27,.142,2.38),biscuit)
            box((0,-.121,1.173),(1.161,.151,2.322),sash)
            box((0,-.206,1.623),(.741,.056,.883),screen)
def station(w=18,d=12,n=1,withdoors=True):
    h=3.561*n
    box((0,d/2,h/2),(w,d,h),biscuit,.041)
    box((0,d/2,h),(w+.514,d+.456,.231),sash,.027)
    box((0,d/2,h/2-.18),(w+.037,d+.049,h-.201),sheet)
    for side in range(4):
        ww=w if side%2==0 else d
        depth=d if side%2==0 else w
        with group((0,d/2,0),(0,0,side*pi/2)):
            by=-depth/2-.036
            box((0,by,.456),(ww,.088,.889),tinted)
            for i in range(n):
                z=i*3.55+2.206
                windows=max(2,int(ww/2.41))
                for j in range(windows):
                    x=ww*(j+.5)/windows-ww/2
                    if withdoors and i==0 and j==1 and side==0:
                        box((x,by,1.27),(1.601,.134,2.54),biscuit)
                        box((x,by-.053,1.24),(1.5,.134,2.48),tinted)
                        box((x,by-.118,1.688),(1.314,.127,1.149),screen)
                        box((x,by-.477,2.768),(2.048,1.191,.136),tinted)
                    else:
                        box((x,by,z),(1.762,.129,1.476),sash)
                        box((x,by-.063,z),(1.65,.108,1.377),glass if j%3 else screen)
                        box((x,by-.13,z),(.065,.054,1.389),duct)
                box((0,by-.091,z+.836),(ww+.079,.132,.15),tinted)
    for j in [-1,1]:
        box((j*.281*w,d*.704,h+.704),(2.31,1.951,1.301),sash)
        box((j*.281*w,d*.704,h+1.38),(2.454,2.033,.15),duct)
        tube((.3*w,j*.216*d+.5*d,h),(.3*w,j*.216*d+.5*d,h+1.68),.147,cut)

def tower():
    # Independent mid-century tower with a glazed flared cab and a roof walkway.
    with group((-53.629,-30.19,.012),(0,0,1.698)):
        station(15.281,12.31,2)
        with group((0,5.957,0)):
            box((0,0,11.47),(6.892,7.112,19.671),biscuit,.076)
            for k in range(4):
                with group(rot=(0,0,pi/2*k)):
                    box((.0,-3.593,13.136),(1.569,.152,13.409),sheet)
                    for z in [9.54,13.344,17.092,19.228]:
                        box((0,-3.689,z),(1.16,.114,1.382),screen)
                        box((0,-3.754,z),(.077,.089,1.397),sash)
                    for x in [-3.041,3.041]:
                        box((x,-3.554,13.552),(.169,.298,13.511),claret)
            for z,r,th,mat in [(20.041,5.04,.624,sheet),(20.449,5.711,.226,sash),
                (21.174,4.46,1.35,duct),(21.978,4.653,.364,sash),(25.041,5.192,.422,tinted),
                (25.328,4.648,.401,biscuit),(25.676,4.209,.321,duct)]:
                cyl((0,0,z),r,th,mat,8)
            lathe([(4.387,22.048),(4.99,24.946)],glass,8,smooth=False)
            for i in range(8):
                a=i*pi/4
                x,y=cos(a),sin(a)
                tube((x*4.392,y*4.392,22.042),(x*5.063,y*5.063,24.951),.096,tinted)
                tube((x*5.568,y*5.568,20.582),(x*5.568,y*5.568,21.572),.052,steel)
                a+=pi/8
                x,y=cos(a),sin(a)
                tube((x*4.061,y*4.061,22.042),(x*4.636,y*4.636,24.951),.055,tinted)
            for z in [20.964,21.557]:ring((0,0,z),5.569,.039,steel,n=8)
            for x,y,ht in [(.0,0,4.22),(-3.613,.0,7.61),(2.62,2.02,3.004),(-.841,3.119,4.971)]:
                cyl((x,y,25.779+ht/2),.054,ht,sash)
                cyl((x,y,25.824+ht),.123,.193,pilot,10)
            ball((1.17,-.929,26.294),.99,white,16)
            box((.04,0,28.461),(5.537,.648,.721),claret,.036,(0,0,.651))

def pole(x,y,h):
    with group((x,y,0)):
        cyl((0,0,.481),.265,.962,cement,12)
        tube((0,0,.67),(0,0,h),.134,steel,rr=.086)
        for k in [-1,1]:
            box((k*.725,0,h-.193),(1.506,.121,.11),steel)
            for j in [1.16,.464]:
                box((k*j,-.131,h),(.588,.419,.468),iron,.043,(.635,0,0))
                box((k*j,-.324,h-.132),(.529,.051,.39),bare,.011,(.635,0,0))
        cyl((0,0,h+.406),.067,.139,pilot,12)

def delivery(color,style):
    box((0,0,.447),(5.119,1.781,.331),cut,.031)
    box((0,0,.919),(5.569,2.117,.826),color,.102)
    box((-2.736,0,.944),(.172,1.776,.443),rubber,.057)
    box((-1.476,0,1.348),(2.624,2.094,.187),color,.073)
    box((-.686,0,1.751),(1.89,2.03,.841),glass,.091)
    box((-.647,0,2.17),(2.103,2.046,.136),color,.065)
    for k in [-1,1]:
        box((-.074,k*1.004,1.741),(.208,.083,.879),color)
        box((-1.496,k*1.001,1.741),(.102,.095,.828),color,.014,(0,.164,0))
        box((1.592,k*1.008,1.324),(2.339,.081,.185),color,.021)
        box((2.776,k*.867,.91),(.021,.184,.326),claret,.019)
        box((-2.842,k*.674,1.141),(.064,.354,.133),white)
        for xk in [-1.796,1.742]:
            cyl((xk,k*.971,.418),.417,.347,rubber,18,HUB)
            cyl((xk,k*1.144,.418),.227,.084,sash,12,HUB)
        box((2.863*k,0,.621),(.213,2.268,.16),bare,.023)
    if style==0:
        box((1.607,0,1.419),(2.273,1.952,.213),paintgreen)
    elif style==1:
        box((1.697,0,1.773),(2.937,2.176,1.692),sheet,.117)
    else:
        box((1.737,0,1.699),(2.187,2.012,.887),color,.121)
        box((1.663,0,1.812),(1.647,2.028,.507),glass,.021)
        box((.94,0,2.141),(1.938,2.031,.179),color,.022)
        box((.313,0,1.734),(.723,2.032,.866),color,.029)

def airport():
    for i,x in enumerate([-51.94,.0,51.94]):
        hangar_facade((x,45.57,.0),0,'0'+str(i+1))
    for x,y,w in [(74.12,32,13.4),(95.,27.,17.19),(137.,46.,52.),(-96.1,29.8,17.),(-152.69,55.,62.)]:
        with group((x,y,0),(0,0,-.036)):station(w,14,1 if w<36 else 2)
    for x,y in [(-76.2,87),(87.66,-27.1),(-105.4,-31.71)]:
        for j in range(3):
            cyl((x+j*13.41,y,4.579),5.618,9.193,biscuit,36)
            cyl((x+j*13.41,y,6.124),5.646,1.163,claret,36)
            cyl((x+j*13.41,y,9.231),5.776,.297,sash,36)
    # Terminal and work buildings seen from the top stair.
    tower()
    for x,y,rot,w,d,h in [(-35.26,-52.13,pi,26,14,1),(-6.063,-51.16,pi,28,12,2),
        (21.27,-51.943,pi,22,17,1),(43.16,-51.6,pi,18,11,1),(-65.11,-.52,pi/2,31,11,2)]:
        with group((x,y,.0),(0,0,rot)):station(w,d,h)
    for x in [-64.8,-36.38,-13.611,14.27,41.03,63.58]:
        pole(x,33.697,13.711)
        if x<44:pole(x,-39.723,12.811)
    for i in range(18):
        x=random.choice([-1,1])*random.uniform(38.812,134.719)
        y=random.choice([-1,1])*random.uniform(17.1,41.44)
        with group((x,y,0),(0,0,random.choice([0,pi,pi/2]))):
            delivery(random.choice([biscuit,white,paintgreen]),i%3)
    for x,y in [(19.53,22.714),(-31.22,-31.457)]:windsock((x,y,.01),-1.13)

def gate():
    shuttle.build((-26.048,-16.866,.007),radians(15.4))
    with group((-22.336,-30.188,.005),(0,0,-.173)):truck_body(white)
    with group((-19.434,-3.832,.0),(0,0,2.756)):truck_body(hand)
    supply_cart((-3.13,-9.433,.007),-.198,hand)
    supply_cart((-5.582,-10.49,.008),-.351,white)
    supply_cart((17.611,4.93,.012),-.682,paintgreen)
    # Belt equipment remains well clear of the sliding approach.
    for i in range(3):
        flightcase((3.271+i*1.24,-6.761,.017),.012+i*.049)
    for x,y in [(-16.681,-.03),(-15.263,-3.772),(-12.428,-7.29),(-7.462,-7.176),
                (-6.417,-3.542),(-6.443,-6.126),(-3.286,7.218),(1.111,-15.682),(6.573,-15.446),
                (15.28,-3),(-20.743,-13.133),(-21.318,-19.438),(-23.447,-19.273),
                (-31.59,-15.796),(-18.454,-19.343),(-12.351,-19.545),(-1.262,-19.425)]:
        cone(x,y,.987)
    # High visibility apron clearance boundary.
    for x,y in [(-7.217,-5.613),(-6.884,-3.592),(-18.226,-2.888)]:
        with group((x,y,.001)):
            box((0,0,.057),(.523,.614,.094),rubber,.039)
            cyl((0,0,.531),.052,1.06,hand)
            box((0,0,1.284),(.816,.061,.403),cut,.018)
            label('CLEAR',(0,-.039,1.284),.776,.366,roadgold,cut,.432)
    cable([(-3.528,-10.01,.38),(-4.36,-10.4,.031),(-5.32,-9.78,.031),
        (-5.71,-7.627,.031),(-6.981,-7.672,.031),(-7.415,-5.863,.044),
        (-7.492,-3.673,.226),(-7.49,-1.664,1.77)],.022,gasket)
    airstairs()

def groom():
    random.seed(563)
    environment.sky('sunflowers_puresky',218,.778)
    environment.warm_sun(32,218,4.438,'ffedd9')
    environment.terrain(True)
    flightline()
    airport()
    gate()
    aircraft.shuttle()

def construct(era):
    if era=='groom':groom()
    elif era=='angel':ranch()
    elif era=='oxcart':
        import navy
        navy.construct()
    else:raise ValueError(era)
def salt():
    m=paint('Alkali flat','d0b89c',0,.787)
    coord=tex_co(m)
    loam=texture(m,coord,'dry_ground_rocks',scale=7.671)
    tint=product(m,loam,(1.9,1.71,1.433))
    powder=ramp(m,noise(m,coord,9.582,5),(.187,.153,.114),(.547,.479,.398),.162,.73)
    tint=product(m,powder,tint,.302,'MIX')
    base=product(m,tint,ramp(m,noise(m,coord,.064,6),.711,1.206,.213,.69))
    # Vary the fracture width across the playa. Finer dust overlays the older layer.
    vector=node(m,'VectorMath')
    vector.operation='ADD'
    shift=node(m,'TexNoise')
    shift.inputs['Scale'].default_value=11.619
    shift.inputs['Detail'].default_value=4.1
    wire(m,coord,shift.inputs[0])
    stretch=node(m,'VectorMath')
    stretch.operation='SCALE'
    stretch.inputs['Scale'].default_value=.062
    wire(m,shift.outputs[1],stretch.inputs[0])
    wire(m,coord,vector.inputs[0])
    wire(m,stretch.outputs[0],vector.inputs[1])
    cell=node(m,'TexVoronoi')
    cell.feature='DISTANCE_TO_EDGE'
    cell.voronoi_dimensions='2D'
    cell.inputs['Scale'].default_value=3.31
    wire(m,vector.outputs[0],cell.inputs[0])
    lines=ramp(m,cell.outputs[0],0,1,.003,.019)
    veil=ramp(m,noise(m,coord,1.03,5),.604,.001,.161,.733)
    base=product(m,base,lines,veil)
    wire(m,base,bsdf(m).inputs['Base Color'])
    fine=texture(m,coord,'sandy_gravel','Displacement',scale=2.722)
    bump(m,mathop(m,'ADD',fine,mathop(m,'MULTIPLY',lines,.311)),.017,.46)
    box((0,0,-.151),(582,481,.296),m)
    # Uneven scuff strips where a test crew has been standing. No painted markings.
    for j in range(149):
        x=random.gauss(-5.351,2.46)
        y=random.gauss(-5.101,4.766)
        if abs(x)<3 and abs(y)<.61:continue
        ball((x,y,-.008),random.uniform(.013,.043),sandy,8,(1.31,1.721,.451))

army=aged('Olive drab','555c42',.179,.576,.781,'painted_concrete_02',1.267)
cotton=aged('Canvas','79755e',.018,.794,.445)
dusty=aged('Canvas piping','494833',.193,.462,.277)
def runabout(pos,angle):
    """An open, box-fendered 1950s utility vehicle."""
    with group(pos,(0,0,angle)):
        x0=-1.631
        box((0,0,.515),(3.114,1.242,.237),army,.034)
        box((.472,0,.761),(2.249,1.428,.282),army,.035)
        box((1.426,0,.982),(.087,1.471,.67),army,.025)
        box((-.173,0,1.019),(.141,1.466,.653),army,.026)
        box((-.966,0,1.012),(1.281,1.104,.513),army,.085)
        box((-1.063,0,1.286),(1.312,1.186,.096),army,.035)
        box((x0,0,1.041),(.084,1.416,.598),army,.041)
        box((-1.731,0,.559),(.184,1.762,.191),army,.019)
        for j in range(9):
            y=(j-4)*.092
            box((x0-.037,y,1.021),(.029,.064,.416),rubber,.014)
        for k in [-1,1]:
            for x in [-1.019,1.069]:
                with group((x,k*.689,.33)):
                    wheel(.341,.194,hub=army)
                    for j in range(24):
                        a=j*tau/24
                        box((.338*sin(a),.0,.338*cos(a)),(.048,.161,.016),rubber,.003,(0,a,0))
            box((-1.093,k*.658,.988),(1.286,.343,.041),army,.014)
            box((-.369,k*.649,.815),(.614,.342,.043),army,.014,(0,.782,0))
            box((1.016,k*.589,1.007),(.907,.367,.446),army,.031)
            box((.387,k*.373,1.019),(.518,.533,.137),cotton,.069)
            box((.684,k*.365,1.211),(.082,.547,.483),cotton,.034,(0,.091,0))
            box((.756,k*.718,1.14),(1.408,.042,.202),army,.021)
            box((.891,k*.728,1.048),(1.143,.026,.463),army,.013)
            tube((.328,k*.763,.971),(.61,k*.763,.971),.017,steel)
            tube((-.071,k*.699,1.301),(.041,k*.699,1.933),.026,army)
            cyl((x0-.04,k*.562,1.121),.139,.119,army,32,(0,pi/2,0))
            cyl((x0-.101,k*.562,1.121),.111,.019,black,32,(0,pi/2,0))
            cyl((x0-.114,k*.562,1.121),.09,.016,bone,32,(0,pi/2,0))
            ring((x0-.124,k*.562,1.121),.098,.012,bare,(0,pi/2,0))
            cyl((x0-.068,k*.547,.88),.038,.081,orange,16,(0,pi/2,0))
            tube((.093,k*.638,1.347),(-.02,k*.644,1.637),.016,rubber)
            tube((-.078,k*.681,1.419),(-.171,k*.842,1.567),.014,army)
            cyl((-.184,k*.842,1.614),.071,.036,bare,24,(0,pi/2,0))
            box((1.451,k*.618,.719),(.077,.131,.096),claret,.023)
            tube((-1.133,k*.603,1.151),(-1.121,k*.603,1.311),.012,iron)
        for y in [-.691,0,.691]:
            tube((-.071,y,1.327),(.039,y,1.931),.027,army)
        for z,x in [(1.367,-.061),(1.944,.046)]:
            box((x,0,z),(.042,1.421,.057),army,.009)
        box((-.012,0,1.641),(.021,1.363,.577),screen,0,(0,.181,0))
        ring((.104,-.362,1.317),.191,.023,rubber,(0,.851,0))
        tube((-.132,-.322,1.118),(.098,-.361,1.31),.037,dusty)
        with group((1.599,.173,1.044),(0,0,pi/2)):wheel(.343,.186,hub=army)
        sign('FIELD',(-.88,-.564,1.127),.113,stencil,spacing=1.167)
        for k in [-1,1]:tube((-1.714,.52*k,.647),(-1.799,.52*k,.776),.017,steel)
        tube((1.385,-.682,1.182),(1.334,-.663,2.763),.011,steel,rr=.005)

def camp():
    box((0,89,-.077),(508,27,.191),asphalt)
    # A small service camp at the edge of the lake. No later control tower.
    for x in [-95.14,-66.81]:
        with group((x,122,0),scale=.543):
            box((0,18,5.831),(38,36,11.662),sheet)
            box((0,-.073,4.323),(32.848,.211,8.699),tinted)
            box((0,-.184,4.323),(29.516,.183,8.441),graphite)
            for i in [-1,1]:
                box((i*9.469,18,13.133),(19.929,37,.344),sash,.02,(0,i*.179,0))
                box((i*14.213,-.199,5.481),(8.887,.207,10.853),sheet)
            mesh([(-18.867,-.012,11.64),(18.867,-.012,11.64),(0,-.012,14.81)],[(0,1,2)],sheet)
    for y in [118.81,143.471,174.581]:
        for x in [-27.61,-8.332,11.3,33.46,54.19,75.262]:
            with group((x,y,-.002)):
                box((0,0,1.694),(16.181,5.471,3.383),sheet)
                box((0,0,3.391),(16.63,5.933,.151),biscuit)
                for j in range(7):box((2.191*(j-3),-2.741,1.892),(1.264,.054,1.014),screen)
                cyl((6,1.162,3.436),.184,1.417,cut)
    for x in [-132.48,-126.933,-121.278]:
        cyl((x,116.94,2.42),2.36,4.842,biscuit,28)
        ring((x,116.94,4.801),2.41,.06,cut)
    for j in [-1,1]:
        for i in range(4):
            with group((j*(62.146+i*9.826),109.611,0),(0,0,pi*.459)):
                delivery(tinted if j==1 else paintgreen,i%3)
    windsock((-19.212,22.151,0),-.13,.892)
    poles=[]
    for x in [-142,-110,-78,-46,-14,18,50,82,114]:
        y=111.29
        cyl((x,y,3.529),.091,7.058,cut)
        box((x,y,6.581),(.09,1.419,.087),cut)
        poles.append((x,y,6.696))
    for d in [.464,-.464]:
        for (x,y,z),(a,b,c) in zip(poles,poles[1:]):
            cable([(x,y+d,z),((x+a)/2,(y+b)*.5+d,z-.753),(a,b+d,c)],.015,black)

def ranch():
    random.seed(821)
    for key in ['old_military_crate','metal_toolbox','vintage_radio_transceiver','wooden_military_crate']:
        prop(key,None)
    environment.sky('qwantani_sunrise_puresky',-9.327,.477)
    environment.warm_sun(5.726,-9.327,3.962,'ffbf89')
    environment.terrain(True)
    salt()
    camp()
    aircraft.angel()
    runabout((-13.77,3.413,.018),-2.162)
    runabout((11.344,12.425,.018),-2.542)
    with group((-31.219,-21.271,0),(0,0,2.38),scale=1.23):
        delivery(army,0)
        # Canvas cover on the utility truck.
        for x in [.519,1.527,2.739]:
            cable([(x,-1.013,1.332),(x,-1.013,2.071),(x,-.78,2.263),(x,0,2.437),(x,.78,2.263),(x,1.013,2.071),(x,1.013,1.332)],.038,dusty)
        v=[]
        for x in np.linspace(.511,2.75,20):
            for a,z in [(-1.059,1.286),(-1.048,2.138),(-.86,2.288),(0,2.502),(.86,2.288),(1.048,2.138),(1.059,1.286)]:
                v.append((x,a+.007*cos(9*x),z+.018*sin(x*6.293)))
        mesh(v,quads(7,20),cotton,True)
        for k in [-1,1]:
            for x in np.arange(.5,2.815,.287):
                tube((x,1.051*k,1.558),(x-.08,1.069*k,1.213),.012,dusty)
    for k in [-1,1]:
        tube((-31.541,-15.412+k,.0),(-31.541,-15.412+k,1.72),.039,dusty)
    box((-31.526,-15.412,1.278),(.073,2.333,.692),army,.021)
    sign('RANCH',(-31.478,-15.412,1.278),.322,stencil,(pi/2,0,pi/2),spacing=1.114)
    with group((-15.04,-5.47,0),(0,0,.043)):
        prop('wooden_military_crate',(.094,.014,.008))
        prop('vintage_radio_transceiver',(.312,-.016,.471),.049)
        prop('metal_toolbox',(-.338,.019,.479))
        for k in [0,1]:prop('old_military_crate',(-.487+.014*k,.763,.004+k*.38),.017*k,height=.381)
        cyl((1.161,.267,1.691),.033,3.361,iron)
        tube((1.161,.267,3.214),(1.161,.267,4.227),.014,polished)
        cable([(.59,.126,.661),(.856,.134,.088),(1.028,-.156,.021),(1.477,-.006,.024),(1.176,.261,.727)],.009,gasket)
    import equipment
    equipment.extinguisher((-4.529,-3.141,.0),-.162)
    equipment.extinguisher((-4.838,-3.116,.0),1.165)
    prop('metal_toolbox',(-5.177,-2.786,.008),-.332)
    for i in [0,1,2]:
        with group((-23.43+i*.681,-12.317+.095*i,.01)):
            cyl((0,0,.468),.288,.921,paintgreen)
            for z in [.048,.316,.632,.919]:ring((0,0,z),.29,.014,sash)
            cyl((.11,0,.947),.057,.034,bare)
