"""Original Sport Model reconstruction. Profile, interior and details in metres."""
from stage import *
from scipy.interpolate import PchipInterpolator

RADIUS=52*.3048/2
HEIGHT=16*.3048
# Interpret the nominal 16 ft as the crown. Vendittelli puts the top
# of the projecting waveguide at 16 ft 6 in (DEBRIEFED 09, 30:11).
TIP=16.5*.3048
ENTRY=radians(-36)
DECK=1.82
PORT=.69
# The curves are our interpolation of the silhouette, not surveyed sections.
# Radii increase toward the rim in each profile.
TOP=[(.006,HEIGHT),(.8,4.873),(1.45,4.865),(1.76,4.844),(1.94,4.803),
     (2.105,4.709),(2.30,4.53),(2.67,4.14),(2.871,4.005),(3.014,3.932),
     (3.09,3.921),(3.222,3.902),(3.271,3.875),(3.315,3.789),
     (3.372,3.721),(3.501,3.691),(3.76,3.644),(3.936,3.588),
     (4.03,3.515),(4.084,3.417),(4.208,3.351),(5.0,3.01),(6.05,2.695),(7.07,2.322),(7.62,2.101),
     (7.851,1.991),(7.91,1.934),(RADIUS,1.872)]
BELLY=[(.006,.008),(1.78,.008),(1.94,.02),(2.11,.085),(2.31,.20),
       (2.49,.232),(2.98,.25),(3.21,.295),(3.27,.353),(3.382,.394),(3.651,.446),(3.797,.482),(3.887,.599),(4.22,.72),
       (4.80,.901),(6.55,1.391),(7.71,1.716),(7.86,1.769),(7.91,1.81),(RADIUS,1.872)]
surface=PchipInterpolator(*zip(*TOP))
bottom=PchipInterpolator(*zip(*BELLY))

def alloy(name,col,metal,rough,casting=False):
    m=paint(name,col,metal,rough)
    b=bsdf(m)
    coords=tex_co(m)
    grain=noise(m,coords,2.5,7,.59)
    micro=texture(m,coords,'scuffed_cement',scale=2.4)
    room=ramp(m,grain,rough-.024,rough+.024,.22,.8)
    finish=mathop(m,'ADD',room,mathop(m,'MULTIPLY',micro,.095))
    wire(m,finish,b.inputs['Roughness'])
    wire(m,product(m,col,ramp(m,micro,.68 if casting else .79,1.04 if casting else 1.03,.02,.68),.51 if casting else .255),b.inputs['Base Color'])
    bump(m,micro,.00026 if casting else .00014,.29 if casting else .22)
    return m

hull=alloy('Unpolished silver','a8aaa9',.881,.261)
inside=alloy('Cast pewter','838988',.63,.37,True)
port=paint('Black panels','030405',0,.54)
bsdf(port).inputs['Specular IOR Level'].default_value=.036
darkline=paint('Dark ring','12181b',.21,.40)
bsdf(darkline).inputs['Specular IOR Level'].default_value=.21
honey=paint('Honeycomb','8d9396',.88,.28)
shaft=paint('Waveguide','b0b7b9',.88,.22)
window=paint('Arch · inactive','637076',.67,.43)

def warp(rad,theta,up,offset=0):
    return (rad*cos(theta),rad*sin(theta),float((surface if up else bottom)(rad))+offset)

def opening(r,up):
    a=4.64 if up else 7.08
    if r<=a:return 0
    blend=.49 if up else .29
    return (PORT-.24*(1-min((r-a)/blend,1))**3)/r

