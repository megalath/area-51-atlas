"""Sky and the same distant relief as the static tour, free of props."""
import sys,os
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'studio'))
from stage import *
from optics import read,cv2
import environment
from PIL import Image
from lightsets import SETTINGS
key=sys.argv[1] if len(sys.argv)>1 else 'bay'
file='basin' if key=='bay' else key+'-sky'

path=OUT/'live'
path.mkdir(exist_ok=True,parents=True)
raw=path/('landscape.exr' if key=='bay' else file+'.exr')
if os.getenv('DEVELOP')!='1':
    name,angle,strength,alt,bearing,power,tint,pos,groom=SETTINGS[key]
    if key=='coach':
        # Shoot the real ruts and brush from the driver's eye. In Walk, rays
        # from the moving camera are reprojected onto this ground plane.
        import coach
        for k in ['shrub_01','shrub_04','namaqualand_boulder_04']:prop(k,None)
        coach.background()
        pos=(-.619,3.612,2.116)
    else:
        environment.sky(name,angle,strength)
        environment.terrain(groom,blue=key=='evening')
        environment.warm_sun(alt,bearing,power,tint)
    scene.render.engine='CYCLES'
    scene.render.threads_mode='FIXED'
    scene.render.threads=int(os.getenv('THREADS','4'))
    scene.render.resolution_percentage=100
    scene.render.resolution_x=4096
    scene.render.resolution_y=2048
    scene.render.image_settings.media_type='MULTI_LAYER_IMAGE'
    scene.render.image_settings.file_format='OPEN_EXR_MULTILAYER'
    scene.render.image_settings.color_depth='16'
    scene.render.image_settings.exr_codec='ZIP'
    scene.view_layers[0].use_pass_z=True
    scene.render.filepath=str(raw)
    scene.cycles.samples=5 if key=='coach' else 4 if key in ('bay','evening') else 3
    scene.cycles.transparent_max_bounces=5
    scene.cycles.max_bounces=1
    scene.cycles.use_denoising=True
    scene.cycles.denoiser='OPENIMAGEDENOISE'
    cam=bpy.data.cameras.new('Horizon')
    cam.type='PANO'
    cam.panorama_type='EQUIRECTANGULAR'
    scene.camera=put(cam,pos,(pi/2,0,0))
    bpy.ops.render.render(write_still=True)
img,z=read(raw)
# Blender +Y at the centre, +X at .75. Texture storage uses top left as origin.
img=np.clip(img,0.,511.)
np.save(path/('sky.npy' if key=='bay' else file+'.npy'),cv2.resize(img,(512,256),interpolation=cv2.INTER_AREA))
# Low latitudes are only used close to the horizon.
img=img[:1712 if key=='coach' else 1250]
pixels=np.uint8((np.maximum(-7,np.log2(img+.0078125))+7)*255/16+.5)
target=HOME/'public'/'walk'
target.mkdir(exist_ok=True)
Image.fromarray(pixels).save(target/(file+'.webp'),quality=94,method=5)
print('Sky',np.percentile(img,[0,10,50,90,99,100]))
