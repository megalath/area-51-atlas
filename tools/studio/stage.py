"""Metric scene primitives. World Z is up, +Y is the opening camera's forward axis."""
from __future__ import annotations
from math import pi, tau, sin, cos, sqrt, radians, atan2
from contextlib import contextmanager
from functools import lru_cache
from pathlib import Path
import sys
import os
import random
import time
import bpy
import bmesh
import numpy as np
from mathutils import Vector, Euler, Matrix
from supplies import CACHE, HOME

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
OUT=HOME/'.studio'
OUT.mkdir(parents=True,exist_ok=True)
random.seed(1979)
X,Y,Z=(1,0,0),(0,1,0),(0,0,1)
ZERO=(0,0,0)
unit=Matrix.Identity(4)
frame=unit
category='Set'

@contextmanager
def group(pos=ZERO, rot=ZERO, name=None, scale=1):
    global frame, category
    old,tag=frame,category
    frame=frame @ Matrix.Translation(pos) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(scale,4)
    if name: category=name
    try:yield
    finally: frame,category=old,tag

def put(data, pos=ZERO, rot=ZERO, mat=None, label=None):
    ob=bpy.data.objects.new(label or category,data)
    scene.collection.objects.link(ob)
    ob.matrix_world=frame @ Matrix.Translation(pos) @ (rot.to_matrix() if hasattr(rot,'to_matrix') else Euler(rot).to_matrix()).to_4x4()
    if mat: data.materials.append(mat)
    ob['section']=category
    return ob

def mesh(verts,faces,mat,smooth=False,bevel=0,pos=ZERO,rot=ZERO,label=None):
    data=bpy.data.meshes.new(label or category)
    data.from_pydata(verts,[],faces)
    if smooth: data.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
    data.update()
    ob=put(data,pos,rot,mat,label)
    if bevel:
        b=ob.modifiers.new('Machined edge','BEVEL')
        b.width=bevel
        b.segments=3 if bevel>.006 else 2
        b.harden_normals=True
        b.limit_method='ANGLE'
        b.angle_limit=.42
        wn=ob.modifiers.new('Face normals','WEIGHTED_NORMAL')
        wn.keep_sharp=True
    return ob

def quads(n,m,loop=False,reverse=False):
    groups=[]
    for a in range(m-1):
        i=a*n
        for k in range(n if loop else n-1):
            j=(k+1)%n
            groups.append((i+k,i+j,i+j+n,i+k+n) if not reverse else (i+k,i+k+n,i+j+n,i+j))
    return groups

