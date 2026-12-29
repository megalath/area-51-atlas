"""A period interpretation of the nurse's office. The visit and the colour
of the liquid come from B97 and CR26. The furnishings and layout are invented.
This set is built last so the other rooms keep their exact prop placements."""
from workshop import *
from lab import wallrun, lighting, H, switch, sprinkler, wallgear, corkboard, WHITE, lab_paint, slats, teal, cobalt, rule, darkred

vinyl=aged('Teal vinyl','356368',.034,.368,.26,'painted_concrete_02',.91)
trim=paint('Cushion piping','243f45',.016,.42)
cotton=aged('Linen roll','e8e3d8',.005,.809,.17,'painted_concrete_02',.55)
curtain=aged('Jade privacy curtain','8db0a6',.04,.73,.3,'painted_concrete_02',1.6)
jade=aged('Painted steel','698781',.21,.479,.46,'painted_concrete_02',2.3)
opal=paint('Warm lens','ffe1ad',.05,.35,6)
amber=paint('Brownish yellow','ae6007',.01,.144,.06,.38)
tumbler=paint('Translucent plastic','efd7a0',0,.114,.0,.23)
bsdf(tumbler).inputs['Transmission Weight'].default_value=.76
bsdf(tumbler).inputs['IOR'].default_value=1.43

def casters(x,y):
    cyl((x,y,.038),.032,.03,black,16,FRONT)
    cyl((x,y,.038),.015,.036,steel,12,FRONT)
    for s in [-1,1]:
        linebox((x+.02,y+s*.018,.081),(x,y+s*.018,.039),.013,slats,.006)
    cyl((x+.02,y,.084),.012,.047,chrome,10)

def pull(x,y,z,w=.139):
    for dx in [-w/2,w/2]:cyl((x+dx,y-.014,z),.006,.034,chrome,10,FRONT)
    tube((x-w/2-.006,y-.03,z),(x+w/2+.006,y-.03,z),.007,chrome,12)

def tray():
    for s in [-1,1]:
        box((0,.183*s,.106),(.616,.031,.026),steel,.006)
        for d in [-1,1]:
            casters(.27*d,.184*s)
            cyl((.27*d,.183*s,.487),.012,.783,chrome,12)
            cyl((.27*d,.183*s,.23),.019,.26,iron,12)
    for z,mat in [(.34,jade),(.874,steel)]:
        box((0,0,z),(.651,.46,.025),mat,.009)
        for k in [-1,1]:
            box((0,k*.219,z+.012),(.648,.012,.042),mat,.006)
            box((k*.317,0,z+.012),(.014,.426,.042),mat,.006)
    for i in range(3):
        box((.017,.004,.378+i*.046),(.4-i*.013,.281,.05),cotton,.022,(0,0,i*.036))
    with group((0,0,.889)):
        # A small prop for the colour detail recalled at 34:25 in CR26.
        with group((-.184,-.093,.001)):
            lathe([(.034,0),(.036,.005),(.043,.107),(.044,.111),(.043,.115),(.041,.116),
                   (.040,.111),(.033,.006)],tumbler,48,caps=True)
            lathe([(.0328,.0061),(.0389,.093),(.039,.096),(.032,.094)],amber,48,caps=True)
            ring((0,0,.095),.038,.0012,amber,n=32)
        for i in range(3):
            x=-.185+i*.079
            with group((x,.11,.001)):
                lathe([(.031,0),(.034,.006),(.034,.091),(.023,.106),(.019,.108),(.019,.119)],
                      ceramic,24,caps=True)
                cyl((0,0,.128),.024,.022,jade,18,bevel=.003)
                cyl((0,0,.045),.035,.019,teal,20)
        clipboard((.145,-.008,0),-.153)

def table_pad(length):
    box((0,0,-.027),(length-.02,.608,.035),panel,.012)
    box((0,0,.032),(length,.684,.121),vinyl,.056)
    for k in [-1,1]:
        tube((-length/2+.048,k*.342,.026),(length/2-.048,k*.342,.026),.0036,trim,10)
        tube((k*length/2,-.292,.026),(k*length/2,.292,.026),.0036,trim,10)

