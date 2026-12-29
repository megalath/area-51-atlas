"""Reduce the Cycles set for continuous walking, preserving scale, labels and materials.
Run inside the offline studio's Python environment. Browser assets are built by bake.py.
"""
from pathlib import Path
import sys, random, math, json, time, argparse
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'studio'))
import stage
from stage import bpy, scene, HOME, CACHE, Vector, Matrix, np
from PIL import Image
from collections import defaultdict
from functools import cache

folder=HOME/'.studio'/'live'
folder.mkdir(parents=True,exist_ok=True)

# Keep all the visible structural forms. Use fewer radial rings on distant pipes,
# cables and very small fixings. These substitutions apply only in this process.
full_lathe=stage.lathe
def lathe(profile,mat,n=96,*args,**kw):
    r=max(v[0] for v in profile)
    n=min(n,7 if r<.041 else 9 if r<.08 else 13 if r<.2 else 19 if r<.31 else 33 if r<.62 else 68 if r<2 else 125)
    return full_lathe(profile,mat,n,*args,**kw)

def ring(center,r,w,mat,rot=stage.ZERO,n=64):
    seg=6 if w>.015 else 4
    angles=np.linspace(0,stage.tau,seg+1)
    n=min(n,9 if r<.12 else 13 if r<.26 else 23 if r<.52 else 32 if r<1 else 90)
    return lathe([(r+w*math.cos(t),w*math.sin(t)) for t in angles],mat,n,center=center,rot=rot)
full_ball=stage.ball
def ball(center,r,mat,n=24,*args,**kw):return full_ball(center,r,mat,min(n,9 if r<.05 else 14),*args,**kw)
stage.lathe=lathe
stage.ring=ring
stage.ball=ball
original_prop=stage.prop
def prop(name,*a,**kw):
    if name.startswith(('shrub_','wild_rooibos','namaqualand_')):return
    return original_prop(name,*a,**kw)
stage.prop=prop

import environment,hall,sport,cabin,apron,lab
environment.terrain=lambda *a,**kw:None
full_skin=sport.exterior
sport.exterior=lambda *a,**kw:full_skin(detail=.255)
full_cabin=cabin.construct
def craft():
    full_cabin(lod=0)
def stage_hall(evening=False):
    hall.construct(twilight=evening,study=evening)
    if not evening:craft()
    # The far plain is represented by a separate environment, beyond the apron.
    random.seed(3761)
    # Preserve the relief and slope of the apron. Only the nearest doorway
    # is open. Simplify the crest more aggressively than the cut by the door.
    with stage.group(name='Escarpment'):
        apron.mountain()
        for ob in scene.objects:
            if ob.type!='MESH' or ob.get('section')!='Escarpment':continue
            if len(ob.data.polygons)>12000:
                mod=ob.modifiers.new('Distant ridgeline','DECIMATE')
                mod.ratio=.045 if len(ob.data.vertices)>80000 else .296
        for i in range(9):
            with stage.group((-16.8,-36*i,0),(0,0,-stage.pi/2)):
                apron.portal(i==0,i+1)
    apron.field(twilight=evening)
    stage.box((-20.93,0,-.15),(8.22,23,.284),apron.pavement)
    # Low broken shoulders, clear of the adjoining bays.
    for side in [-1,1]:
        for k in range(33):
            s=random.uniform(.291,1.284)
            stage.ball((-21.59,side*(12.77+k*.175),random.uniform(-.32,.11)),s,apron.darkrock,7,ratios=(1.24,.78,1.38))
    stage.box((-149,-90,-.589),(266,672,.616),apron.pad)
    # Add the front tread to the opening viewpoint so forward motion from
    # the first frame leads toward the craft.
    for i in range(4):
        y=-14.601+.251*i
        stage.box((0,y,.34-.104*i),(2.403,.253,.813-.208*i),hall.iron,.007)
        stage.box((0,y+.087,.746-.209*i),(2.39,.051,.013),hall.ochre)

    if evening:
        # Match the shutter, downlights and switch settings of the evening
        # panoramas. Interior work lights stay on both day and night.
        import night
        night.shutter()
        night.relight()
        craft()

