"""Blend six independently denoised exposures on their shared rays.

A Cycles exposure extends 2.4 percent past each edge of the 90 degree crop.
Reproject the neighbouring exposures into that margin. The texels then agree
across smooth reflected light without a visible join or loss of centre detail.
"""
from pathlib import Path
import argparse, os
import numpy as np
import cv2
from PIL import Image
from capture import FACE, HOME, RAW, OUTPUT, STOPS, basis, lens, pack_atlas
from optics import read, rays, develop


def scatter_view(image,z,wall):
    """Transmit the hangar softly through the arch. Lazar compares this
    surface to a shower door in DEBRIEFED (1:23:35). The spread, tint and
    transmission are optical choices. Both cameras are at the same eye.
    """
    # Only rays that now reach beyond the wall pass through the panel.
    # Keeping coverage with the radiance avoids bleeding the jamb, a light
    # stand or blue surround into the view through the translucent part.
    if wall.shape!=z.shape:
        wall=cv2.resize(wall,z.shape[::-1],interpolation=cv2.INTER_NEAREST_EXACT)
    mask=z>wall+.24
    x,y,w,h=cv2.boundingRect(mask.astype(np.uint8))
    if w*h==0:raise ValueError('No rays pass through this arch')
    area=np.s_[y:y+h,x:x+w]
    solid=mask[area]
    pixels=image[area]
    coverage=np.float32(solid)
    def diffusion(spread):
        sigma=max(.5,spread*len(z))
        kernel=(0,0)
        weight=cv2.GaussianBlur(coverage,kernel,sigma)
        lit=cv2.GaussianBlur(pixels*coverage[:,:,None],kernel,sigma)
        return lit/np.maximum(weight,.00001)[:,:,None]
    # Forward scattering has a small central lobe plus a softer veil.
    near=diffusion(.0023)
    far=diffusion(.0064)
    travel=np.clip(1.-wall[area]/np.maximum(z[area],.012),0.,1.)[:,:,None]
    haze=np.float32([.031,.034,.037])
    transmitted=near+(.18+.62*travel)*(far-near)
    through=.075*pixels+.736*transmitted+haze
    pixels[solid]=through[solid]


def exposure(name, face, s):
    path=RAW/name/(face+'.exr')
    detailed=path.exists()
    if not detailed:
        path=path.with_name(face+'_draft.exr')
    cloudy=name in ('clear','blue') and face=='f'
    cache=path.with_name(path.stem+('_milky' if cloudy else '')+'_overscan.png')
    modified=path.stat().st_mtime_ns
    if cloudy:
        wall=RAW/'cabin'/'f.exr'
        modified=max(modified,wall.stat().st_mtime_ns,Path(__file__).stat().st_mtime_ns)
    if cache.exists() and cache.stat().st_mtime_ns>=modified:
        rgb=np.asarray(Image.open(cache))
    else:
        image,z=read(path)
        if cloudy:scatter_view(image,z,read(wall)[1])
        h,w=z.shape
        assert w==h
        n=next(a for a in range(round(h/1.048)-2,round(h/1.048)+3) if lens(a)[1]==h)
        front,up=basis(s,face)
        direction=rays(w,h,front,up,lens(n)[-1])
        distance=z/(direction@front)
        rgb=develop(image,distance,s['pos'],direction,s['exposure'],s['zone'],
                    s.get('look','Medium High Contrast'),s.get('glare',1.))
        Image.fromarray(rgb).save(cache,compress_level=2)
    w=rgb.shape[1]
    n=next(a for a in range(round(w/1.048)-2,round(w/1.048)+3) if lens(a)[1]==w)
    return rgb,n,detailed


