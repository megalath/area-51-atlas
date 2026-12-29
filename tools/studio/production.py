"""Recreate the released cubemaps. Each section is assembled once in its own process."""
from pathlib import Path
import argparse, subprocess, sys, os
from collections import OrderedDict

# Each recipe lists face set, resolution after crop, and maximum adaptive samples.
# The principal view has a larger pixel budget for the wide desktop opening.
def recipe(w=2368,h=1728,vertical=1376,spp=21,side=17,top=14):
    return [('f',w,spp),('rbl',h,side),('ud',vertical,top)]

recipes=OrderedDict([
    ('s4',dict(
        hangar=recipe(3000,1960,1488,28,19,15),
        threshold=recipe(2272,1648,1376,20,16,13),
        stairs=recipe(2432,1680,1344,22,16,14),
        rim=recipe(2320,1680,1344,21,16,13),
        gallery=recipe(2480,1728,1376,22,17,14),
        annex=recipe(2384,1664,1296,21,15,12),
        papoose=recipe(2640,1856,1440,20,16,13),
        court=recipe(2240,1648,1328,18,14,12),
        hatch=recipe(2576,1760,1392,25,17,14),
        # Same flag from the lip of the opening. The close-up falls on
        # the bottom face, looking past the obstructing end of the rail.
        lean=[('d',2256,18),('f',1536,9),('rbl',1296,8),('u',1216,7)],
    )),
    # Same optical centres as S-4. The closed-down lighting study is
    # streamed only when requested. All six faces include updated depth.
    # Reserve more samples for the light on the disc, the railings, the
    # shutter and the partition. The shaded sky and floor use fewer.
    ('night',{
        'night-hangar':recipe(2544,1616,1248,20,10,8),
        'night-court':recipe(2048,1376,1216,15,7,6),
        'night-threshold':recipe(2048,1360,1216,14,8,6),
        'night-stairs':recipe(2208,1488,1216,18,8,6),
        # The wicket view looks through the left cube face.
        'night-hatch':[('f',2128,15),('rb',1392,8),('l',2048,15),('ud',1216,6)],
        'night-rim':recipe(1984,1392,1216,13,7,6),
        'night-gallery':recipe(2160,1392,1216,13,7,6),
        'night-annex':recipe(1888,1376,1216,12,7,6),
        'night-papoose':recipe(1904,1296,1216,11,6,6),
    }),
    ('cabin',dict(
        cabin=recipe(2432,1760,1408,25,19,16),
        reactor=recipe(2432,1808,1424,25,18,16),
        seat=recipe(2224,1664,1344,23,17,14),
    )),
    ('bays',dict(bays=recipe(2160,1392,1216,17,8,6))),
    ('tripods',dict(tripods=recipe(2064,1360,1216,14,9,7))),
    ('arch',dict(arch=[('f',2432,25)])),
    ('clear',dict(clear=[('f',2432,25)])),
    ('blue',dict(blue=[('f',2432,25)])),
    ('lower',dict(fold=[('f',2432,25)],lower=recipe(2320,1776,1408,23,19,16))),
    ('flight',dict(test=[('f',2072,14)],witness=[('f',2136,16)],flank=[('f',2032,13)])),
    # The direct exit and facing desks span the back-left corner.
    ('lab',dict(
        medical=recipe(2048,1376,1216,15,9,7),
        lab=[('f',2304,18),('r',1552,11),('bl',2064,15),('ud',1248,9)],
        briefing=recipe(2048,1456,1216,16,11,8),corridor=recipe(2048,1456,1216,16,11,8),
        passage=recipe(2032,1392,1232,15,10,8),cylinder=recipe(2016,1392,1216,15,10,8),
    )),
    # The cabinet spans the front/left seam. Keep detail in both views.
    ('cabinet',dict(cabinet=[('fl',2032,15),('rb',1328,8),('ud',1216,7)])),
    ('entry',dict(entry=recipe(2032,1376,1216,15,9,7))),
    ('coach',dict(coach=recipe(2032,1424,1216,16,10,8),rider=recipe(2000,1376,1216,15,9,7),driver=recipe(1968,1384,1216,14,10,8))),
    ('groom',dict(groom=recipe(2240,1456,1216,15,10,7),ramp=recipe(1992,1376,1216,14,9,7))),
    ('angel',dict(angel=recipe(2208,1456,1216,15,9,7))),
    ('oxcart',dict(oxcart=recipe(2384,1536,1216,16,10,7))),
])
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--only',help='Comma-separated stop IDs')
    parser.add_argument('--threads',default='4')
    parser.add_argument('--faces',default='frblud')
    parser.add_argument('--continue-existing',action='store_true')
    opt=parser.parse_args()
    folder=Path(__file__).resolve().parent
    root=folder.parents[1]
    names=opt.only.split(',') if opt.only else [s for group in recipes.values() for s in group]
    unknown=set(names)-{s for group in recipes.values() for s in group}
    if unknown:parser.error('Unrecognized stops: '+', '.join(unknown))
    for stage,jobs in recipes.items():
        batch=[]
        for name in names:
            if name not in jobs:continue
            for sides,res,spp in jobs[name]:
                chosen=''
                for f in sides:
                    if f not in opt.faces:continue
                    path=root/'public'/'tour'/name/(f+'.webp')
                    if opt.continue_existing and path.exists() and path.stat().st_size:continue
                    chosen+=f
                if chosen:batch.append(f'{name}:{chosen}:{res}:{spp}')
        if not batch:continue
        print('Batch',stage,','.join(batch),flush=True)
        subprocess.run([sys.executable,str(folder/'preview.py'),stage,'--threads',opt.threads,'--bundle',','.join(batch)],check=True,cwd=root)
        completed=[name for name in names if name in jobs and
                   all((root/'.studio'/'renders'/name/(key+'.exr')).exists() for key in 'frblud')]
        for name,parent in (('arch','cabin'),('clear','cabin'),('blue','cabin'),('fold','reactor')):
            if name in names and name in jobs and 'f' in opt.faces and all(
                    (root/'.studio'/'renders'/parent/(key+'.exr')).exists() for key in 'frblud'):
                completed.append(name)
        if completed:
            subprocess.run([sys.executable,str(folder/'stitch.py'),*completed],check=True,cwd=root)
        subprocess.run(['node','tools/catalog.mjs'],cwd=root,check=True)
if __name__=='__main__':main()
