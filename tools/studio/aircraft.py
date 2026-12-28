"""Airframes built for the historical part of the tour."""
from airframe import *

# A shuttle in the proportions of the early 737-200 series. Side profile
# and gear stations from D6-58325-6, sections 2.2.2, 2.3.1 and 2.7.1.
L1=-10.235
L1_SILL=2.567

def jetline():
    return Body([(-15.265,.022,2.692,2.752),(-15.228,.171,2.538,2.917),
        (-15.06,.401,2.327,3.138),(-14.68,.629,2.04,3.363),
        (-14.123,.834,1.826,3.573),(-13.879,.934,1.75,3.623),
        (-13.79,.972,1.72,3.701),(-13.194,1.221,1.508,4.254),
        (-12.72,1.409,1.426,4.532),(-11.67,1.669,1.244,4.851),
        (-10.254,1.796,1.133,4.987),(-8.58,1.873,1.076,5.048),
        (-7.262,1.88,1.047,5.057),(4.778,1.88,1.047,5.057),
        (6.814,1.854,1.16,5.054),(8.16,1.726,1.37,5.029),
        (10.837,1.272,2.052,4.939),(12.59,.849,2.579,4.81),
        (13.625,.481,2.978,4.697),(14.214,.315,3.167,4.582),
        (14.406,.256,3.347,4.493),(14.467,.236,3.58,4.416)])
def livery(b,k):
    # Red cheatline follows the changing section at the nose and tail.
    samples=[(-12.998,3.526,.213),(-12.37,3.519,.327),(-10.73,3.548,.394),
             (-8.213,3.589,.387),(4.554,3.589,.387),(8.32,3.672,.379),
             (11.273,3.781,.332),(13.316,3.882,.236),(13.881,3.904,.095)]
    curve=PchipInterpolator([a for a,_,_ in samples],[(h,w) for a,h,w in samples])
    spans=[(-12.998,L1-.449),(L1+.449,13.881)] if k==-1 else [(-12.998,13.881)]
    for lo,hi in spans:
        xs=np.linspace(lo,hi,int((hi-lo)/.082)+1)
        pts=[]
        for x,(z,d) in zip(xs,curve(xs)):
            pts.extend(b.at(x,z+a*d,k,.0042) for a in np.linspace(-1,1,11))
        mesh(pts,quads(11,len(xs),False,k==-1),stripe,True)
    rng=random.Random(k+515)
    # Bright metal reveal, dark neoprene edge, tinted glazing.
    for i,x in enumerate(np.linspace(-9.029,7.352,34)):
        if 14<i<17:continue
        z=curve(x)[0]+.012
        tint=rng.choice(shades+[closed])
        b.rect(x,z,.249,.343,.092,k,.019,tint,gasket,.014)
        b.rect(x,z,.291,.386,.107,k,.011,edge=bare,line=.009)
    b.rect(-1.334,3.709,.59,1.184,.159,k,.009,edge=cut,line=.008)
    b.rect(-1.334,3.614,.249,.346,.08,k,.016,shades[0],bare,.013)
    b.rect(-1.333,4.142,.128,.044,.012,k,.015,cut,lapse,.005)
    # A short section of the seam beside the pulled-out entry hatch.
    for x in [-10.853,-9.641,-6.528,-3.917,2.644,5.627,8.944,11.292,12.561]:
        if k==1:b.joint(x,.0019)
    for lo,hi in ((-11.5,L1-.45),(L1+.45,10)):
        b.curve([(x,2.603) for x in np.arange(lo,hi,.115)],.0019,lapse,k,.00024)
    for x,z,w,h in [(-5.77,1.646,1.31,.953),(4.416,1.732,1.226,.945)]:
        if k==1:b.rect(x,z,w,h,.109,k,.002,edge=cut,line=.006)
    # Service doors on the far side, aft cabin entry on both.
    for a,z in [(8.328,3.658)]+([(L1,3.513)] if k==1 else []):
        b.rect(a,z,.887,1.84,.157,k,.012,edge=gasket,line=.011)
        b.rect(a,z,.927,1.893,.177,k,.01,edge=bare,line=.006)
        b.rect(a,z+.243,.174,.237,.069,k,.014,shades[1],putty,.016)
        b.rect(a-.049,z-.071,.247,.041,.016,k,.031,polished,gasket,.005)
    for x,z in [(-13.114,2.654),(-12.78,2.528)]:
        loc=b.at(x,z,k,.003)
        tube(loc,(x-.15,loc[1]+k*.096,z),.036,bare,rr=.019)
        tube((x-.15,loc[1]+k*.096,z),(x-.323,loc[1]+k*.101,z+.01),.019,bare,rr=.012)
    b.rect(-12.42,2.037,.227,.11,.032,k,.006,edge=lapse,line=.006)
    # Windshield panes wrap across the crown. Define the corners by angle on the body.
    def pane(corners,c):
        n=11
        v=[]
        for u in np.linspace(0,1,n):
            p=(1-u)*np.array(corners[0])+u*np.array(corners[1])
            q=(1-u)*np.array(corners[3])+u*np.array(corners[2])
            for t in np.linspace(0,1,n):
                x,a=p*(1-t)+q*t
                v.append(b.path_at(x,a*k,.021))
        mesh(v,quads(n,n,False,k==-1),c,True)
        border=[*v[:n],*v[2*n-1::n],*v[-2:-n-1:-1],*v[-n*2::-n]]
        cable(border,.021,cut,False)
    pane([(-13.821,.029),(-13.098,.896),(-12.881,.653),(-13.21,.026)],cockpit)
    pane([(-13.036,.928),(-12.395,1.256),(-12.193,1.004),(-12.833,.689)],cockpit)
    pane([(-12.343,1.262),(-11.789,1.292),(-11.64,1.054),(-12.12,1.017)],cockpit)
    pane([(-12.629,.658),(-12.202,.859),(-12.273,.721),(-12.577,.583)],shades[0])
    pane([(-12.112,.88),(-11.65,.974),(-11.736,.834),(-12.098,.752)],shades[0])
    # Radome break and wipers.
    cable([b.path_at(-13.927,t*k,.002) for t in np.linspace(0,pi,68)],.0056,badge,False)
    cable([b.path_at(x,a*k,.049) for x,a in [(-13.782,.048),(-13.611,.602),(-13.37,.651)]],.012,soot,False)
    cable([b.path_at(x,a*k,.046) for x,a in [(-13.722,.25),(-13.463,.692),(-13.196,.842)]],.013,soot,False)

