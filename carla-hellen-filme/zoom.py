"Cena D/E: mergulho sem fim pelas fotos reais; cada foto vive num aro de ouro, e o proximo aro nasce na iris da foto. O ultimo aro e a logo"
import os,sys; import numpy as np,cv2; from math import *; from functools import lru_cache; from forma import sm,f32
D=os.path.dirname(os.path.abspath(__file__)); T0,PAS,TL,NF=306,36,414,3; C=540+860j; RH=495.; TX=1400; RT=TX*.40      # TX: lado da textura; RT: raio externo do aro nela
_x=np.concatenate([np.linspace(0,1,2000)[:-1],np.geomspace(1,40,2000)]); _f=lambda x:(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); _y=_f(_x*.62)
@lru_cache(None)
def foto(n):
    "foto real ampliada, sem os blocos do JPEG, com nitidez leve"
    i=cv2.imread(f'{D}/fotos/{n}_3x.png'); b=cv2.bilateralFilter(i,9,14,5); i=(i.astype(np.float32)*.35+b.astype(np.float32)*.65)/255; return np.clip(i+.30*(i-cv2.GaussianBlur(i,(0,0),2.2)),0,1)[...,::-1].copy()
def desfaz(i):
    "sRGB 0..1 -> luz de cena que a curva do filme (cena.tom) devolve igual: inversa exata, com a parte que preserva a cor"
    y=np.minimum(np.where(i<=.04045,i/12.92,((i+.055)/1.055)**2.4),.93).astype(np.float32); M=y.max(-1,keepdims=True); m=np.maximum(np.interp(M,_y,_x),1e-5).astype(np.float32); k=.38*M/m; x=y/np.maximum(M,1e-6)*m
    for _ in range(7): u=.62*x; n=u*(2.51*u+.03); d=u*(2.43*u+.59)+.14; x=np.clip(x-(.62*n/d+k*x-y)/(.3844*((5.02*u+.03)*d-n*(4.86*u+.59))/d**2+k),0,m)
    return x.astype(np.float32)
# foto: nome, centro e raio do recorte, alvo (centro da iris) e raio do alvo, giro de montagem do proximo aro, gira 180
FO=[('escuro',(362,430),352,(353,358),80,24,1,(1.19,.996,.848)),('dupla',(360,352),350,(495,452),41,-28,0,(1.12,.92,.90)),('verde',(312,640),312,(258,673),58,22,0,(1.12,.94,.80))]      # o ultimo campo e o ganho de cor: aproxima as fotos da luz dourada do 3D
@lru_cache(None)
def disco(i):
    "textura TX x TX em luz de cena da foto i (raio interno do aro = .90 RT)"
    n,c,R,_,_,_,inv,g=FO[i]; k=3; up=foto(n); s=R*k/(RT*.90); sg=-1 if inv else 1; M=np.float32([[sg*s,0,c[0]*k-sg*s*TX/2],[0,sg*s,c[1]*k-sg*s*TX/2]]); t=cv2.warpAffine(up,M,(TX,TX),flags=cv2.INTER_AREA|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REFLECT); y,x=np.mgrid[0:TX,0:TX]; r=np.hypot(x-TX/2+.5,y-TX/2+.5)/(RT*.90); return desfaz(t)*f32(g)*(1-.42*sm(.72,1.02,r))[...,None].astype(np.float32)
