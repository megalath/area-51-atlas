"""A surplus Navy building set for the length and span of a parked A-12.
The original arrangement is unknown. Geometry, light and furnishings are illustrative.
"""
from stage import *
import environment, aircraft, airfield, equipment, workshop, hall
from workshop import cuboids, label

END=24.89
SIDE=22.4
H=12.276
stone=rugged('Concrete piers','concrete_wall_009',5.07,(1.105,1.123,1.147),.68,.013)
painted=aged('Navy sheet','6e8380',.144,.418,.572,'painted_concrete_02',1.844)
primer=aged('Pale zinc oxide','bcc2af',.228,.539,.77,'painted_concrete_02',3.685)
sill=aged('Dark green trim','304341',.141,.514,.731)
roof=aged('Steel roof','75746b',.52,.473,.52,'factory_wall',4.681)
worn=aged('Stained drab','6e6c4b',.12,.658,.676,'painted_concrete_02')
metal=aged('Roof structure','484742',.551,.404,.791)
edge=aged('Dark bolts','34373a',.526,.382,.568)
lead=aged('Alloy steel','7d8587',.786,.27,.423)
oxide=aged('Dried paint','9e3b2e',.076,.534,.527)
hybrid=paint('Skylight','b6d3e6',.014,.321,5.94)
heat=paint('Warm sodium bulb','ffe3c1',0,.381,56)
spill=paint('Blue fluorescent','b4d6ff',.182,.218,42)
dusk=paint('Warm frosted pane','ffcb97',.011,.419,3.416)
grayglass=paint('Clouded wire glass','253238',.29,.197,coat=.61)
rust=paint('Dark brown rub strip','42302a',.314,.425)
abrasion=hall.concrete('cc8b2b')
chalk=hall.concrete('d2d1b6')
green=hall.concrete('39574f')

def post(x,y):
    box((x,y,1.032),(.881,.799,2.066),stone,.013)
    box((x,y,.629),(.895,.809,1.261),sill,.013)
    box((x,y,7.019),(.186,.588,10.546),metal,.008)
    for s in [-1,1]:
        box((x,y+s*.293,7.016),(.491,.081,10.522),metal,.006)
    for z in [2.116,4.47,7.161,10.393,12.102]:
        box((x,y,z),(.499,.734,.111),edge)
        for i in [-1,1]:
            for j in [-1,1]:
                cyl((x+i*.182,y+j*.312,z+.081),.043,.088,lead,6)
    linebox((x,y,9.741),(x,y-2.483,H-.266),.216,metal,.302,.014)

def transom(center,width,height=2.24,col=hybrid):
    x,y,z=center
    with group(center):
        box((0,0,0),(width,.179,height),metal)
        box((0,-.091,0),(width-.156,.071,height-.122),col)
        n=round(width/.846)
        cuboids([((width*(j/n-.5),-.168,0),(.069,.113,height)) for j in range(n+1)],edge)
        cuboids([((0,-.186,dd*height/4),(width,.117,.051)) for dd in [-1,0,1]],metal)
        box((0,-.186,-height*.5),(width+.114,.371,.101),edge,.012)

def builder(x,y):
    with group((x,y,0)):
        box((0,-.061,1.266),(1.306,.158,2.534),edge,.039)
        box((0,-.181,1.206),(1.17,.102,2.412),sill,.019)
        box((0,-.242,1.731),(.687,.041,.583),grayglass)
        for j in [-1,1]:
            box((0,-.269,1.731+j*.294),(.705,.057,.053),metal)
            box((j*.352,-.269,1.731),(.053,.057,.59),metal)
        box((.416,-.254,1.036),(.102,.044,.396),lead)
        box((.349,-.286,1.036),(.26,.058,.046),chrome)
        label('EXIT',(0,-.131,2.786),.834,.314,red,ivory,.69)
        box((0,-.214,3.094),(.553,.257,.131),edge,.022)
        box((0,-.258,3.025),(.481,.132,.057),heat,.017)
        lamp((0,-.239,2.888),31,'ffced6',1.8,(0,-.179,.29),.554)

