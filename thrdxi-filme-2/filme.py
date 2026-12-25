"filme.py: junta as tres cenas num plano so. python filme.py PASTA LARGURA AMOSTRAS i0 i1 passo"
import sys,os,time,numpy as np,cv2
from lib import *
FPS=30; C1,C2=199,105; N=C1+C2+285                            # quadros: maquina, mosaico, celular + marca
def ceu(H): v=(np.arange(H,dtype=f4)[:,None]/H)[...,None]; return np.array([.0042,.005,.0075],f4)*(.45+1.5*v**2)
hO=.25/FPS                                                    # meia abertura: obturador de 180 graus
def _base(e,g): fw=(g-e)/np.linalg.norm(g-e); rt=np.cross(fw,[0,1,0]); rt/=np.linalg.norm(rt); return fw,rt,np.cross(rt,fw)
def raios(a,cor,e,g,f,P,forca,nuc=11.,vai=.62,n=56):           # luz atras da cena: clarao em P e feixes que atravessam as frestas (borrao radial do que nao esta coberto)
    H,W=a.shape[:2]; fw,rt,up=_base(e,g); q=P-e; z=max(float(q@fw),1.); cx,cy=(q@rt)/z*f*H+W/2,H/2-(q@up)/z*f*H; k=max(1,W//540); w,h=W//k,H//k; y,x=np.mgrid[0:h,0:w].astype(f4); d=np.hypot((x+.5)*k-cx,(y+.5)*k-cy)/(f*H/z)
    G=(np.exp(-(d/nuc)**2)*2.2+.16/(1+(d/(nuc*1.25))**2)**1.4)[...,None]*np.asarray(cor,f4)*forca; B=(G*(1-cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA)[...,None])).astype(f4); S=0; c=np.float32([cx/k,cy/k])
    for i in range(n): m=1-vai*(i+.5)/n; S=S+cv2.warpAffine(B,np.float32([[m,0,c[0]*(1-m)],[0,m,c[1]*(1-m)]]),(w,h),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP)*(.955**i)
    G,S=[cv2.resize(u.astype(f4),(W,H),interpolation=cv2.INTER_CUBIC) for u in(G,S/n)]; return G*(1-a)+np.maximum(S,0)*1.35
def maquina(t,W,H,spp):
    import cena1 as c
    e0,g0,f0=c.camera(t-hO); e1,g1,f1=c.camera(t+hO); tr=c.tremor(t); perto=t<1.9; f=(f0+f1)/2
    cam=dict(eye0=e0+tr,eye1=e1+tr,tgt0=g0+tr*.5,tgt1=g1+tr*.5,focal=(f0,f1),lente=.042*float(1-sm(1.66,1.88,t)),foco=float(np.linalg.norm(e0-np.array([g0[0],.5,111.]))) if perto else 60.)
    o=render(c.pecas(t,hO),W,H,cam,c.luzes(t),spp=spp,env=((.010,.011,.014),(.002,.002,.002)),piso=(-.05,(.004,.004,.0045),.4 if perto else .24,1) if t<5.95 else None,neb=170. if perto else 260.,faixas=c.faixas(t),longe=0. if perto else max(float(e0[2])+28.,8.)); L,a,z=camada(o,(.006,.0065,.008)); K=cv2.GaussianBlur(o[1][...,3],(0,0),1.)[...,None]
    R=L+ceu(H)*(1-K); fo=c.acende(t)
    if not perto: v=float(sm(5.3,6.2,t)); R=R+raios(a,np.array([1.,1.,.88])*(1-v)+LIMA*1.25*v,(e0+e1)/2+tr,(g0+g1)/2,f,np.array([0,c.mq.YC*float(sm(2.2,3.0,t))+12*v,-62.-10*v]),fo*(1+.5*v))
    return R