def examination_table():
    box((-.054,0,.094),(1.519,.576,.148),lining,.028)
    box((-.04,0,.358),(1.642,.61,.49),panel,.032)
    box((-.04,0,.577),(1.675,.65,.051),jade,.016)
    for i in range(3):
        x=-.566+.526*i
        for j in range(2):
            z=.251+j*.196
            box((x,-.314,z),(.513,.024,.181),flat,.009)
            pull(x,-.326,z+.034)
    # Foot extension and adjustable backrest.
    box((-.88,0,.443),(.036,.491,.171),jade,.008)
    tube((-.914,-.14,.452),(-.914,.14,.452),.011,chrome,14)
    box((-.31,0,.626),(1.21,.571,.091),iron,.018)
    with group((-.318,0,.702)):table_pad(1.278)
    for k in [-1,1]:
        tube((.735,k*.235,.591),(.89,k*.235,.958),.018,steel,16)
        cyl((.341,k*.311,.659),.044,.043,chrome,18,FRONT)
    with group((.359,0,.716),(0,-.488,0)):
        with group((.337,0,0)):table_pad(.674)
        # A softly bowed head cushion, turned down at the sewn edges.
        verts=[]
        for k in range(2):
            for b in np.linspace(-1,1,17):
                for a in np.linspace(-1,1,15):
                    bump=max(0,(1-a*a)*(1-b*b))**.49
                    z=.099+bump*(.108 if not k else -.006)+.003*sin(4*a+6*b)*bump
                    verts.append((.458+a*.195*(1-.09*b*b),.282*b*(1-.12*a*a),z))
        faces=quads(15,17)+[tuple(i+255 for i in t) for t in quads(15,17,reverse=True)]
        mesh(verts,faces,cotton,True)
        cyl((.651,0,-.061),.059,.564,cotton,36,FRONT)
    # Disposable paper drawn down over the upholstery and curled over the foot.
    path=[(-1.002,.46),(-.997,.654),(-.98,.732),(-.958,.771),(-.939,.797),
          (-.89,.809),(-.662,.802),(-.15,.8),(.232,.802),(.307,.805),(.342,.818),
          (.517,.915),(.713,1.018),(.877,1.105),(.904,1.112),(.91,1.085)]
    vertices=[(u+.003*sin(j*.76+i*.46),v,z+.0038*cos(v*31+j*.6)+.0014*sin(v*68+i*.48))
              for i,(u,z) in enumerate(path) for j,v in enumerate(np.linspace(-.227,.227,22))]
    mesh(vertices,quads(22,len(path),reverse=True),cotton,True)

def gooseneck():
    for t in np.linspace(0,tau,5,endpoint=False):
        with group(rot=(0,0,t)):
            linebox((0,0,.147),(.356,0,.111),.041,panel,.037,.008)
            casters(.318,0)
    cyl((0,0,.598),.034,1.02,panel,20)
    cyl((0,0,1.31),.019,.663,chrome,18)
    for z in [1.018,1.103]:
        cyl((0,0,z),.042,.039,lining,16)
    cable([(0,0,1.642),(-.027,-.025,1.817),(-.168,-.164,1.892),(-.26,-.264,1.816)],.026,iron)
    for t in np.linspace(0,1,19):
        a=t*2.16
        p=(-.152+.152*cos(a),-.144+.144*cos(a),1.65+.22*sin(a))
        ball(p,.026,chrome,8)
    with group((-.27,-.276,1.8),(-.763,.192,0)):
        lathe([(.161,-.108),(.173,-.085),(.149,-.044),(.087,.052),(.046,.065),(.036,.103)],
              flat,36,caps=True,bevel=.004)
        cyl((0,0,-.108),.156,.009,opal,36)
        ring((0,0,-.111),.164,.008,chrome,n=36)
        cyl((0,0,-.118),.039,.031,lining,18,bevel=.004)
        lamp((0,0,-.15),10.5,'ffdb9e',.225,(0,0,-1),spread=1.134,shape='DISK')
    cable([(.022,0,1.119),(.041,.017,.728),(.098,.222,.032),(.186,.568,.021),(.53,.479,.016),(.86,.33,.014)],.005,lining)
