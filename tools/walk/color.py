"""Tabulate the AgX color processor used by optics.py on a log RGB grid."""
from pathlib import Path
import sys
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'studio'))
from optics import converter
from surface import WEB
edge=32
b,g,r=np.meshgrid(*([np.linspace(-10,6,edge)]*3),indexing='ij')
rgb=np.float32((np.exp2(np.stack([r,g,b],axis=3))-2**-10).reshape(edge*edge,edge,3))
converter('Medium High Contrast').applyRGB(rgb)
pixels=np.uint8(np.clip(rgb*255+.5,0,255))
WEB.mkdir(exist_ok=True,parents=True)
pixels.tofile(WEB/'film.bin')
print('LUT white',pixels[-1,-1])
