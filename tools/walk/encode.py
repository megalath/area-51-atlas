"""Pack the static mesh, local irradiance, probe images and the material table."""
import sys, json
from pathlib import Path
from functools import lru_cache
import numpy as np
import cv2
from PIL import Image
from surface import ROOT,WEB,OUT,load
from reflect import prefilter

CACHE=ROOT/'.studio'/'materials'
cv2.setNumThreads(2)
WEB.mkdir(exist_ok=True,parents=True)

def rgb_log(image,low=-8,high=6):
    return np.uint8(((np.log2(np.maximum(image,0)+2**low)-low)*(255/(high-low))+.5).clip(0,255))

def save(name,array,q):
    Image.fromarray(array).save(WEB/(name+'.webp'),quality=q,method=6)

def texture(table,name):
    # Padding keeps neighboring swatches clear down to a 16px mip level.
    files=sorted({m['src'] for m in table if 'src' in m})
    w=5
    if not files:
        save(name+'-props',np.full((8,8,3),255,np.uint8),82)
        return [1,1]
    h=(len(files)+w-1)//w
    s=512
    p=8
    atlas=np.zeros((h*s,w*s,3),np.uint8)
    for idx,path in enumerate(files):
        y,x=divmod(idx,w)
        tile=Image.open(CACHE/path).convert('RGB').resize((s-2*p,s-2*p),Image.Resampling.LANCZOS)
        tile=np.asarray(tile)[::-1]
        tile=np.pad(tile,((p,p),(p,p),(0,0)),mode='edge')
        atlas[y*s:y*s+s,x*s:x*s+s]=tile
    if name=='evening':
        # Shared props can be reused from a cached daylight visit.
        day=json.loads((OUT/'bay.json').read_text())
        expected=sorted({m['src'] for m in day['materials'] if 'src' in m})
        if expected!=files:raise ValueError('Inconsistent hangar material atlas')
    else:save(name+'-props',atlas,88)
    for m in table:
        if 'src' in m:
            m['slot']=files.index(m.pop('src'))
        if m['power']>0:m['power']=round(m['power'],3)
        m['color']=[round(i,4) for i in m['color']]
        for k in ('rough','metal'):m[k]=round(m[k],3)
    return [w,h]

def scratches():
    def component(k,c='Diffuse',size=1536):
        source=CACHE/k/(c+'.jpg')
        img=Image.open(source).convert('L').resize((size,size),Image.Resampling.LANCZOS)
        scalar=np.asarray(img,dtype=np.float32)
        return ((scalar-scalar.mean())/max(2.,scalar.std())).clip(-3.3,3.3)
    floor=component('garage_floor')*.75+component('concrete_floor_worn_001')*.48
    wear=component('hangar_concrete_floor')
    relief=component('hangar_concrete_floor','Displacement')
    rough=component('concrete_floor_worn_001','Rough')
    gray=floor*.46+wear*.41+rough*.13
    texture=np.stack([gray+.26*relief,gray+.42*rough,gray+.11*floor],axis=2)
    save('floor',np.uint8(np.clip(131+texture*51,0,255)),92)
    weather=component('scuffed_cement',size=1024)
    dust=component('quarry_wall_02',size=1024)
    grain=np.repeat((weather*.663+dust*.337)[:,:,None],3,axis=2)
    save('grain',np.uint8(np.clip(128+grain*48,0,255)),87)
    red=component('quarry_wall_02')
    green=component('quarry_wall_02','Displacement')
    blue=component('dry_ground_rocks')
    # The unpacked channels modulate the terrain and gravel shader.
    save('tuff',np.uint8(np.clip(127+np.stack([red,green,blue],axis=2)*52,0,255)),94)