def wall(width,n,far=False):
    # Wall faces local -Y. Lower concrete with a painted dado.
    box((0,.217,3.671),(width,.381,7.342),primer)
    box((0,.0,1.344),(width,.26,2.689),painted)
    cuboids([((0,-.149,z),(width,.066,h)) for z,h in [(.151,.308),(2.522,.096),(2.68,.063)]],sill)
    box((0,.21,11.097),(width,.411,2.881),primer)
    box((0,.187,8.461),(width,.211,3.471),roof)
    for z in [3.268,5.517,7.115,9.835,11.98]:
        box((0,-.08,z),(width,.213,.189),metal)
    seg=width/n
    for i in range(n+1):
        x=-width*.5+i*seg
        post(x,-.424)
        if i==n:continue
        x+=seg*.5
        transom((x,-.087,8.477),seg-.461,2.471,(dusk if i%3!=0 else hybrid) if far else hybrid)
        cuboids([((x+u,-.051,5.09),(.027,.082,3.889)) for u in np.arange(-seg*.5+.16,seg*.5,.159)],primer)
        cuboids([((x+u,-.061,11.074),(.027,.073,2.243)) for u in np.arange(-seg*.5+.16,seg*.5,.159)],primer)
        if i%2==1:
            box((x,-.184,5.488),(2.281,.302,.129),metal,.019)
            box((x,-.361,5.471),(2.129,.076,.067),spill)
            lamp((x,-.467,5.291),182,'d3e9ff',2.27,(x,-.924,.29),.112,2.847)
        for j,col in enumerate([metal,oxide]):
            z=3.923+.236*j
            tube((x-seg*.5,-.359,z),(x+seg*.5,-.359,z),.051+j*.025,col)
            cyl((x-.422,-.36,z),.084+j*.046,.112,col,18,(0,pi/2,0))
    if not far:
        for xp in [-16.513,.391,15.946]:builder(xp,-.166)
        for xp in [-11.142,5.912]:
            transom((xp,-.257,1.593),4.039,1.26,grayglass)
            workshop.vent((xp,-.211,.561),2.58,.551,8,metal)
    else:
        for x in [-10.,9.456]:builder(x,-.177)
        for i,x in enumerate([-2.591,2.591]):
            box((x,-.197,2.981),(5.166,.311,5.96),sill,.017)
            cuboids([((x+u,-.371,3.02),(.024,.058,5.906)) for u in np.arange(-2.49,2.582,.152)],painted)
            for z in [.114,2.087,4.256,5.862]:
                box((x,-.417,z),(5.131,.187,.094),metal)
            box((x,-.489,.096),(5.16,.211,.187),edge)
            sign('0' if i==0 else '2',(x+(-1 if i else 1)*1.298,-.547,3.166),3.023,stencil,width=1.04)
        for x in [-14.16,14.16]:
            workshop.vent((x,-.211,4.038),3.19,3.16,21,metal)
            box((x,-.472,1.329),(3.124,.921,2.619),sill,.073)

def roof_level(y):
    return H+.067+(SIDE-abs(y))*.151

def truss(x):
    with group((x,0,0)):
        for xx in [-.164,.164]:
            for z in [H-.591,H-.321]:
                box((xx,0,z),(.106,2*SIDE,.104),metal)
            for k in [-1,1]:
                linebox((xx,k*SIDE,H-.032),(xx,0,roof_level(0)-.198),.146,metal,.177)
        n=16
        for j in range(n+1):
            y=round(2*SIDE*(j/n-.5),4)
            z=roof_level(y)-.169
            linebox((0,y,H-.463),(0,y,z),.121,metal,.134)
            box((0,y,H-.46),(.46,.172,.327),edge)
            if j<n:
                a=y if j%2 else y+2*SIDE/n
                b=y if not j%2 else y+2*SIDE/n
                linebox((0,a,H-.46),(0,b,roof_level(b)-.156),.137,metal,.146)
        for k in [-1,1]:
            for z in [H-.641,H-.468]:box((k*.43,0,z),(.058,2*SIDE,.069),oxide)
    # Suspended reflectors. Rectangular banks alternate with enameled lamps.
    for i,y in enumerate([-16.8,-8.4,0,8.4,16.8]):
        with group((x,y,H-1.211)):
            tube((0,0,-.743),(0,0,1.211),.048,metal)
            lathe([(.389,-.918),(.403,-.881),(.38,-.82),(.146,-.713),(.141,-.471)],sill,40,caps=True)
            cyl((0,0,-.926),.372,.029,heat,28)
            if i in [1,3]:
                lamp((0,0,-1.063),422,'ffe0b3',1.954,(0,0,-9.491),1.137,2.946)
            for s in [-1,1]:
                xx=s*.775
                tube((xx,0,.641),(xx,0,-.623),.013,edge)
            box((0,0,-.66),(2.733,.316,.141),lead)

