"""Lazar's view across the bay before a test (GSP26 and CR26).
The Sport Model has gone out. The outer door is closed. The axis, bay
spacing, equipment and placement of the lab threshold are our choices.
"""
from stage import *
import hall
import night
import apron

def construct(props=True):
    for name in apron.stones:prop(name,None)
    hall.construct(props,empty=True,twilight=True,study=True,preflight=True)
    # Keep the full sloping sill and its rails. Seal the service gap.
    box((-19.06,0,-.142),(4.55,24.56,.279),hall.ground)
    box((-21.84,0,4.655),(.98,24.56,9.49),black)
    with group((-16.8,0,0),(0,0,-pi/2)):apron.portal(True,1)
    night.shutter(.093)
    night.relight(sealed=True)
    # Small practical pools in the main bay and an edge on each silhouette.
    lamp((-15.11,-1.6,6.88),314,'ffeca9',4.23,(-20,.76,2.13),1.21)
    lamp((-1.44,-19.81,7.83),319,'f3e3ca',3.35,(-1.24,-21.44,.02),.82,1.42)
    lamp((-.257,-26.3,6.12),596,'abd9ff',3.23,(4.11,-31.32,1.64),1.12)
    lamp((8.322,-35.09,7.41),988,'ffb975',4.34,(2.92,-29.7,1.14),1.26)
    lamp((-7.41,-46.12,7.91),1290,'ffcc82',5.4,(.14,-56.01,4.69),2.01)
    lamp((1.29,-61.84,7.62),1370,'b5d9fa',3.11,(.73,-54.73,5.68),2.73)
    # Clear the crash bar on the small door in the rear panel.
    box((3.595,17.313,2.431),(.886,.087,.277),hall.GIRDER,.014)
    sign('LAB',(3.595,17.261,2.436),.212,stencil,width=.882)
    lamp((3.61,16.99,3.07),14,'fff2d5',.813,(3.6,17.35,1.724),.191,1.41)
