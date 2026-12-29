"""Offline vertex irradiance, ground light maps and spatial reflection probes."""
import argparse
from ctypes import CDLL,c_int,c_void_p
import numpy as np
from surface import load,OUT
from lightsets import sky_source

def recipe(name):
    if name=='bays':
        return (-16.8,-72.,16.8,18.),[
            (0,-12,2.1),(1,.073,2.42),(-12.39,3.18,1.8),
            (-1.25,-21,2.08),(-3.17,-45.88,4.179),(2.96,12.93,2.06),
        ]
    if name in ('bay','evening'):
        return (-16.8,-72.,16.8,18.),[
            (0,-12,2.1),              # reflective floor, south
            (.983,-.43,2.925),        # middle deck
            (-32.56,.11,2.36),        # open door
            (0,-20.65,2.76),          # second bay
            (-.79,1.54,1.016),        # lower level
            (0,10.1,2.18),            # north wall
        ]
    if name=='coach':
        return (-1.28,-5.14,1.28,5.14),[(0,-2.2,2.32),(.05,3.46,2.23),(.677,7,1.88)]
    if name=='entry':
        return (-13.,-11.,1.4,8.4),[(-1.55,.28,1.76),(-5.68,-2.98,1.62),(-6.65,3.9,1.835)]
    if name=='groom':
        return (-35.,-34.,35.,33.),[(-11.,-11.,2.2),(.112,6.87,2.2),(12.94,-4.32,1.817)]
    if name=='angel':
        return (-28.,-26.,28.,26.),[(-15.,-10.,2.12),(-2.5,5.9,2.19),(14.,-5.03,1.729)]
    if name=='oxcart':
        return (-25.,-22.5,25.,22.5),[(-13.9,-9.3,2.188),(10.4,8.85,2.04),(18.22,-12.,2.19)]
    return (7.64,-18.,28.9,29.7),[
        (10.785,-5.25,1.42),            # bench
        (18.725,-12.851,1.48),        # hand reader
        (22.928,4.11,1.34),           # reading table
        (24.309,-6.504,1.56),          # infirmary
    ]

def ptr(array):
    assert array.dtype in ('float32','int32')
    assert array.flags['C_CONTIGUOUS']
    return c_void_p(array.ctypes.data)

def stage(name):
    vertex,tri,lights,meta=load(name)
    materials=[]
    for m in meta['materials']:
        paint=m['name'].startswith('Scuffed stripe') or m['name'] in ('Red floor line','Gunmetal','Steelwork')
        materials.append([*m['color'],m['metal'],m['rough'],m['power'],-1 if paint else 0,0])
    materials=np.float32(materials)
    print('Material and source tables',materials.shape,lights.shape,flush=True)
    return vertex,tri,lights,materials

def sample(name,quality,threads):
    vertex,tri,lights,materials=stage(name)
    W=304 if quality<3 else 560 if quality<5 else 1040 if name=='work' else 848
    H=round(W*(90/33.6 if name in ('bay','bays','evening') else 1.15))
    if name=='work':
        H=round(W*1.44)
        W=round(H*21.26/47.7)
    if name not in ('bay','evening','bays','work'):
        x,y,u,v=recipe(name)[0]
        if name=='coach':W=min(W,226)
        H=round(W*(v-y)/(u-x))
    library=CDLL(str(OUT/'bounce.so'))
    sky=sky_source(name,OUT,library)
    assert sky.shape==(256,512,3)
    N=512 if quality>=3 else 256
    bounds,points=recipe(name)
    bounds=np.float32(bounds)
    centers=np.float32(points)
    # Pointers remain live until the parallel render finishes.
    out=np.zeros((len(vertex),4),np.float32)
    floor=np.zeros((H,W,4),np.float32)
    images=np.zeros((len(centers),N//2,N,3),np.float32)
    library.render.restype=None
    library.render.argtypes=[c_int,c_int,c_int,c_int,c_void_p,c_int,c_void_p,c_void_p,c_int,c_void_p,
        c_void_p,c_int,c_int,c_void_p,c_int,c_int,c_void_p,c_void_p,c_void_p,c_void_p]
    library.render(threads,quality,int(name=='work'),len(vertex),ptr(vertex),len(tri),ptr(tri),
        ptr(materials),len(lights),ptr(lights),ptr(sky),W,H,ptr(bounds),len(centers),N,ptr(centers),
        ptr(out),ptr(floor),ptr(images))
    for data in (out,floor,images):
        print(data.shape,np.percentile(data.ravel(),[0,5,25,50,95,99,100]),flush=True)
        assert np.isfinite(data).all()
    np.savez(OUT/(name+'-lit.npz'),light=out,map=floor,probes=images,bounds=bounds,centers=centers)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('area',choices=['bay','evening','bays','work','coach','angel','groom','oxcart','entry'])
    p.add_argument('--quality',type=int,default=8)
    p.add_argument('--threads',type=int,default=4)
    args=p.parse_args()
    sample(args.area,args.quality,args.threads)
