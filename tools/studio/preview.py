"""Render a still or a calibrated 90 degree face in Cycles."""
from stage import *
import argparse

parser=argparse.ArgumentParser()
parser.add_argument('scene',nargs='?',default='hall')
parser.add_argument('--size',type=int,default=1000)
parser.add_argument('--samples',type=int,default=5)
parser.add_argument('--camera',type=str,default=None)
parser.add_argument('--target',type=str,default=None)
parser.add_argument('--fov',type=float,default=91)
parser.add_argument('--exp',type=float,default=0)
parser.add_argument('--name',type=str,default='test')
parser.add_argument('--probes',action='store_true')
parser.add_argument('--save',action='store_true')
parser.add_argument('--props',action=argparse.BooleanOptionalAction,default=True)
parser.add_argument('--aspect',type=float,default=1.67)
parser.add_argument('--threads',type=int,default=4)
parser.add_argument('--hdr',action='store_true')
parser.add_argument('--bundle',type=str,default=None)
args=parser.parse_args()

def triplet(value,default):
    return tuple(map(float,value.split(','))) if value else default

def settings():
    s=bpy.context.scene
    s.render.engine='CYCLES'
    s.render.threads_mode='FIXED'
    s.render.threads=args.threads
    s.render.film_transparent=False
    s.render.image_settings.file_format='PNG'
    s.render.resolution_x=args.size
    s.render.resolution_y=int(args.size/args.aspect)
    s.render.resolution_percentage=100
    s.render.image_settings.color_depth='8'
    s.render.use_persistent_data=True
    s.render.filepath=str(OUT/(args.name+'.png'))
    if args.hdr:
        s.view_layers[0].use_pass_z=True
        s.render.image_settings.media_type='MULTI_LAYER_IMAGE'
        s.render.image_settings.file_format='OPEN_EXR_MULTILAYER'
        s.render.image_settings.color_depth='16'
        s.render.image_settings.exr_codec='ZIP'
        s.render.filepath=str(OUT/(args.name+'.exr'))
    s.cycles.device='CPU'
    s.cycles.samples=args.samples
    s.cycles.use_denoising=True
    s.cycles.denoiser='OPENIMAGEDENOISE'
    s.cycles.use_adaptive_sampling=True
    s.cycles.adaptive_threshold=.073
    s.cycles.adaptive_min_samples=4
    s.cycles.max_bounces=4
    s.cycles.diffuse_bounces=2
    s.cycles.glossy_bounces=3
    s.cycles.transmission_bounces=3
    s.cycles.transparent_max_bounces=5
    s.cycles.volume_bounces=0
    s.cycles.blur_glossy=1.25
    s.cycles.sample_clamp_indirect=4.0
    s.cycles.use_light_tree=True
    s.cycles.caustics_reflective=False
    s.cycles.caustics_refractive=False
    s.view_settings.view_transform='AgX'
    s.view_settings.look='AgX - Medium High Contrast'
    s.view_settings.exposure=args.exp

def camera(pos,target,fov,up=None):
    cam=bpy.data.cameras.new('Visitor')
    cam.sensor_fit='HORIZONTAL'
    cam.angle=radians(fov)
    cam.clip_start=.025
    cam.clip_end=8000
    direction=Vector(target)-Vector(pos)
    if up:
        f=direction.normalized()
        u=Vector(up).normalized()
        rot=Matrix((f.cross(u),u,-f)).transposed().to_quaternion()
    else: rot=direction.to_track_quat('-Z','Y')
    scene.camera=put(cam,pos,rot,label='Visitor')
    return scene.camera

def setup():
    import environment, sport
    settings()
    pos=(0,-14.3,2.2)
    aim=(0,0,1.7)
    if args.scene=='studio':
        environment.sky()
        sport.exterior()
        sport.tunnel()
        box((0,0,-.1),(65,70,.2),iron)
    elif args.scene in ('groom','angel','oxcart'):
        import airfield
        airfield.construct(args.scene)
    elif args.scene=='entry':
        import entry
        entry.construct()
    elif args.scene=='bays':
        import bays
        bays.construct(args.props)
    elif args.scene=='night':
        import night
        night.construct(args.props,args.probes)
    elif args.scene=='coach':
        import coach
        coach.construct()
    elif args.scene in ('lab','cabinet'):
        import lab
        lab.construct(cabinet=args.scene=='cabinet')
    elif args.scene in ('hall','s4','flight','cabin','arch','clear','blue','lower','tripods'):
        import hall
        if args.scene in ('s4','flight'):
            import apron
            apron.prepare()
        hall.construct(args.props,empty=args.scene=='flight' or args.probes,twilight=args.scene=='flight' and not args.probes)
        if args.scene in ('s4','flight'):
            import apron
            apron.construct(twilight=args.scene=='flight' and not args.probes)
            if args.scene=="s4" and not args.probes:
                import cabin
                cabin.construct()
        elif args.scene!='hall':
            import cabin
            cabin.construct(clear=args.scene in ('arch','clear','blue'),blue=args.scene=='blue',opened=args.scene=='lower',
                            fill_light=args.scene!='tripods',marks=args.scene!='clear')
    else:
        raise ValueError(args.scene)
    camera(triplet(args.camera,pos),triplet(args.target,aim),args.fov)
    if args.save:bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(args.name+'.blend')),relative_remap=True)
    print('Scene ready:',len(scene.objects),'objects', flush=True)
    if args.probes:
        import probes
        probes.take(args)
    if args.bundle:
        import capture
        capture.render(args)
    elif not args.probes:bpy.ops.render.render(write_still=True)

if __name__=='__main__':setup()
