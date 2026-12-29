"""Period set dressing shared by the illustrated workrooms and historical sets.
Dimensions in metres. Readouts, binders and the chalk marks are authored props.
"""
from stage import *

EPS=.0007
FRONT=(pi/2,0,0)
panel=aged('Dove grey','b9b8a8',.28,.36,.47,'painted_concrete_02',2.34)
enamel=aged('Bronze green','40524c',.34,.42,.44)
powder=aged('Institutional green','536e70',.19,.38,.38,'painted_concrete_02',2.4)
mint=aged('Hammered blue','547987',.38,.36,.46)
cool=aged('Equipment teal','213940',.47,.38,.42)
badge=aged('Identification sleeve','ebe6d6',.08,.26,.12)
wall=aged('Old paint','b6c5a9',.04,.78,.5,'concrete_wall_009',3.2)
lower=aged('Sage trim','486558',.17,.43,.45,'painted_concrete_02',2.6)
stripe=aged('Green stripe','2a4037',.23,.4,.43)
lining=paint('Neoprene','202627',.02,.67)
coffee=paint('Burnished black','201e19',.45,.24,0,.32)
bakelite=aged('Bake lite','29201b',.11,.34)
fabric=aged('Fatigue cloth','4c5041',0,.71,.62)
graphite=paint('Dark relief','333738',.28,.43)
board=aged('Green chalk board','244139',.18,.69,.51)
fluorescent=paint('Cold cathode','cbf5ff',.03,.48,19)
lightbox=paint('Translucent sign','e2eee6',.03,.47,2.8)
hotwhite=paint('Incandescent','ffd6a2',0,.35,35)
openblue=paint('Blue light','57bfe0',.05,.36,2.7)
orangeled=paint('Power','ff600d',.04,.36,4.8)
greenled=paint('Signal','9afb74',.04,.36,7)
gauge=paint('Oscilloscope green','62f6ae',.29,.28,4)
phosphor=paint('Green grid','6faf9b',.25,.41,.57)
glass=paint('Smoky faceplate','062420',.22,.18,.27,.38)
flat=aged('Enamel label','eae8d6',.15,.45,.23)
serial=paint('Black type','242a2c',0,.63)
paper=aged('Uncoated paper','eadfc6',0,.77,.19)
graph=aged('Graph paper','e9e7d9',0,.73,.21)
sand=aged('File folder','c4b080',0,.62,.19)
felt=aged('Mat','354c45',0,.52,.45,'scuffed_cement',.845)
lip=aged('Laminated edge','887153',.15,.51,.65)
floor=aged('Worn speckled linoleum','89948c',.14,.23,.8,'concrete_floor_worn_001',3.12)
table=aged('Bench top','a19883',.22,.34,.52,'garage_floor',1.85)
lavender=paint('Black monitor screen','1c262a',.24,.22,0,.24)
ceramic=paint('Mug glaze','dad8cd',.12,.26,0,.33)
redline=paint('Red enamel','a4281a',.22,.34)
skyblue=paint('Blue enamel','1c5598',.21,.36)

def scuff(mat,scale,color,relief=.00036):
    h=noise(mat,tex_co(mat),scale,3,.55,.13)
    bump(mat,h,relief,.28)
    if color:
        node=bsdf(mat).inputs['Base Color']
        wire(mat,product(mat,node.links[0].from_socket,ramp(mat,h,.53,1.2),color),node)

for m,scale,k in [(floor,149,.55),(wall,98,.32),(lower,92,.24),(felt,388,.33),(table,210,.28),(paper,860,.19)]:
    scuff(m,scale,k)

def cuboids(parts,mat):
    """Join repeated flush details into a single draw batch."""
    v=[];fs=[]
    for (a,b,c),(w,h,d) in parts:
        i=len(v)
        v.extend((a+x*w/2,b+y*h/2,c+z*d/2) for z in [-1,1] for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)])
        fs.extend(tuple(i+j for j in f) for f in [(3,2,1,0),(4,5,6,7),*quads(4,2,True)])
    if v:return mesh(v,fs,mat)

