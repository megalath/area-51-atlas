from stage import *

def sky(name='qwantani_late_afternoon_puresky',angle=151,strength=1):
    world=scene.world=bpy.data.worlds.new('Great Basin')
    world.use_nodes=True
    graph=world.node_tree
    env=graph.nodes.new('ShaderNodeTexEnvironment')
    env.image=bpy.data.images.load(str(CACHE/name/'sky.hdr'))
    tex=graph.nodes.new('ShaderNodeTexCoord')
    m=graph.nodes.new('ShaderNodeMapping')
    m.inputs['Rotation'].default_value[2]=radians(-36-angle)
    graph.links.new(tex.outputs['Generated'],m.inputs[0])
    graph.links.new(m.outputs[0],env.inputs[0])
    b=graph.nodes.get('Background')
    graph.links.new(env.outputs[0],b.inputs[0])
    b.inputs['Strength'].default_value=strength
    world.cycles.sampling_method='MANUAL'
    world.cycles.sample_map_resolution=2048

def terrain(groom=False,blue=False):
    # Reduce 1-arc-second USGS 3DEP data into a distant, non-navigational backdrop.
    from PIL import Image
    from scipy.ndimage import map_coordinates
    import urllib.request
    root=OUT/'terrain'
    root.mkdir(exist_ok=True)
    cache=root/('groom.npz' if groom else 'papoose.npz')
    if not cache.exists():
        def tile(n):
            path=root/(n+'.tif')
            if not path.exists():
                urllib.request.urlretrieve(f'https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1/TIFF/current/{n}/USGS_1_{n}.tif',path)
            with Image.open(path) as f:return np.asarray(f)[6:-6,6:-6]
        data=np.block([[tile('n38w117'),tile('n38w116')],[tile('n37w117'),tile('n37w116')]])
        # The near field is a theatrical set. Sample the basin, not a purported installation.
        lon,lat,alt=(-115.806,37.26,1346) if groom else (-115.826,37.099,1384)
        v=np.linspace(0,1,251)[1:]
        r=24000*(.04*v+.96*v**2)
        a=np.linspace(0,tau,1280,endpoint=False)
        u,w=np.outer(r,np.cos(a)),np.outer(r,np.sin(a))
        h=map_coordinates(data,((38-lat-w/111000)*3600,(lon+117+u/88700)*3600),order=1)
        # Uniformly scale far hills to bound float precision, fading into our foreground.
        z=(h-alt)*.149
        x=u*.098
        y=w*.098
        z=z*np.clip((r[:,None]-570)/590,0,1)-.29
        np.savez(cache,x=x,y=y,z=z)
    arrays=np.load(cache)
    pts=np.stack([arrays[k] for k in 'xyz'],axis=-1)
    m=paint('Alluvial slopes','8b715e',0,.95)
    p=tex_co(m)
    base=texture(m,p,'aerial_ground_rock',scale=36)
    c=product(m,base,(1.46,1.04,.85))
    f=noise(m,p,.029,5)
    c=product(m,c,ramp(m,f,.36,1.31,.09,.78))
    camera=node(m,'CameraData')
    haze=ramp(m,camera.outputs['View Distance'],.01,.88,72,1770)
    wire(m,c,bsdf(m).inputs['Base Color'])
    wire(m,haze,bsdf(m).inputs['Emission Strength'])
    bsdf(m).inputs['Emission Color'].default_value=rgb((.081,.116,.169) if blue else (.57,.60,.7))
    bump(m,texture(m,p,'quarry_wall_02','Displacement',scale=22),.71,.72)
    mesh(pts.reshape(-1,3),quads(pts.shape[1],len(pts),True,True),m,True)
    lake=rugged('Playa','dry_ground_rocks',6.4,(2.16,1.89,1.42),.87,.052)
    box((0,0,-.46),(1000,1000,.41),lake)

def warm_sun(alt=16,angle=143,power=4.5,temperature='ffb76e'):
    s=bpy.data.lights.new('Low sun','SUN')
    s.energy=power
    s.color=rgb(temperature)[:3]
    s.angle=.022
    t,a=radians(alt),radians(angle)
    v=Vector((cos(a)*cos(t),sin(a)*cos(t),sin(t)))
    return put(s,v*250,(-v).to_track_quat('-Z','Y'))
