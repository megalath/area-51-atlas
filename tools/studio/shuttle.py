"""Anonymous late-1980s staff shuttle. The screened windows come from the account."""
from stage import *

enamel=aged('Weathered cool white','ddded6',.16,.42,.42)
navy=aged('Navy enamel','122742',.34,.405,.49,'garage_floor',2.66)
fleet=aged('Blue-grey stripe','30485d',.46,.43,.42)
opaque=aged('Painted panes','172b40',.17,.45,.33)
rubber=aged('Dusty tyres','202326',.03,.74,.61)
blind=paint('Opaque windows','151b1d',.49,.195,coat=.43)
wind=paint('Windshield','1b2b30',.36,.15,coat=.68)
tail=paint('Brake lamp','a31910',.18,.245,.4)
blinker=paint('Signal assembly','f68c21',.17,.25,1.2)
main=paint('Sealed beam','efe4c2',.63,.191,1.6)

def tire(pos):
    with group(pos,(pi/2,0,0)):
        lathe([(.302,-.169),(.376,-.167),(.498,-.141),(.534,-.115),(.535,.118),(.51,.152),(.396,.17),(.325,.166)],rubber,48,caps=True)
        for z in [-.09,-.048,.0,.048,.09]:
            ring((0,0,z),.533,.006,black,n=48)
        for s in [-1,1]:
            with group(rot=(0,pi if s<0 else 0,0)):
                lathe([(.327,.134),(.329,.169),(.295,.182),(.184,.178),(.16,.205),(.125,.22)],steel,36,caps=True)
                ring((0,0,.161),.331,.018,ivory,n=48)
                ring((0,0,.161),.454,.008,rubber,n=48)
                for t in np.arange(8)*pi/4:
                    cyl((.244*cos(t),.244*sin(t),.181),.052,.014,carbon,12)
                    cyl((.158*cos(t),.158*sin(t),.208),.016,.051,chrome,6)
                cyl((0,0,.169),.103,.121,carbon,24,bevel=.012)