def deckhead():
    for k in [-1,1]:
        with group((0,k*SIDE*.5,roof_level(SIDE*.5)),(-.1499*k,0,0)):
            box((0,0,.127),(2*END+1.57,SIDE+1.496,.242),roof)
            cuboids([((0,y,-.079),(END*2,.06,.15)) for y in np.arange(-SIDE*.5,SIDE*.5,.312)],metal)
            cuboids([((0,y,-.201),(END*2,.141,.269)) for y in np.arange(-SIDE*.5,SIDE*.5,2.241)],metal)
        for y in [k*3.96,k*12.475]:
            for j in range(4):
                x=END*.5*(j-1.5)
                with group((x,y,11.34)):
                    for u in [-3.1,3.1]:tube((u,0,.0),(u,0,3.781),.024,metal)
                    box((0,0,.0),(8.391,.786,.258),lead,.027)
                    box((0,0,-.123),(8.228,.694,.052),spill)
                    lamp((0,0,-.169),787,'b6dafa',8.153,(0,0,-10.783),.693,2.862)

def sliding_doors():
    # Opening toward the lake. Matching ribs, dogged braces and floor rollers.
    for k in [-1,1]:
        with group((-END,k*15.743,0),(0,0,pi/2)):
            box((0,.243,H*.5),(13.871,.565,H),metal)
            for j in [-1,0,1]:
                x=j*4.49
                y=-.146+.029*j*k
                box((x,y,5.688),(4.491,.299,11.362),sill,.029)
                cuboids([((x+u,y-.17,5.711),(.073,.069,11.229)) for u in np.arange(-2.146,2.146,.219)],painted)
                for xx in [-2.161,2.161]:
                    box((x+xx,y-.289,5.726),(.121,.158,11.407),edge)
                for z in [.326,2.531,5.274,7.886,10.025,11.279]:
                    box((x,y-.289,z),(4.462,.217,.111),lead)
                for z in [.326,2.531,5.274]:
                    linebox((x-2.161,y-.317,z),(x+2.161,y-.317,z+2.295),.116,metal,.086)
                transom((x,y-.38,8.903),4.133,1.777,dusk)
                for xx in [-1.77,1.77]:
                    cyl((x+xx,y-.276,.182),.172,.157,metal,28,(pi/2,0,0))
                    cyl((x+xx,y-.384,.182),.065,.083,lead,16,(pi/2,0,0))
    for j in range(3):box((-END+.072*j,.0,.016),(.042,44.8,.023),lead)
    box((-END,0,11.951),(.58,SIDE*2,1.706),metal)
    box((-END,0,11.183),(.714,2*SIDE,.133),edge)
    for s in [-1,1]:
        mesh([(END*s,-SIDE,H-.09),(END*s,SIDE,H-.09),(END*s,0,roof_level(0)+.123)],[(0,1,2)],primer)