def shell(up,closed=False,detail=1):
    n=int(360*detail)
    radii=[]
    profile=TOP if up else BELLY
    for (r,_),(r2,_) in zip(profile,profile[1:]):
        # Preserve the tight transition along the dark panels even at mobile LOD.
        steps=6 if detail>=1 else (9 if up and 2<=r<=3.31 else 4)
        radii.extend(np.linspace(r,r2,steps,endpoint=False))
    radii=sorted(set([*radii, RADIUS, *([4.64,4.642,4.65,4.7,4.74,4.76,4.80,5.1] if up else [7.08,7.082,7.09,7.16,7.21,7.37])]))
    verts=[]
    for r in radii:
        theta=0 if closed else opening(r,up)
        angles=np.linspace(ENTRY+theta,ENTRY+tau-theta,n,endpoint=not closed)
        if not closed:
            angles[1]=angles[0]+.002
            angles[-2]=angles[-1]-.002
        z=float((surface if up else bottom)(r))
        verts.extend(zip(r*np.cos(angles),r*np.sin(angles),np.full(n,z)))
    ob=mesh(verts,quads(n,len(radii),closed,up),hull,True)
    if not closed and detail>=1:
        wall=ob.modifiers.new('Skin thickness','SOLIDIFY')
        wall.thickness=.028
        wall.use_even_offset=True
        wall.use_quality_normals=True
        b=ob.modifiers.new('Soft lip','BEVEL')
        b.width=.012
        b.segments=3
        b.angle_limit=.72
    if up:
        # Wrap each panel directly over the non-spherical crown.
        for i in range(6):
            a=i*tau/6+ENTRY+.029
            v=[]
            for rad in np.linspace(2.133,2.68,24):
                w=.429-.061*abs((rad-2.406)/.274)**8
                for t in np.linspace(-w,w,17):v.append(warp(rad,a+t/rad,True,.004 if detail>=1 else .008))
            mesh(v,quads(17,24,False,True),port,True)
        v=[warp(rad,theta,True,.004 if detail>=1 else .008) for rad in np.linspace(2.796,3.057,16) for theta in np.linspace(0,tau,360,endpoint=False)]
        mesh(v,quads(360,16,True,True),darkline,True)
        lathe([(.083,4.86),(.07,4.89),(.032,4.93),(.019,TIP-.021),(.008,TIP)],hull,48,caps=True)
    else:
        ring((0,0,.049),2.033,.018,darkline,n=192)
        ring((0,0,.261),3.108,.012,hull,n=192)

# Shared by the rendered sticker, the Walk geometry and the side-view study.
# Vendittelli, DEBRIEFED 09 at 1:19:34. Seven by roughly 3½–4 in.
# Fit the midpoint of the height range along the sloped surface. Its
# setback and position just left of the entry remain artist choices.
FLAG_ANGLE=ENTRY-.137
FLAG_NEAR=7.85
FLAG_WIDTH=7*.0254
FLAG_HEIGHT=3.75*.0254
FLAG_LIFT=.003
def flag_radii():
    d=np.linspace(0,.125,512)
    arc=np.hypot(np.diff(d),np.diff(surface(FLAG_NEAR-d)))
    return np.r_[0,arc.cumsum()],FLAG_NEAR-d
flag_lengths,flag_positions=flag_radii()
def flag_radius(v):
    return float(np.interp(FLAG_HEIGHT*v,flag_lengths,flag_positions))
FLAG_DEPTH=FLAG_NEAR-flag_radius(1)

def sightline():
    """Sample the fitted shell in the vertical plane through the decal.
    Preserve the small radius where the upper and lower skins meet."""
    radii=sorted({*np.linspace(RADIUS-1.11,RADIUS,112),
                  *np.linspace(7.85,RADIUS,36),*np.linspace(flag_radius(1),FLAG_NEAR,36)})
    def point(r):
        return [round(float(v),6) for v in [r,surface(r),bottom(r)]]
    return dict(angle=round(FLAG_ANGLE,9),near=FLAG_NEAR,depth=FLAG_DEPTH,width=FLAG_WIDTH,
                lift=FLAG_LIFT,rim=[point(r) for r in radii])