def box(center, dims, mat, bevel=0, rot=ZERO, label=None):
    v=[(x*dims[0]/2,y*dims[1]/2,z*dims[2]/2) for z in [-1,1] for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    return mesh(v,[(3,2,1,0),(4,5,6,7),*quads(4,2,True)],mat,False,bevel,center,rot,label)

def linebox(a,b,width,mat,h=None,bevel=0):
    a,b=Vector(a),Vector(b)
    v=b-a
    return box((a+b)/2, (width,h or width,v.length),mat,bevel,v.to_track_quat('Z','Y'))

def lathe(profile,mat,n=96,span=(0,tau),center=ZERO,rot=ZERO,caps=False,rev=False,bevel=0,smooth=True,label=None):
    loop=abs(span[1]-span[0]-tau)<.00001
    a=np.linspace(*span,n,endpoint=not loop)
    verts=[(r*c,r*s,z) for r,z in profile for c,s in zip(np.cos(a),np.sin(a))]
    faces=quads(n,len(profile),loop,rev)
    if caps: faces.extend([tuple(range(n-1,-1,-1)),tuple(range(len(verts)-n,len(verts)))])
    ob=mesh(verts,faces,mat,smooth,bevel,center,rot,label)
    if caps and smooth:
        for p in ob.data.polygons[-2:]:p.use_smooth=False
        for edge in ob.data.edges:
            i,j=edge.vertices
            if max(i,j)<n or min(i,j)>=len(verts)-n:edge.use_edge_sharp=True
    return ob

def tube(a,b,r,mat,n=16,rr=None,bevel=0):
    a,b=Vector(a),Vector(b)
    v=b-a
    return lathe([(r,0),(rr if rr is not None else r,v.length)],mat,n,center=a,rot=v.to_track_quat('Z','Y'),bevel=bevel,caps=True)

def cyl(center,r,h,mat,n=32,rot=ZERO,bevel=0):
    return lathe([(r,-h/2),(r,h/2)],mat,n,center=center,rot=rot,caps=True,bevel=bevel)

def ring(center,r,w,mat,rot=ZERO,n=64):
    return lathe([(r+w*cos(t),w*sin(t)) for t in np.linspace(0,tau,13)],mat,n,center=center,rot=rot)

def ball(center,r,mat,n=24,ratios=(1,1,1),rot=ZERO):
    ob=lathe([(max(r*cos(t),.00001),r*sin(t)) for t in np.linspace(-pi/2,pi/2,n//2+1)],mat,n,center=center,rot=rot)
    ob.scale=tuple(v*k for v,k in zip(ob.scale,ratios))
    return ob

def cable(points,r,mat,bezier=True,seg=8):
    data=bpy.data.curves.new('Cable','CURVE')
    data.dimensions='3D'
    data.bevel_depth=r
    data.bevel_resolution=2
    data.resolution_u=seg
    data.use_fill_caps=True
    spline=data.splines.new('BEZIER' if bezier else 'POLY')
    if bezier:
        spline.bezier_points.add(len(points)-1)
        for handle,coord in zip(spline.bezier_points,points):
            handle.co=coord
            handle.handle_left_type=handle.handle_right_type='AUTO'
    else:
        spline.points.add(len(points)-1)
        for handle,coord in zip(spline.points,points): handle.co=(*coord,1)
    return put(data,mat=mat)

@lru_cache
def fontfile(font):
    path=Path(os.getenv('STUDIO_FONTS','/usr/share/fonts/truetype/liberation'))/(font+'.ttf')
    return bpy.data.fonts.load(str(path)) if path.exists() else bpy.data.fonts['Bfont']

def sign(value,center,h,mat,rot=(pi/2,0,0),width=1,spacing=1.02,font='LiberationSans-Bold',zalign='CENTER'):
    f=bpy.data.curves.new('Sign','FONT')
    f.body=str(value)
    f.font=fontfile(font)
    f.align_x='CENTER'
    f.align_y=zalign
    f.size=h*1.43
    f.space_character=spacing
    f.resolution_u=7
    ob=put(f,center,rot,mat)
    ob.scale.x*=width
    return ob

def rgb(color):
    """Allow linear tuples or art-directed sRGB hex values."""
    if not isinstance(color,str): return (*color[:3],1)
    return (*(pow((int(color[k:k+2],16)/255+.055)/1.055,2.4) for k in (0,2,4)),1)

def node(mat,name):
    return mat.node_tree.nodes.new('ShaderNode'+name)
def wire(mat,src,dst):mat.node_tree.links.new(src,dst)
def bsdf(m):return m.node_tree.nodes.get('Principled BSDF')

def paint(name,color,metal=0,rough=.45,glow=0,coat=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    b=bsdf(m)
    m.diffuse_color=rgb(color)
    b.inputs['Base Color'].default_value=rgb(color)
    b.inputs['Metallic'].default_value=metal
    b.inputs['Roughness'].default_value=rough
    if glow:
        b.inputs['Emission Color'].default_value=rgb(color)
        b.inputs['Emission Strength'].default_value=glow
        m.cycles.emission_sampling='NONE'
    if coat:b.inputs['Coat Weight'].default_value=coat
    return m

def tex_co(m,world=True):
    return node(m,'NewGeometry').outputs['Position'] if world else node(m,'TexCoord').outputs['Object']

def ramp(m,value,lo,hi,start=0,end=1):
    r=node(m,'ValToRGB')
    for i,(c,pos) in enumerate([(lo,start),(hi,end)]):
        r.color_ramp.elements[i].position=pos
        r.color_ramp.elements[i].color=(c,c,c,1) if isinstance(c,(int,float)) else rgb(c)
    wire(m,value,r.inputs[0])
    return r.outputs[0]

def noise(m,coords,scale=1,detail=3,grain=.58,distort=0):
    f=node(m,'TexNoise')
    f.inputs['Scale'].default_value=scale
    f.inputs['Detail'].default_value=detail
    f.inputs['Roughness'].default_value=grain
    f.inputs['Distortion'].default_value=distort
    wire(m,coords,f.inputs[0])
    return f.outputs[0]

def mathop(m,name,x,y):
    n=node(m,'Math')
    n.operation=name
    for k,v in enumerate([x,y]):
        if isinstance(v,(float,int)):n.inputs[k].default_value=v
        else: wire(m,v,n.inputs[k])
    return n.outputs[0]

def product(m,col,shade,factor=1,mode='MULTIPLY'):
    n=node(m,'MixRGB')
    n.blend_type=mode
    for k,v in enumerate([factor,col,shade]):
        if k==0 and isinstance(v,(int,float)):n.inputs[k].default_value=v
        elif isinstance(v,(str,tuple,list)):n.inputs[k].default_value=rgb(v)
        else:wire(m,v,n.inputs[k])
    return n.outputs[0]

def bump(m,h,amp,strength=.5):
    n=node(m,'Bump')
    n.inputs['Strength'].default_value=strength
    n.inputs['Distance'].default_value=amp
    wire(m,h,n.inputs['Height'])
    wire(m,n.outputs[0],bsdf(m).inputs['Normal'])

@lru_cache
def img(path,linear):
    image=bpy.data.images.load(str(path))
    if linear:image.colorspace_settings.name='Non-Color'
    return image

def texture(m,coords,tex,maptype='Diffuse',scale=1,proj='BOX',blend=.2):
    path=CACHE/tex/(maptype+'.jpg')
    n=node(m,'TexImage')
    n.image=img(path,maptype!='Diffuse')
    n.projection=proj
    n.projection_blend=blend
    if scale!=1:
        v=node(m,'VectorMath')
        v.operation='SCALE'
        wire(m,coords,v.inputs[0])
        v.inputs['Scale'].default_value=1/scale
        coords=v.outputs[0]
    wire(m,coords,n.inputs[0])
    return n.outputs[0]

def aged(name,shade,metal=.25,rough=.5,w=.36,texture_id='scuffed_cement',scale=2.45):
    m=paint(name,shade,metal,rough)
    coord=tex_co(m)
    grit=texture(m,coord,texture_id,scale=scale)
    dirt=ramp(m,grit,(.2,.17,.13),(1.25,1.25,1.25),.018,.44)
    wire(m,product(m,shade,dirt,w),bsdf(m).inputs['Base Color'])
    wire(m,ramp(m,grit,min(1,rough+.22*w),rough-.14*w,.01,.47),bsdf(m).inputs['Roughness'])
    return m

def rugged(name,tex,scale=3,shade=(1,1,1),rough=.62,grain=.015,world=True):
    m=paint(name,shade,0,rough)
    coords=tex_co(m,world)
    c=texture(m,coords,tex,scale=scale)
    f=noise(m,coords,.45,4)
    c=product(m,product(m,c,shade),ramp(m,f,.34,1.15,.04,.71))
    wire(m,c,bsdf(m).inputs['Base Color'])
    if grain:bump(m,texture(m,coords,tex,'Displacement',scale),grain)
    return m

def lamp(pos,watts,color,size,target=None,sy=0,spread=pi,beam=0,shadow=True,specular=1,shape='RECTANGLE'):
    light=bpy.data.lights.new('Practical','SPOT' if beam else 'AREA' if target is not None else 'POINT')
    light.energy=watts
    light.color=rgb(color)[:3]
    light.use_shadow=shadow
    if target is None or beam:light.shadow_soft_size=size
    else:
        light.shape=shape
        light.size=size
        light.size_y=sy or size
        light.spread=spread
    if beam:
        light.spot_size=beam
        light.spot_blend=.58
    rot=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y') if target is not None else ZERO
    ob=put(light,pos,rot)
    if not specular:ob.visible_glossy=False
    return ob

prop_cache={}
def prop(name,pos,angle=0,scale=1,rotate=(0,0),height=None):
    """Instances retain the original photo-scanned material and share mesh data."""
    if name not in prop_cache:
        bpy.ops.import_scene.gltf(filepath=str(CACHE/name/(name+'.gltf')),import_pack_images=False)
        obs=[ob for ob in bpy.context.selected_objects if ob.type=='MESH']
        pieces=[(ob.data,ob.matrix_world.copy()) for ob in obs]
        bounds=np.array([mat @ Vector(p) for ob,(_,mat) in zip(obs,pieces) for p in ob.bound_box])
        for ob in bpy.context.selected_objects[:]:bpy.data.objects.remove(ob,do_unlink=True)
        mid=(bounds.max(0)+bounds.min(0))*.5
        mid[2]=bounds[:,2].min()
        prop_cache[name]=(mid,np.ptp(bounds,axis=0),pieces)
    if pos is None: return
    mid,dims,pieces=prop_cache[name]
    if height:scale=height/max(dims[2],.0001)
    with group(pos, (*rotate,angle),scale=scale):
        for geo,mat in pieces:
            ob=put(geo,label=name)
            ob.matrix_world=frame @ Matrix.Translation(-Vector(mid)) @ mat
    return dims*scale

# Common materials
ivory=aged('Ivory enamel','d5d4c4',.15,.38)
bone=paint('Off-white','efeee2',.12,.42)
stencil=aged('Worn lettering','c6c5b1',.04,.72,.73)
black=paint('Rubber','14171a',.04,.52)
carbon=aged('Gunmetal','1f2729',.58,.42)
steel=aged('Steel','788083',.76,.34)
chrome=paint('Polished edges','bcc4c1',.95,.19)
iron=aged('Steelwork','374548',.58,.48)
ochre=aged('Safety yellow','f3ab26',.28,.39,.63)
yellow=aged('Fresh paint','fdbc23',.16,.34,.38)
red=aged('Fire red','b42616',.28,.37,.45)
orange=aged('Signal orange','ed5017',.1,.48,.44)
wiremat=paint('Cable jacket','18171b',.07,.38)
cadmium=paint('Cadmium cord','b54813',.1,.43)
fluor=paint('Fluorescent','deefff',0,.3,40)
tungsten=paint('Halogen','ffb469',0,.3,50)
pilot=paint('Indicator','ff3210',0,.35,12)
amber=paint('Beacon','ff730d',0,.35,17)
turq=paint('Monitor','70edcc',0,.3,5)