def alvo(i): n,c,R,a,ra,de,inv,_=FO[i]; q=complex(a[0]-c[0],a[1]-c[1])/R*(-1 if inv else 1)*.90; return q,R/ra/.90*1.0,radians(de)      # posicao em raios externos, K (raio ext atual / raio ext proximo), giro
KS=[alvo(i) for i in range(NF)]
OURO=np.array([[0,.012,.005,.002],[.10,.055,.020,.004],[.28,.26,.10,.014],[.50,.80,.36,.050],[.72,1.55,.86,.20],[.88,2.7,1.85,.66],[1.0,5.2,4.3,2.5],[1.4,9.0,8.0,5.6]],np.float32)
def metal(v): return np.stack([np.interp(v,OURO[:,0],OURO[:,k+1]) for k in range(3)],-1).astype(np.float32)
FA=[(.10,.20,1.05),(.72,.10,.70),(1.55,.30,.95),(2.70,.12,.62),(3.55,.26,1.10),(4.55,.10,.75),(5.35,.22,.90)]
_ex=np.linspace(-pi,pi,8193); _et=.10+sum(h*np.exp(-(np.abs((_ex-a+pi)%(2*pi)-pi)/w)**4) for a,w,h in FA)
def estudio(th,fase): "reflexo de estudio ao redor: faixas claras de larguras diferentes"; return np.interp((th-fase+pi)%(2*pi)-pi,_ex,_et).astype(np.float32)
_y0,_x0=np.mgrid[0:TX,0:TX].astype(np.float32); _r=np.hypot(_x0-TX/2+.5,_y0-TX/2+.5)/RT; _t=np.arctan2(-(_y0-TX/2+.5),_x0-TX/2+.5)
def _prep(esp=.10):
    "partes fixas do aro: cobertura, sombra e pesos dos chanfros"
    e=lambda a,b:np.clip((b-_r)*RT+.5,0,1)*np.clip((_r-a)*RT+.5,0,1); al=e(1-esp,1.); so=.62*np.exp(-np.maximum(_r-1.,0)/.055)*(_r>=.99)+.55*np.exp(-np.maximum((1-esp)-_r,0)/.050)*(_r<=1-esp+.01); B=np.zeros((TX,TX,4),np.float32); B[...,3]=np.maximum(al,so*(1-al)); i=np.where(al>0); q=(_r[i]-(1-esp))/esp; ext=sm(.70,.76,q); inn=1-sm(.20,.26,q); pe=(1-.55*np.exp(-((q-.235)/.03)**2))*(1-.45*np.exp(-((q-.73)/.03)**2))*(.80+.20*sm(0,.1,q))*(1-.25*sm(.93,1.,q)); return B,i,_t[i],ext,inn,1-ext-inn,pe,al[i][:,None]
_P=None
@lru_cache(5)
def aro(fase,su=0.):
    "aro de ouro chanfrado com sombra, premultiplicado RGBA; su: reflexo mais liso quando o aro esta pequeno"
    global _P; _P=_P or _prep(); B,i,th,ext,inn,fa,pe,al=_P; e=(lambda a,f:estudio(a,f)*(1-su)+su*(.58+.30*np.cos(a-f-.6)+.10*np.cos(2*a+1.)).astype(np.float32)) if su>0 else estudio; v=(e(th,fase)*ext+e(th+pi*.9,fase*1.25)*inn+(e(th+.8,fase*.7)*.62+.10)*fa)*pe; o=B.copy(); o[i[0],i[1],:3]=metal(v)*al; return o
# ---------- logo
@lru_cache(None)
def mono():
    "monograma CH redesenhado pelas medidas da logo (C fino com o lado esquerdo cheio, H de hastes largas e barra fina), com distancia exata ate a borda"
    s=3; n=1000*s; u=RT*.90/335.*1.28; X,Y=np.meshgrid((np.arange(n)+.5)/s,(np.arange(n)+.5)/s); X=((X-500)/u+497.).astype(np.float32); Y=((Y-500)/u+374.).astype(np.float32); x,y=X-440.5,Y-334.5; a,b=radians(36),radians(41.5)
    cc=np.minimum(np.minimum(72.5-np.hypot(x,y),np.hypot(x-4.1,y)-59.4),np.maximum(-y*cos(a)-x*sin(a),y*cos(b)-x*sin(b))); cx=lambda x0,x1,y0,y1:np.minimum(np.minimum(X-x0,x1-X),np.minimum(Y-y0,y1-Y)); d=np.maximum(np.maximum(cc,cx(496.5,518,342,486)),np.maximum(cx(603,626,342,486),cx(510,612,403.5,412)))*u
    gy,gx=np.gradient(d,1./s); m=np.clip(d*s+.5,0,1); f=lambda a:a.reshape(1000,s,1000,s).mean((1,3)); return f(m),f(np.clip(d,0,9)),f(gx*m),f(gy*m)
