"""Exterior aircraft studies. SI units. Nose at -X, port is -Y. Angles in radians.
The general arrangement controls the envelope. Frame and systems are scenic.
"""
from stage import *
from scipy.interpolate import PchipInterpolator

LONG=(0,pi/2,0)
HUB=(pi/2,0,0)
linen=aged('Satin white enamel','e5e5df',.116,.326,.202,'scuffed_cement',2.31)
putty=aged('Belly fairing','abaeae',.367,.328,.24)
winggrey=aged('Flight surfaces','bcbeb9',.286,.32,.21)
bare=aged('Sanded alloy','a8aeaf',.862,.274,.304)
polished=aged('Stainless steel','cac9c6',.945,.208,.189)
cut=aged('Joint','484e53',.455,.52,.321)
lapse=aged('Light lap','949693',.38,.43,.223)
rubber=aged('Carbon tire','212122',0,.721,.3,'garage_floor',.715)
soot=aged('Carbon','0f1214',.23,.635,.31)
gasket=aged('Seal','262c31',.05,.51,.205)
disks=aged('Wheel hubs','b3b3ae',.51,.324,.59)
stripe=aged('Vermilion enamel','bf1d1d',.098,.281,.28)
brightred=paint('Navigation red','ff2e12',.05,.14,2.4,.36)
brightgreen=paint('Navigation green','49e39a',.05,.14,2.4,.36)
navy=aged('Seat velour','263f58',.04,.69,.239)
cockpit=paint('Windshield','141d25',.58,.187,coat=.62)
shades=[paint('Cabin glass',c,.418,.213,coat=.32) for c in ['222d34','141e25','324047','2b353d','131a24']]
closed=aged('Shade','c1bbab',.194,.37,.123)
flush=paint('Reflector','fcf2d6',.35,.167,.678,.24)
badge=paint('Stenciling','6d7573',.16,.46)
pavement=aged('Non slip','485259',.07,.62,.22)
char=paint('Washed soot','131317',.028,.618)

