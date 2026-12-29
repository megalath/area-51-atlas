"""Portable military and shop equipment, placed to give a scale reference."""
from stage import *
import sport

grip=aged('Stair tread','343737',.1,.62,.86)
gray=aged('Army grey','69716d',.38,.42,.71)
caution=paint('Reflector','eee8d8',.07,.27)
paintblue=aged('Instrument blue','294355',.48,.46,.71)
lamps=paint('Work lights','ffcb84',.04,.37,85)
paper=paint('Kraft','b88e5d',.03,.64)

def wheel(x,y,z=.127):
    with group((x,y,z)):
        box((0,0,.081),(.132,.142,.161),carbon,.021)
        cyl((0,0,0),.106,.105,black,24,(pi/2,0,0),.013)
        cyl((0,0,0),.071,.113,steel,24,(pi/2,0,0),.005)
        cyl((0,0,0),.037,.154,iron,12,(pi/2,0,0))
        cyl((0,0,.142),.066,.057,steel)

def stairs(pos,angle,height=1.82,width=1.20,number='41',study=False):
    # Two readings. A90 puts 41 on yellow stairs. FILM shows a bare frame.
    frame=iron if study else ochre
    rail=steel if study else yellow
    if study:number=''
    w=width/2
    n=round(height/.203)
    dx=.26
    a=.97
    b=a+(n-1)*dx
    with group(pos,(0,0,angle)):
        box((a*.5,0,height-.063),(a,width,.12),frame,.015)
        box((a*.5,0,height+.003),(a-.04,width-.06,.01),grip,.005)
        for k in range(n-1):
            center=a+(k+.5)*dx
            h=height*(1-(k+1)/n)
            box((center,0,h-.043),(.289,width,.079),frame,.012)
            box((center,0,h-.001),(.245,width-.06,.012),grip,.004)
            for j in range(3):
                box((center+(j-1)*.071,0,h+.004),(.024,width-.073,.005),carbon)
        for s in [-1,1]:
            y=s*w
            box((b/2,y,.209),(b+.3,.088,.094),frame,.007)
            for x in [.076,b-.08]:
                wheel(x,y,.114)
            for x in [.065,a-.08]:
                linebox((x,y,.2),(x,y,height-.02),.091,frame,bevel=.009)
            linebox((a-.1,y,height-.065),(b+.055,y,.154),.113,frame,.08,.01)
            if height>.94:
                linebox((a-.12,y,.239),(a+(n-3)*dx,y,.51),.066,frame)
                linebox((.05,y,.26),(a-.101,y,height-.25),.054,frame)
            for x,z in [(0,height),(a-.065,height),((a+b)/2,height*.58),(b-.04,height/n)]:
                tube((x,y,z-.064),(x,y,z+1.02),.032,rail)
                cyl((x,y,z+.014),.053,.122,frame,bevel=.004)
            for t in [.736 if study else .48,1.03]:
                tube((0,y,height+t),(a-.01,y,height+t),.032,rail)
                tube((a-.026,y,height+t),(b-.021,y,height/n+t),.032,rail)
                ball((a-.02,y,height+t),.033,rail,12)
            if number:
                cyl((.456,y+s*.035,height+.48),.29,.028,ivory,48,(pi/2,0,0),.004)
                ring((.456,y+s*.051,height+.48),.263,.008,black,(pi/2,0,0),48)
                sign(number,(.456,y+s*.059,height+.475),.28,black,rot=(pi/2,0,pi if s>0 else 0),width=.93)
            for x0 in [.08,.857]:
                for z in [.22,height-.065]:
                    cyl((x0,y+s*.05,z),.027,.026,steel,6,(pi/2,0,0))
        for x in [.045,b*.5,b]:
            box((x,0,.206),(.072,width,.08),rail)
        for y in [-w+.02,w-.02]:
            box((.47,y,height+.052),(.92,.04,.11),frame)

def cone(x,y,scale=1):
    with group((x,y,0),(0,0,random.uniform(-.34,.41)),scale=scale):
        box((0,0,.028),(.461,.461,.056),black,.017)
        box((0,0,.052),(.398,.398,.045),orange,.015)
        lathe([(.165,.066),(.142,.093),(.048,.712),(.035,.743),(.027,.742),(.033,.697)],orange,32)
        for h in [.307,.521]:
            r=.142-(h-.093)*.1525
            lathe([(r+.001,h),(r-.014,h+.096)],caution,32)