def vent(center,width,height,rows=12,mat=panel):
    with group(center):
        box((0,-.009,0),(width,.018,height),mat,.005)
        box((0,-.018,0),(width-.048,.006,height-.044),carbon,.006)
        cuboids([((0,-.024,z),(width-.051,.01,(height-.048)/rows*.44)) for z in np.linspace(-height/2+.028,height/2-.028,rows)],mat)
        for k in [-1,1]:
            cyl((k*(width/2-.012),-.019,0),.003,.003,carbon,12,FRONT)

def label(name,pos,w,h,paper=bone,ink=serial,size=.52):
    with group(pos):
        box((0,-.002,0),(w,.004,h),paper,.002)
        sign(name,(0,-.0044,0),h*size,ink,width=min(1,w/(max(1,len(name))*h*size*.84)))

def filing(w=.549,d=.649,count=4,col=enamel):
    for k in [-1,1]:
        box((k*(w/2-.047),0,.027),(.063,d-.051,.054),black,.004)
    box((0,0,count*.15+.07),(w,d,.301*count+.045),col,.014)
    for i in range(count):
        z=i*.3+.21
        with group((0,-d/2,z)):
            box((0,-.011,0),(w-.018,.022,.288),col,.009)
            box((0,-.024,.07),(.135,.013,.044),chrome,.004)
            label(str(101+i*20)+'  -  '+str(119+i*20),(0,-.031,.07),.115,.029,graph,black)
            for k in [-1,1]:
                box((k*.079,-.042,0),(.013,.046,.027),steel,.004)
            box((0,-.065,.002),(.172,.016,.033),chrome,.006)
    cyl((w/2-.04,-d/2-.03,.3*count+.084),.009,.021,chrome,18,FRONT)

def bench(length,width,top=.918,shelf=True,col=powder,mat=table):
    box((0,0,top-.026),(length,width,.052),mat,.008)
    box((0,0,top-.046),(length+.001,width+.001,.012),lip,.004)
    box((0,0,top-.104),(length-.077,width-.094,.119),col,.006)
    for x in [-length/2+.097,length/2-.097]:
        for y in [-width/2+.088,width/2-.088]:
            box((x,y,top/2+.001),(.065,.065,top-.024),col,.005)
            box((x,y,.018),(.073,.074,.036),black,.008)
        box((x,0,.218),(.059,width-.133,.056),col,.003)
    box((0,width/2-.088,.218),(length-.199,.045,.059),col,.006)
    if shelf:box((0,.091,.261),(length-.144,width*.692,.036),col,.004)
    n=max(1,int(length/.64))
    for x in np.linspace(-length/2+length/n/2,length/2-length/n/2,n):
        box((x,-width/2+.039,top-.102),((length-.26)/n,.024,.086),col,.004)
        box((x,-width/2+.019,top-.102),(.125,.023,.024),steel,.005)

def stool(col=black):
    ring((0,0,.186),.207,.012,chrome)
    for t in np.arange(4)*pi/2:
        with group(rot=(0,0,float(t))):
            tube((.212,.02,.027),(.133,.02,.632),.013,steel)
            cyl((.212,.02,.018),.018,.036,black,16,bevel=.004)
    cyl((0,0,.616),.163,.024,steel,40,bevel=.006)
    cyl((0,0,.654),.174,.063,col,48,bevel=.018)
    ring((0,0,.649),.174,.0019,carbon)

def chair(col=lining):
    for t in [0,pi/2,pi,3*pi/2]:
        with group(rot=(0,0,t)):
            linebox((0,0,.129),(.301,0,.077),.036,iron,.046,.005)
            cyl((.301,0,.042),.031,.051,carbon,24,(pi/2,0,.65),.006)
    cyl((0,0,.23),.034,.258,steel)
    cyl((0,0,.33),.049,.125,carbon,bevel=.005)
    box((0,0,.409),(.445,.421,.058),carbon,.025)
    box((0,0,.455),(.496,.46,.092),col,.039)
    box((0,.236,.685),(.087,.014,.426),steel,.006)
    box((0,.197,.793),(.46,.093,.293),col,.043,(-.119,0,0))
    for i in [-1,1]:
        tube((i*.226,.12,.406),(i*.25,.12,.656),.015,chrome)
        box((i*.254,-.009,.671),(.061,.34,.039),col,.019)

