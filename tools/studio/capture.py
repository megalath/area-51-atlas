"""Render six rectilinear depth faces. Face order is shared with the browser."""
from pathlib import Path
import os, gc, json, time, math
import numpy as np
from supplies import HOME
from PIL import Image
from optics import read,develop,unit,rays,cv2

FACE='frblud'
STOPS=json.loads(Path(__file__).with_name('stops.json').read_text())
STOPS['tripods']={**STOPS['cabin']}
STOPS['clear']={**STOPS['arch']}
STOPS['blue']={**STOPS['arch']}
STOPS['cabinet']={**STOPS['lab']}
STOPS['lean']=json.loads(Path(__file__).with_name('lean.json').read_text())
for key,exposure in json.loads(Path(__file__).with_name('lighting.json').read_text()).items():
    STOPS['night-'+key]={**STOPS[key],'zone':'night','exposure':exposure,'glare':.83}
OUTPUT=HOME/'public'/'tour' if not os.getenv('PROOF') else HOME/'.studio'/'sheets'/os.getenv('PROOF')
RAW=HOME/'.studio'/'renders' if not os.getenv('PROOF') else OUTPUT

def basis(s,face):
    a=math.radians(s['bearing'])
    right=np.float32([math.cos(a),-math.sin(a),0])
    front=np.float32([math.sin(a),math.cos(a),0])
    z=np.float32([0,0,1])
    k=FACE.index(face)
    return [front,right,-front,-right,z,-z][k],[z,z,z,z,-front,front][k]

ATLAS=json.loads(Path(__file__).with_name('atlas.json').read_text())