def airliner_entry(b):
    # Cut edge of the pressure shell, a short galley, and one door parked by the opening.
    front=L1-.449
    aft=L1+.449
    h=L1_SILL
    high=h+1.83
    for x in [front,aft]:
        pts=[]
        for z in np.linspace(h,high,44):
            xx,y,zz=b.at(x,z,-1,.009)
            pts.extend([(x,y,z),(x,-1.344,z)])
        mesh(pts,quads(2,44),bare,True)
        b.curve([(x,z) for z in np.linspace(h,high,32)],.025,gasket,-1,.017)
        for j in np.linspace(h+.062,high-.049,11):
            loc=b.at(x,j,-1,-.062)
            cyl(loc,.014,.012,cut,10,LONG)
    for z in [h,high]:
        pts=[]
        for x in np.linspace(front,aft,24):
            pts.extend([b.at(x,z,-1,.022),(x,-1.065,z)])
        mesh(pts,quads(2,24),disks,True)
        b.curve([(x,z) for x in np.linspace(front,aft,18)],.024,gasket,-1,.007)
    for k in [-1,1]:
        dx=L1+k*.558
        box((dx,-.841,3.431),(.161,.756,1.743),linen,.033)
        for zz in np.linspace(2.812,4.069,3):
            box((dx-k*.073,-.831,zz),(.039,.729,.409),lapse,.045)
            box((dx-k*.099,-.58,zz+.059),(.033,.056,.104),stripe,.013)
        tube((dx-k*.091,-1.193,2.916),(dx-k*.091,-1.193,4.126),.024,polished)
    box((L1,-.073,h-.029),(2.037,3.162,.067),navy)
    box((L1,.0,4.497),(2.056,2.132,.111),closed)
    box((L1,1.148,3.467),(1.719,.104,1.769),linen,.023)
    box((L1,1.084,3.611),(.831,.034,1.55),putty,.006)
    box((L1,1.05,3.864),(.149,.026,.203),shades[0],.064)
    for x in [L1-.348,L1+.348]:
        box((x,.001,4.41),(.126,2.022,.043),flush,.015)
    lamp((L1,-.536,4.328),55,'ffe0ac',.793,(L1,-.692,2.53),1.201)
    box((L1,-.387,4.226),(.515,.054,.129),red,.016)
    sign('EXIT',(L1,-.417,4.23),.066,flush)
    box((aft+.264,-.14,3.151),(.11,.788,1.135),navy,.038)
    box((aft+.218,-.175,3.553),(.059,.617,.217),closed,.024)
    # Curved door carried out and forward. No airline marks.
    with group((L1-.981,-1.889,h),(0,0,-.18)):
        def shell_patch(xlo,xhi,zlo,zhi,d,c):
            v=[]
            for z in np.linspace(zlo,zhi,45):
                y=.263*(z-.481)**2+d
                v.extend([(xlo,y,z),(xhi,y,z)])
            mesh(v,quads(2,45),c,True)
        for d in [.0,.126]:shell_patch(-.433,.433,0,1.826,d,linen)
        shell_patch(-.435,.435,.601,1.337,-.006,stripe)
        for a in [-1,1]:
            pts=[]
            for z in np.linspace(.0,1.826,44):
                y=.263*(z-.481)**2
                pts.extend([(.433*a,y,z),(.433*a,y+.126,z)])
            mesh(pts,quads(2,44),putty,True)
            cable(pts[::2],.012,gasket,False)
        box((0,.097,1.183),(.212,.051,.304),bare,.032,(-.355,0,0))
        box((0,.067,1.183),(.171,.016,.253),shades[2],.017,(-.355,0,0))
        box((0,-.028,.821),(.273,.071,.092),bare,.034)
        box((0,-.058,.816),(.256,.025,.058),cut,.017)
        for z in [.299,1.302]:
            tube((.346,-.064,z),(.568,.141,z),.034,putty)
            box((.356,.014,z),(.144,.147,.118),linen,.012)
        sign('OPEN',(.03,-.076,.916),.024,linen)