def mug(x,y,color=ceramic):
    with group((x,y,0),rot=(0,0,random.uniform(0,2))):
        lathe([(.034,0),(.039,.004),(.042,.081),(.041,.084),(.037,.084),(.036,.006)],color,48,caps=True)
        cyl((0,0,.064),.036,.005,coffee,48)
        ring((.045,0,.045),.026,.0051,color,FRONT)
        ring((0,0,.073),.042,.0018,cool)
        ring((0,0,.068),.042,.001,cool)

def pencil(pos,angle=0,col=ochre):
    with group(pos,(0,0,angle)):
        cyl((0,0,.0042),.004,.15,col,6,(pi/2,0,0))
        tube((0,.075,.0042),(0,.089,.0042),.004,lip,8,.0008)
        tube((0,.087,.0042),(0,.092,.0042),.0011,graphite,6,.0004)
        cyl((0,-.074,.0042),.0045,.016,chrome,12,FRONT)
        cyl((0,-.085,.0042),.004,.008,red,12,FRONT)

def paperpad(w=.216,h=.279,offset=0,col=paper):
    box((0,0,.002),(w+.005,h+.01,.004),sand,.002)
    box((0,0,.006),(w,h,.005),col,.001)
    cuboids([((.004,y,.0086),(w-.028,.00059,.00017)) for y in np.arange(-h/2+.016,h/2-.028,.0071)],mint)
    box((-.39*w,0,.0086),(.0006,h,.00017),redline)
    box((0,h/2-.006,.008),(w,.018,.004),iron,.002)

def coaster(pos,angle=0):
    with group(pos,(0,0,angle)):
        ring((0,0,.002),.054,.002,lip)
        mug(0,0)

def desk_lamp(pos,aim=(.59,-.42,-.16),hue='ffc783',power=22,mat=powder):
    with group(pos):
        v=Vector(aim)
        a=Vector((0,0,.067))
        b=Vector((-.161,.083,.408))
        c=Vector((.227,-.054,.802))
        lathe([(.112,.003),(.115,.008),(.101,.026),(.031,.031),(.023,.062)],mat,48,caps=True)
        for k in [-1,1]:
            delta=Vector((0,.018*k,0))
            tube(a+delta,b+delta,.0085,mat,12)
            tube(b+delta,c+delta,.007,mat,12)
        cable([a,(-.175,.086,.423),(.194,-.035,.831),c],.0038,black)
        for p in [a,b,c]:cyl(p,.026,.068,steel,24,FRONT,.003)
        axis=(v-c).normalized()
        top=c+axis*.044
        tube(c,top,.018,carbon)
        rot=axis.to_track_quat('Z','Y')
        lathe([(.031,0),(.044,.024),(.049,.087),(.078,.11),(.098,.153),(.107,.206),(.107,.211)],mat,48,center=top,rot=rot,caps=True)
        cyl(top+axis*.213,.103,.003,hotwhite,40,rot)
        ring(top+axis*.218,.107,.0038,mat,rot,48)
        lamp(top+axis*.232,power,hue,.167,v,spread=2.04,shape='DISK')
        lamp(top+axis*.223,power*.071,hue,.066)
def knob(x,z,r=.014,col=panel,base=graphite,marker=black):
    a=random.uniform(-2.4,2.4)
    with group((x,0,z)):
        cyl((0,-.004,0),r*1.13,.008,base,24,FRONT,.0015)
        cyl((0,-.016,0),r,.023,col,24,FRONT,.002)
        cyl((0,-.027,0),r*.79,.003,col,24,FRONT,.001)
        with group(rot=(0,a,0)):box((0,-.0296,r*.6),(.0015,.001,r*.8),marker,.0004)
        if r>.013:
            for v in np.linspace(-2.29,2.29,11):
                box((sin(v)*r*1.41,-.0005,cos(v)*r*1.41),(.001,.0015,.0031),base,0,(0,v,0))
def socket(x,z,col=black):
    cyl((x,-.007,z),.009,.015,col,8,FRONT,.001)
    cyl((x,-.015,z),.006,.005,chrome,20,FRONT)
    cyl((x,-.018,z),.0035,.002,black,16,FRONT)

