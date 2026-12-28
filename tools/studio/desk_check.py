from stage import *
from supplies import MODELS
for n in MODELS:
    d=prop(n,(0,0,0))
    print(n,np.round(d,3),flush=True)