def jet_engine(k):
    # Slender underwing pods of the early series, long and low to the ground.
    with group((-3.657,k*4.83,1.279)):
        lathe([(.545,.652),(.541,.293),(.571,.117),(.587,.047),(.603,.012),(.632,.0),
               (.658,.011),(.673,.034),(.694,.139),(.7,.366)],polished,92,rot=LONG)
        lathe([(.698,.354),(.725,.679),(.733,1.078),(.708,2.181),(.691,2.461),(.615,3.521),(.539,4.863),(.476,5.488)],bare,88,rot=LONG)
        lathe([(.54,4.857),(.486,5.503),(.458,5.504),(.438,5.149)],cut,72,rot=LONG)
        cyl((4.976,0,0),.471,.411,soot,56,LONG)
        cyl((.841,0,0),.611,.41,char,64,LONG)
        ring((.596,0,0),.558,.039,gasket,LONG)
        with group((.542,0,0),LONG):
            for i in range(36):
                with group(rot=(0,0,i*tau/36)):
                    mesh([(.12,-.016,.01),(.15,-.001,-.045),(.477,.052,-.058),(.543,.078,-.081),
                        (.543,.151,.028),(.497,.141,.087),(.26,.035,.091),(.12,.019,.065)],
                        [(0,1,2,7),(7,2,5,6),(2,3,4,5)],cut if i%4 else bare,True)
                    tube((.12,-.016,.006),(.53,.069,-.071),.004,bare,8)
            lathe([(.004,-.276),(.051,-.248),(.086,-.19),(.114,-.127),(.142,-.052),(.148,.1)],gasket,48,caps=True)
            ring((0,0,-.053),.143,.007,bare)
        for x,r in [(.399,.703),(.894,.733),(1.11,.733),(2.406,.696),(3.622,.615),(4.78,.551)]:
            ring((x,0,0),r,.0054,cut,LONG)
        # Fan cowling and seam details.
        cable([(.363,-.691,.081),(1.122,-.725,.07),(2.455,-.686,.048),(3.5,-.613,-.002),(4.733,-.554,-.061)],.008,gasket)
        for x in [.558,1.884,2.287]:
            box((x,-.694,.121),(.109,.038,.046),disks,.007)
        for i in range(18):
            a=i*tau/18
            with group((4.909,0,0),(a,0,0)):
                box((0,.536,0),(.158,.009,.035),gasket,.002)
        # The early pod is very close to the underside of the wing.
        box((1.666,0,.666),(2.672,.479,.389),putty,.185)
        ball((2.412,0,.776),1,winggrey,32,(1.796,.238,.243))
        linebox((.242,0,.423),(1.31,0,.941),.448,linen,.387,.133)
        for d in [-1,1]:
            box((3.442,.52*d,.278),(.641,.109,.126),cut,.043,(d*.077,.056,0))

def shuttle():
    with group(name='Crew shuttle'):
        b=jetline()
        b.shell(linen,.079,152,[(-1,L1-.449,L1+.449,L1_SILL,L1_SILL+1.83)])
        airliner_entry(b)
        # Lower fillet and keel. Wheel bays are shaded below.
        ball((-1.742,0,1.521),1,putty,52,(4.039,2.282,.486))
        ball((.198,0,1.139),1,gasket,36,(.833,1.982,.148))
        foil([(4.892,6.374,13.132,0,.729),(5.129,7.871,13.229,0,.744),
            (5.551,8.772,13.396,0,.646),(6.93,10.371,13.86,0,.492),
            (10.594,13.315,15.111,0,.252),(11.051,13.736,15.227,0,.178),
            (11.232,14.102,15.265,0,.103)],linen,vertical=True,seam=lapse,edge=putty,lines=False)
        tube((14.211,0,3.982),(14.624,0,4.026),.186,cut,rr=.168)
        cyl((14.617,0,4.026),.142,.032,char,24,LONG)
        ball((14.112,0,4.374),.128,flush,18,(1.492,1,.731))
        for k in [-1,1]:
            livery(b,k)
            foil([(1.086,-4.83,1.534,1.814,.916,.245),(1.97,-4.183,1.452,1.867,.873,.251),
                  (4.806,-2.201,1.407,2.164,.613,.153),(5.657,-1.767,1.421,2.258,.556,.137),
                  (8.448,-.249,2.469,2.518,.409,.092),(13.819,2.691,4.125,3.038,.187,.052),
                  (14.175,3.067,4.202,3.078,.109,.049)],
                 winggrey,k,seam=badge,edge=bare,detail=57)
            foil([(.289,10.128,13.912,4.319,.361),(.95,10.812,14.065,4.382,.352),
                  (5.307,13.715,15.077,5.033,.119),(5.485,13.996,15.107,5.092,.079)],
                 linen,k,seam=lapse,edge=bare,detail=21)
            ball((3.16,14.16*k,3.074),.073,brightred if k<0 else brightgreen,16,(2.845,.66,.682))
            for y,x,h in [(4.914,1.417,1.964),(8.516,2.489,2.342),(11.866,3.469,2.727)]:
                ball((x-.556,k*y,h),1,putty,24,(1.531,.123,.147))
                tube((x+.43,k*y,h),(x+.864,k*y,h-.032),.121,putty,rr=.04)
            jet_engine(k)
            leg(.077,2.615*k,.474,.267,1.778,.187)
            chocks(.077,2.615*k)
            box((.112,k*2.34,1.051),(.952,.084,.833),putty,.036,(-.513*k,0,0))
            box((-11.231,.288*k,1.235),(1.003,.052,.382),linen,.039,(-k*.207,.021,0))
            ball((-3.576,2.731*k,1.813),.164,gasket,24,(1.,1.814,1))
            for j in [-1,1]:ball((-3.671,2.731*k+.106*j,1.843),.083,flush,18)
        leg(-11.303,0,.322,.171,1.247,.116,True)
        chocks(-11.303,0,.322,.524)
        for x,z in [(-7.411,5.056),(1.79,5.056)]:
            box((x,0,z),(.336,.178,.087),putty,.038)
            if x<0:box((x,0,z+.167),(.233,.049,.401),linen,.024,(0,.419,0))
            else:ball((x,0,z+.083),.099,brightred,16,(1.,.744,.661))
        tube((-7.211,.001,.953),(-7.259,.001,1.187),.047,linen)