case_panel=paint('Instrument enamel','c9c7ba',.237,.311,coat=.11)
case_teal=paint('Meter casing','598090',.349,.34,coat=.08)
def scope(active=True):
    """Two traces on a curved, crosshatched phosphor screen."""
    w=.509;h=.244;d=.453
    col=powder if active else case_panel
    for x in [-.178,.178]:
        for y in [-.16,.16]:
            cyl((x,y,.015),.022,.03,black,16,bevel=.003)
    box((0,0,h/2+.029),(w,d,h),case_teal,.012)
    for a in [-1,1]:
        with group((a*w/2,0,.15),(0,0,a*pi/2)):
            vent((0,0,.012),.322,.16,14,mint)
            cyl((.16*a,-.015,.016),.038,.018,carbon,32,FRONT,.003)
            cyl((.16*a,-.026,.016),.026,.005,steel,20,FRONT)
        box((a*.265,.039,.153),(.016,.356,.026),graphite,.006)
    box((0,.216,.154),(.546,.035,.041),black,.009)
    box((0,-d/2,.151),(w+.005,.029,h+.006),col,.009)
    with group((0,-d/2-.016,.15)):
        box((0,0,0),(.492,.01,.227),case_panel,.004)
        box((0,-.006,.087),(.482,.005,.034),cool,.003)
        sign('WAVEFORM MONITOR    /    204 A',(-.099,-.009,.087),.0107,flat,width=.87)
        box((-.124,-.013,-.004),(.223,.021,.155),carbon,.008)
        box((-.124,-.025,-.004),(.201,.013,.136),black,.006)
        box((-.124,-.032,-.004),(.184,.008,.12),glass,.0038)
        with group((-.124,-.037,-.004)):
            cuboids([((x,0,0),(.00055,.00034,.113)) for x in np.linspace(-.086,.086,11)]
                +[((0,0,z),(.172,.00036,.00055)) for z in np.linspace(-.056,.056,9)],phosphor)
            if active:
                for i in [-1,1]:
                    pts=[]
                    for t in np.linspace(0,1,143):
                        wave=.019*sin(t*tau*2.61+i*.612)+sin(5*t*tau)*.0018+random.uniform(-.0005,.0005)
                        pts.append((.17*(t-.5),-.0007,wave+i*.024))
                    cable(pts,.00072,gauge,False)
                lamp((0,-.005,0),.29,'54ffbd',.173,(0,-.7,-.4),sy=.114,specular=0)
        for j,x in enumerate(np.linspace(-.22,-.032,6)):
            with group((x,-.006,-.096)):
                knob(0,0,.0078,graphite,black,flat)
                sign(['FOCUS','BEAM','CAL','A','B','SYNC'][j],(0,-.001,.014),.0047,serial)
        with group((0,-.006,0)):
            for j,x in enumerate([.018,.099,.182]):
                for i in [0,1]:
                    z=.029-.076*i
                    knob(x,z,.0156,col=bone if i+j!=2 else redline)
                    sign((['VOLTS','TIME','TRIGGER'] if not i else ['CH A','CH B','DELAY'])[j],(x,-.001,.027+z),.0058,serial)
                socket(x,-.091)
                for xx in [x+.028,x+.043]:
                    box((xx,-.005,.048),(.010,.009,.016),graphite,.0015)
                    box((xx,-.011,.047),(.008,.014,.01),bone,.0018)
            for i in range(5):
                box((.179+i*.012,-.01,.088),(.008,.013,.011),graphite,.001)
            box((.013,-.014,.088),(.021,.016,.015),redline,.002)
            cyl((.039,-.009,.088),.005,.006,greenled if active else black,12,FRONT)
    if active:
        for k,x in enumerate([.018,.099]):
            cable([(x,-.258,.059),(x,-.317,.061),(.076+k*.093,-.379,.016),(.271+k*.079,-.426,.014),
                (.396+k*.083,-.348,.016),(.37+k*.157,-.241,.014),(.31+k*.174,-.191,.016)],.0033,[cadmium,wiremat][k])
            cyl((x,-.276,.059),.006,.042,chrome,16,FRONT)