def mosaico(t,W,H,spp,esc=1.):
    import cena2 as c
    e0,g0,f0=c.camera(max(t-hO,0)); e1,g1,f1=c.camera(t+hO); tr=c.tremor(t); perto=1-float(sm(1.0,1.3,t))
    cam=dict(eye0=e0+tr,eye1=e1+tr,tgt0=g0+tr*.4,tgt1=g1+tr*.4,focal=(f0*esc,f1*esc),lente=.030*float(sm(.12,.5,t))*perto,foco=float(np.linalg.norm(e0-np.array([g0[0],.5,0]))))
    o=render(c.pecas(t,hO),W,H,cam,c.luzes(t),spp=spp,env=((.012,.013,.016),(.002,.002,.002)),piso=(-.05,(.004,.004,.0045),.4),neb=75.+400*(1-perto)); L,a,z=camada(o,(.007,.0075,.009)); return L+ceu(H)*(1-cv2.GaussianBlur(o[1][...,3],(0,0),1.))[...,None]
def _fx(t,ei):
    import cena1 as c; return [[*q[:9],*(np.array(q[9:12])*.42),*q[12:]] for q in c.BASE_FX]+c.corre(t,ei+.75,1.2,.11,4.)
def tela(t,lev):                                              # o que aparece no celular: o mosaico, que resolve no primeiro filme da THRDXI, e depois do Enter o site real
    import cena3 as c
    u=2 if lev or t>.8 else 3; TW,TT,Y0,AL,CEL_=360*u,752*u,56*u,640*u,5*u      # de perto a tela vai em resolucao cheia
    r=float(sm(c.E1+.02,c.E1+.26,t)); T=None; le_=lambda p,h:destom(cv2.cvtColor(cv2.resize(cv2.imread(p),(TW,h),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB)/255.)
    if r<1:
        T=np.zeros((TT,TW,3),f4); T[Y0:Y0+AL]=le_(f'{AQ}/f1/hd/{min(224+int(round(max(0,t-.66)*30)),275):04d}.png',AL)
        if t<RES[1]+.12:
            w,h=(TW//2,TT//2) if lev else (TW,TT); M=destom(np.clip(tom(brilho(np.nan_to_num(mosaico(C2/FPS+t,w,h,3,1280/1504*(.985+.015*float(sm(0,.2,t))))).astype(f4),1.1,.22)),0,1)); M=cv2.resize(M,(TW,TT),interpolation=cv2.INTER_CUBIC) if lev else M
            if not lev: M=np.maximum(M+(M-cv2.GaussianBlur(M,(0,0),.9))*AFIA*(1-float(sm(0,.3,t))),0)*IGUAL      # zoom, brilho e nitidez iguais aos do ultimo quadro da cena 2: o corte some
            ly,lx=np.mgrid[0:TT,0:TW]; ly=(ly-Y0)//CEL_; lx=lx*86//TW; a=np.random.default_rng(4).random((160,90))[np.clip(ly+12,0,159),lx]; hr=RES[0]+(RES[1]-RES[0])*np.clip(np.hypot((lx-43)/86*.9,(ly-46)/128)/.75*.85+.15*a,0,1); k=(t>hr)[...,None]; T=np.where(k,T,M)+LIMA*np.exp(-((t-hr)/.035)**2)[...,None]*k*1.1
    if r>0:
        i=min(max(int(round((t-c.E1-.10)*29)),0),61); S=le_(f'{AQ}/site/q/{i:03d}.jpg',TT); y=np.arange(TT)[:,None,None]/TT
        T=S if T is None else np.where(y>1-r,S,T*(1-.5*r))+LIMA*np.exp(-((y-(1-r))/.006)**2)*3
    return np.maximum(T,0).astype(f4)
IGUAL=.945; AFIA=1.8; RES=(.20,.62)                                                 # quando as letras da tela viram o filme de verdade
def celular(t,W,H,spp):
    import cena3 as c
    e0,g0,f=c.camera(t-hO if t>0 else 0); e1,g1,f=c.camera(t+hO); tr=c.tremor(t); T=tela(t,W<700) if t<c.GIRO+.42 else None; fo=float(np.linalg.norm(e0-np.array([0,1.,0 if t<c.GIRO else c.ZP])))-(c.ZP*.55 if .5<t<c.E1 else 0)
    cam=dict(eye0=e0+tr,eye1=e1+tr,tgt0=g0+tr*.4,tgt1=g1+tr*.4,focal=f,lente=.030*float(sm(.1,.8,t)),foco=fo); o=render(c.pecas(t,hO),W,H,cam,c.luzes(t,T),spp=spp,env=((.012,.013,.016),(.002,.002,.002)),piso=(-.05,(.004,.004,.0045),.4),tela=T,neb=75.+330*float(sm(c.EI-.02,c.EI+.12,t)),faixas=_fx(t,c.EI),longe=float(e0[2])-c.ZG+28. if t>c.EI else 0.); L,a,z=camada(o,(.007,.0075,.009)); R=L+ceu(H)*(1-cv2.GaussianBlur(o[1][...,3],(0,0),1.))[...,None]
    if t>c.EI: R=R+raios(a,np.array([1.,1.,.88]),(e0+e1)/2+tr,(g0+g1)/2,f,np.array([0,max(c.ygira(t),3.),c.ZG-62.]),c.acende(t))
    return R
def cartao(y,t):                                              # assinatura em 2D sobre a cena parada
    import cena3 as c
    from PIL import Image,ImageDraw,ImageFont
    H,W=y.shape[:2]; k=W/1080; esc=float(sm(c.EI+.05,c.EI+.7,t)); g=np.arange(H)[:,None,None]/H; y=y*(1-esc*.62*sm(.585,.70,g))
    for txt,ft,tam,yy,ini,cor in (('Aprenda a criar com IA.','bg700',66,1235,c.EI+.38,(.945,.937,.89)),('@thrdxi','bg700',44,1340,c.EI+.62,(.843,1.,.235))):
        u=float(eo((t-ini)/.45,3)) if t>ini else 0.
        if u<=0: continue
        F=ImageFont.truetype(f'{AQ}/fontes/{ft}.ttf',int(round(tam*k*4))); b=F.getbbox(txt); im=Image.new('L',(W*4,int(tam*k*8)),0); ImageDraw.Draw(im).text(((W*4-(b[2]-b[0]))/2-b[0],tam*k*1.2),txt,font=F,fill=255); m=cv2.resize(np.asarray(im),(W,im.size[1]//4),interpolation=cv2.INTER_AREA)/255.
        h=m.shape[0]; d=(1-u)*tam*k*1.25; m=cv2.warpAffine(m,np.float32([[1,0,0],[0,1,d]]),(W,h),flags=cv2.INTER_LINEAR); lim=int(tam*k*1.62); m[lim:]*=0 if u<1 else 1; m=(m*min(1,u*1.6))[...,None]; y0=int(yy*k-tam*k); y[y0:y0+h]=y[y0:y0+h]*(1-m)+np.array(cor)*m
    return y
def cena(i):
    if i<C1: return maquina,i/FPS
    i-=C1
    if i<C2: return mosaico,i/FPS
    return celular,(i-C2)/FPS
def quadro(i,W,H,spp):
    F,t=cena(i); x=F(t,W,H,spp); y=tom(brilho(np.nan_to_num(x).astype(f4),1.1,.24)); y=cartao(y,t) if F is celular and t>5.5 else y
    v=np.hypot(*np.meshgrid(np.linspace(-1,1,W)*.75,np.linspace(-1,1,H)*.9))[...,None]; y=y*(1-.22*sm(.55,1.35,v)); g=np.random.default_rng(i).normal(0,1,(H,W,1)); return np.clip(y+cv2.GaussianBlur(g,(0,0),.7)[...,None]*.0085*(.5+.5*np.sqrt(np.clip(y.mean(-1,keepdims=True),0,1))),0,1)
if __name__=='__main__':
    D,W,spp,a,b,p=sys.argv[1],*[int(x) for x in sys.argv[2:7]]; H=W*16//9; os.makedirs(D,exist_ok=True)
    for i in range(a,min(b,N),p):
        q=f'{D}/{i:04d}.png'
        if os.path.exists(q): continue
        t0=time.time(); y=quadro(i,W,H,spp); grava(q[:-4]+f'.{os.getpid()}.png',y); os.replace(q[:-4]+f'.{os.getpid()}.png',q); print(i,'%.1f'%(time.time()-t0),flush=True)