# High aspect-ratio test aircraft, 1955. The span is 80 ft and length 49 ft 7 in.
# Silver on silver. Reflections vary across the access panels and along the leading edges.
alclad=aged('Alclad','cbd0ce',.807,.308,.284,'scuffed_cement',2.681)
rolled=aged('Aluminum skin','b9c1c1',.818,.257,.237,'scuffed_cement',3.227)
dull=aged('Speed brake','9da6a7',.69,.404,.384)
point=aged('Dark separation','3a4546',.39,.525,.13)
flash=paint('Aluminum detail','d3d4d0',.94,.221)
inkblue=paint('Marking blue','15263a',.17,.421)
windscreen=paint('Canopy','132736',.597,.144,coat=.82)
anti=aged('Anti-glare','242820',.08,.607,.31)
def roundel(p,k=-1,r=.292):
    """A painted period star and bars insignia, wrapped across the curved intake."""
    def at(x,z,offset):return p.at(x,z,k,offset)
    def band(z,scale,color,offset):
        x=np.linspace(-1.893*r,1.893*r,31)
        pts=[at(d,z+u*r,offset) for d in x for u in [-scale,scale]]
        mesh(pts,quads(2,len(x),False,k==-1),color,True)
    band(0,.421,inkblue,.006)
    band(0,.298,linen,.0082)
    band(0,.101,stripe,.0094)
    t=np.arange(72)*tau/72
    pts=[at(u*r*sin(a),u*r*cos(a),.011) for u in np.linspace(.001,1,12) for a in t]
    mesh(pts,quads(len(t),12,True,k==-1),inkblue,True)
    pts=[at(0,0,.017)]
    for j in range(10):
        q=j*pi/5
        a=.864*r if j%2==0 else .343*r
        b=.328*r if j%2==0 else .838*r
        for u in np.arange(8)/8:
            pts.append(at((1-u)*a*sin(q)+u*b*sin(q+pi/5),(1-u)*a*cos(q)+u*b*cos(q+pi/5),.017))
    mesh(pts,[(0,i,i%80+1) for i in range(1,81)],linen,True)

def angel_intake(k):
    # Short, narrow original-style intake. Later U-2s had much larger trunks.
    with group((-2.604,.643*k,1.596)):
        p=Body([(-.755,.171,-.399,.401),(-.724,.218,-.431,.449),(-.599,.256,-.461,.477),
                (.095,.303,-.467,.489),(.813,.295,-.436,.456),(1.68,.206,-.342,.381),
                (2.61,.139,-.257,.274),(3.321,.031,-.106,.097)])
        p.shell(rolled,step=.086,n=72)
        at=(-.763,0,.005)
        ball(at,.17,soot,48,(.103,1.04,2.327))
        cable([(-.761,.178*cos(a),.398*sin(a)+.008) for a in np.linspace(0,tau,67)],.017,flash,False,8)
        for x in [-.596,.724,1.131,1.884,2.641]:p.joint(x,.0029,cut)
        roundel(p,k,.276)
        for i in range(8):p.curve([(.842+i*.052,.062),(.89+i*.052,.155)],.0082,point,k,.004)