def build(pos,angle):
    # Long axis +X toward driver. Tape 01 describes a dark navy school bus
    # with paint over the rear and side windows. The flat-nose type is inferred.
    enamel=navy
    with group(pos,(0,0,angle)):
        box((0,0,1.836),(10.15,2.454,2.105),enamel,.156)
        box((-.043,0,2.747),(10.13,2.451,.552),enamel,.237)
        box((0,0,1.494),(10.176,2.471,.193),fleet,.062)
        box((0,0,1.323),(10.165,2.468,.056),fleet,.013)
        box((-.06,0,.667),(10.033,2.249,.539),carbon,.079)
        for x in [-3.174,3.466]:
            cyl((x,0,.534),.168,2.07,iron,16,(pi/2,0,0))
            for j in [-1,1]:
                tire((x,j*1.154,.535))
        for j in [-1,1]:
            for i in range(12):
                x=-4.441+.785*i
                with group((x,j*1.224,0)):
                    box((0,0,2.189),(.785,.047,1.029),carbon,.034)
                    box((0,j*.012,2.184),(.751,.063,.976),rubber,.032)
                    box((0,j*.026,2.194),(.694,.052,.91),opaque if i<11 else wind,.024)
                    box((0,j*.058,2.404),(.687,.014,.04),carbon)
                    if i not in (0,11):box((.348,0,1.191),(.018,.02,.955),iron)
            for z in [.885,1.194,1.64,2.7]:
                box((-.058,j*1.24,z),(9.894,.045,.062),carbon,.009)
                box((-.058,j*1.258,z+.011),(9.851,.013,.025),steel)
            for x,d in [(-4.359,1.16),(.14,5.307),(4.542,.944)]:
                box((x,j*1.208,.706),(d,.086,.526),enamel,.041)
                for k in [-.246,-.137,-.026,.088,.194]:
                    box((x,j*1.251,.708+k),(d-.061,.016,.022),steel)
            for x in [-3.174,3.466]:
                cable([(x+.606*cos(a),j*1.258,.522+.599*sin(a)) for a in np.linspace(0,pi,32)],.033,carbon,False)
            for x in [-4.656,-2.145,.236,2.446,4.852]:
                box((x,j*1.261,.732),(.126,.04,.067),blinker,.014)
            for x in [-1.45,1.71]:
                box((x,j*1.255,1.064),(.381,.052,.083),carbon,.013)
            for x in [-4.73,4.77]:
                box((x,j*1.233,2.686),(.215,.049,.088),blinker,.018)
            sign('41-07',(-4.358,j*1.245,1.489),.094,stencil,rot=(pi/2,0,pi if j>0 else 0))
            for x in [-3.98,-1.71,1.25,2.992,4.49]:
                cyl((x,j*1.265,2.765),.045,.027,blinker,18,(pi/2,0,0))
            for z in [2.18,2.63]:
                tube((4.86,j*1.184,z),(5.23,j*1.403,2.414),.016,chrome)
            box((5.205,j*1.469,2.197),(.092,.227,.408),iron,.037,(0,0,-j*.42))
            box((5.169,j*1.454,2.197),(.051,.19,.357),chrome,.025,(0,0,-j*.42))
        for j in [-1,1]:
            box((j*5.046,0,.615),(.317,2.527,.267),carbon,.05)
            box((j*5.196,0,.648),(.026,2.386,.079),steel,.013)
            box((j*5.19,0,.579),(.061,.338,.168),ivory,.008)
            for s in [-1,1]:
                box((j*5.058,s*.56,2.2),(.097,1.097,1.169),carbon,.044)
                box((j*5.085,s*.56,2.2),(.067,1.013,1.086),wind if j>0 else opaque,.031)
                if j>0:
                    tube((5.128,s*.849,1.631),(5.134,s*.469,2.068),.016,carbon)
                    tube((5.138,s*.746,1.809),(5.134,s*.215,2.322),.022,black)
                box((j*5.085,s*.856,1.177),(.1,.477,.268),iron,.034)
                for t in [-1,1]:
                    cyl((j*5.154,s*.863+t*.11,1.178),.091,.066,chrome,24,(0,pi/2,0))
                    cyl((j*5.184,s*.863+t*.11,1.178),.075,.026,main if j>0 else tail,24,(0,pi/2,0))
                box((j*5.098,s*.856,1.472),(.084,.379,.082),blinker if j>0 else tail,.038)
            for k in [-1,1]:
                for i in [0,1]:
                    x=j*5.055
                    y=k*(.763+.212*i)
                    cyl((x,y,2.854),.099,.081,black,24,(0,pi/2,0),.012)
                    cyl((x+.043*j,y,2.854),.074,.059,tail if i else blinker,24,(0,pi/2,0),.019)
            for t in [-.49,-.226,0,.226,.49]:
                box((5.023*j,t,2.84),(.111,.115,.084),blinker if j>0 else tail,.027)
            box((j*5.088,0,1.158),(.047,1.129,.685),carbon,.017)
            for i in range(9):
                box((j*5.11,0,.855+i*.071),(.047,1.134,.038),steel,.006)
        for x in [-3.8,-2.11,0,1.95,3.96]:
            box((x,0,3.021),(.793,1.641,.139),navy,.048)
            for i in range(8):box((x-.26+i*.073,0,3.084),(.032,1.29,.032),iron)
        for i in [-1,1]:
            x=2.452+.219*i
            box((x,-1.272,1.567),(.438,.067,2.169),carbon,.019)
            box((x,-1.311,2.027),(.351,.036,1.127),opaque,.021)
            box((x,-1.311,.934),(.35,.036,.891),enamel,.023)
            box((x,-1.331,.941),(.268,.032,.646),opaque,.017)