def monograma(fase):
    "cor do monograma so nos pontos em que ele existe"
    i,m,d,th,g=_mono(); bz=1-sm(4.2,5.6,d); face=.50+.30*np.sin(g*3.1+fase*1.5+.8)+.26*np.exp(-((g-(fase*.9)%5.2+2.6)/.17)**2); v=(.60+.42*np.cos(th-1.9-fase*.35)+.10*np.cos(2*th+fase))*bz+face*(1-bz); v=v*(1-.35*np.exp(-((d-4.9)/.7)**2)); return i,metal(v)*m[:,None],m[:,None]
@lru_cache(None)
def _mono(): m,d,gx,gy=mono(); i=np.where(m>0); return i,m[i],d[i],np.arctan2(gy[i],-gx[i]),((i[1]-500)*.75+(i[0]-500)*.66)/300.
_g=np.random.default_rng(12); _n=30000; _gr=1.02+_g.gamma(1.35,.50,_n); _ga=_g.uniform(0,2*pi,_n); _gf=_g.uniform(0,2*pi,(_n,2)); _gv=_g.normal(0,.016,(_n,2))+f32((.043,.030)); _gp=np.clip(.55+_g.gamma(1.6,.42,_n),.55,3.0); _gc=_g.random(_n)<.42
_KY,_KX=[a.ravel() for a in np.mgrid[-4:5,-4:5]]
def glitter(t,c,r,W,H,frente=None,parado=446):
    "purpurina preta com lantejoulas douradas e prateadas em volta do aro; acende na frente da onda e depois sossega"
    tt=min(t,parado)+9*(1-exp(-max(t-parado,0)/9.)); x=c.real+np.cos(_ga)*_gr*r; y=c.imag+np.sin(_ga)*_gr*r; b=np.maximum(np.cos(_gf[:,0]+tt*_gv[:,0])*np.cos(_gf[:,1]+tt*_gv[:,1]),0)**14*7.+.05
    if frente is not None: b=b+np.exp(-((_gr*r-frente+70)/75.)**2)*np.cos(_gf[:,0]*3)**2*6.
    b=b*np.exp(-np.maximum(_gr-1.10,0)/.80); k=np.where((x>5)&(x<W-6)&(y>5)&(y<H-6)&(b>.004))[0]; x,y,p=x[k],y[k],_gp[k]; cr=np.where(_gc[k,None],f32((1.30,.78,.27)),f32((.95,.93,.98)))*b[k,None]; xi,yi=np.round(x).astype(int),np.round(y).astype(int); o=np.zeros((H*W,3),np.float32)
    d=np.hypot(xi[:,None]+_KX-x[:,None],yi[:,None]+_KY-y[:,None]); w=np.clip(p[:,None]+.5-d,0,1); q=((yi[:,None]+_KY)*W+xi[:,None]+_KX).ravel(); z=w.ravel()>0
    for j in range(3): o[:,j]=np.bincount(q[z],(w*cr[:,j:j+1]).ravel()[z],H*W)
    return o.reshape(H,W,3)