def coiled(points,r=.017,mat=black,coil=0):
    cable([(x,y,r+.001) for x,y in points],r,mat)
    if coil:
        x,y=points[-1]
        v=[(x+coil*(1-cos(a))+.038*sin(a*.63),y+(coil+.044*sin(a*.41))*sin(a),r+.005+.0052*a) for a in np.linspace(0,tau*3.31,170)]
        cable(v,r,mat,False)

quartz=paint('Quartz halogen','ffce92',.13,.23,19)
reflector=paint('Fluted reflector','edc693',.7,.32,1.42)
plug=paint('Ceramic socket','d7cdb5',0,.69)

def work_head(detail):
    # A shielded quartz bulb inside a fluted reflector. The backs matter
    # here, since those are what you see from the floor opening.
    box((0,.015,0),(.273,.132,.182),ochre,.024)
    box((0,-.059,0),(.298,.061,.202),black,.012)
    box((0,-.091,0),(.26,.008,.16),reflector,.004)
    tube((-.109,-.105,0),(.109,-.105,0),.012,quartz,12)
    for k in [-1,1]:
        box((k*.116,-.101,0),(.024,.025,.048),plug,.005)
        box((k*.137,-.098,0),(.013,.022,.187),iron,.003)
        box((0,-.098,k*.088),(.272,.022,.014),iron,.003)
    if not detail:return
    for k in range(7):
        x=.039*(k-3)
        box((x,.08,0),(.009,.025,.148),ochre,.003)
        tube((x,-.118,-.083),(x,-.118,.083),.0025,steel,8)
    for k in [-1,1]:
        box((0,-.089,k*.056),(.249,.014,.051),reflector,.002,rot=(k*.267,0,0))
        tube((-.137,-.118,k*.037),(.137,-.118,k*.037),.002,steel,8)
        for t in [-1,1]:
            cyl((k*.135,-.111,t*.089),.005,.009,steel,6,(pi/2,0,0))
        cable([(k*.083,.078,.02),(k*.08,.114,.029),(k*.062,.123,.028),(0,.123,.028)],.006,black,seg=4)
    tube((-.059,.124,.028),(.059,.124,.028),.012,carbon,10)