class Body:
    """Elliptic loft. Each row gives X, half width and the lower and upper Z."""
    def __init__(self,sections):
        self.x=np.array([s[0] for s in sections],float)
        self.section=PchipInterpolator(self.x,[s[1:] for s in sections])
        self.start=self.x[0]
        self.end=self.x[-1]

    def shell(self,mat,step=.165,n=96,openings=(),squash=1):
        x=np.unique(np.r_[self.x,np.arange(self.start,self.end,step)])
        angles=np.cos(np.linspace(0,pi,n//2+1))
        for sign in [-1,1]:
            cuts=[o for o in openings if o[0]==sign]
            pts=[];faces=[]
            samples=np.unique(np.r_[x,[v for _,x0,x1,_,_ in cuts for v in [x0,x1]]])
            for i,(station,(ry,lo,hi)) in enumerate(zip(samples,self.section(samples))):
                z=(hi+lo)/2+angles*(hi-lo)/2
                for _,x0,x1,z0,z1 in cuts:
                    # Sill and lintel points coincide exactly with the door reveal.
                    if x0-.3<=station<=x1+.3:
                        for h in (z0,z1):z[np.argmin(abs(z-h))]=h
                a=np.clip((z-(hi+lo)/2)*2/(hi-lo),-1,1)
                y=sign*ry*np.maximum(0.,1-abs(a)**(2/squash))**(.5*squash)
                pts.extend(zip([station]*len(z),y,z))
                if not i:continue
                for j in range(len(z)-1):
                    if any(x0<station<=x1 and z0<(z[j]+z[j+1])/2<z1 for _,x0,x1,z0,z1 in cuts):continue
                    k=i*len(z)+j
                    face=(k-len(z),k,k+1,k+1-len(z))
                    faces.append(face if sign==1 else face[::-1])
            mesh(pts,faces,mat,True)
        for x in [self.start,self.end]:
            w,lo,hi=self.section(x)
            ball((x,0,(lo+hi)/2),w,mat,32,(.115,1,(hi-lo)/(2*w)))

    def at(self,x,z,sign=-1,off=.0):
        w,lo,hi=self.section(x)
        return (x,sign*(w*sqrt(max(0,1-((z-(lo+hi)*.5)*2/(hi-lo))**2))+off),z)

    def curve(self,pts,r,c,sign=-1,off=.006):
        return cable([self.at(x,z,sign,off) for x,z in pts],r,c,False,6)

    def path_at(self,x,phi,off=0):
        w,lo,hi=self.section(x)
        return (x,(w+off)*sin(phi),(lo+hi)*.5+((hi-lo)/2+off)*cos(phi))

    def joint(self,x,width=.0031,c=lapse):
        cable([self.path_at(x,t,.0003) for t in np.linspace(0,tau,122)],width,c,False,5)

    def rect(self,x,z,w,h,r,sign=-1,off=.01,face=None,edge=None,line=.004,n=5):
        xy=[]
        for i in range(4):
            a=i*pi/2
            ctr=(x+(w*.5-r)*(1 if i in (0,3) else -1),z+(h*.5-r)*(1 if i<2 else -1))
            for p in np.linspace(a,a+pi/2,n):
                xy.append((ctr[0]+r*cos(p),ctr[1]+r*sin(p)))
        # Include knots along the long sides of the doors.
        xy.append(xy[0])
        pts=[]
        for a,b in zip(xy,xy[1:]):
            divs=max(1,int(np.linalg.norm(np.subtract(a,b))/.066)+1)
            pts.extend((a[0]*(1-q)+b[0]*q,a[1]*(1-q)+b[1]*q) for q in np.arange(divs)/divs)
        pts.append(pts[0])
        if edge:self.curve(pts,line,edge,sign,off)
        if face:
            rows=max(3,int(max(w,h)*9))
            v=[]
            for s in np.linspace(.0001,1,rows):
                v.extend(self.at(x+s*(xx-x),z+s*(zz-z),sign,off) for xx,zz in pts[:-1])
            mesh(v,quads(len(pts)-1,rows,True,sign==-1),face,True)

def foil(stations,mat,sign=1,vertical=False,seam=None,edge=None,detail=35,lines=True):
    """Loft a rounded leading edge and a fine trailing edge from spanwise chords.
    Rows are span, front, rear, height and thickness, with optional trailing drop."""
    rows=[list(s)+([0] if len(s)==5 else []) for s in stations]
    spl=PchipInterpolator([s[0] for s in rows],[s[1:] for s in rows])
    span=np.unique(np.r_[[s[0] for s in rows],np.linspace(rows[0][0],rows[-1][0],detail)])
    chord=.5-.5*np.cos(np.linspace(0,pi,39))
    def ringpoint(y,s,zdir,params,gap=0):
        x0,x1,z,t,drop=params
        d=5*(.2969*np.sqrt(s)-.126*s-.3516*s*s+.2843*s**3-.1015*s**4)*t
        x=x0+(x1-x0)*s
        height=z-drop*s+zdir*(d+gap)
        return (x,sign*height,y) if vertical else (x,sign*y,height)
    pts=[]
    for y,q in zip(span,spl(span)):
        pts.extend(ringpoint(y,k,1,q) for k in chord)
        pts.extend(ringpoint(y,k,-1,q) for k in chord[:0:-1])
    n=2*len(chord)-1
    f=quads(n,len(span),True,(sign<0)!=vertical)
    f.append(tuple(range(len(pts)-n,len(pts))))
    obj=mesh(pts,f,mat,True)
    obj.data.polygons[-1].use_smooth=False
    if edge:
        obj.data.materials.append(edge)
        for i,p in enumerate(obj.data.polygons):
            j=i%n
            if ((j<8 or j>=n-8) and i<len(f)-1):p.material_index=1
    if seam:
        for face in [1,-1]:
            for k in ([.702,.748] if vertical else [.121,.682,.775]):
                cable([ringpoint(y,k,face,q,.00002) for y,q in zip(span,spl(span))],.006 if k>.6 else .003,seam,False,4)
            if lines:
                for y in np.linspace(span[0]+.125,span[-1]-.099,max(3,int((span[-1]-span[0])/.94))):
                    cable([ringpoint(y,s,face,spl(y),.0002) for s in chord[7:]],.0024,seam,False,4)
    return obj
def wheel(radius=.47,width=.266,tire=rubber,hub=disks):
    # Tire with a grooved tread. Axle runs along Y. Values are fractions.
    r=radius;w=width
    seq=[(.46,-.409),(.636,-.481),(.716,-.494),(.823,-.487),(.901,-.448),(.95,-.399),(.99,-.323)]
    for t in [-.241,-.086,.086,.241]:
        seq.extend([(1.,t-.026),(.977,t-.022),(.977,t+.022),(1,t+.026)])
    seq.extend([(a,-b) for a,b in reversed(seq[:7])])
    lathe([(a*r,b*w) for a,b in seq],tire,n=56,rot=HUB)
    cyl((0,0,0),r*.5,w*.764,hub,48,HUB,.012)
    for s in [1,-1]:
        ring((0,s*w*.476,0),.702*r,.004,tire,HUB,48)
        ring((0,s*w*.405,0),.487*r,r*.027,hub,HUB,48)
        ring((0,s*w*.392,0),.447*r,r*.018,polished,HUB,36)
        cyl((0,s*w*.414,0),.199*r,w*.203,hub,24,HUB,.008)
        cyl((0,s*w*.506,0),.114*r,.051,cut,20,HUB,.004)
        for a in np.arange(10)*tau/10:
            cyl((.335*r*cos(a),s*w*.386,.335*r*sin(a)),r*.061,.011,soot,12,HUB,.003)
            cyl((.22*r*cos(a),s*w*.389,.22*r*sin(a)),r*.022,.018,bare,6,HUB)

def leg(x,y,r,w,top,spread,front=False,count=2):
    with group((x,y,r)):
        for centre in np.linspace(-spread,spread,count) if count>1 else [0]:
            with group((0,centre,0)):wheel(r,w)
        tube((0,-spread-.03,0),(0,spread+.03,0),r*.21,cut,bevel=.01)
        height=top-r
        cyl((0,0,height*.482),.062 if front else .081,height*.955,polished,24,bevel=.008)
        cyl((.039,0,height*.733),.091 if front else .115,height*.543,linen,24,(0,.128,0),.011)
        for p in [.064,.189,.54,.89]:
            cyl((.055*p,0,height*p),.103 if front else .129,.043,bare,24,bevel=.007)
        for angle in (-1,1):
            a=(.038,.043*angle,height*.206)
            b=(.253,.069*angle,height*.34)
            c=(.073,.049*angle,height*.682)
            linebox(a,b,.052,linen,.027,.006)
            linebox(b,c,.049,linen,.029,.006)
        tube((b[0],-.084,b[2]),(b[0],.084,b[2]),.024,cut)
        if front:
            linebox((.067,0,height*.51),(.769,0,height+.15),.077,linen,.112,.009)
            cable([(-.163,0,.12),(-.133,.017,.281),(-.194,.081,.419),(-.139,.054,.719),(-.17,0,.872)],.011,soot)
        elif y:
            k=np.sign(y)
            linebox((0,0,height*.38),(.382,-k*.897,height+.09),.119,putty,.135,.008)
            cable([(-.076,-.041*k,.126),(-.123,-.122*k,.182),(-.149,-.136*k,.381),(-.117,0,.621),(-.139,-.16*k,height)],.015,gasket)

def chocks(x,y,r=.473,w=.696):
    d=.433*r/.473
    for s in [-1,1]:
        box((x+s*d,y,.061),(.136,w,.111),ochre,.018,(0,-s*.179,0))
        for t in [-1,1]:
            box((x+s*d,y+t*.146,.061),(.14,.044,.118),carbon,.007,(0,-s*.179,0))
    cable([(x-d-.041,y-.26,.068),(x-d-.183,y-.529,.011),(x-.195,y-.761,.011),(x+d+.157,y-.517,.011),(x+d+.046,y-.274,.058)],.009,ochre)
