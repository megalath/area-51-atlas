"""An independent dusk panorama for the movable viewpoint below the hover.

Render only the distant basin and the apron plane. At runtime the observer
can advance on the concrete, so the foreground cones are separate 3D objects.
The flight path uses metres, west is at the centre of this photograph.
"""
import argparse
from PIL import Image
from stage import *
from optics import read,develop
import apron,environment

position=(-26.99,-.155,1.62)
raw=OUT/'live'/'dusk.exr'

def assemble(opt):
    environment.sky('qwantani_dusk_2_puresky',159,.191)
    environment.terrain(blue=True)
    apron.apron_floor(cones=False)
    # Same apron floodlights used by the three stationary cameras.
    for y in [-30.687,32.894]:
        lamp((-32.734,y,8.842),2055,'def0ff',2.838,(-39.988,y*.227,-.459),.584,1.822)
    for k in [-1,1]:
        lamp((-18.7,11.2*k,5.8),739,'ffc26e',1.304,(-28,8*k,.5),.58,2.12)
        for n in range(4):
            x=-30.1-6.3*n
            lamp((x,k*15.697,.943),15.93,'ff842e',.165,(x,k*14.707,.025),.113)
    raw.parent.mkdir(parents=True,exist_ok=True)
    s=scene.render
    s.engine='CYCLES'
    s.threads_mode='FIXED'
    s.threads=opt.threads
    s.resolution_percentage=100
    s.resolution_x=4096
    s.resolution_y=2048
    s.image_settings.media_type='MULTI_LAYER_IMAGE'
    s.image_settings.file_format='OPEN_EXR_MULTILAYER'
    s.image_settings.color_depth='16'
    s.image_settings.exr_codec='ZIP'
    s.filepath=str(raw)
    scene.view_layers[0].use_pass_z=True
    scene.cycles.samples=10
    scene.cycles.adaptive_min_samples=3
    scene.cycles.use_adaptive_sampling=True
    scene.cycles.adaptive_threshold=.048
    scene.cycles.max_bounces=2
    scene.cycles.use_denoising=True
    scene.cycles.denoiser='OPENIMAGEDENOISE'
    cam=bpy.data.cameras.new('Observer on apron')
    cam.type='PANO'
    cam.panorama_type='EQUIRECTANGULAR'
    scene.camera=put(cam,position,(pi/2,0,pi/2))
    bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--threads',type=int,default=4)
    parser.add_argument('--develop',action='store_true')
    opt=parser.parse_args()
    if not opt.develop:assemble(opt)
    img,z=read(raw)
    rgb=develop(img,z,position,None,-.34,'twilight',glare=0)
    # Pixels beneath 45 degrees below the horizon are outside this lens.
    path=HOME/'public'/'model'/'dusk.webp'
    path.parent.mkdir(parents=True,exist_ok=True)
    Image.fromarray(rgb[:1536]).save(path,quality=93,method=5)
    print('Sunset strip',path.stat().st_size)
