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
    )),
    ('cabin',dict(
        cabin=recipe(2432,1760,1408,25,19,16),
        reactor=recipe(2432,1808,1424,25,18,16),
        seat=recipe(2224,1664,1344,23,17,14),
    )),
    ('arch',dict(arch=[('f',2432,25)])),
    ('lower',dict(fold=[('f',2432,25)],lower=recipe(2320,1776,1408,23,19,16))),
    ('flight',dict(test=[('f',2184,20)],witness=[('f',2192,20)],flank=[('f',2032,18)])),
    ('lab',dict(lab=recipe(2608,1856,1376,23,17,14),briefing=recipe(),corridor=recipe(),passage=recipe(2296,1600,1296,19,15,13),cylinder=recipe(2176,1584,1280,20,14,12))),
    ('coach',dict(coach=recipe(2256,1568,1280,19,14,11),driver=recipe(2240,1520,1248,18,14,11))),
    ('groom',dict(groom=recipe(2608,1856,1376,20,15,12),ramp=recipe(2312,1624,1296,18,14,11))),
    ('angel',dict(angel=recipe(2480,1728,1328,19,14,11))),
    ('oxcart',dict(oxcart=recipe(2672,1904,1424,22,17,13))),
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
        for name,parent in (('arch','cabin'),('fold','reactor')):
            if name in names and name in jobs and 'f' in opt.faces and all(
                    (root/'.studio'/'renders'/parent/(key+'.exr')).exists() for key in 'frblud'):
                completed.append(name)
        if completed:
            subprocess.run([sys.executable,str(folder/'stitch.py'),*completed],check=True,cwd=root)
        subprocess.run(['node','tools/catalog.mjs'],cwd=root,check=True)
if __name__=='__main__':main()
