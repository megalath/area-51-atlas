"""Film response, glare and aerial perspective from Cycles radiance and distance passes."""
import cv2
import numpy as np
import OpenEXR
import PyOpenColorIO as ocio
from pathlib import Path
from math import sin,cos,tan,radians,sqrt
import sys,importlib.util
from functools import lru_cache
from supplies import HOME

cv2.setNumThreads(3)
DATA=HOME/'.studio'

def read(path):
    with OpenEXR.File(str(path),separate_channels=True) as f:
        channels={k:v for p in f.parts for k,v in p.channels.items()}
        rgb=np.stack([channels['ViewLayer.Combined.'+k].pixels for k in 'RGB'],axis=-1).astype(np.float32)
        depth=channels['ViewLayer.Depth.Z'].pixels.astype(np.float32)
        depth=np.clip(np.nan_to_num(depth,nan=4000),.015,4000)
    return rgb,depth

def unit(v):
    v=np.float32(v)
    return v/np.linalg.norm(v,axis=-1,keepdims=True)

def rays(w,h,forward=(0,1,0),up=(0,0,1),fov=90):
    f=unit(forward)
    right=unit(np.cross(f,up))
    up=unit(np.cross(right,f))
    d=np.float32(2*tan(radians(fov*.5))/w)
    x=(np.arange(w,dtype=np.float32)+.5-w*.5)*d
    y=(h*.5-.5-np.arange(h,dtype=np.float32))*d
    return unit(f[None,None,:]+right[None,None,:]*x[None,:,None]+up[None,None,:]*y[:,None,None])

def air(pixels,depth,pos,direction,kind):
    if kind=='night':
        thickness=np.minimum(depth,140)[:,:,None]
        fog=np.exp(-thickness*.0055)
        pixels*=fog
        pixels+=(1-fog)*np.float32([.022,.034,.047])
        # A few fixed stars on the open sky. Project on a continuous plane
        # tangent to the pole so all six views have exactly the same points.
        keep=(depth>1800)&(direction[:,:,2]>.023)
        if np.any(keep):
            ray=direction[keep].astype(np.float64)
            p=ray[:,:2]/(1+ray[:,2:3])*102
            ij=np.floor(p)
            seed=ij[:,0]*13.713+ij[:,1]*67.461
            fx=np.mod(np.sin(seed*.631+35.)*1887.13,1.)
            fy=np.mod(np.sin(seed*.419+4.23)*3787.13,1.)
            flux=np.mod(np.sin(seed*.717+19.66)*1786.41,1.)
            d2=(p[:,0]-ij[:,0]-.15-.7*fx)**2+(p[:,1]-ij[:,1]-.15-.7*fy)**2
            strength=np.minimum(1,ray[:,2]*2.1)*np.maximum(0,(flux-.951)*20)**3
            pixels[keep]+=(strength*np.exp(-d2/.0025))[:,None]*np.float32([.57,.67,.88])
        return
    if kind=='cabin' or kind=='lower':
        fog=np.minimum(9,depth)[:,:,None]*.0018
        pixels+=fog*np.float32([.19,.25,.32])
        return
    if kind in ('hall','apron','hatch','gallery','door'):
        # Intersect each view ray with the shaft of late sun through the rectangular opening.
        lo=np.zeros_like(depth)
        hi=depth.copy()
        def slab(x,d,low,high):
            df=np.where(abs(d)<1e-7,1e-7,d)
            a=(low-x)/df
            b=(high-x)/df
            np.maximum(lo,np.minimum(a,b),out=lo)
            np.minimum(hi,np.maximum(a,b),out=hi)
        for k,(low,high) in enumerate([(-16.8,16.8),(-18,18),(0,12.6)]):
            slab(pos[k],direction[:,:,k],low,high)
        thickness=np.clip(hi-lo,0,50)
        fog=np.exp(-thickness*.0088)[:,:,None]
        pixels*=fog
        pixels+=(1-fog)*np.float32([.089,.13,.174])
        az,alt=radians(138),radians(15)
        light=np.float32([cos(az)*cos(alt),sin(az)*cos(alt),sin(alt)])
        for k,low,high in [(1,-11.4,11.4),(2,0,7.78)]:
            slope=-light[k]/light[0]
            slab(pos[k]+(16.8+pos[0])*slope,direction[:,:,k]+direction[:,:,0]*slope,low,high)
        forward=np.maximum(0,direction@light)
        shaft=np.maximum(hi-lo,0)*(.003+.012*forward**6)
        pixels+=shaft[:,:,None]*np.float32([1.,.76,.49])
    if kind in ('groom','airside','drylake'):
        # Attenuation builds across the ramp and longer sight lines to the ridge.
        # Stop the approximation at the horizon. The overhead sky is already lit.
        lit=kind!='drylake'
        distance=np.minimum(np.maximum(depth-7.,0),580.)
        weight=np.clip(1.28-direction[:,:,2]*4,0,1)
        fade=(1.-np.exp(-distance*.000598))*weight
        source=np.float32([.744,.901,1.186] if lit else [.58,.505,.464])
        pixels*=1.-fade[:,:,None]
        pixels+=fade[:,:,None]*source
        if lit:
            pixels*=np.float32([.952,1.018,1.09])
            pixels+=np.float32([.004,.007,.011])
    if kind=='oxcart':
        haze=np.clip(depth,0,67)*.00223
        pixels*=1.-haze[:,:,None]
        pixels+=haze[:,:,None]*np.float32([.091,.12,.155])
        pixels*=np.float32([.955,.985,1.063])
    if kind=='twilight':
        fog=np.exp(-np.clip(depth,0,94)*.0022)[:,:,None]
        pixels*=fog
        pixels+=(1-fog)*np.float32([.053,.069,.104])
    if kind=='lab':
        pixels+=np.clip(depth,0,12)[:,:,None]*np.float32([.0003,.00045,.00051])

