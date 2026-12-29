"""Common outdoor lighting setups, matching the corresponding studio stages."""
import numpy as np
from pathlib import Path
from ctypes import c_void_p,c_float
SETTINGS={
    # map name, sky orientation, strength, solar elevation, solar bearing,
    # power, tint, observer, dry lake
    'bay':('wasteland_clouds_puresky',141,.45,15,138,5.6,'ffb76e',(-24,0,1.95),False),
    'evening':('qwantani_dusk_2_puresky',159,.023,29,138,.36,'b7d1ff',(-24,0,1.95),False),
    'coach':('wasteland_clouds_puresky',111,.67,12,119,5.21,'ffba73',(0,1.1,2.18),False),
    'angel':('qwantani_sunrise_puresky',-9.327,.477,5.726,-9.327,3.962,'ffbf89',(-11,-5,1.54),True),
    'groom':('sunflowers_puresky',218,.778,32,218,4.438,'ffedd9',(-12,-12.,1.74),True),
    'oxcart':('wasteland_clouds_puresky',168,.34,12.5,168,4.7,'ffdaae',(-19,-12,1.73),True),
}
def sky_source(name,folder,lib):
    if name in ('work','bays'):return np.zeros((256,512,3),np.float32)
    # The entry looks back over the same stretch of dry lake.
    sky='bay' if name=='entry' else name
    _,_,_,elev,bearing,power,color,_,_=SETTINGS[sky]
    a,t=np.deg2rad([bearing,elev])
    v=np.float32([np.cos(a)*np.cos(t),np.sin(a)*np.cos(t),np.sin(t)])
    srgb=np.float32([int(color[i:i+2],16)/255 for i in (0,2,4)])
    tint=np.float32(np.where(srgb>.04045,((srgb+.055)/1.055)**2.4,srgb/12.92)*(power/np.pi))
    lib.daylight.restype=None
    lib.daylight.argtypes=[c_void_p,c_void_p,c_float,c_float]
    cutoff=-24 if name in ('bay','evening') else -10000
    receiver=.995 if name=='coach' else .014
    lib.daylight(c_void_p(v.ctypes.data),c_void_p(tint.ctypes.data),cutoff,receiver)
    return np.load(folder/('sky.npy' if sky=='bay' else sky+'-sky.npy'))