def flag():
    # Reversed canton as described in the 2026 conversation.
    flagblue=paint('Canton','122c50',.02,.54)
    flagred=paint('Stripe','b61d32',.05,.56)
    def coord(u,v,z):
        r=flag_radius(v)
        return warp(r,FLAG_ANGLE+FLAG_WIDTH*(u-.5)/r,True,FLAG_LIFT+z*.46)
    def patch(x,y,w,h,z,mat):
        mesh([coord(u,v,z) for v in np.linspace(y,y+h,12) for u in np.linspace(x,x+w,23)],quads(23,12),mat,True)
    patch(0,0,1,1,0,bone)
    for i in range(0,13,2):patch(0,i/13,1,1/13,.001,flagred)
    patch(.6,6/13,.4,7/13,.002,flagblue)
    for i in range(9):
        for j in range(6-i%2):
            u=.6+(1+2*j+i%2)*.4/12
            v=6/13+(1+i)*.7/13
            mesh([coord(u+.016*cos(t)*(1 if k%2 else .44),v+.03*sin(t)*(1 if k%2 else .44),.003) for k,t in enumerate(np.arange(10)*pi/5+pi*.3)],[tuple(range(10))],bone)

def exterior(closed=False,detail=1):
    with group(name='Upper hull'):shell(True,closed,detail)
    with group(name='Belly'):shell(False,closed,detail)
    if not closed:
        with group(name='Flag'):flag()

MOUTH=4.023
def passage(x):
    """Common section at the inner portal. Walk from the left foot up and around."""
    h=float(surface(sqrt(x*x+.68**2)))-.012
    width=.703
    if x<MOUTH+.48:width+=.028*(MOUTH+.48-x)
    for j in range(14):
        t=j/13
        yield (-width-.077*sin(pi*t)+.093*t**8,min(0,h-DECK)*.02+(h-DECK)*t-.011)
    for j in range(1,20):
        t=j/10-1
        yield (t*(width-.093),h-DECK-.011+.019*(1-t*t))
    for j in range(13,-1,-1):
        t=j/13
        yield (width+.077*sin(pi*t)-.093*t**8,min(0,h-DECK)*.02+(h-DECK)*t-.011)

def tunnel(cords=True):
    with group(rot=(0,0,ENTRY),name='Sill'):
        box((5.57,0,DECK-.078),(4.34,1.40,.145),inside,.036)
        # The outer opening blends into a progressively taller passage.
        pts=[]
        for x in np.linspace(MOUTH,7.761,81):
            pts.extend((x,y,DECK+h) for y,h in passage(x))
        loops=len(pts)//81
        faces=[]
        for i in range(80):
            for j in range(loops-1):
                if 13<=j<loops-14 and i>=14:continue
                u=i*loops+j
                faces.append((u,u+1,u+1+loops,u+loops))
        mesh(pts,faces,inside,True)
        # Return the rolled edge of the passage to the upper skin. Without
        # these two narrow strips, grazing rays can pass between the lining
        # and shell and hit the back of the cabin several metres away.
        turn=[(0,0),(-.005,.006),(-.004,.013),(.001,.017),(.01,.019),
              (.025,.0198),(.059,.0205),(.081,.021),(.104,.013)]
        for sign in [-1,1]:
            band=[]
            for x in np.linspace(MOUTH,7.761,81)[12:]:
                y,z=list(passage(x))[13]
                for dy,dz in turn:
                    band.append((x,sign*(abs(y)+dy),DECK+z+dz))
            mesh(band,quads(len(turn),len(band)//len(turn),False,sign>0),inside,True)
        # Edge of floor cut into the lower lip.
        v=[]
        for x in np.linspace(6.4,7.72,24):
            for y in np.linspace(-.694,.694,18):
                v.append((x,y,max(.46,float(bottom(sqrt(x*x+y*y))+.03))))
        mesh(v,quads(18,24),inside,True)
        if cords:
            for i in [-1,1]:
                cable([(8.0,i*.39,1.83),(7.63,i*.42,1.84),(6.0,i*.54,1.829),(5.1,i*.48,1.829),(3.935,i*.502,1.83)],.012,cadmium if i==1 else black)