def angel():
    b=Body([(-7.5565,.018,1.629,1.679),(-7.539,.092,1.574,1.739),
        (-7.391,.246,1.409,1.902),(-7.006,.368,1.243,1.986),
        (-6.18,.51,1.111,2.021),(-5.336,.56,1.005,2.071),
        (-4.877,.573,.929,2.084),(-4.209,.612,.837,2.142),
        (-3.517,.636,.798,2.225),(-2.504,.674,.768,2.243),
        (-1.14,.719,.73,2.203),(.207,.735,.701,2.162),
        (1.432,.686,.681,2.107),(3.013,.641,.689,1.941),
        (4.2,.58,.726,1.852),(5.351,.503,.797,1.758),
        (6.153,.411,.868,1.711),(6.803,.372,.909,1.659)])
    b.shell(alclad,.084,112)
    for x in [-7.162,-6.393,-5.618,-5.273,-3.659,-3.53,-2.217,-1.829,-1.317,
              -.716,-.464,.587,1.196,1.984,2.592,3.148,3.507,4.119,4.927,5.341,5.984,6.412,6.754]:
        b.joint(x,.0021 if x not in [-5.618,-3.659,5.984] else .0051,point)
    # Narrow satin anti-glare paint on the nose.
    mesh([b.path_at(x,a,.006) for x in np.linspace(-7.437,-4.269,41) for a in np.linspace(-.618,.618,29)],
         quads(29,41),anti,True)
    can=Body([(-5.734,.011,1.995,2.021),(-5.392,.276,1.946,2.159),(-5.091,.363,1.886,2.324),
        (-4.89,.383,1.874,2.416),(-4.293,.374,1.916,2.439),(-3.992,.358,2.018,2.399),
        (-3.58,.272,2.112,2.349),(-2.617,.069,2.164,2.264)])
    can.shell(windscreen,.042,96)
    # Canopy framing painted in separate passes to keep the exposure on the glass.
    for x0,x1 in [(-5.734,-5.555),(-5.024,-4.963),(-4.874,-4.797),(-3.879,-2.617)]:
        mesh([can.path_at(x,a,.0065) for x in np.linspace(x0,x1,13) for a in np.linspace(-1.873,1.873,41)],
             quads(41,13),rolled,True)
    for k in [-1,1]:
        cable([can.path_at(x,k*1.232,.004) for x in np.linspace(-5.62,-3.477,42)],.021,alclad,False,8)
        cable([can.path_at(x,k*.866,.005) for x in np.linspace(-5.571,-4.994,31)],.016,cut,False,8)
        b.rect(-4.698,1.691,.713,.415,.076,k,.003,edge=lapse,line=.0033)
        b.rect(-4.698,1.833,.188,.046,.012,k,.006,edge=point,face=dull,line=.007)
        b.rect(-4.791,1.247,.326,.111,.022,k,.006,edge=point,face=dull,line=.004)
        b.rect(3.823,1.46,1.11,.415,.066,k,.006,edge=point,face=dull,line=.008)
        for i in range(6):b.rect(1.6+.182*i,.96,.137,.168,.031,k,.006,edge=point,line=.0031)
        cable([b.path_at(x,k*1.231,.002) for x in np.linspace(-7.457,6.703,98)],.0023,point,False,4)
        angel_intake(k)
        # Mainplane with shallow downward deflection outboard and a small tip skid.
        foil([(.42,-1.812,1.942,1.572,.496,.21),(1.293,-1.715,1.776,1.566,.412,.191),
             (2.682,-1.58,1.62,1.555,.374,.177),(5.922,-1.382,1.383,1.5,.306,.117),
             (8.231,-1.206,1.187,1.44,.242,.101),(10.514,-1.02,1.002,1.311,.198,.085),
             (11.92,-.922,.861,1.187,.14,.067),(12.143,-.839,.746,1.171,.116,.046),
             (12.192,-.727,.616,1.165,.086,.044)],alclad,k,seam=cut,edge=rolled,detail=61)
        ball((-.571,12.18*k,1.16),.044,brightred if k<0 else brightgreen,24,(2.661,.833,.84))
        box((-.348,12.154*k,1.024),(.526,.048,.237),dull,.017)
        box((-.352,12.152*k,.924),(.619,.078,.041),cut,.013)
        # Outriggers, visible on both wings in the CIA history, chapter 2, page 49.
        with group((-.559,7.226*k,.015)):
            tube((0,0,.183),(0,0,1.432),.041,cut)
            for rz,z,l,col in [(.071,1.282,.233,point),(.062,.82,.701,dull),
                                (.058,.443,.145,black),(.043,.294,.286,polished)]:
                cyl((0,0,z),rz,l,col,18)
            for s in [-1,1]:
                linebox((-.024,s*.063,.201),(-.031,s*.083,.389),.053,dull,.097,.008)
            with group((-.022,0,.131)):wheel(.145,.097)
        # Tailplanes attach low on the fin.
        foil([(.036,4.712,7.5565,1.952,.183),(.45,4.862,7.474,1.954,.157),
             (2.413,5.527,7.239,2.079,.113),(2.811,5.646,7.206,2.104,.085),(2.879,5.729,7.106,2.106,.053)],
             rolled,k,seam=cut,detail=18)
    foil([(1.492,3.805,7.427,0,.37),(1.712,4.123,7.443,0,.341),
          (2.117,4.98,7.421,0,.201),(2.449,5.322,7.404,0,.175),
          (3.927,6.038,7.348,0,.108),(3.962,6.16,7.291,0,.079)],alclad,1,True,seam=point,detail=29)
    for k in [-1,1]:
        sign('001',(6.403,.084*k,3.291),.268,point,(pi/2,0,0 if k<0 else pi),width=.84)
        tube((6.336,.037*k,3.953),(6.973,.037*k,3.953),.012,bare)
    # Tail nozzle, wheel and bicycle gear.
    with group((6.45,0,1.276)):
        lathe([(.36,0),(.375,.279),(.353,.548),(.329,.552),(.306,.106)],cut,80,rot=LONG)
        cyl((.17,0,0),.326,.05,soot,48,LONG)
    leg(-1.762,0,.321,.177,.876,.139,front=True)
    chocks(-1.762,0,.321,.584)
    box((-1.829,0,.736),(1.013,.522,.115),gasket,.047)
    for k in [-1,1]:
        box((-1.87,.297*k,.653),(.929,.042,.258),dull,.019,(.427*k,0,0))
        with group((5.179,.097*k,.145)):wheel(.151,.112)
        linebox((5.167,k*.159,.154),(4.741,k*.143,.627),.043,bare,.059,.011)
        linebox((5.122,k*.109,.183),(5.239,k*.123,.724),.052,bare,.067,.009)
    cyl((5.119,0,.617),.089,.497,cut)
    box((5.146,0,.748),(.776,.432,.149),gasket,.074)
    # A few belly probes and small light lenses.
    for x in [-5.323,-4.098,.584]:
        z=b.section(x)[1]
        cyl((x,0,z-.037),.107,.132,cut)
        cyl((x,0,z-.101),.089,.029,flush if x<-5 else windscreen,bevel=.009)
    for y in [-.232,.232]:
        tube((-5.521,y,1.15),(-5.673,y,.87),.029,bare)
        tube((-5.66,y,.871),(-6.011,y,.877),.021,flash)
