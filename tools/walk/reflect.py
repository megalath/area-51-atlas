"""Band-limit scene-linear reflection maps before converting them for the web."""
import numpy as np
import cv2
from pathlib import Path
from PIL import Image
from surface import ROOT,WEB
cv2.setNumThreads(2)

def center_map(name):
    # Reflection-only view from inside the disc's silhouette, with it removed.
    # The original probe is available when rebuilding the tour from scratch.
    hdr=ROOT/'.studio'/(name+'.exr')
    if name=='evening' and not hdr.exists():raise ValueError('Render the evening probe first with preview.py night --probes')
    if hdr.exists():
        import OpenEXR
        with OpenEXR.File(str(hdr),separate_channels=True) as f:
            ch=f.parts[0].channels
            rgb=np.stack([ch['ViewLayer.Combined.'+i].pixels for i in 'RGB'],axis=2).astype('float32')
        return cv2.resize(np.clip(rgb,0.,91.),(512,256),interpolation=cv2.INTER_AREA)
    # The published inspection probe uses the same optics, with a quarter turn
    # for Three's coordinate system.
    source=np.asarray(Image.open(WEB.parent/'model'/'bay.webp'),dtype=np.float32)
    hdr=np.exp2(source*16/255.-9)
    return cv2.resize(np.roll(hdr,source.shape[1]//4,axis=1)/.56,(512,256),interpolation=cv2.INTER_AREA)

def prefilter(name,lit):
    maps=lit['probes']
    n,h,w,_=maps.shape
    if w!=512:maps=np.array([cv2.resize(r,(512,256)) for r in maps])
    probes=lit['centers'].tolist()
    if name in ('bay','evening'):
        maps=np.concatenate([maps,center_map(name)[None]])
        probes.append([0,0,2.7])
    levels=[(.064,512,0,0),(.251,256,512,0),(.398,128,512,128),(.605,64,512,192)]
    layout=np.zeros((len(maps)*256,768,3),dtype=np.float32)
    for i,img in enumerate(maps):
        # Smooth the four lobes in linear space. Wrap across the direction seam.
        for rough,wide,x,y in levels:
            sigma=max(.39,rough**2*wide/(2*np.pi)*.859)
            q=cv2.resize(img,(wide,wide//2),interpolation=cv2.INTER_AREA)
            pad=wide//4
            z=np.pad(q,((0,0),(pad,pad),(0,0)),mode='wrap')
            blurred=cv2.GaussianBlur(z,(0,0),sigmaX=sigma*1.35,sigmaY=sigma)
            blurred=blurred[:,pad:-pad]
            line=i*256+y
            layout[line:line+wide//2,x:x+wide]=blurred
    return probes,layout