def floor():
    from ground import rubber_stains
    rubber_stains(hall.ground)
    slab=4.147
    box((0,0,-.177),(END*2+1,SIDE*2+1,.282),edge)
    for i in range(-6,6):
        for j in range(-6,6):
            box(((i+.5)*slab,(j+.5)*slab,-.119),(slab-.013,slab-.013,.238),hall.ground,.006)
    box((-.521,0,.001),(48.268,.094,.002),abrasion)
    for s in [-1,1]:
        box((-.28,s*11.147,.002),(48.932,.107,.005),abrasion)
        box((-.28,s*11.361,.002),(48.932,.064,.004),abrasion)
        box((0,s*18.377,.004),(49.818,2.876,.009),green)
        for d in [-1,1]:
            box((0,s*18.377+1.415*d,.009),(49.81,.123,.009),chalk)
        for i in range(15):
            x=-23.01+i*3.287
            for y in [s*8.963,s*3.716]:
                cyl((x,y,.004),.167,.008,hall.ground)
                ring((x,y,.006),.148,.008,edge,n=30)
                cyl((x,y,.007),.104,.006,black,16)
                tube((x-.069,y-.078,.008),(x+.069,y+.078,.008),.016,lead)
        for i in range(2):
            x=-15.941+i*32.636
            box((x,5.451*s,.002),(.139,10.981,.003),chalk)
    for i in range(23):
        box((-16.367,(i-11)*.927,.004),(.497,.386,.004),airfield.hand,0,(0,0,-.42))
    box((-7.922,.088,.002),(.17,3.521,.004),chalk)
    for j in [-1,1]:
        with group((-.184,11.828*j,.004),(0,0,pi if j>0 else 0)):
            sign('SERVICE  LANE',(-8.428,0,0),.447,chalk,ZERO,spacing=1.142)
            sign('CAUTION',(10.137,0,0),.447,abrasion,ZERO,spacing=1.116)

def worktable(x,y,rot):
    with group((x,y,0),(0,0,rot)):
        workshop.bench(2.547,.981,.976,True,worn)
        prop('vintage_radio_transceiver',(.39,.076,.987),.08)
        prop('metal_toolbox',(-.738,-.011,.991),-.074)
        prop('oil_tin',(.978,.229,.989),.31)
        for i in range(3):
            prop('wooden_military_crate',(-.747+.772*i,0,.295),.004*i,scale=.544)
        with group((0,-.919,.0)):workshop.stool()

def prop_lights():
    # Period inspection lamps alongside the engine bay.
    for x,y,angle in [(7.371,-10.19,.24),(-4.48,6.947,.114),(-18.521,-9.927,-.04)]:
        equipment.lampstand((x,y,0),angle,1.653,2,True,88,'ffc189')
    for x,y in [(-12.438,4.544),(.12,-3.78),(11.547,-11.72),(-18.539,-6.687)]:
        equipment.extinguisher((x,y,.0),.237)
    for x,y,rot in [(-1.915,20.418,pi),(-8.184,20.396,pi),(18.43,-19.842,.084),(-9.058,-19.731,.0)]:
        worktable(x,y,rot)
    for i in range(2):
        with group((21.779,3.887+i*2.2,0),(0,0,-pi/2)):
            for k in range(3):
                with group((k*.591,0,0)):workshop.filing(.586,.734,4,painted)
    for k in range(13):
        x=-18.+k*3.111
        s=(-1)**k
        if k in [4,5,9]:continue
        for j in range(k%3+1):
            with group((x+j*.734,15.317*s,0)):
                if k%2==0:prop('barrel_03',ZERO,.23*j)
                else:prop('old_military_crate',ZERO,.12+.31*j)
    for x,y,r in [(-18.319,13.601,.67),(18.09,-10.969,-1.215),(-4.463,-17.223,.04)]:
        prop('industrial_storage_cart',(x,y,.0),r)
    for x,y,r in [(5.361,-7.879,.517),(-8.875,4.134,.113),(-14.532,-5.731,.195),
                  (12.297,9.953,2.118),(-15.591,12.001,-.419)]:
        prop('tool_cart',(x,y,.012),r)
        prop('metal_toolbox',(x+.571,y+.389,.012),r*.15)
    for x,y,r in [(1.286,11.532,2.52),(-2.821,-11.649,-.139),(-21.667,-3.689,1.414)]:
        airfield.supply_cart((x,y,.01),r,worn)
    equipment.stairs((-9.388,1.641,.007),pi*.441,2.252,1.041,None)
    equipment.stairs((10.481,-5.391,.007),-.371,2.293,.945,None)
    with group((-21.684,4.53,.014),(0,0,.686)):
        airfield.truck_body(worn,True)
    airfield.runabout((16.367,-14.93,.017),-.461)
    prop('old_military_crate',(-16.375,-10.031,.009),.12)
    prop('metal_toolbox',(-15.893,-9.591,.011),-.33)
    prop('wooden_military_crate',(-16.59,-10.912,.014),-.08)
    cable([(-3.751,-11.653,.676),(-3.946,-11.761,.096),(-4.735,-11.223,.026),
        (-5.673,-11.84,.024),(-7.563,-10.83,.025),(-6.541,-8.253,.023),
        (-5.842,-5.747,.021),(-5.627,-3.085,.022),(-5.891,-1.919,.158),(-5.459,-1.382,1.649)],.024,wiremat)
    cable([(-13.87,-21.718,.677),(-13.469,-20.97,.113),(-12.709,-20.737,.023),
           (-11.459,-19.891,.022),(-12.538,-17.528,.026),(-13.71,-14.817,.025),(-13.241,-11.766,.027),
           (-17.068,-10.627,.026),(-18.516,-9.926,.076)],.016,cadmium)
    for i in range(5):ring((-11.437,-13.673,.026+i*.004),.39+.044*i,.019,cadmium)
    cable([(-11.38,-14.244,.043),(-11.956,-14.194,.028),(-12.217,-14.492,.032),(-12.918,-14.683,.031),(-13.71,-14.817,.025)],.016,cadmium)
    for p in [(-15.062,-6.377),(-13.944,-6.419),(1.092,-10.683),(2.789,-10.181)]:
        equipment.cone(*p,.872)
    # Abraded yellow posts protect the doors. Muted industrial colour coding.
    for x in [-21.032,-17.152,-6.89,.48,14.536]:
        for k in [-1,1]:
            for side in [-.74,.74]:
                cyl((x+side,k*19.311,.561),.078,1.114,ochre,14,bevel=.011)
                cyl((x+side,k*19.311,.896),.079,.105,edge,14)
                cyl((x+side,k*19.311,.067),.176,.119,edge,12)