# A later all-over black A-12, separate from the original 1962 test flight.
# These are scenic surfaces, not working aircraft designs.
ink=aged('High-emissivity black','272a2c',.241,.449,.39,'scuffed_cement',1.267)
ebony=aged('Port panels','202328',.292,.413,.49)
graphite=aged('Graphite paint','191e21',.247,.359,.414)
volcanic=aged('Nacelle skin','2c3133',.325,.398,.42)
exhaust=aged('Exhaust panels','504d48',.644,.414,.431)
fissure=paint('Recess','0b0b0c',.096,.589)
guide=aged('Boundary stripe','ab442d',.22,.541,.21)
gray_tread=aged('Gray tread','77746d',.193,.627,.35)
quarter=paint('Canopy side panels','6f7880',.72,.098,coat=1)

class Chine:
    # Station, half width at outer edge, width of central body, lip height,
    # height above lip, depth beneath lip. Smoothly taper into the tail.
    stations=[
      (-14.827,.051,.037,2.332,.034,.045),(-14.489,.294,.146,2.308,.149,.127),
      (-13.981,.612,.296,2.267,.296,.222),(-12.576,.991,.537,2.216,.533,.467),
      (-11.32,1.247,.661,2.19,.693,.577),(-10.11,1.407,.769,2.16,.807,.728),
      (-9.331,1.482,.811,2.14,.863,.791),(-7.981,1.61,.916,2.121,.992,.979),
      (-6.87,1.69,.971,2.126,1.031,1.037),(-4.728,1.768,1.033,2.132,1.1,1.064),
      (-2.753,1.885,1.126,2.131,1.158,1.133),(-.099,2.317,1.21,2.101,1.192,1.194),
      (1.871,2.529,1.228,2.085,1.221,1.203),(3.481,2.448,1.223,2.051,1.191,1.184),
      (5.218,2.328,1.196,2.016,1.146,1.118),(8.541,2.057,1.031,1.943,1.011,.968),
      (10.11,1.766,.889,1.93,.912,.813),(11.388,1.411,.704,1.952,.702,.626),
      (12.597,1.161,.556,1.998,.526,.478),(13.532,.921,.443,2.047,.391,.372),
      (14.836,.518,.312,2.076,.246,.219),(15.391,.21,.15,2.091,.134,.099),
      (15.481,.037,.027,2.094,.031,.032)]
    def __init__(self):
        self.curve=PchipInterpolator([a[0] for a in self.stations],[a[1:] for a in self.stations])
    def at(self,x,start,top=1,offset=0):
        w,r,z,above,below=self.curve(x)
        t=abs(start)
        # Gaussian shoulders with a rounded thin lip. Blend through top and keel.
        u=t*w/r
        vertical=(1-t*t)**.481*(.934*np.exp(-.707*u*u)+.066)
        h=(above if top>0 else -below)*vertical
        return (x,w*start,z+h+offset*top)
    def shell(self):
        spans=np.unique(np.r_[np.linspace(-14.827,15.481,259),[q[0] for q in self.stations]])
        # High angular density on the crease at the chine rim.
        rings=np.arange(160)*tau/160
        pts=[]
        for x in spans:
            pts.extend(self.at(x,sin(a),1 if cos(a)>0 else -1) for a in rings)
        faces=quads(len(rings),len(spans),True,True)
        shell=mesh(pts,faces,ink,True)
        shell.data.materials.append(ebony)
        shell.data.materials.append(graphite)
        for i,f in enumerate(shell.data.polygons):
            a=rings[i%len(rings)]
            if abs(sin(a))>.97:f.material_index=2
            elif cos(a)<-.276:f.material_index=1
        line=0
        for x in [-14.181,-13.088,-12.279,-11.511,-10.451,-9.316,-8.04,-7.453,-6.832,-5.91,
                  -5.171,-4.622,-3.731,-2.781,-1.984,-.489,.82,1.794,2.641,3.854,4.53,5.233,
                  6.783,7.852,9.714,10.841,11.735,12.521,12.965,14.444,15.114]:
            path=[]
            for a in np.linspace(0,tau,121):
                t=sin(a)
                pos=x-.118*max(0,min(1,(abs(t)-.62)/.311))
                path.append(self.at(pos,t,1 if cos(a)>=0 else -1,.0011))
            cable(path,.005 if line%3==0 else .0031,fissure,False,5)
            line+=1
        for k in [-1,1]:
            for top in [-1,1]:
                for t in [.428,.73,.893]:
                    cable([self.at(x,t*k,top,.0017) for x in np.linspace(-14.612,14.634,104)],.0029,fissure,False,4)
                for j in range(27):
                    line=-13.47+j*.394
                    pts=[self.at(line+.19*f,k*(.971-.222*min(f,2-f)),top,.003)
                         for f in np.linspace(0,2,15)]
                    cable(pts,.0038,point,False,4)
        # Blunt tip and slender test boom at the front.
        tube((-14.786,0,2.328),(-15.38,0,2.342),.036,polished,rr=.016)
        tube((-15.288,0,2.341),(-15.481,0,2.344),.017,cut,rr=.012)
        for x in [-15.011,-15.049,-15.087]:cyl((x,0,2.336),.032,.016,graphite,14,LONG)

