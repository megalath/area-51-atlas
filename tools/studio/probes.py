"""Capture the lighting used by the real-time Sport Model and flight viewer."""
from stage import *
from optics import read, cv2
from PIL import Image

def take(args):
    cam=scene.camera
    cam.data.type='PANO'
    cam.data.panorama_type='EQUIRECTANGULAR'
    cam.rotation_euler=(pi/2,0,0)
    width=1536
    scene.render.resolution_x=width
    scene.render.resolution_y=width//2
    scene.render.image_settings.media_type='MULTI_LAYER_IMAGE'
    scene.render.image_settings.file_format='OPEN_EXR_MULTILAYER'
    scene.render.image_settings.color_depth='16'
    scene.render.image_settings.exr_codec='ZIP'
    scene.view_layers[0].use_pass_z=True
    output=HOME/'public'/'model'
    output.mkdir(parents=True,exist_ok=True)
    jobs=[('evening',(0,0,2.7),1.)] if args.scene=='night' else [('bay',(0,0,2.7),.56),('outdoors',(-41,0,5.7),.432)]
    for name,loc,scale in jobs:
        cam.location=loc
        file=OUT/(name+'.exr')
        scene.render.filepath=str(file)
        scene.cycles.samples=7
        print('Capturing lighting',name,flush=True)
        if os.getenv('DEVELOP')!='1':bpy.ops.render.render(write_still=True)
        # The evening Walk uses the linear EXR directly via reflect.py.
        if name=='evening':continue
        img,z=read(file)
        # Three.js equirectangular environments point along +X at u=.5.
        img=np.roll(img,-width//4,axis=1)
        img=cv2.resize(img,(1024,512),interpolation=cv2.INTER_AREA)
        print(name,np.percentile(img,[.001,10,50,90,99,99.99,100]),flush=True)
        # Transfer scene radiance in logarithmic stops. Reversed by src/studio/engine.ts.
        enc=np.log2(np.clip(img*scale+.002,2**-9,2**7))
        Image.fromarray(np.uint8((enc+9)*255/16+.5)).save(output/(name+'.webp'),quality=96,method=6)