def construct():
    random.seed(617)
    for n in 'metal_toolbox vintage_radio_transceiver tool_cart old_military_crate wooden_military_crate barrel_03 oil_tin industrial_storage_cart'.split():
        prop(n,None)
    # Outside brightness is retained for real reflections off the black paint.
    environment.sky('wasteland_clouds_puresky',168,.34)
    environment.terrain(True)
    environment.warm_sun(12.5,168,4.7,'ffdaae')
    box((-52,0,-.138),(55.2,86.741,.24),airfield.cement)
    airfield.windsock((-86.61,-5.343,.0),.55,.831)
    for i in range(2):
        with group((-57.84-i*7.47,-8.137+i*3.045,0),(0,0,pi*.47)):
            airfield.delivery(painted if i==0 else worn,i)
    for x in [-77.82,-88.33,-107.119]:
        cyl((x,30.243,2.67),4.51,5.38,airfield.biscuit,32)
        ring((x,30.243,5.374),4.51,.066,edge)
    airfield.hangar_facade((-54.63,64.433,0),0,'01')
    floor()
    for k in [-1,1]:
        with group((0,k*SIDE,0),(0,0,0 if k>0 else pi)):wall(2*END,8)
    with group((END,0,0),(0,0,-pi/2)):wall(2*SIDE,8,True)
    sliding_doors()
    for x in np.linspace(-END,END,9):truss(x)
    deckhead()
    prop_lights()
    # Window banks and a long diffuse strip just inside the open door.
    for x in [-13.8,0,13.8]:
        for k in [-1,1]:
            lamp((x,k*(SIDE-.944),8.22),2032,'c9eaff',12.26,(x,0,2.451),2.38,2.55)
    lamp((-END+.73,0,6.497),2774,'ffd6ba',16.4,(-2.61,.7,2.061),7.233)
    lamp((-7,-7.282,1.046),304,'a4c3f0',6.01,(-6,0,1.786),.28,2.627,specular=.7)
    lamp((-8,6,4.743),2122,'fff1db',7.21,(-6,0,2.),.626,2.442)
    lamp((.629,8,3.211),1003,'d9e6ef',9.84,(-.2,0,2),2.445)
    aircraft.oxcart()