def pack_atlas(images,front=None):
    """One request for a sharp forward plate and five peripheral views.
    Everything fits a 5 by 3 grid of macroblock-aligned cells. Resolve edge
    colors at the lower pitch and ease the forward detail into that border.
    """
    n,peripheral,g=(ATLAS[k] for k in ['front','side','guard'])
    assert n+2*g==3*(peripheral+2*g)
    big=images[0] if front is None else front
    faces=[cv2.resize(p,(peripheral,peripheral),interpolation=cv2.INTER_AREA) for p in images]
    rows={}
    corners={}
    for face,image in zip(FACE,faces):
        front,up=basis({'bearing':0},face)
        right=np.cross(front,up)
        for side,axis,line in [
                (-right,-up,image[:,0]),(right,-up,image[:,-1]),
                (up,right,image[0]),(-up,right,image[-1])]:
            key=tuple(front+side)
            # Orient the two copies of the same edge in increasing world order.
            rows.setdefault(key,[]).append(line if axis.sum()>0 else line[::-1])
        for y,vertical in [(0,up),(-1,-up)]:
            for x,horizontal in [(0,-right),(-1,right)]:
                corners.setdefault(tuple(front+vertical+horizontal),[]).append(image[y,x])
    assert len(rows)==12 and len(corners)==8
    for a,b in rows.values():
        a[1:-1]=b[1:-1]=np.rint(np.mean([a[1:-1],b[1:-1]],axis=0))
    for a,b,c in corners.values():
        a[:]=b[:]=c[:]=np.rint(np.mean([a,b,c],axis=0))
    hi=cv2.resize(big,(n,n),interpolation=cv2.INTER_AREA)
    low=cv2.resize(faces[0],(n,n),interpolation=cv2.INTER_LINEAR)
    rim=np.minimum(np.arange(n),np.arange(n)[::-1])
    k=np.clip(np.minimum(rim[:,None],rim[None,:])/(n*.058),0,1).astype('float32')
    k=(k*k*(3-2*k))[:,:,None]
    faces[0]=np.uint8(low*(1-k)+hi*k+.5)
    pitch=peripheral+g*2
    atlas=np.zeros((3*pitch,5*pitch,3),dtype='uint8')
    for f,face in enumerate(faces):
        x=(3+(f-1)//3)*pitch if f else 0
        y=(f-1)%3*pitch if f else 0
        width=len(face)+2*g
        atlas[y:y+width,x:x+width]=np.pad(face,((g,g),(g,g),(0,0)),mode='edge')
    return atlas

def lens(n):
    border=round(n*.024)
    fov=math.degrees(2*math.atan(1+border*2/n))
    return border,n+2*border,fov

# A flight plate extends horizontally beyond a 90° frame so wide screens can
# retain the same simulated height. It is a single, flat rectilinear exposure.
def aperture(size,shot):
    border,short,fov=lens(size)
    wide=round(size*shot.get('plate',1))+border*2
    return border,short,wide,math.degrees(2*math.atan(wide/size))

def export(name,face,path,size,draft=False):
    s=STOPS[name]
    image,z=read(path)
    border,extent,wide,fov=aperture(size,s)
    assert z.shape==(extent,wide)
    front,up=basis(s,face)
    direction=rays(wide,extent,front,up,fov)
    distance=z/(direction@front)
    pixels=develop(image,distance,s['pos'],direction,s['exposure'],s['zone'],s.get('look','Medium High Contrast'),s.get('glare',1.0))
    sl=np.s_[border:-border,border:-border]
    pixels=pixels[sl]
    if 'plate' in s:
        assert face=='f'
        path=OUTPUT/name
        path.mkdir(exist_ok=True,parents=True)
        if not draft:
            Image.fromarray(pixels).save(path/'f.webp',quality=90,method=6)
        center=pixels.shape[1]//2
        low=Image.fromarray(pixels).resize((round(448*s['plate']),448),Image.Resampling.LANCZOS)
        low.save(RAW/name/'f.png')
        low.save(path/'small.webp',quality=84,method=5)
        card=pixels[round(.255*size):round(.755*size),center-round(.4*size):center+round(.4*size)]
        Image.fromarray(card).resize((400,250),Image.Resampling.LANCZOS).save(path/'card.webp',quality=86,method=5)
        return
    # 1/4096 octaves of precision. Use a compact fixed-resolution geometric surface per face.
    depth=np.clip(cv2.resize(distance[sl],(193,193),interpolation=cv2.INTER_NEAREST_EXACT),.03125,2047)
    encoded=np.uint16((np.log2(depth)+5)*4096)
    path=OUTPUT/name
    path.mkdir(exist_ok=True,parents=True)
    if not draft:
        q=91 if (name=='hangar' and face=='f') else 87 if face=='f' else 84
        Image.fromarray(pixels).save(path/(face+'.webp'),quality=q,method=5)
    aux=RAW/name
    Image.fromarray(cv2.resize(pixels,(448,448),interpolation=cv2.INTER_AREA)).save(aux/(face+'.png'))
    np.save(aux/(face+'.npy'),encoded)
    if all((aux/(k+'.png')).is_file() and (aux/(k+'.npy')).is_file() for k in FACE):
        lo=np.array([np.asarray(Image.open(aux/(k+'.png'))) for k in FACE])
        wide=path/'f.webp'
        atlas=pack_atlas(lo,np.asarray(Image.open(wide)) if wide.exists() else None)
        Image.fromarray(atlas).save(path/'index.webp',quality=75,method=5)
        dep=np.array([np.load(aux/(k+'.npy')) for k in FACE])
        zz=dep.reshape(2,3,193,193).transpose(0,2,1,3).reshape(386,579)
        packed=np.stack([zz>>8,zz&255,np.zeros_like(zz)],axis=-1).astype('uint8')
        Image.fromarray(packed).save(path/'z.png',compress_level=9)
    if face=='f':
        # Framing of scene thumbnails can be tuned without changing the cubemaps.
        r=s.get('thumb',[.04,.216,.96,.81])
        x,y,x1,y1=[round(k*size) for k in r]
        pic=Image.fromarray(pixels[y:y1,x:x1])
        pic.resize((400,250),Image.Resampling.LANCZOS).save(path/'card.webp',quality=87,method=5)

def render(args):
    import bpy
    from mathutils import Matrix,Vector
    scene=bpy.context.scene
    cam=scene.camera
    scene.render.image_settings.media_type='MULTI_LAYER_IMAGE'
    scene.render.image_settings.file_format='OPEN_EXR_MULTILAYER'
    scene.render.image_settings.color_depth='16'
    scene.render.image_settings.exr_codec='ZIP'
    scene.view_layers[0].use_pass_z=True
    # Comma-separated name[:faces[:size[:samples]]]. Set DRAFT=1 for quick proof sheets.
    for entry in args.bundle.split(','):
        seg=entry.split(':')
        name=seg[0]
        s=STOPS[name]
        cam.location=s['pos']
        draft=os.getenv('DRAFT')=='1'
        for face in (seg[1] if len(seg)>1 else FACE):
            size=int(seg[2]) if len(seg)>2 else args.size
            samples=int(seg[3]) if len(seg)>3 else args.samples
            root=RAW/name
            root.mkdir(parents=True,exist_ok=True)
            path=root/(face+('_draft' if draft else '')+'.exr')
            scene.render.filepath=str(path)
            border,n,wide,fov=aperture(size,s)
            scene.render.resolution_x=wide
            scene.render.resolution_y=n
            scene.cycles.samples=samples
            scene.cycles.adaptive_min_samples=min(6,max(1,samples//3))
            scene.cycles.adaptive_threshold=.063 if samples>=15 else .095
            front,up=basis(s,face)
            cam.rotation_euler=Matrix((np.cross(front,up),up,-front)).transposed().to_euler()
            cam.data.angle=math.radians(fov)
            print(f'>>> {name} / {face} {wide}x{n}px {samples}spp {time.strftime("%X")}',flush=True)
            if os.getenv('DEVELOP')!='1':
                bpy.ops.render.render(write_still=True)
            export(name,face,path,size,draft)
            gc.collect()
            print(f'<<< {name} / {face} ready {time.strftime("%X")}',flush=True)
