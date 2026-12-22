from lib import *
def loft(secs,m,n=96,**k):
    "secs: (y, meia largura, meia altura, expoente, xc, zc)"
    V=[];F=[]
    for y,a,b,e,xc,zc in secs:
        for t in np.linspace(0,2*pi,n,endpoint=False):
            c,s=cos(t),sin(t); V.append((xc+a*math.copysign(abs(c)**(2/e),c),y,zc+b*math.copysign(abs(s)**(2/e),s)))
    for i in range(len(secs)-1):
        for j in range(n): F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    F.append(tuple(range(n))); F.append(tuple(range((len(secs)-1)*n,len(secs)*n))[::-1])
    return mesh(V,F,m,**k)
def extra():
    M=mats()
    M['blade']=mat('blade',(.78,.79,.82),1,.13); M['horn']=mat('horn',(.010,.012,.018),0,.16,1,bump=(3,.1,'noise'))
    M['ivory']=mat('ivory',(.62,.70,.82),0,.3,.6); M['foam']=mat('foam',(.92,.9,.86),0,.65,0,bump=(16,.35,'noise'),Subsurface_Weight=.25)
    M['copper']=mat('copper',(.50,.60,.80),1,.18); M['matte']=mat('matte',(.006,.007,.010),0,.36,.15)
    M['glass']=mat('glass',(1,1,1),0,.0,Transmission_Weight=1,IOR=1.47); M['blue']=mat('blue',(.10,.36,1),0,.0,Transmission_Weight=1,IOR=1.33,Emission_Color=(.0,.12,1,1),Emission_Strength=.07)
    M['comb']=mat('comb',(.02,.018,.018),0,.25,.8)
    h=mat('hair',(.5,.4,.3),0,.6); n=h.node_tree; tc=n.nodes.new('ShaderNodeTexCoord'); sp=n.nodes.new('ShaderNodeSeparateXYZ'); mr=n.nodes.new('ShaderNodeMapRange'); cr=n.nodes.new('ShaderNodeValToRGB')
    mr.inputs['From Min'].default_value=.0; mr.inputs['From Max'].default_value=.62
    n.links.new(tc.outputs['Object'],sp.inputs[0]); n.links.new(sp.outputs[2],mr.inputs[0]); n.links.new(mr.outputs[0],cr.inputs[0]); n.links.new(cr.outputs[0],n.nodes['Principled BSDF'].inputs['Base Color'])
    e=cr.color_ramp.elements; e[0].position=0; e[0].color=(.16,.20,.27,1); e[1].position=1; e[1].color=(.80,.87,.97,1)
    for p,c in((.36,(.05,.03,.02,1)),(.58,(.045,.028,.018,1)),(.72,(.8,.73,.6,1))): x=e.new(p); x.color=(.004,.006,.012,1) if c[0]<.5 else (.80,.86,.95,1)
    M['hair']=h; return M