def screens():
    for i in range(3):
        with group((-.799+i*.8,0,0),(0,0,(i-1)*-.246)):
            for k in [-1,1]:
                x=k*.408
                cyl((x,0,1.067),.013,1.97,chrome,12)
                ball((x,0,2.053),.014,iron,12)
                casters(x,0)
                tube((-.40,0,1.095+k*.931),(.40,0,1.095+k*.931),.012,chrome,12)
            uvs=[]
            for j,v in enumerate(np.linspace(0,1,13)):
                for k,u in enumerate(np.linspace(-1,1,77)):
                    y=.037*cos(24.6*u+.336*sin(v*5.7)+i)+.009*sin(11*u+v*3.2+i)
                    y+=.025*sin(1.6*u+v*4.5+i)
                    uvs.append((u*.38,y,.234+1.732*v+.009*cos(8.8*u+i)*(1-v)))
            mesh(uvs,quads(77,13),curtain,True)
            for j in range(9):
                x=-.345+j*.08625
                tube((x,0,1.939),(x,0,2.029),.005,bone,8)
                ring((x,0,2.014),.022,.0035,iron,(0,pi/2,0),16)

def cabinetry():
    # Cabinet fronts face local -Y. Recessed kickboard, drawer gaps, pulls.
    box((0,-.287,.077),(1.643,.49,.143),lining)
    box((0,-.292,.483),(1.68,.54,.732),jade,.009)
    for x in [-.622,-.205,.205,.622]:
        box((x,-.577,.497),(.396,.051,.676),panel,.009)
        pull(x,-.604,.757,.18)
        box((x,-.182,1.809),(.412,.34,.733),jade,.005)
        box((x,-.357,1.809),(.395,.038,.701),panel,.005)
        pull(x,-.376,1.576,.162)
    box((0,-.034,.945),(1.696,.067,.186),WHITE,.006)
    box((0,-.312,.858),(1.707,.62,.069),WHITE,.008)
    box((.045,-.341,.899),(.579,.411,.012),steel,.006)
    box((.045,-.341,.906),(.552,.378,.003),iron,.008)
    for k in [-1,1]:
        x=.045+k*.142
        cyl((x,-.119,.924),.022,.074,chrome,16)
        cyl((x,-.119,.943),.034,.023,ceramic,18)
        cyl((x,-.119,.963),.011,.018,cobalt if k>0 else darkred,18)
    cable([(.045,-.118,.9),(.045,-.118,1.093),(.045,-.143,1.163),(.045,-.23,1.193),
           (.045,-.304,1.16),(.045,-.319,1.096)],.014,chrome)
    for i in range(3):
        x=-.714+i*.136
        cyl((x,-.267,1.011),.054,.221,ceramic,32,bevel=.007)
        cyl((x,-.267,1.136),.057,.038,chrome,20,bevel=.004)
        cyl((x,-.267,1.011),.055,.074,cotton,20)
    box((0,-.314,1.429),(1.13,.052,.042),fluorescent,.008)
    lamp((0,-.332,1.397),4.4,'d8f5fc',1.098,(0,-.458,.914),.044,spread=2.12)
    with group((.546,-.37,.895)):
        box((0,0,.048),(.228,.125,.096),flat,.004)
        box((0,-.064,.052),(.222,.003,.053),jade)
        for i in range(3):
            box((-.01+.011*i,0,.127),(.08,.005,.057),graph,.003,(.12,i*.28,.25))

def scale():
    box((0,-.246,.072),(.444,.519,.131),flat,.024)
    box((0,-.269,.144),(.417,.424,.046),lining,.015)
    for i in range(20):
        box((-.185+i*.019,-.27,.168),(.004,.381,.002),iron)
    box((0,-.029,.863),(.088,.087,1.582),flat,.014)
    box((0,-.026,1.811),(.033,.027,.573),steel)
    box((0,-.042,2.093),(.112,.319,.017),iron,.004)
    for k in [-.278,.278]:
        box((k,-.046,1.628),(.047,.072,.203),ceramic,.01)
    box((0,-.035,1.536),(.603,.113,.044),flat,.015)
    for j in range(2):
        z=1.593+j*.086
        box((0,-.058,z),(.577,.027,.036),graphite,.003)
        cuboids([((-.256+i*.011,-.073,z+.007),(.002,.002,.022 if not i%5 else .035)) for i in range(48)],bone)
        box((.05-.18*j,-.06,z),(.077,.059,.069),steel,.007)