_cob=np.clip((.905-_r)*RT+.5,0,1).astype(np.float32)[...,None]
@lru_cache(None)
def _carvao(): b=np.zeros((TX,TX,3),np.float32)+f32((.0125,.0120,.0125))*(1.25-.6*np.minimum(_r,1.2))[...,None]; a=(TX-1000)//2; b[a:a+1000,a:a+1000]*=(1-.6*cv2.GaussianBlur(mono()[0].astype(np.float32),(0,0),9))[...,None]; return np.dstack([b*_cob,_cob]).astype(np.float32)
@lru_cache(3)
def miolo(fase): "disco da logo: carvao com o monograma (RGBA)"; b=_carvao().copy(); i,c,m=monograma(fase); a=(TX-1000)//2; b[i[0]+a,i[1]+a,:3]=b[i[0]+a,i[1]+a,:3]*(1-m)+c; return b
@lru_cache(None)
def foto_a(m): return np.dstack([disco(m)*_cob,_cob]).astype(np.float32)
# ---------- tempo e geometria
def lam(t):
    u=(t-T0)/PAS; i=min(max(floor(u),0),NF); w=u-i
    if t>=TL: return float(NF)
    return i+w-.86*sin(2*pi*w)/(2*pi) if i<NF-1 else i+(w-.86*sin(2*pi*w)/(2*pi) if w<.5 else .5+(1-(1-(w-.5)/.5)**2.6)*.5*1.0)
RL=300.; CL=540+700j
def niveis(t):
    "posicao complexa e raio complexo (raio e giro) de cada aro na tela"
    L=lam(t); i=min(int(L),NF-1); w=L-i; q,K,de=KS[i]; fim=i==NF-1; rh1=RL if fim else RH; c1=CL if fim else C; S1=K*(rh1/RH)*np.exp(-1j*de); A=RH; B=q*A*S1; F=(C*S1-(c1-B)*1.)/(S1-1) if abs(S1-1)>1e-6 else C; S=np.exp(w*np.log(S1)); r={i:A*S}; c={i:F+(C-F)*S}
    for m in range(i,NF): q,K,de=KS[m]; c[m+1]=c[m]+q*r[m]; r[m+1]=r[m]/K*np.exp(1j*de)
    for m in range(i-1,-1,-1): q,K,de=KS[m]; r[m]=r[m+1]*K*np.exp(-1j*de); c[m]=c[m+1]-q*r[m]
    return c,r
def cola(o,tex,c,r,op=1.,cheio=False):
    "carimba a textura RGBA premultiplicada com centro c e raio externo complexo r; cheio: textura de disco (so ate .91 do raio)"
    H,W=o.shape[:2]; R=abs(r); al=R*(.91 if cheio else TX/2/RT)+1; x0,x1=max(int(c.real-al-1),0),min(int(c.real+al+2),W); y0,y1=max(int(c.imag-al-1),0),min(int(c.imag+al+2),H)
    if x1<=x0 or y1<=y0 or R<1.5: return
    s=R/RT; t=tex; k=1.
    while s*k<.62 and t.shape[0]>90: t=mip(t); k*=2
    g=1/(s*k)*np.exp(-1j*np.angle(r)); n=t.shape[0]; p=(x0-c.real)+1j*(y0-c.imag); z=p*g; M=np.float32([[g.real,-g.imag,z.real+n/2-.5],[g.imag,g.real,z.imag+n/2-.5]]); w=cv2.warpAffine(t,M,(x1-x0,y1-y0),flags=(cv2.INTER_CUBIC if s*k>1.15 else cv2.INTER_LINEAR)|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_CONSTANT); np.maximum(w,0,out=w); b=o[y0:y1,x0:x1]
    if op<1: w*=op
    b*=1-np.minimum(w[...,3:],1); b+=w[...,:3]
_mp={}
def mip(t):
    k=id(t)
    if k not in _mp:
        if len(_mp)>14: _mp.clear()
        n=t.shape[0]//2*2; _mp[k]=(t,cv2.resize(t[:n,:n],(n//2,n//2),interpolation=cv2.INTER_AREA))
    return _mp[k][1]
