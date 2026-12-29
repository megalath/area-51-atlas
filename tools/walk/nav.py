"""Build collision masks directly from the walked set. All units are metres."""
import json
import numpy as np
import cv2
from pathlib import Path
from surface import OUT,WEB,load,ROOT

cv2.setNumThreads(2)
WEB.mkdir(exist_ok=True,parents=True)
layout=json.loads((ROOT/'tools'/'studio'/'deck.json').read_text())
C,S=np.cos(np.deg2rad(36)),np.sin(np.deg2rad(36))

def bounds(scope):
    if scope=='work':return (7.625,-18.25,29.,29.875,.025)
    if scope=='bays':return (-16.8,-72.,16.8,18.,.04)
    if scope=='bay':return (-61.,-72.,17.,24.,.04)
    if scope=='coach':return (-1.25,-5.1,1.25,4.99,.0125)
    if scope=='entry':return (-11.87,-10.,.28,7.1,.022)
    if scope=='groom':return (-34.,-33.,34.,32.,.04)
    if scope=='angel':return (-27.5,-25.5,27.5,25.5,.04)
    if scope=='oxcart':return (-24.87,-22.38,24.87,22.38,.04)
    return (-3.75,-3.75,3.75,3.75,.015)

def parts(area):
    x0,y0,x1,y1,step=bounds(area)
    x,y=np.meshgrid(np.arange(x0,x1+.5*step,step,dtype='float32'),np.arange(y0,y1+.5*step,step,dtype='float32'))
    return x0,y0,step,x,y

def base(area,x,y,x0,y0,step):
    v,t,_,info=load(area,refined=False)
    valid=[i for i,s in enumerate(info['sections']) if s in ('Set','Print','Tools','Crew shuttle')]
    groups=np.int32(v[t[:,0],9])
    q=v[t[np.isin(groups,valid)],:3]
    z=q[:,:,2]
    # Foot cables and low door sills are safe to stride across.
    q=q[(z.max(1)>.186)&(z.min(1)<1.876)]
    n=np.zeros(x.shape,np.uint8)
    pt=np.round((q[:,:,:2]-np.float32([x0,y0]))/step).astype('int32')
    for p in pt:cv2.fillConvexPoly(n,p,1)
    return n