def chart():
    box((0,-.018,0),(.532,.036,.787),iron,.008)
    box((0,-.041,0),(.513,.017,.769),graph)
    for j,text in enumerate(('E','F  P','T  O  Z','L  P  E  D','P  E  C  F  D','E  D  F  C  Z  P','F  E  L  O  P  Z  D','D  E  F  P  O  T  E  C')):
        z=.254-.108*(1-.836**j)/(1-.836)
        sign(text,(0,-.051,z),.149*.773**j,serial)
    box((0,-.053,-.312),(.358,.005,.009),jade)

def construct():
    # A short hall leads here from the right side of the main corridor.
    wallrun(20.826,9.704,pi/2,4.54,[(-.754,1.1,'EXIT',True)],lab=True)
    wallrun(23.52,7.434,pi,5.48,lab=True)
    wallrun(23.52,11.974,0,5.48,lab=True)
    wallrun(26.234,9.704,-pi/2,4.59,lab=True)
    box((23.518,9.706,H-.001),(5.411,4.53,.002),lab_paint)
    with group((24.061,9.767,.006)):examination_table()
    with group((23.683,9.029,.004),(0,0,-.176)):tray()
    with group((24.859,10.469,.004)):gooseneck()
    with group((23.33,11.435,.004)):screens()
    with group((25.166,11.968,.004)):cabinetry()
    with group((26.224,9.869,1.739),(0,0,-pi/2)):chart()
    with group((26.126,8.749,0),(0,0,-pi/2)):scale()
    with group((26.166,7.936,.003),(0,0,-pi/2)):
        with group((0,-.33,0)):filing(.643,.618,5,jade)
    with group((21.221,11.537,.003),(0,0,.168)):filing(.57,.64,4,powder)
    with group((21.938,11.49,.003),(0,0,.21)):chair(vinyl)
    with group((20.858,10.628,1.853),(0,0,pi/2)):corkboard(1.214,.765)
    with group((20.835,8.19,1.293),(0,0,pi/2)):switch((0,0,0))
    with group((22.659,7.864,.006),(0,0,pi)):
        bench(1.533,.714,.775,False,jade,table)
        with group((0,0,.775)):
            desk_lamp((-.552,.148,0),aim=(.044,-.22,.022),power=5.6,mat=enamel)
            clipboard((-.072,-.069,0),.011)
            mug(.43,.164)
            with group((.365,-.119,.001),(0,0,-.092)):
                paperpad(.157,.223)
                pencil((-.053,.018,.009),-.133,teal)
            for i in range(3):
                with group((.055+.008*i,.207+.009*i,.009*i),(0,0,.034-.072*i)):
                    box((0,0,.004),(.304,.21,.008),sand,.002)
                    box((-.099,.033,.0081),(.082,.047,.001),paper)
                    box((.074,.098,.01),(.12,.03,.002),jade)
        with group((-.038,-.807,0),(0,0,pi+.39)):chair(vinyl)
        with group((0,.393,1.824)):corkboard(1.412,.752)
    with group((26.224,10.973,1.715),(0,0,-pi/2)):
        box((0,-.062,0),(.606,.125,.514),panel,.015)
        box((0,-.134,0),(.559,.036,.482),flat,.009)
        box((0,-.157,.049),(.231,.011,.074),enamel)
        box((0,-.157,.049),(.074,.011,.231),enamel)
        label('FIRST   AID',(0,-.164,-.137),.453,.09,flat,enamel,.585)
    for x in (22.996,25.334):
        lighting((x,9.54,3.128),50 if x<24 else 31,pi/2,'ebf6ef' if x<24 else 'fff3d7')
    wallgear(26.23,9.505,.386,-pi/2)
    wallgear(20.838,11.448,.349,pi/2)
    sprinkler(22.18,10.934)
    with group((23.251,11.937,2.444)):
        prop('wall_clock',(0,0,0),-.02,1.074)
    for x in [21.62,23.12,24.62,26.04]:
        tube((x,7.531,3.148),(x,11.948,3.148),.024,slats)
    lamp((23.056,9.35,2.239),3.62,'ffedc5',.52,(23.639,8.925,.87),.54,spread=1.9)
    lamp((21.365,10.015,2.273),7,'94c9ff',1.23,(24.124,9.87,.825),.59,spread=2.6)
