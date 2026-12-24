"lib.py: letras (campo de distancia), renderizador em C++, redutor de ruido, curvas e cor de filme."
import os,ctypes as C,numpy as np,cv2
os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
AQ=os.path.dirname(os.path.abspath(__file__)); f4=np.float32
LETRAS='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzá'   # o mar de letras usa so as 52 primeiras
TH=int(os.environ.get('TH','4'))          # linhas de execucao por processo
E,GS=.80,192                      # meia-grade (em alturas de maiuscula) e resolucao do campo
BARRA,CEL,ARO,RODA,FILETE,DISCO,BRACO=range(len(LETRAS),len(LETRAS)+7)      # formas extras: cursor, celular e as pecas da engrenagem do site da THRDXI
KA,KR,KD,KB=.76/1.88,.76/.566,.70,1.52              # unidade da forma por unidade do site: aro, roda dentada, disco (raio 1), braco
OIDN=os.environ.get('OIDN','libOpenImageDenoise.so.2')      # vem junto com o pacote bpy (bpy/lib)
hexl=lambda h:np.array([(lambda c:c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in(1,3,5)],f4)
LIMA,CREME=hexl('#d7ff3c'),hexl('#f1efe3')
def sm(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
eo=lambda u,p=3:1-(1-np.clip(u,0,1))**p
ei=lambda u,p=3:np.clip(u,0,1)**p
def spline(K,t):                  # Hermite com tempos desiguais; K: linhas [t, valores...]
    K=np.asarray(K,float); n=len(K)
    if t<=K[0,0]: return K[0,1:].copy()
    if t>=K[-1,0]: return K[-1,1:].copy()
    i=int(np.searchsorted(K[:,0],t,side='right')-1); a,b=K[i],K[i+1]; h=b[0]-a[0]; u=(t-a[0])/h
    m1=0 if i==0 else (b[1:]-K[i-1,1:])/(b[0]-K[i-1,0])*h; m2=0 if i+1==n-1 else (K[i+2,1:]-a[1:])/(K[i+2,0]-a[0])*h
    return (2*u**3-3*u**2+1)*a[1:]+(u**3-2*u**2+u)*m1+(-2*u**3+3*u**2)*b[1:]+(u**3-u**2)*m2
def dentes(n,r,sinal=1):          # o mesmo perfil do site (thrdxi-site/src/three/modelos.ts)
    a=((np.arange(n)[:,None]+np.array([-.32,-.14,.14,.32]))*2*np.pi/n).ravel(); rr=np.tile([r-.08*sinal,r+.066*sinal,r+.066*sinal,r-.08*sinal],n); return np.stack([np.cos(a)*rr,np.sin(a)*rr],1)
def furos(n,r,raio): a=np.arange(n)*2*np.pi/n; return [(np.cos(x)*r,np.sin(x)*r,raio) for x in a]
def campo(cheio,vazado,lado,k):   # cheio/vazado: poligonos (n,2) ou circulos (x,y,r) em unidades do site
    N=4096; px=N/(2*E); m=np.zeros((N,N),np.uint8)
    for L,v in((cheio,255),(vazado,0)):
        for f in L:
            if isinstance(f,tuple): x,y,r=f; a=np.linspace(0,2*np.pi,721)[:-1]; f=np.stack([x+r*np.cos(a),y+r*np.sin(a)],1)
            cv2.fillPoly(m,[np.round((f*k+E)*px*16-8).astype(np.int32)],v,cv2.LINE_8,4)
    m=(m>127).astype(np.uint8); d=(cv2.distanceTransform(1-m,cv2.DIST_L2,cv2.DIST_MASK_PRECISE)-cv2.distanceTransform(m,cv2.DIST_L2,cv2.DIST_MASK_PRECISE))/px; return cv2.resize(d.astype(f4),(lado,lado),interpolation=cv2.INTER_AREA)
def atlas(ttf=AQ+'/fontes/bg800.ttf',cache=AQ+'/atlas.npz'):
    if os.path.exists(cache): z=np.load(cache); return z['sdf'],z['gz'],z['ext'],z['cen'],z['adv'],float(z['cap'])
    from fontTools.ttLib import TTFont
    from PIL import Image,ImageFont,ImageDraw
    from fontTools.pens.boundsPen import BoundsPen
    F=TTFont(ttf); gs=F.getGlyphSet(); cm=F.getBestCmap(); cap=F['OS/2'].sCapHeight or 700; N=1536; px=N/(2*E); S=[];X=[];CE=[];AD=[]
    for ch in LETRAS:
        g=cm[ord(ch)]; pen=BoundsPen(gs); gs[g].draw(pen); b=np.array(pen.bounds)/cap; lo,hi=b[:2],b[2:]; c=(lo+hi)/2
        im=Image.new('L',(N,N),0); ft=ImageFont.truetype(ttf,int(round(px*F['head'].unitsPerEm/cap))); ImageDraw.Draw(im).text((N/2-c[0]*px,N/2+c[1]*px),ch,font=ft,fill=255,anchor='ls'); m=(np.asarray(im)[::-1]>127).astype(np.uint8)
        d=(cv2.distanceTransform(1-m,cv2.DIST_L2,5)-cv2.distanceTransform(m,cv2.DIST_L2,5))/px
        S.append(cv2.resize(d.astype(f4),(GS,GS),interpolation=cv2.INTER_AREA)); X.append([(hi-lo)[0]/2+.004,(hi-lo)[1]/2+.004,.035]); CE.append(c); AD.append(F['hmtx'][g][0]/cap)
    y,x=np.mgrid[0:GS,0:GS]; x=(x+.5)/GS*2*E-E; y=(y+.5)/GS*2*E-E
    for hx,hy,r,b in((.115,.70,.05,.045),(.36,.735,.085,.022)):       # cursor; celular (9:18,4)
        q=np.stack([np.abs(x)-hx+r,np.abs(y)-hy+r]); d=np.hypot(*np.maximum(q,0))+np.minimum(q.max(0),0)-r; S.append(d.astype(f4)); X.append([hx+.002,hy+.002,b]); CE.append([0,0]); AD.append(2*hx)
    for c,v,lado,k,ex,b in(([(0,0,1.88)],[dentes(36,1.5,-1)]+furos(12,1.74,.045),1024,KA,(.765,.765),.012),([dentes(12,.5)],[(0,0,.13)]+furos(5,.28,.062),512,KR,(.765,.765),.026),([(0,0,1.90)],[(0,0,1.862)],1024,KA,(.772,.772),.006),([(0,0,1.)],[],256,KD,(.705,.705),.05),([np.array([[-.5,-.08],[.5,-.08],[.5,.08],[-.5,.08]])],[],256,KB,(.765,.125),.03)):
        S.append(campo(c,v,lado,k)); X.append([*ex,b]); CE.append([0,0]); AD.append(1)
    z=dict(sdf=np.concatenate([a.ravel() for a in S]).astype(f4),gz=np.array([len(a) for a in S],np.int32),ext=np.array(X,f4),cen=np.array(CE,f4),adv=np.array(AD,f4),cap=cap); np.savez(cache,**z); return z['sdf'],z['gz'],z['ext'],z['cen'],z['adv'],float(cap)
SDF,GZ,EXT,CEN,ADV,CAP=atlas(); GO=np.concatenate([[0],np.cumsum(GZ.astype(np.int64)**2)[:-1]]).astype(np.int64)
def forma(g): return SDF[GO[g]:GO[g]+int(GZ[g])**2].reshape(GZ[g],GZ[g])
def le(g,x,y): s=GZ[g]; a=forma(g); return a[np.clip(((np.asarray(y)+E)/(2*E)*(s-1)+.5).astype(int),0,s-1),np.clip(((np.asarray(x)+E)/(2*E)*(s-1)+.5).astype(int),0,s-1)]
def linha(txt,alt=1.,esp=.0):      # texto numa linha: indices, centros (x,y) com a linha de base em y=0, centrado em x; largura
    x=0.;G=[];P=[]
    for ch in txt:
        if ch==' ': x+=.30+esp; G.append(-1); P.append((x,0)); continue
        i=LETRAS.index(ch); G.append(i); P.append((x+CEN[i,0],CEN[i,1])); x+=ADV[i]+esp
    P=np.array(P); P[:,0]-=x/2; return np.array(G),P*alt,x*alt
def quat(eixo,ang): e=np.broadcast_to(np.asarray(eixo,f4),np.shape(ang)+(3,)); a=np.asarray(ang,f4)[...,None]/2; return np.concatenate([e*np.sin(a),np.cos(a)],-1).astype(f4)
def qmul(a,b): ax,ay,az,aw=np.moveaxis(a,-1,0); bx,by,bz,bw=np.moveaxis(b,-1,0); return np.stack([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz],-1).astype(f4)
def qrot(q,v): u=q[...,:3]; w=q[...,3:]; t=2*np.cross(u,v); return v+w*t+np.cross(u,t)
def qface(n,giro=0.):              # vira o +z da letra para a direcao n (letra em pe quando a parede e vertical)
    n=np.asarray(n,float); n=n/np.linalg.norm(n,axis=-1,keepdims=True); up=np.where(np.abs(n[...,1:2])>.92,[[0.,0.,-1.]],[[0.,1.,0.]]); x=np.cross(up,n); x/=np.linalg.norm(x,axis=-1,keepdims=True); y=np.cross(n,x); m=np.stack([x,y,n],-1); return qmul(qmat(m),quat((0,0,1),np.broadcast_to(giro,n.shape[:-1]).astype(f4)))
def qmat(m):
    m=np.asarray(m,float); t=np.stack([1+m[...,0,0]-m[...,1,1]-m[...,2,2],1-m[...,0,0]+m[...,1,1]-m[...,2,2],1-m[...,0,0]-m[...,1,1]+m[...,2,2],1+m[...,0,0]+m[...,1,1]+m[...,2,2]],-1); k=t.argmax(-1); s=np.sqrt(np.maximum(np.take_along_axis(t,k[...,None],-1)[...,0],1e-9))*2
    a,b,c=m[...,2,1]-m[...,1,2],m[...,0,2]-m[...,2,0],m[...,1,0]-m[...,0,1]; d,e,g=m[...,0,1]+m[...,1,0],m[...,0,2]+m[...,2,0],m[...,1,2]+m[...,2,1]; q=np.stack([np.stack([s/4,d/s,e/s,a/s],-1),np.stack([d/s,s/4,g/s,b/s],-1),np.stack([e/s,g/s,s/4,c/s],-1),np.stack([a/s,b/s,c/s,s/4],-1)],-2); return np.take_along_axis(q,k[...,None,None],-2)[...,0,:].astype(f4)
class Cena(C.Structure):
    _fields_=[(n,C.c_int) for n in 'W H spp th seed n ng gs nl tw thh nev'.split()]+[('eye',C.c_float*6),('tgt',C.c_float*6),('roll',C.c_float*2),('focal',C.c_float*2),('lente',C.c_float),('foco',C.c_float),('env',C.c_float*6),('piso',C.c_float*8),('E',C.c_float),('neb',C.c_float)]+[(n,C.c_void_p) for n in 'P0 P1 Q0 Q1 S0 S1 HZ C M G sdf ext L tela rgb alb nor rgbf aux GZ GO EV'.split()]
_l=None
def lib():
    global _l
    if _l is None: _l=C.CDLL(AQ+'/libletras.so'); _l.render.argtypes=[C.POINTER(Cena)]; _l.render.restype=None
    return _l
def luz(c,u,v,cor,dois=0): return [0,*c,*u,*v,*cor,dois,0,0]          # retangulo: centro, meia-largura, meia-altura, radiancia
def faixa_luz(c,a,cor,sa,sb): c=np.array(c,float); c/=np.linalg.norm(c); a=np.array(a,float); a-=c*(a@c); a/=np.linalg.norm(a); return [*c,*a,*np.cross(c,a),*cor,sa,sb]      # so o metal ve: direcao, eixo estreito, cor, larguras
def ponto(c,cor,raio=.05): return [1,*c,0,0,0,0,0,0,*cor,0,raio,0]
class Pecas:                       # junta grupos de letras: cada grupo guarda estado na abertura e no fechamento do obturador
    def __init__(s): s.g=[]
    def poe(s,G,P0,Q0,S0,cor,P1=None,Q1=None,S1=None,hz=.14,asp=.42,emi=0.,frente=0.,tela=0.):
        n=len(G); f=lambda a,k:np.broadcast_to(np.asarray(a,f4),(n,k) if k else (n,)).astype(f4); P0=f(P0,3);Q0=f(Q0,4);S0=f(S0,0); s.g.append((np.asarray(G,np.int32),P0,P0 if P1 is None else f(P1,3),Q0,Q0 if Q1 is None else f(Q1,4),S0,S0 if S1 is None else f(S1,0),f(hz,0),f(cor,3),np.stack([f(asp,0),f(emi,0),f(frente,0),f(tela,0)],1)))
    def junta(s):
        if not s.g: s.poe([BARRA],[[0,-1e3,0]],quat((0,1,0),0.)[None],1e-3,LIMA)      # cena vazia: peca invisivel fora do quadro
        return [np.ascontiguousarray(np.concatenate(a)) for a in zip(*s.g)]
def render(pc,W,H,cam,luzes,spp=6,seed=1,env=((.02,.02,.022),(.004,.004,.005)),piso=None,tela=None,th=None,frente=False,limpa=True,neb=0.,faixas=(),longe=0.):
    "cam: dict eye0,eye1,tgt0,tgt1,roll,focal,lente,foco. Devolve rgb limpo, aux (dist, cobertura, frente), rgb da frente"
    th=th or TH; G,P0,P1,Q0,Q1,S0,S1,HZ,CO,M=pc.junta(); z=Cena(); z.neb=neb; z.W,z.H,z.spp,z.th,z.seed,z.n,z.ng,z.gs,z.nl=W,H,spp,th,seed,len(G),len(GZ),GS,len(luzes)
    z.eye[:]=[*cam['eye0'],*cam['eye1']]; z.tgt[:]=[*cam['tgt0'],*cam['tgt1']]; z.roll[:]=np.broadcast_to(cam.get('roll',0.),2).tolist(); z.focal[:]=np.broadcast_to(cam['focal'],2).tolist(); z.lente=cam.get('lente',0.); z.foco=cam.get('foco',10.); z.env[:]=[*env[0],*env[1]]; z.piso[:]=[1,piso[0],*piso[1],piso[2],float(len(piso)>3),0] if piso else [0]*8; z.piso[7]=longe; z.E=E
    L=np.array(luzes,f4).reshape(-1,16); EV=np.array(faixas,f4).reshape(-1,14); z.nev=len(EV); o={k:np.zeros((H,W,4 if k=='aux' else 3),f4) for k in('rgb','alb','nor','aux')+(('rgbf',) if frente else ())}
    p=dict(P0=P0,P1=P1,Q0=Q0,Q1=Q1,S0=S0,S1=S1,HZ=HZ,C=CO,M=M,G=G,sdf=SDF,ext=EXT,L=L,GZ=GZ,GO=GO,EV=EV,**o);
    if tela is not None: tela=np.ascontiguousarray(tela.astype(f4)); p['tela']=tela; z.thh,z.tw=tela.shape[:2]
    for k,a in p.items(): setattr(z,k,a.ctypes.data)
    lib().render(C.byref(z))
    if limpa:
        o['rgb']=ruido(o['rgb'],o['alb'],o['nor'],th)
        if frente: o['rgbf']=ruido(o['rgbf'],o['alb'],o['nor'],th)
    return o['rgb'],o['aux'],o.get('rgbf')
_o=None
def ruido(rgb,alb,nor,th=None):
    global _o; th=th or TH
    if _o is None:
        l=C.CDLL(OIDN); V=C.c_void_p
        for n,r,a in(('NewDevice',V,[C.c_int]),('CommitDevice',None,[V]),('NewFilter',V,[V,C.c_char_p]),('CommitFilter',None,[V]),('ExecuteFilter',None,[V]),('ReleaseFilter',None,[V]),('SetFilterBool',None,[V,C.c_char_p,C.c_bool]),('SetDeviceInt',None,[V,C.c_char_p,C.c_int]),('SetDeviceBool',None,[V,C.c_char_p,C.c_bool]),('SetSharedFilterImage',None,[V,C.c_char_p,V,C.c_int]+[C.c_size_t]*5),('GetDeviceError',C.c_int,[V,C.POINTER(C.c_char_p)])):
            f=getattr(l,'oidn'+n); f.restype=r; f.argtypes=a
        d=l.oidnNewDevice(1); l.oidnSetDeviceInt(d,b'numThreads',th); l.oidnSetDeviceBool(d,b'setAffinity',False); l.oidnCommitDevice(d); _o=(l,d)
    l,d=_o; H,W=rgb.shape[:2]; out=np.empty_like(rgb); f=l.oidnNewFilter(d,b'RT')
    for n,a in((b'color',rgb),(b'albedo',alb),(b'normal',nor),(b'output',out)): l.oidnSetSharedFilterImage(f,n,a.ctypes.data,3,W,H,0,0,0)
    l.oidnSetFilterBool(f,b'hdr',True); l.oidnCommitFilter(f); l.oidnExecuteFilter(f); m=C.c_char_p(); e=l.oidnGetDeviceError(d,C.byref(m)); l.oidnReleaseFilter(f)
    if e: raise RuntimeError(m.value)
    return out
def camada(o,env,limpa=False):     # cor premultiplicada sem o fundo, cobertura (sem chuvisco) e distancia media do que foi atingido
    rgb,aux=o[0],o[1]; s=max(.6,rgb.shape[0]/1920*1.3); g=cv2.GaussianBlur(aux[...,:2],(0,0),s*1.6); a=aux[...,1]; z=np.where(a>.6,aux[...,0]/np.maximum(a,1e-4),np.where(g[...,1]>1e-5,g[...,0]/np.maximum(g[...,1],1e-5),1e6)); am=cv2.GaussianBlur(a,(0,0),s); p=(cv2.dilate(a,np.ones((3,3)))-cv2.erode(a,np.ones((3,3))))>.02; a=np.where(p,am,a)[...,None]
    return np.maximum(rgb-(1-a)*np.asarray(env,f4),0),a,z
def destom(y):                     # inverso de tom: cor de tela que, filmada, volta a ser y (sRGB 0..1)
    global _inv
    if '_inv' not in globals(): u=np.linspace(0,1,2049); c=u+(u*u*(3-2*u)-u)*.22; l=np.concatenate([np.linspace(0,1,1500),np.linspace(1.001,40,4000)]); _inv=(c,u,l*(1+l/16)/(1+l*.86),l)
    c,u,n,l=_inv; y=np.interp(np.clip(y,0,1),c,u); x=np.where(y<=.04045,y/12.92,((y+.055)/1.055)**2.4); L=np.maximum((x@np.array([.2126,.7152,.0722]))[...,None],1e-5); return (x*np.interp(L,n,l)/L).astype(f4)
def tom(x,expo=1.):               # curva de filme: ombro suave, preto firme; entrada linear, saida sRGB 0..1
    x=np.maximum(x*expo,0); l=(x@np.array([.2126,.7152,.0722],f4))[...,None]; n=l*(1+l/16)/(1+l*.86); x=x*(n/np.maximum(l,1e-5)); m=x.max(-1,keepdims=True); k=np.maximum(m-1,0)/(1+np.maximum(m-1,0)); x=x+(l*.5+.5-x)*k*.75; x=np.clip(x,0,1); y=np.where(x<=.0031308,x*12.92,1.055*np.power(np.maximum(x,1e-8),1/2.4)-.055); return y+(y*y*(3-2*y)-y)*.22
def borra(x,s):                   # desfoque grande e barato em escala reduzida
    k=max(1,int(s/6)); H,W=x.shape[:2]; a=cv2.resize(x,(max(1,W//k),max(1,H//k)),interpolation=cv2.INTER_AREA) if k>1 else x; a=cv2.GaussianBlur(a,(0,0),s/k,borderType=cv2.BORDER_REPLICATE); return cv2.resize(a,(W,H),interpolation=cv2.INTER_CUBIC) if k>1 else a
def brilho(x,limiar=1.,f=.18,s=(8,28,90)): b=np.minimum(np.maximum(x-limiar,0),12); return x+sum(np.maximum(borra(b,q*x.shape[0]/1920),0)*w for q,w in zip(s,(.55,.3,.15)))*f
def grava(p,y): cv2.imwrite(p,(np.clip(y[...,::-1],0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,2])