def smooth(data,triangle,light,mat):
    # Edge-aware diffusion reduces residual sampling noise. Avoid changing
    # intact silhouettes. Each section and material has its own vertex indices.
    a=triangle.ravel()
    b=triangle[:,[1,2,0]].ravel()
    q=data[a,:3]-data[b,:3]
    d=np.sqrt(np.einsum('ij,ij->i',q,q))
    w=np.maximum(np.einsum('ij,ij->i',data[a,3:6],data[b,3:6]),0.)**5
    w*=1./(1.+(d/.36)**1.6)
    def scatter(value):
        return np.bincount(a,weights=value,minlength=len(data))+np.bincount(b,weights=value,minlength=len(data))
    denominator=scatter(w)
    out=light.copy()
    for _ in range(4):
        for j in range(4):
            adjacent=np.bincount(a,weights=out[b,j]*w,minlength=len(data))+np.bincount(b,weights=out[a,j]*w,minlength=len(data))
            out[:,j]=(.67*out[:,j]+adjacent)/(.67+denominator)
    return out*.786+light*.214

def tiles(stage,vertices,tri,sections,tables):
    # Small chunks frustum-cull independently. Keep the two levels separately
    # addressable so interior detail costs little from the hangar floor.
    center=vertices[tri,:3].mean(axis=1)
    p=tri[:,0]
    tag=vertices[p,9].astype('int32')
    mat=vertices[p,8].astype('int32')
    def section(*names):
        return np.isin(tag,[i for i,v in enumerate(sections) if v in names])
    def materials(*names):
        return np.isin(mat,[j for j,m in enumerate(tables) if m['name'] in names])
    x,y,z=center.T
    ycell=np.floor((y+21)/7).astype('int32').clip(-2,6)
    xcell=np.floor((x+18)/9).astype('int32').clip(-4,4)
    key=(ycell+4)*20+xcell+7
    if stage=='work':
        key=np.floor((y+19)/4).astype('int32')*7+np.floor((x-7)/4).astype('int32')+3
    elif stage!='bay':
        step=2.25 if stage=='coach' else 4.7 if stage=='entry' else 10.5
        key=(np.floor(y/step).astype('int32').clip(-9,8)+9)*19+np.floor(x/step).astype('int32').clip(-9,8)+9
    else:
        # Keep objects hidden by the thick walls separately cullable.
        key=np.where(z>7.8,300+np.floor((y+18)/11).astype('int32').clip(0,3)*5+xcell.clip(0,3),key)
        key=np.where(y<-18.512,400+np.floor((-y-18)/10).astype('int32').clip(0,5)*5+xcell.clip(0,3),key)
        key=np.where(x<-17.045,500+np.floor((y+26)/12).astype('int32').clip(0,5)*5+(xcell+4).clip(0,3),key)
        key=np.where(section('Escarpment'),550+np.floor((-y+36)/48).astype('int32').clip(0,6),key)
        key=np.where(section('Belly','Flag','Upper hull'),204,key)
        key=np.where(section('Sill'),205,key)
        key=np.where(section('Inner arches','Middle deck','Reactor','Seats','Hatch','Amplifier heads','Portable lights'),206,key)
        key=np.where(section('Emitters','Lower lining'),207,key)
        key=np.where(materials('Arch · inactive'),208,key)
        key=np.where(section('Hatch'),209,key)
        key=np.where(materials('Hardpan','Scree','Tracks'),552,key)
    if stage=='coach':
        # These stay in the lighting solve for the light coming through the
        # windshield. landscape.py projects the higher detail exterior in Walk.
        mask=~(materials('Dusty road','Flatland')|(z<.32)|(y>5.12))
        tri,key=tri[mask],key[mask]
    for k in np.unique(key):
        # Other scenes use a different tiling grid. Numerical coincidences
        # there do not represent the special parts of the S-4 cabin.
        name={204:'shell',205:'passage',206:'inside',207:'below',208:'arch',209:'grid'}.get(int(k),'set') if stage=='bay' else 'set'
        if stage=='bay' and k>=300:name='outer' if k>=500 else 'extension' if k>=400 else 'roof'
        subset=tri[key==k]
        ids,link=np.unique(subset.ravel(),return_inverse=True)
        yield name,ids,np.uint32(link.ravel())