def clipper(M,cord=True):
    R=empty(); K=M['matte'];G=M['copper'];C=M['chrome']
    ys=np.linspace(-.92,.62,60)
    def W(y): return .235+.055*np.exp(-((y+.75)/.35)**2)+.045/(1+np.exp(-(y-.35)/.07))-.03*np.exp(-((y-.1)/.3)**2)
    def T(y): return .20+.03*np.exp(-((y+.6)/.4)**2)-.035/(1+np.exp(-(y-.45)/.08))
    end=lambda y:min(1,max(.02,(1-max(0,(-.80-y)/.13)**2.4)))**.5
    loft([(y,W(y)*end(y),T(y)*end(y),3.6,0,0) for y in ys],G,parent=R)
    # empunhadura preta com ranhuras
    loft([(y,(W(y)+.012)*1.0,T(y)+.012,3.6,0,0) for y in np.linspace(-.60,.18,40)],K,parent=R)
    for y in np.linspace(-.54,.12,23): loft([(y-.008,W(y)+.010,T(y)+.010,3.6,0,0),(y-.004,W(y)+.021,T(y)+.021,3.6,0,0),(y+.004,W(y)+.021,T(y)+.021,3.6,0,0),(y+.008,W(y)+.010,T(y)+.010,3.6,0,0)],K,parent=R)
    for y in(-.615,.195): loft([(y-.012,W(y)+.008,T(y)+.008,3.6,0,0),(y-.007,W(y)+.019,T(y)+.019,3.6,0,0),(y+.007,W(y)+.019,T(y)+.019,3.6,0,0),(y+.012,W(y)+.008,T(y)+.008,3.6,0,0)],C,parent=R)
    text('HS',.18,M['enamel'],.004,parent=R,location=(0,.385,.200),rotation_euler=(rad(-4),0,0))
    # chave liga
    rbox((.10,.17,.03),.014,C,parent=R,loc=(0,-.725,.226)); 
    # laminas
    B=empty(R,(0,.62,-.02),(rad(-6),0,0)); S=M['blade']
    rbox((.60,.30,.055),.012,S,parent=B,loc=(0,.10,-.03)); B2=empty(B); R['x']=1; rbox((.50,.17,.045),.01,C,parent=B2,loc=(0,.06,.03))
    def teeth(n,w,y0,L,z,h,t,B):
        p=w/n
        for i in range(n):
            x=-w/2+p*(i+.5); a=p*.33
            V=[(x-a,y0,z-h),(x+a,y0,z-h),(x+a,y0,z+h),(x-a,y0,z+h),(x-a*t,y0+L,z-h*.35),(x+a*t,y0+L,z-h*.35),(x+a*t,y0+L,z+h*.1),(x-a*t,y0+L,z+h*.1)]
            mesh(V,[(0,1,2,3)[::-1],(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],S,False,parent=B)
    teeth(25,.59,.245,.125,-.03,.026,.45,B); teeth(19,.47,.14,.10,.03,.02,.5,B2); B2.name='corta'
    for sx in(-1,1): cyl(.035,.02,C,parent=B2,loc=(sx*.17,.03,.057)); rbox((.05,.008,.008),.001,M['dark'],parent=B2,loc=(sx*.17,.03,.067))
    # alavanca lateral
    a=empty(R,(W(.42)+.012,.40,.0),(0,rad(90),0)); cyl(.062,.03,C,parent=a); shape(smooth([(.05,.04),(.05,-.05),(.045,-.26),(.02,-.36),(-.02,-.36),(-.045,-.26),(-.05,-.05),(-.05,.04),(0,.065)],8),.026,C,.007,parent=a,location=(0,0,.024))
    if cord:
        cyl(.07,.16,K,.045,parent=R,loc=(0,-.97,0),rot=(rad(-90),0,0))
        for i in range(5): cyl(.056-.004*i,.012,K,parent=R,loc=(0,-1.0-.028*i,0),rot=(rad(-90),0,0))
        tube([(0,-1.02,0),(.0,-1.25,0),(.10,-1.6,-.05),(.45,-1.95,-.1),(1.0,-2.1,-.1)],.026,K,parent=R)
    return R
def scissors(M,ang=16):
    R=empty(); S=M['blade']; C=M['chrome']
    for s in(1,-1):
        H=empty(R,(0,0,0),(0,0,rad(-ang*s/1.0))); n=60; V=[];F=[]
        for y in np.linspace(-.16,1.12,n):
            t=max(0,(y-.0)/1.12); w=.150*(1-t**2.6)+.012; th=.050*(1-.55*t); u=max(0,-y/.16); x0=-.018-.05*u; w*=1-.45*u; x0+=.055*u; th*=1-.72*min(1,u*1.6)      # espiga: some dentro da haste
            for x,z in((x0,.002),(x0+w*.52,th),(x0+w*.86,th*.92),(x0+w,th*.45),(x0+w,.002)): V.append((s*x,y,s*z))
        for i in range(n-1):
            for j in range(5): F.append((i*5+j,i*5+(j+1)%5,(i+1)*5+(j+1)%5,(i+1)*5+j)[::s])
        F.append(tuple(range(5))[::-s]); F.append(tuple(range((n-1)*5,n*5))[::s])
        o=mesh(V,F,S,parent=H); o.data.set_sharp_from_angle(angle=rad(18))
        # haste e anel
        z=s*.026; pts=smooth([(s*.045,.02),(s*.035,-.16),(-s*.015,-.34),(-s*.075,-.52),(-s*.10,-.62)],10,False); nn=len(pts)
        V=[];F=[];q=20
        for i,(x,y) in enumerate(pts):
            t=i/(nn-1); a=.082*(1-t)+.036*t; b=.026*(1-t)+.032*t
            for k in range(q): g=2*pi*k/q; V.append((x+a*cos(g),y,z+b*sin(g)))
        for i in range(nn-1):
            for k in range(q): F.append((i*q+k,i*q+(k+1)%q,(i+1)*q+(k+1)%q,(i+1)*q+k))
        F+= [tuple(range(q))[::-1],tuple(range((nn-1)*q,nn*q))]; mesh(V,F,C,parent=H)
        cx,cy=-s*.185,-.80; rx,ry=(.125,.165) if s>0 else (.118,.150)
        tube([(cx+rx*cos(g),cy+ry*sin(g),z) for g in np.linspace(0,2*pi,24,endpoint=False)],.034,C,True,H)
        tube([(cx+(rx-.03)*cos(g),cy+(ry-.03)*sin(g),z) for g in np.linspace(0,2*pi,24,endpoint=False)],.022,M['matte'],True,H)
        if s<0: tube([(cx+.05,cy-ry,z),(cx+.10,cy-ry-.08,z),(cx+.20,cy-ry-.16,z)],.024,C,parent=H); sphere(.026,C,(cx+.205,cy-ry-.163,z),H)
    cyl(.092,.034,C,parent=R,loc=(.012,.0,.046),b=.009); cyl(.066,.040,M['copper'],parent=R,loc=(.012,0,.072),b=.010); rbox((.090,.013,.012),.002,M['dark'],parent=R,loc=(.012,0,.0905),rot=(0,0,rad(35)))
    return R
def razor(M,ang=118):
    R=empty(); S=M['blade']; C=M['chrome']
    # cabo
    o=smooth([(0,.075),(.4,.105),(.9,.10),(1.35,.13),(1.62,.10),(1.66,.0),(1.6,-.075),(1.3,-.05),(.9,-.10),(.4,-.085),(0,-.075),(-.085,0)],10)
    H=empty(R,(0,0,0),(0,0,rad(ang)))
    for z in(-.047,.047): tube([(-.085,0,0),(-.05,0,0),(.4,.01,0),(.9,0,0),(1.35,.04,0),(1.62,.012,0),(1.68,.005,0)],.1,M['horn'],parent=H,radii=[.30,.66,.94,1.0,.90,.80,.30],location=(0,0,z),scale=(1,1,.26))      # talas abauladas
    for x,y in((0,0),(1.54,.02),(.82,.0)): cyl(.030,.155,M['copper'],parent=H,loc=(x,y,0),b=.008)
    text('HS',.10,M['copper'],.002,parent=H,location=(1.22,.03,.068))
    # lamina
    n=80;V=[];F=[]; xs=np.linspace(-.40,1.34,n)
    for x in xs:
        if x<.30: # espiga
            t=np.clip((x-.10)/.20,0,1); t=t*t*(3-2*t); top=.052+.03*t+.09*max(0,(-.12-x)/.28)**1.6; bot=-.050-.02*t+.13*max(0,(-.12-x)/.28)**1.6; zt=.030; zb=.026*(1-t)+.012*t
        else:
            e=min(1,(x-.30)/.05); top=.082; bot=-.07-.13*e**.6; zt=.034; zb=.012*(1-e)+.0015
            r=1.34-x
            if r<.09: bot=bot+.09-math.sqrt(max(0,.09**2-(.09-r)**2)); top=top-.02+.02*math.sqrt(max(0,1-((.09-r)/.09)**2))
        sec=[(top,0),(top-.012,zt),(top-.05,zt),(top*.2+bot*.8 if x>.30 else (top+bot)/2, zb*2.0 if x>.3 else zt),(bot,zb),(bot,-zb),(top*.2+bot*.8 if x>.30 else (top+bot)/2,-(zb*2.0 if x>.3 else zt)),(top-.05,-zt),(top-.012,-zt)]
        V+=[(x,y,z) for y,z in sec]
    q=9
    for i in range(n-1):
        for j in range(q): F.append((i*q+j,(i+1)*q+j,(i+1)*q+(j+1)%q,i*q+(j+1)%q))
    F+=[tuple(range(q)),tuple(range((n-1)*q,n*q))[::-1]]
    o=mesh(V,F,S,parent=R); o.data.set_sharp_from_angle(angle=rad(28)); return R
def brush(M,seed=3):
    R=empty(); rng=np.random.default_rng(seed)
    lathe(rprof([(1e-6,0),(.20,0),(.215,.02),(.205,.07),(.13,.16),(.105,.24),(.135,.36),(.20,.46),(.205,.52),(.16,.58),(1e-6,.58)],.03,8),M['horn'],parent=R)
    lathe(rprof([(1e-6,.56),(.175,.56),(.178,.60),(.165,.66),(.150,.66),(1e-6,.66)],.012),M['copper'],parent=R)
    c=bpy.data.curves.new('h','CURVE'); c.dimensions='3D'; c.bevel_depth=.0042; c.bevel_resolution=1; c.materials.append(M['hair'])
    for _ in range(3600):
        r=math.sqrt(rng.random()); g=rng.random()*2*pi; x,y=.142*r*cos(g),.142*r*sin(g); L=.60*(1-.30*r**2.6)+rng.normal(0,.008); k=1.0+.75*r; j=rng.normal(0,.009,2)
        s=c.splines.new('POLY'); s.points.add(4)
        for t,p in zip(np.linspace(0,1,5),s.points): f=1+(k-1)*math.sin(t*1.9)*.95; p.co=(x*f+j[0]*t,y*f+j[1]*t,L*t,1); p.radius=1-.65*t
    o=bpy.data.objects.new('h',c); o.location=(0,0,.62); link(o,R); return R
def comb(M,m='comb',L=1.75):
    R=empty(); pts=[(-L/2,.17),(L/2,.17),(L/2+.02,.10)]; w=.0; x=L/2
    top=smooth([(-L/2,.10),(-L/2+.06,.17),(0,.185),(L/2-.06,.17),(L/2,.10)],8,False)
    low=[(L/2,-.16),(L/2-.07,-.17)]; x=L/2-.07; i=0
    while x>-L/2+.09:
        p=.020 if x>0 else .034; g=p*.42
        low+=[(x-g*.15,.055),(x-g,.055),(x-g*1.1,-.17),(x-p,-.17)]; x-=p
    low+=[(-L/2,-.16)]
    shape(top+low,.05,M[m],.006,parent=R); return R
def jar(M):
    R=empty(); C=M['chrome']
    lathe(rprof([(1e-6,0),(.40,0),(.43,.03),(.43,1.52),(.40,1.56),(.405,1.60),(.385,1.60),(.375,1.55),(.395,1.50),(.395,.07),(1e-6,.07)],.018),M['glass'],parent=R)
    lathe(rprof([(1e-6,.075),(.388,.075),(.388,1.18),(1e-6,1.18)],.015),M['blue'],parent=R)
    lathe(rprof([(1e-6,1.62),(.44,1.62),(.45,1.66),(.43,1.72),(.20,1.80),(.10,1.83),(.07,1.86),(1e-6,1.86)],.02),C,parent=R); lathe(rprof([(.40,1.50),(.445,1.50),(.445,1.62),(.40,1.62)],.01),C,parent=R)
    cyl(.018,.16,C,parent=R,loc=(0,0,1.92)); sphere(.062,C,(0,0,2.03),R)
    for x,y,a,b,m in((-.12,.05,8,20,'comb'),(.10,.12,-6,-35,'ivory'),(.05,-.12,4,70,'comb')):
        c=comb(M,m,1.35); c.parent=R; c.location=(x,y,.78); c.rotation_euler=Euler((0,rad(90-a),0)); c.rotation_euler.rotate_axis('X',rad(b))
    text('HS CORTES',.105,M['enamel'],.002,parent=R,location=(0,-.436,.62),rotation_euler=(rad(90),0,0)) if False else None
    return R
def pole(M,t=0):
    R=empty(); C=M['chrome']
    m=mat('listra',(1,1,1),0,.3,1); n=m.node_tree; N=n.nodes; b=N['Principled BSDF']
    tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); at=N.new('ShaderNodeMath'); at.operation='ARCTAN2'; n.links.new(tc.outputs['Object'],sp.inputs[0]); n.links.new(sp.outputs[1],at.inputs[0]); n.links.new(sp.outputs[0],at.inputs[1])
    mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY_ADD'; mu.inputs[1].default_value=1/(2*pi); n.links.new(at.outputs[0],mu.inputs[0])
    mz=N.new('ShaderNodeMath'); mz.operation='MULTIPLY_ADD'; mz.inputs[1].default_value=-.72; mz.inputs[2].default_value=t+5; mz.name='t'; n.links.new(sp.outputs[2],mz.inputs[0]); n.links.new(mz.outputs[0],mu.inputs[2])
    fr=N.new('ShaderNodeMath'); fr.operation='FRACT'; n.links.new(mu.outputs[0],fr.inputs[0]); cr=N.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation='CONSTANT'; n.links.new(fr.outputs[0],cr.inputs[0])
    e=cr.color_ramp.elements; W=(.80,.88,1,1); e[0].position=0; e[0].color=W; e[1].position=.25; e[1].color=(.012,.088,.86,1)
    for p,c in((.5,W),(.75,(.012,.05,.30,1))): x=e.new(p); x.color=c
    n.links.new(cr.outputs[0],b.inputs['Base Color']); n.links.new(cr.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=.55
    cyl(.30,2.3,m,parent=R,b=.001); lathe([(.345,-1.16),(.345,1.16),(.335,1.16),(.335,-1.16),(.345,-1.16)],M['glass'],parent=R)
    for s in(1,-1):
        o=lathe(rprof([(1e-6,1.12),(.37,1.12),(.40,1.15),(.40,1.24),(.37,1.27),(.37,1.33),(.41,1.36),(.41,1.42),(.34,1.55),(.20,1.68),(.09,1.73),(.07,1.78),(1e-6,1.78)],.02,7),C,parent=R); o.rotation_euler=(0 if s>0 else pi,0,0)
        sphere(.115 if s>0 else .085,C,(0,0,s*(1.86 if s>0 else 1.83)),R)
        lathe([(.395+.018*cos(a),1.195*1+.03*sin(a)) for a in np.linspace(0,2*pi,17)],M['copper'],parent=R).rotation_euler=(0 if s>0 else pi,0,0)
    return R
def bowl(M):
    R=empty(); lathe(rprof([(1e-6,0),(.22,0),(.24,.03),(.24,.06),(.40,.16),(.50,.36),(.52,.50),(.50,.52),(.475,.50),(.45,.36),(.36,.20),(1e-6,.16)],.02,7),M['enamel'],parent=R)
    lathe([(.519+.008*cos(a),.500+.012*sin(a)) for a in np.linspace(0,2*pi,13)],M['copper'],parent=R)
    V=[];F=[];A,B=160,60
    for i in range(B+1):
        r=.462*i/B
        for k in range(A):
            a=2*pi*k/A; q=r/.462; sw=math.sin(a*1+q*13); z=.43+.24*(1-q**1.7)+.035*sw*q*(1-q**6)*1.6+.012*math.sin(3*a+9*q)*q*(1-q**4)
            V.append((r*cos(a)+.03*(1-q),r*sin(a),z))
    for i in range(B):
        for k in range(A): F.append((i*A+k,(i+1)*A+k,(i+1)*A+(k+1)%A,i*A+(k+1)%A))
    mesh(V,F,M['foam'],parent=R); return R
def luz_obj(t=(0,0,0),k=1):
    area((-3,3.2,2.2),t,1.6,1890*k,AMB,3.2); area((3.4,2.4,1.2),t,1.0,1302*k,AMB,3.0)
    area((-2.8,-3,3.4),t,1.8,170*k,WARM,2.4); area((3,-2.6,1),t,.3,70*k,COOL,3.6); area((0,-.4,4.6),t,2.4,130*k,WARM); area((.6,-4,-1.4),t,1.6,46*k,AMB); area((-1.2,-4.4,.8),t,.22,26*k,(1,1,1),3.4)
