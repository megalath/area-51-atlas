"""Selective planar light maps. UVs are analytic in the stage shader."""
from ctypes import CDLL,c_int,c_void_p
import argparse, json
import cv2
import numpy as np
from surface import OUT,ROOT
from bake import ptr,stage
from lightsets import sky_source
from encode import rgb_log,save

def centers(width,height):
    y,x=np.indices((height,width),dtype='float32')
    return (x+.5)/width-.5,(y+.5)/height-.5

def deck(size):
    x,y=centers(size,size)
    x*=7.42
    y*=7.42
    r=np.hypot(x,y)
    result=[]
    for z,n in [(1.8218,1.),(1.6994,-1.)]:
        q=np.zeros(x.shape+(6,),np.float32)
        q[:,:,0]=x
        q[:,:,1]=y
        q[:,:,2]=z
        q[:,:,5]=np.where(r<3.702,n,0.)
        result.append(q)
    # Lower lining follows the section in cabin.deck(). Offset well above
    # chord error, still below the visible light from the bottom of the hole.
    t,h=np.array([(.002,-1.742),(1.68,-1.735),(2.12,-1.65),(2.73,-1.471),
                 (3.34,-1.368),(3.581,-1.22),(3.657,-1.01),(3.697,-.48),(3.7,-.11)]).T
    a=np.interp(r,t,h)+1.82
    slope=(np.interp(r+.015,t,h)-np.interp(r-.015,t,h))/.03
    nz=1/np.hypot(slope,1.)
    nr=-slope*nz/np.maximum(.001,r)
    q=np.stack([x,y,a,nr*x,nr*y,nz],axis=2)
    q[:,:,:3]+=q[:,:,3:]*.0022
    q[r>3.68,3:]=0
    result.append(q)
    return result

def benches(size):
    u,v=centers(size,size//2)
    result=[]
    for j,(cx,cy,z,w,h) in enumerate([(24.563,-5.387,.915,3.02,1.328),(18.322,-11.795,.883,1.88,1.21),
                (22.934,5.09,.76,2.25,1.25),(26.17,-9.33,.922,3.2,.89)]):
        q=np.zeros(u.shape+(6,),np.float32)
        x=u*w
        y=v*h
        q[:,:,0]=cx+x
        q[:,:,1]=cy+y
        q[:,:,2]=z+.00076
        if j in (0,3):
            # LAB_ORIGIN in lab.py. Chart UVs stay in bench coordinates.
            q[:,:,0]=17.735+cy+y
            q[:,:,1]=19.25-cx-x
        if j==0:
            # The felt mat sits slightly above the bench.
            q[(np.abs(x)<.625)&(np.abs(y+.16)<.467),2]=.9238
        if j==2:
            q[(np.abs(x+.077)<.433)&(np.abs(y+.233)<.294),2]=.7718
        q[:,:,5]=1.
        result.append(q)
    return result

def foot_light(tile):
    # Rays from the horizontal receivers under a rolled pedestal see its
    # underside and go dark. Pad each contact patch with the light just
    # outside the base, following the superellipse in cabin.seat().
    layout=json.loads((ROOT/'tools/studio/deck.json').read_text())
    size=tile.shape[0]
    x,y=centers(size,size)
    entry=np.radians(-36)
    facing=entry+layout['activeArch']*2*np.pi/layout['bays']
    c,s=np.cos(facing),np.sin(facing)
    for a in np.radians(layout['stationAngles'])+entry:
        dx=x*7.42-layout['seatRadius']*np.cos(a)
        dy=y*7.42-layout['seatRadius']*np.sin(a)
        u,v=(c*dx+s*dy)/.218,(c*dy-s*dx)/.252
        r=(np.abs(u)**2.94+np.abs(v)**2.94)**(1/2.94)
        mask=r<1.17
        k=(size/7.42)*(1.17/np.maximum(.001,r[mask])-1.)
        i,j=np.nonzero(mask)
        j2=np.rint(j+dx[mask]*k).astype(int)
        i2=np.rint(i+dy[mask]*k).astype(int)
        tile[mask]=tile[i2,j2]

def sample(area,quality,threads):
    vertices,tri,lights,mats=stage(area)
    lit=np.load(OUT/(area+'-lit.npz'))['light']
    assert len(vertices)==len(lit)
    # Set the light direction, tint and power in this process too.
    lib=CDLL(str(OUT/'bounce.so'))
    sky=sky_source(area,OUT,lib)
    layers=deck(482) if area in ('bay','evening') else benches(624)
    maps=np.ascontiguousarray(np.stack(layers,axis=0),dtype='float32')
    count=maps.size//6
    result=np.zeros(maps.shape[:-1]+(4,),np.float32)
    lib.receivers.argtypes=[c_int,c_int,c_int,c_int,c_void_p,c_int,c_void_p,c_void_p,c_int,c_void_p,
        c_void_p,c_int,c_void_p,c_void_p,c_void_p]
    lib.receivers.restype=None
    lib.receivers(threads,quality,int(area=='work'),len(vertices),ptr(vertices),len(tri),ptr(tri),
        ptr(mats),len(lights),ptr(lights),ptr(sky),count,ptr(maps),ptr(lit),ptr(result))
    if area in ('bay','evening'):foot_light(result[0])
    output=[]
    for tile in result:
        val=tile[:,:,:3].copy()
        val*=.31+.83*tile[:,:,3:]
        val=.16*val+.84*np.exp2(cv2.bilateralFilter(np.log2(.002+val),7,.73,3))
        output.append(val)
    save(area+'-contacts',rgb_log(np.vstack(output)),97)
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('area',choices=['bay','evening','work'])
    p.add_argument('--quality',type=int,default=7)
    p.add_argument('--threads',type=int,default=4)
    a=p.parse_args()
    sample(a.area,a.quality,a.threads)