def ox_canopy():
    shell=Body([(-11.51,.087,2.685,2.859),(-11.251,.373,2.525,2.969),
        (-10.646,.522,2.46,3.318),(-9.995,.552,2.47,3.718),
        (-9.749,.573,2.527,3.821),(-9.291,.581,2.569,3.85),
        (-8.594,.568,2.667,3.763),(-7.861,.534,2.813,3.658),
        (-6.457,.496,2.89,3.491),(-5.08,.404,2.926,3.367),
        (-3.192,.179,3.022,3.289),(-1.602,.059,3.149,3.265)])
    shell.shell(ink,.063,96)
    for x in [-10.041,-8.812,-8.681,-7.407,-6.15,-5.682,-4.821]:
        shell.joint(x,.0063,fissure)
    glass=paint('Sealed visor','0a121a',.612,.104,coat=.681)
    # Framed, outward facing sections. Their normals follow the curve of the canopy.
    for k in [-1,1]:
        def pane(top,bottom,mat):
            def at(u,v):
                (x0,a0),(x1,a1)=top
                (x2,a2),(x3,a3)=bottom
                t=x0*(1-u)+x1*u
                b=x2*(1-u)+x3*u
                phi=(1-v)*(a0*(1-u)+a1*u)+v*(a2*(1-u)+a3*u)
                return shell.path_at(t*(1-v)+v*b,k*phi,.018)
            steps=np.linspace(0,1,20)
            mesh([at(u,v) for u in steps for v in steps],quads(20,20,False,k==1),mat,True)
            for u in [0,1]:
                cable([at(u,v) for v in steps],.0227,graphite,False,6)
                cable([at(v,u) for v in steps],.0227,graphite,False,6)
        pane([(-10.94,.082),(-10.012,.087)],[(-10.572,.788),(-10.001,.741)],glass)
        pane([(-10.53,.893),(-9.969,.831)],[(-10.398,1.347),(-10.051,1.349)],quarter)
        pane([(-9.822,.593),(-9.637,.572)],[(-9.971,1.612),(-8.929,1.59)],glass)
        # Stencil blocks and triangular indicator.
        mesh([(-9.748,.593*k,2.961),(-9.487,.59*k,2.961),(-9.608,.644*k,2.779)],[(0,1,2)],guide)
        mesh([(-9.692,.594*k,2.937),(-9.526,.593*k,2.937),(-9.61,.627*k,2.824)],[(0,1,2)],ebony)
        for x in [-9.392,-9.319,-9.247]:box((x,k*.601,2.881),(.048,.017,.011),dull)
        tube((-9.173,k*.594,2.968),(-8.891,k*.592,2.967),.021,cut)
    cyl((-8.941,0,3.81),.086,.039,graphite,30)

def ox_pod(k):
    # Axis of a nacelle at y=4.55. The fins lean in toward the centre line.
    with group((0,4.551*k,2.168)):
        profile=[(.812,-1.418),(.861,-1.337),(.928,-.823),(.998,.0),(1.079,1.594),
                 (1.139,3.918),(1.164,5.761),(1.138,8.543),(1.095,10.033),
                 (1.031,11.147),(.998,11.978),(.904,12.839),(.89,13.034)]
        lathe(profile,volcanic,144,rot=LONG)
        lathe([(.674,.067),(.707,-.657),(.794,-1.413),(.813,-1.418)],fissure,128,rot=LONG)
        ring((-1.417,0,0),.806,.019,graphite,LONG,128)
        cyl((.113,0,0),.767,.137,fissure,96,LONG)
        # Dark inlet spike projecting well ahead of the opening.
        lathe([(.013,-3.397),(.035,-3.334),(.256,-2.662),(.469,-1.982),(.64,-1.408),
               (.695,-1.146),(.698,-.942),(.577,.079)],graphite,128,rot=LONG,caps=True)
        for x,q in [(-2.876,.183),(-2.094,.432),(-1.391,.645)]:ring((x,0,0),q,.004,point,LONG)
        for j in range(28):
            a=j*tau/28
            tube((-1.047,.663*sin(a),.663*cos(a)),(-.81,.733*sin(a),.733*cos(a)),.011,cut,n=6)
        radius=PchipInterpolator([x for r,x in profile],[r for r,x in profile])
        def at(x,a,dr=.0):
            r=radius(x)+dr
            return (x,r*sin(a),r*cos(a))
        for x in [-1.01,-.47,.133,.742,1.712,2.986,4.719,5.8,6.24,7.039,7.712,8.661,9.254,10.433,11.669,11.907,12.533]:
            ring((x,0,0),radius(x)+.002,.005,fissure,LONG,92)
        for k0 in range(12):
            a=k0*pi/6
            cable([at(x,a,.003) for x in np.linspace(-.739,11.183,40)],.0034,fissure,False,4)
        for x,span in [(-.282,.317),(1.341,.254),(2.367,.491)]:
            for angle in (-.367,.367,pi*.486*k):
                for j in range(10):
                    u=x+j*span*.111
                    cable([at(u,a,.003) for a in np.linspace(angle-.167,angle+.167,12)],.009 if j%3 else .013,fissure,False,4)
        # Petalled jet nozzle and dark main duct.
        cyl((12.527,0,0),.864,.108,fissure,80,LONG)
        lathe([(.746,12.234),(.764,13.421),(.791,13.449)],cut,96,rot=LONG)
        for i in range(24):
            a=i*pi/12
            lathe([(.998,12.039),(.938,12.966),(.791,13.449)],exhaust if i%2==0 else cut,9,
                  span=(a+.005,a+pi/12-.005),rot=LONG)
            tube((11.886,sin(a)*1.003,cos(a)*1.003),(12.946,sin(a)*.928,cos(a)*.928),.024,point,n=8)
        foil([(.764,6.1,11.434,0,.528),(1.246,6.246,11.574,-.098,.431),
              (1.589,6.778,11.603,-.178,.325),(3.291,9.13,11.856,-.648,.181),
              (3.461,9.371,11.881,-.708,.142),(3.471,9.488,11.792,-.709,.135)],
             ink,k,True,seam=fissure,edge=graphite)
        with group((10.544,-.539*k,2.613),(.261*k,0,0)):
            # Field maintenance stripes and dim tail marker.
            box((.0,.081*k,.39),(2.178,.017,.025),guide,.004)
            tube((-.144,.071*k,.123),(.497,.075*k,.123),.009,dull)