def join(s, photos, key):
    image,n,_=photos[key]
    border=(len(image)-n)//2
    front,up=basis(s,key)
    right=np.cross(front,up)
    dest=image[border:border+n,border:border+n].copy()
    # Only work in the narrow borders. Blend all three samples at a corner.
    margin=int(np.ceil(.022*n))
    bands=[(slice(0,margin),slice(None)),(slice(n-margin,n),slice(None)),
           (slice(margin,n-margin),slice(0,margin)),(slice(margin,n-margin),slice(n-margin,n))]
    steps=(np.arange(n,dtype=np.float32)+.5)*np.float32(2/n)-1
    for sy,sx in bands:
        d=front+steps[sx][None,:,None]*right-steps[sy][:,None,None]*up
        acc=dest[sy,sx].astype('float32')
        weights=np.ones(acc.shape[:2],dtype='float32')
        for other,(visible,size,_) in photos.items():
            if key==other: continue
            normal,vertical=basis(s,other)
            horizontal=np.cross(normal,vertical)
            cos=d@normal
            if cos.max()<.959: continue
            inv=1/np.maximum(cos,.5)
            t=np.clip(1-(inv-1)/.042,0.,1.)
            weight=(t*t*(3-2*t))*(size/n)**.5
            cen=(len(visible)-1)*.5
            x=cen+size*.5*inv*(d@horizontal)
            y=cen-size*.5*inv*(d@vertical)
            src=cv2.remap(visible,x.astype('float32'),y.astype('float32'),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
            acc+=src*weight[:,:,None]
            weights+=weight
        dest[sy,sx]=np.uint8(np.clip(acc/weights[:,:,None]+.5,0,255))
    return dest


def save(pixels, path, q):
    temp=path.with_name(path.name+'.partial')
    Image.fromarray(pixels).save(temp,format='WEBP',quality=q,method=5)
    os.replace(temp,path)


# These actions change only a portion of the forward view. The side
# cameras remain the same, including the bounce light on the arch jambs.
ALTERNATES = {'arch':'cabin', 'clear':'cabin', 'blue':'cabin', 'fold':'reactor'}


def alternate(name, publish=True):
    parent=ALTERNATES[name]
    s=STOPS[name]
    if any(s[k]!=STOPS[parent][k] for k in ('pos','bearing','pitch','exposure','zone')):
        raise ValueError('Different camera or exposure for '+name+' and '+parent)
    out=OUTPUT/name if publish else HOME/'.studio'/'stitches'/name
    out.mkdir(parents=True,exist_ok=True)
    original={key:exposure(parent,key,STOPS[parent]) for key in FACE}
    border=join(s,original,'f')
    wide,n,_=exposure(name,'f',s)
    start=(len(wide)-n)//2
    pixels=wide[start:start+n,start:start+n].copy()
    if n!=len(border):
        border=cv2.resize(border,(n,n),interpolation=cv2.INTER_LANCZOS4)
    # Share the same developed and stitched perimeter in both states.
    # The apertures fit in the centre. Preserve their light in the cabin
    # while feathering differences from the independent denoising passes.
    blend=.054 if parent=='cabin' else .102
    margin=int(np.ceil((.04+blend)*n))
    axis=np.arange(n,dtype=np.float32)
    edge=np.minimum(axis,n-1-axis)/n
    bands=[(slice(0,margin),slice(None)),(slice(n-margin,n),slice(None)),
           (slice(margin,n-margin),slice(0,margin)),(slice(margin,n-margin),slice(n-margin,n))]
    for sy,sx in bands:
        distance=np.minimum(edge[sy,None],edge[None,sx])
        x=np.clip((distance-.04)/blend,0.,1.)
        weight=(x*x*(3-2*x))[:,:,None]
        pixels[sy,sx]=np.uint8(border[sy,sx]*(1-weight)+pixels[sy,sx]*weight+.5)
    save(pixels,out/'f.webp',88)
    print(name,'matched to',parent,'at',n,flush=True)


def scene(name, publish=True, base_only=False):
    if name in ALTERNATES:
        if not base_only:
            alternate(name,publish)
        return
    s=STOPS[name]
    if 'plate' in s or not (OUTPUT/name/'index.webp').exists():
        raise ValueError('Not a complete 360 panorama: '+name)
    out=OUTPUT/name if publish else HOME/'.studio'/'stitches'/name
    out.mkdir(parents=True,exist_ok=True)
    photos={key:exposure(name,key,s) for key in FACE}
    print(name, {k:photo[1] for k,photo in photos.items()},flush=True)
    base=[]
    for key in FACE:
        pix=join(s,photos,key)
        if photos[key][2] and not base_only:
            q=91 if (name=='hangar' and key=='f') else (88 if key=='f' else 85)
            save(pix,out/(key+'.webp'),q)
        base.append(pix)
    save(pack_atlas(base),out/'index.webp',75)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('names',nargs='+')
    parser.add_argument('--proof',action='store_true')
    parser.add_argument('--base-only',action='store_true',help='Update the fast panorama without re-encoding full sizes')
    options=parser.parse_args()
    for name in options.names:
        scene(name,not options.proof,options.base_only)