def simplify(inside):
    # Blender's decimator is shared by repeated instances. UVs remain attached
    # to the imported surface. Avoid evaluating a modifier per barrel or crate.
    originals={}
    for name,(_,_,items) in stage.prop_cache.items():
        for geo,_ in items:
            originals[geo]=name
    first={}
    ratio={
        'barrel_03':.27, 'wooden_military_crate':.026, 'industrial_storage_cart':.063,
        'old_military_crate':.082, 'power_box_01':.038,'metal_toolbox':.084,
        'cardboard_box_01':.026,'vintage_radio_transceiver':.08,'vintage_video_camera':.16,
        'industrial_microscope':.31,'wall_clock':.19,'metal_office_desk':.18,
        'binder_notebook':.13,'security_camera_01':.064,
    }
    for ob in scene.objects:
        if ob.type=='CURVE':
            ob.data.resolution_u=min(ob.data.resolution_u,4)
            ob.data.bevel_resolution=0
        elif ob.type=='FONT':ob.data.resolution_u=3
        elif ob.type=='MESH':
            if ob.data in originals:
                if ob.data in first:continue
                first[ob.data]=ob
                tris=len(ob.data.loops)-2*len(ob.data.polygons)
                if tris>92:
                    reduce=ob.modifiers.new('Shared detail','DECIMATE')
                    name=originals[ob.data]
                    # The same scanned boulders as the static view. Limit
                    # the cost of repeated instances, preserving close parallax.
                    reduce.ratio=min(1,1050/tris if name.startswith('namaqualand_boulder') else max(80/tris,ratio.get(name,.114)))
            else:
                bevel=next((m for m in ob.modifiers if m.type=='BEVEL'),None)
                if not bevel:continue
                if bevel.width<(.0057 if inside else .013) or ob.get('section') in ('Hatch','Seats','Inner arches'):
                    ob.modifiers.remove(bevel)
                    for m in list(ob.modifiers):
                        if m.type=='WEIGHTED_NORMAL':ob.modifiers.remove(m)
                else:
                    bevel.segments=1
    return originals,first

def mat_info(m,prop):
    b=stage.bsdf(m)
    if not b:return {'name':m.name,'color':[.137,.16,.19],'metal':.36,'rough':.53,'power':0}
    info={'name':m.name,'color':list(m.diffuse_color[:3]),
          'metal':b.inputs['Metallic'].default_value,'rough':b.inputs['Roughness'].default_value,
          'power':b.inputs['Emission Strength'].default_value}
    if prop:
        nodes=[n for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image]
        diffuse=next((n for n in nodes if '_diff_' in n.image.filepath),None)
        if diffuse is None:diffuse=next((n for n in nodes if n.image.colorspace_settings.name=='sRGB'),None)
        if diffuse:
            path=Path(bpy.path.abspath(diffuse.image.filepath))
            if path.exists():
                info['src']=str(path.resolve().relative_to(CACHE))
                info['color']=[((p/255+.055)/1.055)**2.4 for p in Image.open(path).convert('RGB').resize((1,1)).getpixel((0,0))]
                info['metal']=.33 if 'crate' not in prop and 'cardboard' not in prop else .031
                info['rough']=.58
    # Tone and grain are matched to the baked sets in the web shader.
    if m.name=='Worn epoxy':info['color']=[.121,.147,.153]
    if m.name=='Workshop slab':info['color']=[.222,.201,.173]
    if m.name=='Formwork':info['color']=[.166,.186,.176]
    if m.name=='Apron':info['color']=[.264,.263,.256]
    if m.name=='Verge gravel':info['color']=[.37,.265,.174]
    if m.name in ('Shuttered concrete','Worn doorstep'):info['color']=[.265,.245,.212]
    if m.name=='Hardpan':info['color']=[.38,.31,.21]
    if m.name in ('Tuff outcrop','Stonework','Shadowed outcrop'):info['color']=[.217,.153,.089]
    return info

def localmesh(obj,dg):
    temp=obj.evaluated_get(dg)
    mesh=temp.to_mesh()
    mesh.calc_loop_triangles()
    v=np.empty((len(mesh.vertices),3),np.float32)
    mesh.vertices.foreach_get('co',v.ravel())
    indices=np.empty(len(mesh.loops),np.int32)
    mesh.loops.foreach_get('vertex_index',indices)
    normals=np.empty((len(indices),3),np.float32)
    mesh.corner_normals.foreach_get('vector',normals.ravel())
    uv=np.zeros((len(indices),2),np.float32)
    if mesh.uv_layers.active:mesh.uv_layers.active.data.foreach_get('uv',uv.ravel())
    layers=np.empty((len(mesh.loop_triangles),3),np.int32)
    mesh.loop_triangles.foreach_get('loops',layers.ravel())
    mids=np.empty(len(layers),np.int32)
    mesh.loop_triangles.foreach_get('material_index',mids)
    result=(v[indices],normals,uv,layers,mids,list(mesh.materials))
    temp.to_mesh_clear()
    return result

