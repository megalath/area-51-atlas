"""Restricted view into two neighboring bays. Only silhouettes have an account behind them."""
from stage import *

def corrugated_craft():
    # Scalloped flanks come from the "Jell-O mold" description. Profile and count are invented.
    metal=aged('Pewter finish','a8ada9',.83,.35,.29)
    profile=[(.005,.02,0),(2.34,.02,0),(3.65,.73,.08),(4.64,.96,.22),
            (5.25,1.21,.31),(5.34,1.5,.39),(5.21,2.09,.41),(4.69,3.61,.43),
            (4.22,4.44,.39),(4,4.53,.35),(3.8,4.56,.32),(3.64,4.65,.25),
            (3.32,4.91,.13),(2.63,4.97,0),(.004,5.04,0)]
    verts=[]
    for r,h,a in profile:
        for t in np.linspace(0,tau,360,endpoint=False):
            k=r-a*(1.61*(.5+.5*sin(18*t))**1.73)
            verts.append((k*cos(t),k*sin(t),h))
    mesh(verts,quads(360,len(profile),True),metal,True)

def flat_craft():
    metal=aged('Damaged finish','8c8b82',.69,.46,.43)
    # A pierced thin rim. No claim about the cause of the damage.
    ob=lathe([(.01,-.76),(1.62,-.73),(2.54,-.38),(2.98,-.225),(6.48,-.124),(6.55,-.028),(6.51,.116),(3.11,.212),(2.71,.26),(2.06,.98),(1.9,1.14),(1.13,1.23),(.01,1.245)],metal,216,caps=True)
    for v in ob.data.vertices:
        d=sqrt((v.co.x-4.84)**2+(v.co.y-.41)**2)
        if d<.92:
            v.co.z+=(.96-d)*.86
    hole=cyl((4.84,.41,0),.46,4,black,29)
    hole.hide_render=True
    m=ob.modifiers.new('Through-hole','BOOLEAN')
    m.operation='DIFFERENCE'
    m.object=hole

def build():
    from hall import column, corrugated, baywall, outerwall, rail, personnel, wicket, wall_light, beacon, FASCIA, PANEL, BAND, WALL, GIRDER, ground, road_yellow
    from equipment import flightcase, cone, cart, lampstand
    with group((0,-18,0),(0,0,pi)):
        for j in [-1,1]:
            x=j*13.36
            box((x,0,6.4),(8.74,.89,12.8),PANEL)
            corrugated(x,-.51,10.59,8.7,4.19,FASCIA)
            box((x,-.47,2.39),(8.63,.13,4.78),BAND)
            column(j*9.32,-.54)
            column(j*16.39,-.54)
            personnel(x,-.65,0,'13')
            wall_light(x,-.91,3.51,False,1.6)
            box((x,-.702,6.32),(5.3,.2,3.31),BAND)
            sign('02' if j==1 else 'S-4',(x,-.825,6.31),2.12,stencil,width=.9)
            wall_light(x,-.91,8.27,True,1.85)
            for z in range(2,5):
                box((j*10.12,-.62,z),(.4,.82,.64),WALL)
                beacon(j*10.12,-1.25,z-.09,z==4)
        box((0,0,10.81),(18.94,1.48,5.64),WALL)
        for i in np.arange(8.19,11.6,.33):box((0,-.79,i),(18.71,.11,.24),BAND)
        for j in [-1,1]:
            box((6.93*j,0,4.1),(4.36,.73,8.2),GIRDER)
            for y in [-1,1]:
                for i in np.arange(4.91,9.12,.38):box((i*j,.39*y,4.1),(.15,.096,8.19),WALL)
                box((6.91*j,.41*y,2.46),(4.38,.067,.117),ochre)
                box((4.83*j,.41*y,3.03),(.15,.077,6.09),ochre)
            if j==1:
                wicket(6.073,-.506,'13')
                with group((6.073,.506,0),(0,0,pi)):wicket(0,0,'13')
            for tilt in [-1,1]:
                linebox((5.01,-.481,5.289-tilt*2.533),(8.896,-.481,5.289+tilt*2.533),.111,steel,.093)
            beacon(j*4.85,-.78,7.36)
            wall_light(4.66*j,-.99,8.85,False,2.58)
        box((0,27,-.155),(33.6,54,.31),ground)
        # A line between the bays follows the second archive interview.
        boundary=aged('Red floor line','ca3723',.08,.48,.56,'concrete_floor_worn_001',2.16)
        for yy in [2.839,3.134,25.225]:
            box((0,yy,.0035),(9.26,.159,.0038),boundary)
        box((0,27,12.86),(33.65,54,.64),BAND)
        for j in [-1,1]:
            box((16.9*j,27,6.32),(.44,54.5,12.79),PANEL)
            with group((16.74*j,26.9,0),(0,0,-j*pi/2)):
                corrugated(0,0,6.3,54,12.66,WALL)
                rail(-26.5,26.5,-1.55,5.47)
                box((0,-.74,5.34),(54,1.75,.21),iron)
                for x in range(-25,26,5):
                    column(x,0)
                    wall_light(x,-1,5.14,False,1.87)
            for y in np.arange(1.8,52,2.1):box((j*7.32,y,.003),(.18,1.22,.004),road_yellow)
            for x in [j*5.18,j*12.15]:
                for y in np.arange(3,54,7):
                    box((x,y,10.3),(2.56,.515,.26),iron)
                    box((x,y,10.155),(2.36,.42,.043),fluor)
                    lamp((x,y,10.09),139,'9dc9e8',2.37,(x,y,2),.42)
                    for k in [-1,1]:cyl((x+k,y,11.45),.033,2.29,steel)
            for y in [1,8,17,25,32,44]:
                flightcase((j*(8+random.uniform(.08,4)),y,0),.34*y)
                prop('wooden_military_crate',(j*11.68,y+.84,0),.2)
                prop('barrel_03',(j*12.03,y-.25,0))
                cone(j*6.65,y+.41)
        for y in np.arange(2,54,4):
            box((0,y,11.48),(33.6,.32,1.4),iron)
            for x in range(-14,14,2):
                linebox((x,y-.24,10.76),(x+2,y-.24,12.21),.18,GIRDER)
        with group((0,54,0)):baywall(True)
        for j in [-1,1]:
            box((j*12.21,27,6.3),(9.57,.58,12.6),BAND)
            column(j*7.62,26.7)
            box((j*12.28,26.64,2.61),(9.31,.12,.132),ochre)
            sign('03',(j*11.12,26.64,6.12),2.01,stencil,width=.82)
            wall_light(j*11.12,26.40,7.75,True,1.95)
            beacon(j*7.3,26.46,7.69)
        box((0,27,10.54),(15.42,.58,4),iron)
        with group((-3.84,12.7,0)):corrugated_craft()
        # Clear the overhead bridge. Neither neighboring craft has reported dimensions.
        with group((.4,37.92,5.183),(pi*.49,0,-.49),scale=.787):flat_craft()
        cart((4.9,7.75,0),1.45)
        lampstand((.64,14.55,0),-1,1.61,lit=False)
        lamp((-8.41,14.92,6),1830,'ff9d51',5,(-3.8,11,2),2.6)
        lamp((3.2,11.12,5.78),1225,'9cbfde',5,(-3,11,1.4),1.1)
        lamp((-3.5,43.3,8.8),2338,'d8f0ff',4,(1,37,4),4)
        lamp((7.68,34.56,5),2284,'ffce9a',5,(0,37,4),1.6)