def blur(img,radius,ry=None):
    h,w=img.shape[:2]
    s=max(1,round(min(radius,ry or radius)/2.5))
    img=cv2.resize(img,(max(1,w//s),max(1,h//s)),interpolation=cv2.INTER_AREA) if s>1 else img
    img=cv2.GaussianBlur(img,(0,0),max(.2,radius/s),sigmaY=max(.2,(ry or radius)/s))
    return cv2.resize(img,(w,h)) if s>1 else img

@lru_cache
def converter(look):
    bpy_path=Path(importlib.util.find_spec('bpy').origin).parent
    file=next(bpy_path.glob('*/datafiles/colormanagement/config.ocio'))
    cfg=ocio.Config.CreateFromFile(str(file))
    v=ocio.DisplayViewTransform(src='Linear Rec.709',display='sRGB',view='AgX')
    t=ocio.GroupTransform()
    if look:
        t.appendTransform(ocio.LookTransform(src='Linear Rec.709',dst='Linear Rec.709',looks='AgX - '+look))
    t.appendTransform(v)
    return cfg.getProcessor(t).getDefaultCPUProcessor()

def develop(src,depth,pos,direction,exp=-.35,kind='hall',look='Medium High Contrast',glare=1):
    # Lens response is evaluated on overscanned faces before cropping them.
    pixels=np.ascontiguousarray(src,dtype=np.float32).copy()
    air(pixels,depth,pos,direction,kind)
    pixels*=2**exp
    w=pixels.shape[1]
    # Blue-green shadows and warmer highlights, no vignette baked into a cubemap.
    warm=kind in ['lab','cabin','lower']
    if kind in ['hall','apron','door','gallery','hatch']:
        pixels*=np.float32([.91,1.,1.056])
    light=np.clip(pixels-.9,0,15)
    if glare:
        for scale,weight in [(.0028,.085),(.011,.037),(.03,.018),(.058,.012)]:
            pixels+=blur(light,w*scale)*weight*glare
        pixels+=blur(light,w*.029,w*.0015)*.021*glare
    converter(look).applyRGB(pixels)
    luma=pixels@np.float32([.24,.65,.11])
    lo=np.clip(1-luma*1.9,0,1)
    mid=np.sin(np.clip(luma,0,1)*np.pi)
    shift=np.float32([-.031,.004,.013] if not warm else [-.014,.004,.015])
    pixels+=mid[:,:,None]*shift
    pixels+=lo[:,:,None]*np.float32([.014,.023,.031])
    pixels+=.13*(pixels-luma[:,:,None])
    pixels+=(pixels-blur(pixels,1.28))*.285
    return np.uint8(np.clip(pixels*255+.5,0,255))

if __name__=='__main__':
    _,filename,exposure,*rest=sys.argv
    src,depth=read(DATA/(filename+'.exr'))
    pos=np.float32([0,-15.15,2.54])
    direction=rays(*depth.shape[::-1],np.float32([0,0,1.42])-pos,fov=91)
    depth=depth/(direction@unit(np.float32([0,0,1.42])-pos))
    rgb=develop(src,depth,pos,direction,float(exposure),look=rest[0] if rest else 'Medium High Contrast')
    print(filename,'depth range',np.percentile(depth,[.01,5,50,99]))
    cv2.imwrite(str(DATA/(filename+'.png')),rgb[:,:,::-1])