def lamp(ob):
    m=ob.matrix_world
    l=ob.data
    p=m.translation
    x=m.col[0].xyz.normalized()
    y=m.col[1].xyz.normalized()
    n=-m.col[2].xyz.normalized()
    spread=stage.pi
    kind=0
    if l.type=='AREA':
        x*=l.size*.5
        y*=(l.size_y if l.shape=='RECTANGLE' else l.size)*.5
        kind=1
        spread=l.spread
    elif l.type=='SPOT':
        x*=l.shadow_soft_size;y*=l.shadow_soft_size
        spread=l.spot_size
        kind=2
    else:
        x*=l.shadow_soft_size;y*=l.shadow_soft_size
    return [*p,*x,*y,*n,*l.color,l.energy,kind,spread,1. if ob.visible_glossy else 0.,0.]

def collect(name):
    start=time.time()
    print('Assembling',name,flush=True)
    studio=name in ('work','coach')
    if name=='work':lab.construct()
    elif name=='bays':
        import bays
        bays.construct()
    elif name in ('bay','evening'):stage_hall(name=='evening')
    elif name=='entry':
        import entry
        entry.prop=original_prop
        entry.construct(live=True)
    elif name=='coach':
        import coach
        coach.real_time=True
        coach.construct()
    else:
        import airfield
        airfield.construct(name)
    print('Simplifying',len(scene.objects),'objects',flush=True)
    originals,first=simplify(studio)
    dg=bpy.context.evaluated_depsgraph_get()
    buckets=defaultdict(list)
    lights=[]
    tables=[]
    sections=[]
    @cache
    def mid(m,prop):
        tables.append(mat_info(m,prop))
        return len(tables)-1
    @cache
    def sid(key):
        sections.append(key)
        return len(sections)-1
    @cache
    def local(data):return localmesh(first[data],dg)
    for ob in scene.objects:
        if ob.hide_render:continue
        if ob.type=='LIGHT' and ob.data.type!='SUN':
            lights.append(lamp(ob))
        if ob.type not in ('MESH','CURVE','FONT'):continue
        prop=originals.get(ob.data)
        pos,norm,tex,tri,material,slots=local(ob.data) if prop else localmesh(ob,dg)
        if not len(tri) or not slots:continue
        m=np.asarray(ob.matrix_world,dtype=np.float32)
        linear=m[:3,:3]
        pos=pos@linear.T+m[:3,3]
        norm=norm@np.linalg.inv(linear)
        norm/=np.maximum(1.e-7,np.linalg.norm(norm,axis=1,keepdims=True))
        if np.linalg.det(linear)<0:tri=tri[:,::-1]
        group=ob.get('section','Set')
        if group=='Set':
            if ob.type=='FONT':group='Print'
            elif prop:group='Tools'
        # Keep the original material on every face, including the switchable arch.
        merged=np.concatenate([pos,norm,tex],axis=1)
        for key in np.unique(material):
            m=slots[key]
            if not m:continue
            index=mid(m,prop)
            section=sid(group)
            p=merged[tri[material==key]]
            buckets[section,index].append(p)
    print('Indexing',len(buckets),'surfaces',flush=True)
    faces,vertices,offset=[],[],0
    for (section,index),parts in buckets.items():
        mesh=np.concatenate(parts,axis=0)
        edges=np.cross(mesh[:,1,:3]-mesh[:,0,:3],mesh[:,2,:3]-mesh[:,0,:3])
        mesh=mesh[np.sum(edges**2,axis=1)>1.e-18]
        if not len(mesh):continue
        data=mesh.reshape(-1,8)
        q=np.rint(data*np.float32([50000]*3+[6800]*3+[12000]*2)).astype('int32')
        _,points,fd=np.unique(np.ascontiguousarray(q).view('V32').ravel(),return_index=True,return_inverse=True)
        faces.append(fd.ravel().astype('int32').reshape(-1,3)+offset)
        offset+=len(points)
        tag=np.repeat(np.float32([[index,section]]),len(points),axis=0)
        vertices.append(np.concatenate([data[points],tag],axis=1))
    vertices=np.concatenate(vertices,axis=0)
    tri=np.concatenate(faces,axis=0)
    print('Triangles',len(tri),'corners',len(vertices),'lights',len(lights),'materials',len(tables))
    np.savez(folder/(name+'.npz'),vertices=vertices,tri=tri,lights=np.float32(lights))
    (folder/(name+'.json')).write_text(json.dumps(dict(materials=tables,sections=sections),indent=1))
    print('Collection finished in',round(time.time()-start,1),'seconds',flush=True)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('scene',choices=['bay','evening','bays','work','coach','groom','angel','oxcart','entry'])
    collect(parser.parse_args().scene)