def geometry(name,points,tri,sections,mats,lighting):
    chunks=[]
    if len(mats)>255:raise RuntimeError('Material index exceeds packed limit')
    with (OUT/(name+'.raw')).open('wb') as dst:
        for key,ids,indices in tiles('bay' if name in ('evening','bays') else name,points,tri,sections,mats):
            v=points[ids]
            pos=v[:,:3]
            diff=lighting[ids]
            # World space snapped to a common grid per scale. The object origin
            # stays on that grid so a joint can span two adjacent chunks.
            span=np.ptp(pos,axis=0)
            step=np.exp2(np.ceil(np.log2(np.maximum(span,1.)/65532)))
            base=np.floor(pos.min(axis=0)/step)*step
            q=np.zeros((len(ids),20),np.uint8)
            h=q.view('<u2').reshape(-1,10)
            h[:,:3]=np.rint((pos-base)/step).astype('uint16')
            q[:,6]=v[:,8].astype('uint8')
            q[:,7]=v[:,9].astype('uint8')
            q[:,8:11]=np.uint8(np.clip(v[:,3:6]*127+127.5,0,254))
            q[:,11]=np.uint8(np.clip(diff[:,3]*255+.5,0,255))
            q[:,12:15]=rgb_log(diff[:,:3])
            h[:,8:10]=np.uint16(np.clip(v[:,6:8]*32767+.5,0,65535))
            q.tofile(dst)
            indices.tofile(dst)
            chunks.append(dict(key=key,base=base.tolist(),step=step.tolist(),n=len(ids),i=len(indices)))
    return chunks

def main(name):
    v,f,sources,info=load(name)
    lit=np.load(OUT/(name+'-lit.npz'))
    colors=smooth(v,f,lit['light'],info['materials'])
    # For the textured Blender materials the stored RGB is a multiplier on
    # the image, not its albedo. The real-time shader provides the variation.
    tints={'Ramp slabs':[.373,.365,.334], 'Blacktop':[.094,.087,.086],
           'Runway':[.267,.25,.22], 'Concrete piers':[.32,.305,.279]}
    if name=='entry':
        # Fold in the sky reflected from the pale retaining wall opposite
        # the passenger side. Keep the contact shadows from the chassis.
        side=(v[:,0]<-5.97)&(v[:,0]>-6.71)&(v[:,1]<.75)&(v[:,1]>-9.8)&(v[:,2]>.062)
        weight=colors[side,3]*np.maximum(v[side,3],0)*np.minimum(1.,v[side,2])
        colors[side,:3]+=weight[:,None]*np.float32([.253,.317,.38])
        # Match the navy body in shadow. The game paints the enamel without
        # the studio's dusty clearcoat. Keep the masked glass distinct.
        tints.update({'Navy enamel':[.026,.069,.143], 'Blue-grey stripe':[.075,.133,.193],
                      'Painted panes':[.013,.024,.038], 'Dusty tyres':[.022,.024,.025]})
    for mat in info['materials']:
        if mat['name'] in tints:mat['color']=tints[mat['name']]
    meta=dict(materials=info['materials'],sections=info['sections'])
    if name in ('evening','bays'):meta['evening']=True
    meta['atlas']=texture(info['materials'],name)
    meta['blocks']=geometry(name,v,f,info['sections'],info['materials'],colors)
    # One light map covers the slab and its markings. Keep long, thin soft
    # shadows while removing grain in low light.
    floor=lit['map']
    val=floor[:,:,:3].copy()
    shade=cv2.bilateralFilter(np.log2(.009+val),7,.87,3)
    val=val*.185+np.exp2(shade)*.815
    save(name+'-irradiance',rgb_log(val),95)
    centers,layout=prefilter(name,lit)
    meta['probes']=centers
    meta['bounds']=lit['bounds'].tolist()
    save(name+'-light',rgb_log(layout),96)
    # These luminaire positions drive small view-dependent glints in the shader.
    meta['lamps']=[[round(float(v),3) for v in item] for item in sources if item[18]>.5]
    (OUT/(name+'-layout.json')).write_text(json.dumps(meta,ensure_ascii=False,separators=(',',':')))
    if name=='bay':scratches()
    print('Batches',len(meta['blocks']),'textures',meta['atlas'],flush=True)
if __name__=='__main__':main(sys.argv[1])
