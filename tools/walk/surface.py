"""Control the density of incident lighting samples on flat, low-poly geometry."""
import numpy as np
from pathlib import Path
import json
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'.studio'/'live'
WEB=ROOT/'public'/'walk'

def refine(name,vertices,tri,materials):
    work=name=='work'
    nodes=vertices[tri,:3]
    center=nodes.mean(axis=1)
    a,b,c=nodes.transpose(1,0,2)
    area=np.linalg.norm(np.cross(b-a,c-a),axis=-1)*.5
    if work:
        target=np.where(center[:,2]<.023,.643,.084)
        target=np.where(center[:,2]>3.223,.37,target)
        # Hide the sides of the flooring slab from the lighting solver.
        target=np.where(center[:,2]<-.023,3.6,target)
    elif name=='entry':
        x,y,z=center.T
        # Short triangles at the reveal keep the moving camera shadow sharp.
        target=np.where((abs(y)<2.55)&(abs(x)<2.88)&(z<3.26),.021,.22)
        target[(abs(x)>12)|(abs(y)>15)|(z>7.)]=2.26
        target[(abs(x)>34)|(abs(y)>34)]=45.
        target[(z<-.042)|(area>100)]=2700.
    elif name in ('coach','angel','oxcart','groom'):
        # Tall trees, distant hills and the flats are read as part of the sky.
        # Surface detail comes from a separate contact map at the apron.
        x,y,z=center.T
        if name=='coach':
            target=np.full(len(tri),.063)
            target[(abs(x)>1.42)|(abs(y)>5.35)|(z<.78)]=1.95
        else:
            target=np.full(len(tri),.47)
            target[(abs(x)>27)|(abs(y)>29)|(z>8.)]=2.7
            target[(abs(x)>43)|(abs(y)>48)]=23.
            target[(abs(x)>80)|(abs(y)>75)]=180.
        target[(area>1500)|(z<-.1)]=1800.
        for k,m in enumerate(materials):
            if m['name'] in ('Alkali flat','Runway','Ramp slabs','Worn epoxy','Workshop slab','Blacktop','Flatland'):
                target[vertices[tri[:,0],8]==k]=2650.
    else:
        target=np.full(len(tri),.54)
        target[center[:,2]>8.8]=1.95
        target[center[:,1]<-22]*=3.9
        target[center[:,0]<-23]*=2.2
        target[center[:,0]<-42]*=2.9
        target[np.abs(center[:,0])<9]*=.72
        target[center[:,2]<-.07]*=2.9
        target[center[:,2]>11]*=2.3
        target[center[:,2]<-.232]*=9.
        for k,m in enumerate(materials):
            if m['name']=='Hardpan':target[vertices[tri[:,0],8]==k]=2400
            if m['name'] in ('Stonework','Shadowed outcrop','Tuff outcrop'):
                target[vertices[tri[:,0],8]==k]=12.6
            # Cylindrical strips of the shell and deck already have smooth
            # normals. Their receiver textures supply the high frequency light.
            if m['name'] in ('Cast pewter','Darkened pewter','Unpolished silver','Polished pewter'):
                target[vertices[tri[:,0],8]==k]=4.8
    # Split all four children to avoid long, poorly lit diagonals. The bolts,
    # instruments and imported scans retain their original density.
    n=np.ceil(np.log(np.maximum(area/target,1.))/np.log(4.)).astype('int32')
    N,H=vertices,tri
    for i in range(int(np.max(n))):
        k=n>=1
        t=H[k]
        m=t[:,[1,2,0]]
        pairs=np.stack([np.minimum(t,m),np.maximum(t,m)],axis=2).reshape(-1,2)
        _,first,img=np.unique(pairs.copy().view('V8').ravel(),return_index=True,return_inverse=True)
        vals=N[pairs[first]].mean(axis=1)
        vals[:,3:6]/=np.linalg.norm(vals[:,3:6],axis=1,keepdims=True).clip(.00001)
        edges=(len(N)+img).astype('int32').reshape(-1,3)
        new=np.stack([t,edges,edges[:,[2,0,1]]],axis=2).reshape(-1,3)
        N=np.concatenate([N,vals])
        H=np.concatenate([H[~k],new,edges])
        n=np.concatenate([n[~k],(n[k]-1).repeat(3),n[k]-1])
    return N,H

def load(area,refined=True):
    d=np.load(OUT/(area+'.npz'))
    info=json.loads((OUT/(area+'.json')).read_text())
    vertices,tri=d['vertices'],d['tri']
    if refined:vertices,tri=refine(area,vertices,tri,info['materials'])
    print(area,'samples',len(vertices),'triangles',len(tri),flush=True)
    return vertices,tri,d['lights'],info
if __name__=='__main__':
    for stage in ['bay','work']:load(stage)