def carve(area):
    x0,y0,step,x,y=parts(area)
    r=np.hypot(x,y)
    u=x*C-y*S
    v=y*C+x*S
    if area in ['bay','bays','work']:
        raw=base(area,x,y,x0,y0,step)
        if area=='bay':
            # Limit this entrance to the apron in front of the open door.
            raw[(x<-16.65)&((y<-14.66)|((x>-26.7)&(np.abs(y)>11.23))|((x>-34)&(y>15.2)))]=1
            raw[(x<-16.56)&(y<-17.92)]=1
            raw[(y<-17.92)&(x>-16.55)&(x<-15.94)]=1
            raw[(abs(x)<2.41)&(abs(y+15.63)<.98)]=0
            raw[(y>-16.709)&(y<-13.57)&(abs(x)<2.34)]=0
            raw[(y<-16.39)&(y>-16.68)&(abs(x)<2.13)]=1
            # Adjacent craft on edge, and the bright access stand at the rim.
            raw[(x-.4)**2+(y+55.92)**2<1.03]=1
            raw[r<7.92]=1
        elif area=='bays':
            # No craft or riser on the axis. The neighboring forms remain.
            raw[(x+.4)**2+(y+55.92)**2<1.03]=1
        raw[[0,-1],:]=1
        raw[:,[0,-1]]=1
        clearance=cv2.distanceTransform(1-raw,cv2.DIST_L2,5)*step
        mask=clearance>(.221 if area in ('bay','bays') else .184)
        if area=='bay':
            # Stand 41 and the low entry slot taper into the central space.
            # Keep a raised tread distinct from adjacent ground.
            mask[(u>6.63)&(u<10.943)&(abs(v)<.799)]=False
            mask[(u>=2.19)&(u<11.47)&(abs(v)<.413)]=True
            turn=np.abs(np.remainder(np.arctan2(v,u)+np.pi/6,np.pi/3)-np.pi/6)
            outer=3.38-.834*np.exp(-((np.pi/6-turn)/.189)**2)
            mask[r<outer]=True
            for tx,ty in layout['lamps']:
                mask[(u-tx)**2+(v-ty)**2<.439**2]=False
            for a in np.radians(layout['stationAngles']):
                radial=np.cos(a)*u+np.sin(a)*v
                normal=np.cos(a)*v-np.sin(a)*u
                mask[((radial-layout['seatRadius'])/.407)**2+(normal/.403)**2<1]=False
                mask[(radial-layout['headRadius'])**2+normal**2<.418**2]=False
            mask[(np.abs(u)<.362)&(np.abs(v)<.362)]=False
            # A small mesh circle marks the opening to the lower level.
            hx,hy=layout['hatch']
            mask[(u-hx)**2+(v-hy)**2<(layout['radius']+.055)**2]=False
            seed=[0,-15.15]
        elif area=='bays':
            seed=[3.595,16.03]
        else:
            # Explicit room bounds also keep the exterior of the tiled
            # slab inaccessible if an open frame has a tiny corner gap.
            mask[(x<16.93)&((y<-9.26)|(y>-1.59)|(x<7.91))]=False
            mask[(x>20.71)&((y<-8.36)|((y>-3.82)&(y<2.85))|(y>7.28))]=False
            mask[(x>20.71)&(x<23.19)&(y<0)&(abs(y+6.85)>.84)]=False
            seed=[18.99,-13.211]
    elif area=='entry':
        raw=base(area,x,y,x0,y0,step)
        # The bus and retaining cut are solid. Limit larger clearings to
        # the level turnout instead of extending into the distant backdrop.
        raw[(x>-.28)|((x>-1.97)&(abs(y)>1.32))|((x>-3.34)&(y<-5.38))]=1
        raw[(x>-9.03)&(x<-6.172)&(y> -9.73)&(y<.71)]=1
        raw[[0,-1],:]=1
        raw[:,[0,-1]]=1
        mask=cv2.distanceTransform(1-raw,cv2.DIST_L2,5)*step>.205
        seed=[-4.82,1.646]
    elif area=='coach':
        # A single aisle between the bench ends, then the wider driver bay.
        mask=(abs(x)<.19)&(y>-4.49)&(y<3.57)
        mask|=(x>-.282)&(x<.22)&(y>3.07)&(y<3.62)
        mask|=(x>.09)&(x<.62)&(y>2.343)&(y<2.688)
        seed=[0,-2.062]
    elif area in ('groom','angel','oxcart'):
        raw=base(area,x,y,x0,y0,step)
        raw[[0,-1],:]=1
        raw[:,[0,-1]]=1
        mask=cv2.distanceTransform(1-raw,cv2.DIST_L2,5)*step>.25
        if area=='groom':
            # Board up the 12 treads. Only the foot of the stairs connects
            # to the apron, so it is impossible to walk through a side rail.
            stair=abs(x+10.235)
            mask[(stair<.97)&(y>-7.45)&(y<-1.86)]=False
            # The low central tow loop is a step, like the approach cables.
            mask[(stair<.394)&(y>-8.6)&(y<-2.27)]=True
        seed={'angel':[-16.126,-9.062],'groom':[-16.13,-21.522],'oxcart':[-17.219,-14.3]}[area]
    else:
        mask=r<3.242
        for a in np.radians(layout['stationAngles']):
            mask[(u-1.983*np.cos(a))**2+(v-1.983*np.sin(a))**2<.533**2]=False
        seed=[0.,0.]
    # Discard enclosed pockets. Diagonal-only joins cannot be crossed.
    count,labels=cv2.connectedComponents(np.uint8(mask),connectivity=4)
    def cell(p):
        a,b=p[:2]
        return (round((b-y0)/step),round((a-x0)/step))
    zone=labels[cell(seed)]
    if not zone:raise ValueError('Blocked spawn '+area)
    safe=labels==zone
    # Store per-row runs as pairs of 16-bit grid coordinates. The browser
    # reconstructs a bit mask. The same data powers pathfinding and the plan.
    span=np.diff(np.pad(safe.astype('int8'),((0,0),(1,1))),axis=1)
    rows,cols=np.where(span!=0)
    runs=np.stack([rows[::2],cols[::2],cols[1::2]],axis=1).astype('<u2')
    height,width=safe.shape
    with open(WEB/(area+'-nav.bin'),'wb') as f:
        f.write(np.float32([x0,y0,step,width,height]).tobytes())
        f.write(runs.tobytes())
    print(area,'footprint',round(safe.sum()*step**2,2),'m²',len(runs),'runs',count,'components')
    image=np.zeros((*safe.shape,3),np.uint8)
    image[mask]=(61,54,124)
    image[safe]=(201,195,176)
    for name,item in json.loads((ROOT/'tools/studio/stops.json').read_text()).items():
        group='work' if item['zone']=='lab' else 'lower' if name=='lower' else 'bay'
        if name in ('bays','entry'):group=name
        elif item['zone'] in ('drylake','oxcart','groom','airside','coach'):
            group={'drylake':'angel','airside':'groom'}.get(item['zone'],item['zone'])
        elif item['zone'] not in ('hall','door','gallery','cabin','hatch','lower','lab','apron'):continue
        if group!=area:continue
        j,i=cell(item['pos'])
        if 0<=i<width and 0<=j<height:
            if not safe[j,i]:
                jj,ii=np.where(safe)
                d=(jj-j)**2+(ii-i)**2
                n=d.argmin()
                print(name,'blocked. Nearest',round(x0+step*ii[n],3),round(y0+step*jj[n],3),'at',round(np.sqrt(d[n])*step,2),'m')
            cv2.circle(image,(i,j),6,(0,122,251),-1)
            cv2.putText(image,name,(i+7,j),cv2.FONT_HERSHEY_SIMPLEX,.37,(52,99,201),1)
    cv2.imwrite(str(OUT/(area+'-floor.png')),np.flipud(image))

if __name__=='__main__':
    import sys
    for room in sys.argv[1:] or ('bay','bays','work','lower','coach','groom','angel','oxcart','entry'):carve(room)