def fase(t): return .9+t*.052
def liso(r): return round(float(np.clip((330-abs(r))/200.,0,1))*16)/16
def entra(t,base,c0,r0):
    "antes do primeiro aro cheio: o aro nasce no reflexo do anel de luz do olho 3D (centro c0, raio externo r0)"
    H,W=base.shape[:2]; o=base.copy(); op=float(sm(T0-27,T0-13,t)); 
    if op<=0: return o
    c,r={0:complex(*c0)},{0:r0*np.exp(1j*radians(-34)*(1-float(sm(T0-27,T0-2,t))))}; fs=fase(t)
    for m in range(NF): q,K,de=KS[m]; c[m+1]=c[m]+q*r[m]; r[m+1]=r[m]/K*np.exp(1j*de)
    for m in range(NF+1):
        if abs(r[m])<2: break
        cola(o,foto_a(m) if m<NF else miolo(round(fs*1.6,4)),c[m],r[m],op if m==0 else 1.,True); cola(o,aro(round(fs+m*1.3,4),liso(r[m])),c[m],r[m],op if m==0 else 1.)
    return base*(1-op)+o*op if op<1 else o
def quadro(t,base=None,n=None,W=1080,H=1920):
    "base: ultimo quadro 3D (f270) em luz de cena, para o fundo do primeiro mergulho"
    ob=.27; v=abs(lam(t+ob)-lam(t-ob))*1.9; n=n or int(np.clip(ceil(v*560/1.6),1,28)); o=np.zeros((H,W,3),np.float32); p=t-TL; fs=fase(t if p<0 else TL+22*(1-exp(-p/22.))); rr=niveis(t)[1]; ar=[aro(round(fs+m*1.3,4),liso(rr[m])) for m in range(NF+1)]; mi=miolo(round(fs*1.6,4))
    for j in range(n):
        tt=t+((j+.5)/n-.5)*2*ob*(t<TL); c,r=niveis(tt); a=np.zeros((H,W,3),np.float32); ini=max([m for m in range(NF+1) if abs(r[m])*.88>hypot(max(c[m].real,W-c[m].real),max(c[m].imag,H-c[m].imag))] or [-1])
        if ini<0 and base is not None: s=r[0]/RH; g=1/s; z=-c[0]*g+C; M=np.float32([[g.real,-g.imag,z.real],[g.imag,g.real,z.imag]]); a[:]=cv2.warpAffine(base,M,(W,H),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
        for m in range(max(ini,0),NF+1):
            if abs(r[m])<2: break
            cola(a,foto_a(m) if m<NF else mi,c[m],r[m],1.,True); cola(a,ar[m],c[m],r[m])
        if tt>=TL-7:      # onda de brilho preto a partir do aro
            y,x=np.ogrid[0:H,0:W]; d=np.sqrt((x-c[NF].real)**2+(y-c[NF].imag)**2); R=abs(r[NF]); on=R*.99+1650*max(0,(tt-TL+5)/13.)**1.5; ex=np.clip((d-R*.985),0,1); k=(1-sm(on-150,on,d))*ex; so=(1-.75*(1-sm(on,on+190,d))*ex*min(1,max(0,(tt-TL+7)/4.))); gl=glitter(tt,c[NF],R,W,H,on if tt<TL+12 else None); a=(a*(1-k)[...,None]*so[...,None]+(gl+.0020)*(k**.5)[...,None]).astype(np.float32); cola(a,ar[NF],c[NF],r[NF])
        o+=a/n
    return o
if __name__=='__main__':
    from cena import tom; fs=eval(sys.argv[1]); e=int(sys.argv[3]) if len(sys.argv)>3 else 2; L=[]
    for t in fs: a=quadro(t,None); b=sum(cv2.GaussianBlur(np.minimum(a,30),(0,0),1080*s) for s in(.006,.022,.07))/3; i=(tom(a*.93+b*.07)*255).astype(np.uint8)[...,::-1]; L.append(cv2.resize(i,(1080//e,1920//e),interpolation=cv2.INTER_AREA))
    cv2.imwrite(sys.argv[2],np.hstack(L))