def meter(color=case_panel,dial=True):
    box((0,0,.071),(.422,.352,.135),enamel,.008)
    box((0,-.176,.071),(.428,.018,.139),color,.006)
    with group((0,-.186,.068)):
        sign('METER    10',(-.124,-.003,.052),.008,serial,width=.96)
        box((-.113,-.006,-.005),(.16,.009,.084),black,.006)
        box((-.113,-.012,-.005),(.143,.004,.073),flat if dial else coffee,.002)
        if dial:
            for i,v in enumerate(np.linspace(-.862,.862,27)):
                box((-.113+.072*sin(v),-.015,-.051+.072*cos(v)),(.0009,.001,.012 if i%5==0 else .006),serial,0,(0,v,0))
            linebox((-.113,-.016,-.038),(-.097,-.016,.022),.0013,redline)
            sign('mA',(-.125,-.018,-.025),.008,serial)
        else:
            sign('0 0 1 3.4',(-.114,-.016,-.006),.031,orangeled,font='LiberationMono-Regular',width=.74)
        knob(.033,0,.021,black,steel,bone)
        for j in range(3):
            socket(.094+j*.041,-.032,redline if not j else black)
            box((.094+j*.041,-.01,.027),(.023,.02,.015),carbon,.002)
        cyl((.186,-.01,.048),.004,.007,orangeled,12,FRONT)

def terminal(code=True):
    box((0,0,.061),(.445,.476,.12),panel,.009)
    for i in range(2):
        box((.094,-.24,.04+.048*i),(.176,.014,.044),serial,.003)
        box((.071,-.249,.044+.048*i),(.107,.01,.006),black)
        box((.157,-.256,.041+.048*i),(.016,.016,.009),bone,.002)
    vent((-.105,-.234,.061),.161,.098,8,panel)
    box((0,.008,.147),(.32,.29,.059),graphite,.024)
    box((0,.057,.302),(.338,.274,.281),panel,.039)
    box((0,-.099,.31),(.398,.152,.33),panel,.018)
    box((0,-.173,.322),(.346,.024,.244),carbon,.009)
    box((0,-.182,.322),(.313,.018,.216),glass if code else lavender,.0085)
    if code:
        for i,t in enumerate([' SYSTEM  4    V.2.10','', ' UNIT        02   READY', ' STORAGE     B    OK','', ' > _']):
            if t:sign(t,(-.046,-.194,.4-.018*i),.011,gauge,width=.79,font='LiberationMono-Regular')
        lamp((0,-.231,.323),.55,'8adcc3',.255,(0,-.65,.06))
    cyl((.161,-.176,.179),.004,.011,greenled if code else black,16,FRONT)
    for k in range(2):
        cyl((.124-k*.032,-.178,.18),.011,.018,black,16,FRONT)
    with group((0,-.373,.021),(.08,0,0)):
        box((0,0,0),(.408,.153,.027),panel,.01)
        for j in range(5):
            for i in range(20):
                if j==0 and 4<=i<=10:continue
                box(((i-9.5)*.0189,(j-2)*.023,.018),(.0178,.021,.013),graphite if i>15 else bone,.002)
        box((-.046,-.046,.018),(.13,.019,.016),bone,.002)
    cable([(.178,-.297,.03),(.257,-.198,.022),(.239,.086,.072),(.178,.218,.07)],.004,black)

def handset(col=graphite):
    box((0,0,.046),(.201,.202,.072),col,.022,(.19,0,0))
    for i in range(3):
        for j in range(4):
            box(((i-1)*.022,-.015-j*.017,.089-j*.0033),(.019,.014,.011),bone,.002,(.19,0,0))
    for x in [-.089,.089]:
        cyl((x,.041,.115),.034,.064,col,24,(.24,x*2,0),.008)
    box((0,.036,.141),(.219,.053,.032),col,.015)
    coil=np.linspace(0,1,380)
    cable([(-.118-.052*t+.007*cos(t*232),.036-.16*t,.018+.09*(1-t)**8+.006*sin(t*232)) for t in coil],.0028,black,False)
    cable([(-.169,-.124,.021),(-.16,-.132,.017),(-.086,-.086,.028)],.0036,black)

def clipboard(pos,a=0):
    with group(pos,(0,0,a)):
        box((0,0,.006),(.24,.321,.011),lip,.004)
        with group((0,0,.011)):
            paperpad()
            box((0,.137,.011),(.107,.043,.016),steel,.006)
            box((0,.139,.018),(.088,.026,.011),chrome,.004)
            pencil((.067,.02,.009),.27)
