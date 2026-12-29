"""An alternate evening visit. Lighting, shutter clearance and placement of
practicals are our interpretation of public S4 material (FILM and LV26).
All camera locations and the floor plan match the daylight bay.
The wall number, unpainted stairs and neutral concrete follow the preview.
"""

from stage import *
import hall
import apron
import equipment
import environment

def shutter(clearance=2.43):
    # Same 61.2-degree shutter line as the other eight closed openings.
    # The sill is high enough to walk below, but well below crown height.
    steelback=aged('Shutter reverse','47484b',.53,.38,.48)
    edge=aged('Worn shutter edges','766858',.53,.6,.61)
    pitch=.146
    tilt=-.503
    length=(8.17-clearance)/cos(tilt)
    count=round(length/pitch)
    pitch=length/count
    depth=-4.536+(clearance+.216)*(-sin(tilt)/cos(tilt))
    with group((-16.8,0,0),(0,0,-pi/2)):
        with group((0,depth,clearance),(tilt,0,0)):
            box((0,.137,.5*length),(22.612,.264,length),steelback)
            for n in range(count):
                z=pitch*(n+.5)
                # Deep folds on the outside and simple interior stiffeners.
                box((0,-.046,z),(22.605,.114,pitch*.77),apron.granite,.019)
                box((0,-.098,z+.024),(22.631,.029,.023),edge,.006)
                box((0,.296,z),(22.612,.104,.057),steelback,.008)
            for x in [-10.86,-7.22,-3.61,0,3.61,7.22,10.86]:
                box((x,.357,length*.5),(.093,.047,length),iron)
            box((0,.065,.023),(22.74,.659,.142),iron,.022)
            box((0,.062,-.072),(22.711,.484,.047),black,.008)
            box((0,.074,.118),(22.73,.512,.066),edge,.013)

def relight(sealed=False):
    """Close down the strip circuits and balance the work lights against
    the colder exterior. Only keep a trace of the daylight bounce fills."""
    scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.023
    for m in (hall.STRIP,fluor):
        b=bsdf(m)
        b.inputs['Emission Strength'].default_value=.045
        b.inputs['Base Color'].default_value=rgb('8b9494')
    bsdf(hall.hot).inputs['Emission Strength'].default_value=7.85
    bsdf(equipment.lamps).inputs['Emission Strength'].default_value=39
    bsdf(tungsten).inputs['Emission Strength'].default_value=4.9
    for obj in list(scene.objects):
        if obj.type!='LIGHT':continue
        light=obj.data
        x,y,z=obj.matrix_world.translation
        a=light.energy
        if light.type=='AREA' and light.size>2.8 and 9.46<z<10.122:
            light.energy=0
        elif x<-16.84:
            light.energy*=.09 if z>3 else .35
        elif abs(y)>18.48:
            light.energy*=.136
        elif a<9.2:
            light.energy*=.63
        elif z>7.95 and light.type=='AREA' and light.shape=='DISK':
            light.energy*=.48
            light.color=rgb('ffe4c8')[:3]
        elif z>3.05:
            light.energy*=.093
        elif z<.75 or (light.type=='AREA' and light.size>1.14):
            light.energy*=.082
        else:
            light.energy*=.354
    if not sealed:
        # A thin cool spill at the half-open apron and a bar of warm light
        # across the sill. Both highlights are visible from inside and out.
        lamp((-19.11,.22,1.78),137,'a8ceff',12.17,(-9,-2,2.8),1.26)
        lamp((-19.267,.06,1.91),661,'ffdfbc',18.49,(-21.956,-.07,.08),.516,1.94)
        lamp((-22.44,-10.276,7.499),132,'ffdeaf',4.027,(-19.66,-3.024,4.15),1.3,2.21)
        # Cool grazing light reveals the shutter folds and the slope above them.
        environment.warm_sun(29,138,.36,'b7d1ff')
        lamp((-28.6,13.9,13.78),486,'afcffb',6.406,(-20.13,1.57,3.01),2.64,1.93)
    # A grid of small shielded ceiling practicals casts separate pools
    # across the metal. Light positions are not part of the testimony.
    lenses=paint('Glass downlights','f8ecda',.03,.207,28)
    for n,x in enumerate([-14.41,-9.47,-4.73,0,4.73,9.47,14.41]):
        for j,y in enumerate([-14.84,-9.64,-4.57,.498,5.467,10.38,15.61]):
            h=9.104
            tube((x,y,h+.11),(x,y,12.42),.026,steel)
            cyl((x,y,h+.112),.232,.264,hall.GIRDER,20,bevel=.009)
            ring((x,y,h-.011),.218,.021,black)
            cyl((x,y,h-.015),.192,.068,lenses,24,bevel=.019)
            power=57 if abs(x)>7.5 else 39
            lamp((x,y,h-.073),power,'ffe9d1' if (n+j)%3 else 'f2f5f6',.42,(x,y,1),spread=1.7,shape='DISK')
    # Light the 41 through the handrail gap at the top of the stairs.
    lamp((11.86,16.27,8.59),151,'f9ecd9',3.65,(11.44,17.8,7.23),.48,1.44)
    lamp((-1.21,8.91,6.731),263,'eee3d3',12.44,(1.12,17.83,4.12),4.722,1.62)
    # A glancing pool picks up the hardware below the braced panel.
    lamp((-5.47,-15.24,5.73),94,'ffe4be',3.02,(-6.11,-17.56,2.73),1.13,1.72)
    # Indirect soft reflections from the high walls, out of view.
    lamp((11.14,8.37,6.872),118,'ffd7ad',5.456,(1,-1,2),1.12)
    lamp((-10.15,-1.57,7.14),126,'c5dcf0',5.618,(-2,3,2),1.49)
    lamp((1.07,-10.941,8.21),57.5,'fff1df',4.73,(0,0,2),1.11)
    lamp((.71,-4.91,.52),13.5,'c1dcff',3.53,(0,0,.24),.24)

def construct(props=True,empty=False):
    apron.prepare()
    hall.construct(props,empty=empty,twilight=True,study=True)
    apron.construct(twilight=True)
    shutter()
    relight()
    if not empty:
        import cabin
        cabin.construct()