def ox_gear(k):
    with group((4.435,2.443*k,.412)):
        for off in [-.303,0,.303]:
            with group((0,off,0)):wheel(.419,.263,gray_tread,dull)
        cyl((0,0,0),.084,1.,cut,24,HUB)
        cyl((0,0,.677),.11,1.428,polished)
        for z in [.184,.423,.933,1.26]:
            cyl((0,0,z),.156,.117,bare,22,bevel=.012)
        tube((0,0,.713),(0,0,1.664),.149,dull)
        linebox((0,0,.713),(.715,k*.187,1.617),.188,bare,.124,.014)
        tube((0,0,.657),(-.121,k*-.639,1.495),.097,gray_tread)
        for s in [-1,1]:
            tube((-.044,0,.253),(-.209,.371*s,.006),.067,dull)
            cable([(-.086,s*.401,.019),(-.148,.159*s,.393),(-.194,.141*s,.871),(-.084,.168*s,1.415)],.019,gasket)
        # Edge of the retracted wheel well.
        for d in [-1,1]:
            box((.0,.512*d,1.397),(1.266,.09,.406),graphite,.026,(d*.468,0,0))
    chocks(4.435,2.443*k,.419,1.023)

def oxcart():
    hull=Chine()
    hull.shell()
    ox_canopy()
    for k in [-1,1]:
        ox_pod(k)
        # The skin between the centre body, nacelles and outer delta wings.
        foil([(.78,-6.236,13.384,2.22,.546,.247),(1.414,-4.482,13.141,2.197,.638,.232),
              (1.996,-2.454,12.926,2.181,.641,.211),(3.195,.219,12.491,2.162,.567,.183),
              (3.798,1.191,12.47,2.16,.489,.173),(4.531,1.923,12.342,2.155,.431,.159)],
             ink,k,seam=fissure,edge=graphite,detail=46)
        foil([(4.443,.992,12.779,2.163,.417,.137),
              (5.311,2.701,12.713,2.187,.384,.164),(5.663,3.849,12.681,2.207,.361,.151),
              (5.961,4.697,12.624,2.223,.349,.126),(6.947,6.541,12.428,2.302,.265,.085),
              (7.963,8.432,12.234,2.419,.196,.086),(8.391,9.288,12.119,2.468,.136,.067),
              (8.469,9.712,11.876,2.462,.097,.041)],
             ebony,k,seam=fissure,edge=graphite,detail=42)
        for j in [-1,1]:
            # Elevon fairings.
            with group((0,(2.467 if j<0 else 6.026)*k,0)):
                b=Body([(10.763,.021,2.097,2.133),(11.153,.129,1.993,2.252),
                    (12.116,.134,2.029,2.261),(12.619,.073,2.027,2.13),(12.688,.043,2.041,2.102)])
                b.shell(graphite,.067,40)
        # Walk line and service labels following the chine. Subdued, thin oxide red.
        for t in [.581,.619]:
            cable([hull.at(x,t*k,1,.007) for x in np.linspace(-7.71,10.341,194)],.0122,guide,False,6)
        for x,y0,y1 in [(-5.171,.627,.776),(-7.73,.584,.943),(9.611,.578,.899)]:
            cable([hull.at(x,t*k,1,.009) for t in np.linspace(y0,y1,17)],.014,guide,False,6)
        ox_gear(k)
        box((-7.796,.423*k,1.057),(1.523,.058,.423),ebony,.032,(.324*k,0,.011))
        box((-7.796,.449*k,1.068),(1.478,.021,.301),dull,.013,(.324*k,0,.011))
        for i in range(6):tube((-8.436+.253*i,.501*k,.917),(-8.428+.253*i,.399*k,1.213),.012,cut)
        cyl((-8.293,.173*k,.726),.117,.109,bare,28,LONG)
        cyl((-8.349,.173*k,.726),.101,.014,linen,28,LONG)
    leg(-8.141,0,.291,.216,1.261,.174,True)
    chocks(-8.141,0,.291,.661)
    # An inert red protective tag tied to the ground cover.
    with group((-15.099,.012,2.342),(0,.172,.084)):
        tube((0,0,.034),(0,0,-.147),.007,bare)
        v=[]
        for i in range(23):
            z=-.15-i*.025
            x=.047*sin(z*14)
            v.extend([(x-.038,0,z),(x+.043,.027*sin(z*17),z)])
        mesh(v,quads(2,23),red,True)