def lampstand(pos,angle=0,height=1.73,spots=2,lit=True,watts=95,color='ffb465',tilt=.14,halogen=False,detail=True):
    with group(pos,(0,0,angle)):
        for a in [0,2*pi/3,4*pi/3]:
            dx=.41*cos(a)
            dy=.41*sin(a)
            tube((0,0,.48),(dx,dy,.028),.025,ochre)
            tube((dx*.63,dy*.63,.193),(0,0,.192),.012,steel)
            cyl((dx,dy,.029),.036,.046,black)
        cyl((0,0,(height+.123)/2),.026,height-.12,yellow)
        cyl((0,0,height*.32),.039,height*.52,ochre)
        cyl((0,0,height*.59),.047,.077,black)
        box((0,0,height),(.738,.045,.056),ochre,.007)
        if halogen:
            for k in [-1,1]:
                box((k*.339,0,height+.182),(.022,.034,.38),carbon,.004)
                box((k*.024,0,height+.182),(.018,.034,.38),carbon,.004)
                cable([(k*.185,.023,height+.31),(k*.173,.121,height+.245),
                       (k*.185,.096,height+.084),(k*.155,.052,height+.001),
                       (0,.044,height-.021)],.008,black,seg=4)
        for i in range(spots):
            x=(i%2-.5)*.364 if spots>1 else 0
            z=height+.139+(i//2)*.226
            with group((x,0,z),(tilt,0,(i%2-.5)*.7)):
                if halogen:work_head(detail)
                else:
                    box((0,0,0),(.301,.158,.204),ochre,.025)
                    box((0,-.069,0),(.29,.067,.19),black,.012)
                    box((0,-.106,0),(.262,.014,.155),lamps if lit else steel,.006)
                    for k in range(5):box((.043*(k-2),-.122,0),(.005,.008,.17),iron)
                for k in [-1,1]:
                    box((k*.158,0,-.054),(.018,.034,.172),carbon,.005)
                    cyl((k*.168,0,0),.03,.027,black,12,(0,pi/2,0))
                if lit:
                    lamp((0,-.15,0),watts,color,.21,(0,-3,0),.154,2.15,specular=not halogen)
        cable([(0,.08,height+.1),(-.119,.079,height-.31),(-.043,.022,height*.58),(-.081,.107,.282),(-.21,.24,.015)],.013,black)

def flightcase(pos,angle=0,dims=(1.1,.68,.55),color=paintblue):
    w,d,h=dims
    with group(pos,(0,0,angle)):
        box((0,0,h/2+.027),(w,d,h),color,.027)
        box((0,0,h*.78),(w+.022,d+.022,.046),steel,.007)
        for k in [-1,1]:
            x=(w/2-.068)*k
            for j in [-1,1]:
                y=(d/2-.07)*j
                box((x,y,.032),(.13,.128,.064),black,.01)
                for z in [.104,h-.038]:
                    box((x,y,z),(.158,.152,.131),steel,.012)
                box((x*.81,j*(d/2+.011),h*.76),(.094,.037,.167),steel,.007)
                box((x*.81,j*(d/2+.025),h*.75),(.044,.023,.095),carbon,.004)
                box((x*.81,j*(d/2+.038),h*.75),(.033,.01,.064),chrome,.003)
            box((x*.943,0,h+.027),(.055,d-.053,.026),carbon,.008)
            box((0,d*k/2,h*.432),(.264,.027,.142),carbon,.012)
            box((0,d*k/2+.026*k,h*.449),(.219,.029,.036),steel,.006)
            for y in [-.204,.204]:
                box((w*k/2,y,h*.5),(.021,.039,h*.8),steel,.007)
        sign('TEST SET   //   201',(-.27,-d/2-.004,h*.25),.033,stencil,width=.88)

def cart(pos,angle=0):
    with group(pos,(0,0,angle)):
        for x in [-.47,.47]:
            for y in [-.24,.24]:wheel(x,y,.11)
        box((0,0,.6),(1.09,.57,.81),red,.034)
        box((0,0,1.03),(1.14,.59,.062),carbon,.013)
        for y in [-.27,.27]:box((0,y,1.065),(1.12,.04,.038),red)
        for i in range(6):
            h=.298+i*.121
            box((0,-.288,h),(1.018,.04,.107),carbon,.008)
            box((0,-.309,h),(.995,.02,.099),red,.004)
            box((0,-.331,h+.03),(.927,.02,.027),chrome,.003)
        prop('combination_wrench',(.087,.02,1.066),.83)
        prop('oil_tin',(-.294,.061,1.061),-.18)
        prop('small_oil_can_01',(.31,-.043,1.064),.32)

def extinguisher(pos,angle=0):
    with group(pos,(0,0,angle)):
        lathe([(.06,0),(.094,.016),(.094,.57),(.088,.595),(.052,.625),(.024,.631)],red,28,caps=True)
        cyl((0,0,.38),.095,.164,ivory)
        cyl((0,0,.656),.037,.067,steel)
        box((.059,0,.686),(.17,.036,.021),red)
        cable([(-.011,0,.674),(-.132,.01,.652),(-.113,.01,.35)],.018,black)
        cyl((-.113,.01,.3),.027,.147,black)

def hose(pos,angle=0):
    with group(pos,(0,0,angle)):
        box((0,0,.54),(.175,.17,1.08),ochre,.006)
        for side in [-1,1]:
            cyl((0,.19*side,.71),.407,.041,red,32,(pi/2,0,0),.007)
        cyl((0,0,.71),.335,.377,black,32,(pi/2,0,0))
        for i in range(9):ring((0,(i-4)*.037,.71),.339,.018,carbon,(pi/2,0,0))
        cyl((0,0,.71),.086,.51,steel,24,(pi/2,0,0))

def dress(study=False,preflight=False):
    # Assembly and access equipment. The scale and positions are design choices.
    angle=sport.ENTRY
    stairs((cos(angle)*7.899,sin(angle)*7.899,.003),angle,1.805,1.28,study=study)
    stairs((-7.65,-3.3,0),radians(-169),1.14,1.06,'',study)
    stairs((-2.65,9.08,0),radians(115),2.37,1.19,'',study)
    stairs((11.27,9.59,0),radians(41),1.615,1.08,'',study)
    cart((8.83,-3.96,0),-.32)
    cart((-6.4,7.3,0),.42)
    cart((-6.86,-7.38,0),-.4)
    prop('portable_welding_cart',(-7.78,-6.58,0),-.45)
    prop('portable_welding_cart',(13.34,-4.81,0),-.33)
    prop('tool_cart',(-8.01,-11.74,0),1.16)
    prop('tool_cart',(9.02,6.8,0),-1.07)
    prop('tool_cart',(-5.67,11.06,0) if preflight else (3.7,10.66,0),.16)
    prop('tool_cart',(-10.42,5.23,0),2.24)
    lampstand((-5.94,-6.44,0),2.06,1.62,watts=41)
    lampstand((7.79,-3.08,0),-1.28,1.34,watts=70)
    lampstand((7.21,7.8,0),-.63,1.71,watts=85)
    lampstand((-8.15,6.8,0),.56,1.67,watts=95)
    for a in [(8.2,-7.47,.91),(-5.55,-7.39,1),(-8.32,-5.61,.83),(-9.42,3.67,.85),(5.1,9.1,1),(12.74,7,1),(-12.93,10.73,.98),(-10.27,-2.51,1),(9.43,-3.41,.91)]:cone(*a)
    positions=[(-13,9),(13,9),(-13,-10),(13,-9),(7,-12),(-14,-15),(13.9,15.27),(-12,14),(6.21,13.41)]
    for i,(x,y) in enumerate(positions):
        with group((x,y,0),(0,0,random.uniform(-.45,.51))):
            prop('barrel_03',(.13,.86,0),1.3)
            prop('barrel_03',(-.55,.91,0),1.42)
            prop('wooden_military_crate',(1.05,-.56,0),-.14)
            prop('wooden_military_crate',(1.05,-.56,.464),-.06)
            prop('industrial_storage_cart',(-1.41,-.63,0),.15)
            if i%2:
                prop('propane_tank',(-.35,-.47,0),.32)
                prop('metal_toolbox',(-.25,-.98,0),.48)
                prop('cardboard_box_01',(1,.43,0),.72)
            else:
                flightcase((.07,-1.56,0))
                prop('metal_toolbox',(.19,-1.54,.617),-.1)
    for x,y in [(-5.59,-9.08),(-6.87,-9.48),(5.8,-9.43),(-2.6,12.3),(11.32,-11.43),(-13.64,6.61)]:
        flightcase((x,y,0),angle=atan2(x,10)+.65)
    prop('vintage_radio_transceiver',(5.7,-9.44,.604),-.5)
    prop('old_military_crate',(-6.94,-10.15,0),-.2)
    prop('old_military_crate',(-7.11,-10.12,.298),-.2)
    prop('metal_toolbox',(-5.41,-8.99,.604),.81)
    prop('metal_toolbox',(7.45,-5.21,0),-.52)
    prop('combination_wrench',(7.21,-5.13,0),1.29)
    for side in [-1,1]:
        for x in ([-8.3,-2.6,7.32] if side<0 else [-8.3,7.32]):
            with group((x,-side*16.82,0),(0,0,pi if side==1 else 0)):
                prop('utility_box_02',(0,0,.44))
                prop('power_box_01',(.87,0,.92))
                for i in range(3):
                    tube((-.15+.16*i,0,1.56),(-.15+.16*i,0,3.2),.044,steel)
                extinguisher((1.63,-.18,0))
                hose((-1.73,-.21,0))
        for y in [-8.71,1.34,12.65]:
            prop('utility_box_02',(16.02,y,.25),-pi/2)
            prop('power_box_01',(16.05,y+.9,.84),-pi/2)
        prop('security_camera_01',(14.15*side,17,4.2),-.63*side)
    coiled([(-7.43,-6.76),(-6.42,-6.63),(-5.14,-6.81),(-4.94,-7.38),(-5.3,-7.84),(-6.01,-8.07),(-5.83,-8.41)],.028,black,.46)
    coiled([(-5.87,-6.31),(-6.03,-6.58),(-5.2,-7.28),(-4.5,-8.55),(-3.62,-8.69),(-3.77,-9.32),(-4.97,-10.27),(-4.16,-11.71),(-2.93,-13.34),(-3.53,-15),(-5.4,-16.85)],.016,cadmium)
    coiled([(-7.42,-6.72),(-6.01,-6.32),(-4.72,-6.78),(-4.34,-7.71),(-4.21,-8.89),(-4.72,-9.41),(-6.29,-10.21),(-6,-11.12),(-3.21,-12.64),(-3.14,-14.14),(-5.3,-17)],.027,black)
    coiled([(6.83,-4.55),(7.76,-5.37),(8,-6.82),(9.14,-6.79),(9.72,-7.61),(8.06,-8.23),(6.46,-7.42),(4.29,-7.11),(3.83,-7.77)],.023,wiremat,.42)
    coiled([(7.62,-3.19),(7.61,-4.42),(7.88,-5.06),(8.41,-5.94),(8.18,-7.18),(6.32,-7.68),(4.06,-8.2),(3.65,-8.79),(4.92,-9.45),(4.5,-10.14),(5.29,-11.6),(12.31,-11.45)],.015,cadmium)
    coiled([(6.96,-4.1),(6.91,-5.03),(8.46,-6.48),(7.99,-7.19),(5.94,-6.47),(4.87,-7.1),(4.73,-7.81),(4.86,-8.58),(5.36,-9.03)],.018,black)
    coiled([(-7.96,6.7),(-8.71,7.44),(-7.16,9.81),(-5.51,10.68),(-5.12,12.03)],.023,black,.63)
    coiled([(7.23,7.9),(6.14,7.43),(7.3,6.03),(10.4,5.89),(12.18,4.75),(13.53,3.3),(15.67,.75)],.026,black)

def threshold():
    for side in [-1,1]:
        for j in range(4):
            x,y=-16.66+j*.745,side*9.64
            cyl((x,y,.57),.094,1.14,yellow,24,bevel=.013)
            for z in [.35,.71,1.07]:cyl((x,y,z),.0945,.125,carbon)
            box((x,y,.033),(.285,.285,.066),iron,.01)
        for y in [6,9.4]:
            cone(-18.2,side*y)
        for j in range(3):
            x=-28.4-j*.71
            prop('barrel_03',(x,12.11*side,-.245),j*.52)
    for j in range(5):
        box((-19.54,-10.6+j*5.3,-.151),(5.5,5.27,.282),gray,.013)
    for i in [1,2,3]:
        box((-23.72,-13.42+6*i,-.14),(2.87,5.965,.236),gray,.014)
    for j in [-1,1]:
        pos=(-19.8,j*10,-.017)
        with group(pos,(0,0,-pi/2)):
            cyl((0,0,2.3),.047,4.6,steel)
            box((0,0,.19),(.61,.61,.42),gray,.012)
            for s in [-1,1]:
                box((s*.25,0,4.67),(.43,.35,.32),iron,.012)
                box((s*.25,.165,4.67),(.39,.022,.28),ivory)

def inspection_unit(pos,angle=.0):
    """Mobile cabinet. The X-ray emblem is reported, the chassis and head are exhibit props."""
    with group(pos,(0,0,angle)):
        for x in [-.45,.45]:
            for y in [-.274,.274]:wheel(x,y,.113)
        box((0,0,.251),(1.121,.759,.139),iron,.031)
        box((0,0,.774),(1.033,.673,.996),gray,.042)
        box((-.24,-.338,.861),(.442,.031,.621),carbon,.022)
        box((-.24,-.38,.976),(.314,.069,.219),ivory,.021)
        for i in [-1,1]:cyl((-.239+i*.087,-.407,.717),.058,.1,steel,24,(pi/2,0,0))
        for i in range(6):box((.247,-.359,.557+.036*i),(.35,.033,.016),iron)
        box((.25,-.352,.968),(.297,.038,.298),yellow,.018)
        for a in np.arange(3)*tau/3:
            q=[(.25+r*cos(u+a),-.373,.968+r*sin(u+a)) for u in np.linspace(-pi/3,0,14) for r in [.039,.122]]
            mesh(q,quads(2,14),black)
        cyl((.25,-.374,.968),.023,.009,black,24,(pi/2,0,0))
        sign('X-RAY',(.236,-.372,.788),.047,stencil)
        for i in [-1,1]:
            tube((i*.523,-.258,.956),(i*.632,-.258,.956),.023,chrome)
            tube((i*.523,.258,.956),(i*.632,.258,.956),.023,chrome)
            tube((i*.632,.258,.956),(i*.632,-.258,.956),.027,iron)
        box((0,0,1.278),(1.092,.708,.068),paintblue,.018)
        cyl((.286,.077,1.692),.112,.781,steel,32)
        cyl((.286,.077,2.097),.161,.21,gray,24,bevel=.026)
        box((-.144,.074,2.125),(1.16,.147,.161),ivory,.016)
        cyl((-.676,.074,2.062),.173,.295,gray,24,(0,pi/2,0),.025)
        cyl((-.86,.074,2.062),.134,.102,black,24,(0,pi/2,0),.017)
        cable([(-.504,.074,2.046),(-.251,.02,1.766),(.134,-.072,1.809),(.21,-.058,1.297)],.021,wiremat)
        prop('vintage_video_camera',(-.221,.102,1.319),-.532)
