"Composicao por quadro (linear). Cada funcao devolve float32 1920x1080x3."
import os
from comum import *
import tipo, cena4 as C4
COB=np.array([.0125,.092,.88]); PRE=np.array([.0045,.0065,.0125]); TAL=np.array([.86,.92,1.0])*.92; CLA=np.array([.21,.42,1.0])
YY,XX=np.mgrid[0:H,0:W].astype(np.float32)
bl=lambda im,s:cv2.GaussianBlur(im,(0,0),s)
def bl4(a,s): "desfoque largo em 1/4"; q=cv2.resize(a,(W//4,H//4),interpolation=cv2.INTER_AREA); return cv2.resize(bl(q,s/4),(W,H),interpolation=cv2.INTER_LINEAR)
def desloca(a,dx,dy): return cv2.warpAffine(a,np.float32([[1,0,dx],[0,1,dy]]),(W,H),flags=cv2.INTER_LINEAR)
def _uni(seed,esc=2,b=.7):
    g=np.random.default_rng(seed).random((H//esc,W//esc)).astype(np.float32); g=bl(g,b); o=np.empty(g.size,np.float32); o[np.argsort(g.ravel())]=np.linspace(0,1,g.size); return cv2.resize(o.reshape(g.shape),(W,H),interpolation=cv2.INTER_LINEAR)
_C={}
def cache(k,fn):
    if k not in _C: _C[k]=fn()
    return _C[k]
def ferr(d,f):
    p=f'{d}/{int(f):04d}.exr'
    if not os.path.exists(p): return None
    a=exr(p); a=np.nan_to_num(a,posinf=50,neginf=0); a[...,0]=np.minimum(a[...,0],a[...,1]*1.02)
    if d=='k1' and 32<f<40: k=float(sm(32,36,f)); a[...,0]=np.minimum(a[...,0],a[...,2]*(1.1-.72*k)); a[...,1]=np.minimum(a[...,1],a[...,2]*(1.05-.43*k))      # fora de foco: so azul
    return cv2.resize(a,(W,H),interpolation=cv2.INTER_CUBIC) if a.shape[0]!=H else a
PAL=[('DO',640,430),('DEGRADÊ',560,270),('AO',640,430),('PEZINHO',540,270)]; Y0,Y1=318,C4.BASE_Y
def letras4(i,t):
    "largura troca de letra para letra a cada batida; o bloco nao muda"
    txt,wg,esc=PAL[i]; n=len(txt); a=t-(280+20*i); j=np.arange(n)/(n-1); rel=1+.95*np.cos(np.pi*j)*float(mola(a,.42,.20))-.55*np.cos(np.pi*j*(1 if n==2 else 2))*float(mola(a-10,.42,.24))
    return tipo.palavra(txt,wg,esc,y0=Y0,y1=Y1,larg=948,rel=np.maximum(rel,.12),ss=2)[0]
def parede(cor,t,x0=430,y0=700,forca=1.):
    r=np.sqrt(((XX-x0)/900)**2+((YY-y0)/1150)**2); k=(1.18-.62*sm(.05,1.35,r))[...,None]*forca; return (cor*k).astype(np.float32)
def s4(f,d='k4'):
    i=int((f-280)//20); u=f-(280+20*i); az=i%2==1; m=letras4(i,f); T=ferr(d,f)
    bg=parede(COB if az else PRE*1.6,f); 
    if not az: bg=bg+(np.array([.0025,.013,.095])*np.exp(-(((XX-540)/620)**2+((YY-950)/820)**2))[...,None]).astype(np.float32)
    if i==1:      # degrade: o cabelo raleia de baixo para cima enquanto a maquina passa
        a=float(eo(u/11,2.2)); dn=1-.93*a*sm(Y0+.24*(Y1-Y0),Y1-10,YY); q=cache('u1',lambda:_uni(4)); m=m*cl((dn-q)/.07+.5)
    if i==3:      # pezinho: borda com fio solto ate a navalha passar
        x=C4.px(C4.ponta(f),0)[0]; q=cache('u3',lambda:_uni(9)); s=bl(m,7.); ra=cl((s-.10-.62*q)/.10+.5); lim=sm(-26,6,XX-x); m=np.maximum(m*(1-lim),ra*lim) if x>-80 else ra
    cor=[COB*1.05,PRE*1.2,TAL*.80,PRE*1.2][i]; lt=parede(cor,f,forca=1.0); o=bg*(1-m[...,None])+lt*m[...,None]
    if i==3 and x>40:     # risco da navalha
        lar=2.6; ln=np.exp(-((YY-(Y1+17))/lar)**2)*sm(0,3,x-XX)*sm(20,60,XX); br=np.exp(-np.maximum(x-XX,0)/150)*(XX<x); o=o*(1-ln[...,None])+ln[...,None]*(TAL*(.85+2.6*br[...,None])); o=o+(np.exp(-(((XX-x)/60)**2+((YY-Y1-17)/26)**2))*1.1)[...,None]*CLA
    if T is not None:
        al=T[...,3].copy(); sh=desloca(bl4(al,26),44,62)*.62+desloca(bl4(al,9),14,20)*.25; o=o*(1-np.clip(sh,0,.86)[...,None]); o=sobre(o,T)
    return o.astype(np.float32)
def acaba(o,f,exp=1.,gr=.013,blo=.10):
    "brilho espalhado, vinheta, curva e grao"
    b=np.maximum(o-1.0,0); b=np.minimum(b,14); q=cv2.resize(b,(W//4,H//4),interpolation=cv2.INTER_AREA); g=(bl(q,5)*.55+bl(q,16)*.30+bl(q,48)*.15); o=o+cv2.resize(g,(W,H),interpolation=cv2.INTER_LINEAR)*blo*np.array([.80,.92,1.25],np.float32)
    v=1-.20*sm(.72,1.35,np.sqrt(((XX-W/2)/(W/2))**2*.55+((YY-H/2)/(H/2))**2*.75)); s=tom(o*v[...,None],exp); n=np.random.default_rng(int(f)*7+3).normal(0,1,(H,W)).astype(np.float32); n=n*.75+bl(n,1.1)*1.1; l=s.mean(-1,keepdims=True); return np.clip(s+n[...,None]*gr*(.35+.65*np.sqrt(np.clip(l*(1-l)*4,0,1))),0,1).astype(np.float32)
def grava(p,s): cv2.imwrite(p,(s[...,::-1]*255+.5).astype(np.uint8))
# ---------- cenas 5 e 6: parede com o azul da pagina, letreiro atras da cadeira
import cena5 as C5
_P=[(0.,(.062,.215,1.16)),(.22,(.024,.135,1.03)),(.46,(.0085,.060,.62)),(.74,(.0030,.016,.17)),(1.,(.0012,.0040,.024)),(1.5,(.0008,.0022,.010))]
def glow(cx,cy,raio):
    r=np.sqrt(((XX-cx)/raio)**2+((YY-cy)/(raio*1.12))**2); return np.stack([np.interp(r,[p for p,_ in _P],[c[k] for _,c in _P]) for k in range(3)],-1).astype(np.float32)
BX0,BX1,BY0,BY1=66,1014,268,884      # bloco do letreiro
def senta(f):
    "SENTA enche a linha em 410; em 420 aperta e entra AI"
    if f<408.6: return None
    a=f-408.6; b=f-418.6; txt='SENTA AÍ'; n=5; rel=np.ones(8)
    on=float(eo(b/7,3)) if b>0 else 0.
    j=np.arange(5)/4; rel[:5]=1+.9*np.cos(np.pi*j)*float(mola(a,.42,.22))-.35*np.cos(np.pi*j)*float(mola(b,.42,.22))
    L1,w1=tipo.ajusta('SENTA',600,rel[:5],BX1-BX0,258,BY1-BY0); 
    if b<=0: return tipo.pinta(L1,W,H,BX0,BY1)
    LT=BX1-BX0; w5=LT-on*(LT*.315); L1,w1=tipo.ajusta('SENTA',600,rel[:5],w5,258,BY1-BY0); r2=np.array([1+.5*float(mola(b,.42,.22)),1]); w2=max(LT-w1-78,30); L2,w2=tipo.ajusta('AÍ',600,r2,w2,258,BY1-BY0); return np.maximum(tipo.pinta(L1,W,H,BX0,BY1),tipo.pinta(L2,W,H,BX1-w2,BY1)*float(b>1.2))
def letreiro(f):
    "HS abre de estreito para largo; CORTES logo atras"
    u=f-479; o1=float(1-(1-eo(u/9,3))-0) ; LT=BX1-BX0; h1,h2=384,204; k=1-.94*float(1-eo(u/10,3.4))+.035*float(mola(u-8,.5,.3))*(u>8); k2=1-.94*float(1-eo((u-10)/10,3.4))+.035*float(mola(u-18,.5,.3))*(u>18); M_=np.zeros((H,W),np.float32)
    def lin(t,wg,esc,h,k,base):
        L,w=tipo.ajusta(t,wg,np.ones(len(t)),LT,esc,h,.045); Q=[]
        for l in L: Q.append([np.stack([(q[:,0]-w/2)*k,q[:,1]],1) for q in l])
        return tipo.pinta(Q,W,H,540,base)
    if u>0: M_=lin('HS',800,388,h1,max(k,.01),BY0+h1)
    if u>10: M_=np.maximum(M_,lin('CORTES',800,204,h2,max(k2,.01),BY1))
    return M_
def arc(txt,wg,tam,cx,base,sel='c'):
    "linha de texto em Archivo ou Anybody estatica, mascara suave"
    from letras import contornos
    P,w,_=contornos(txt,wg); L=[[p*tam for p in P]]; return tipo.pinta(L,W,H,cx-w*tam/2,base)
def s5(f,d='k5',base=None):
    "360-479 e, com base (quadro parado), o cartao final"
    T=base if base is not None else (ferr(d,f) if f<459 else parada(f,d)); D,z,h=C5.cam(f)
    if f<C5.TROCA:
        bg=np.zeros((H,W,3),np.float32)+PRE*.15; bg+=(np.array([.0010,.0045,.030])*np.exp(-(((XX-540)/520)**2+((YY-900)/760)**2))[...,None]*float(sm(362,392,f))).astype(np.float32)
    else:
        g=C5.acende(f); esc=C5.FPX/(D+C5.YP)/(C5.FPX/(5.0+C5.YP)); bg=glow(540,h-(1143-800)*esc,900*esc)*g
        m=senta(f); kk=.04*max(0.,(f-438)/42.)**2      # avanco lento que carrega o recuo do 480
        if kk>0: T=_empurra(T,1+kk,540,1143); m=_empurra(m,1+.6*kk,540,1143)
        if m is not None: lt=TAL*(1.02+.9*float(np.exp(-max(0,f-408.6)/4))); bg=bg*(1-m[...,None])+lt*m[...,None]
    if T is None: return bg
    if f<392: T=T*np.float32([1,1,1,0])*(1+1.7*(1-float(sm(361,390,f))))+T*np.float32([0,0,0,1])      # silhueta visivel tambem em tela de celular
    return sobre(bg,T).astype(np.float32)
def _empurra(im,k,cx=540,cy=1143): return im if abs(k-1)<1e-5 else cv2.warpAffine(im,np.float32([[k,0,cx*(1-k)],[0,k,cy*(1-k)]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def _fig(k,fn): return cache(k,fn)
def parada(f,d='k5'):
    "cadeira parada com o reflexo correndo: mistura quadros vizinhos (459 a 472), um a cada 11"
    p=max(0.,(f-459)/11.); i=min(int(p),12); k=float(sm(0,1,p-i)); g=lambda n:cache(f'{d}{n}',lambda:ferr(d,n)); a,b=g(459+i),g(460+i); [_C.pop(f'{d}{n}',None) for n in range(459,459+i)]
    if a is None or b is None: return next(x for x in(a,b,ferr(d,459)) if x is not None)
    return a*(1-k)+b*k
def s6(f,T=None,d='k7'):
    "cartao final: o HS bate, a camera recua (480-502) e a cadeira fica parada com o reflexo correndo"
    u=f-479; T=(ferr(d,f) if f<503 else parada(f,d)) if T is None else T; D,z,h=C5.cam(f); q=(D-5)/3.6
    z=float(sm(500,625,f)); bg=glow(540,h-343+58*q,900-70*q)*(1+.45*float(np.exp(-u/4.5))*(u>=0))
    m=letreiro(f) if u<40 else _fig('letr',lambda:letreiro(620)); s=np.zeros_like(m); xs=-500+(f-556)*105.; s=np.exp(-(((XX+YY*.35)-xs-300)/90)**2) if 545<f<580 else s
    lt=TAL*(1.02+1.0*float(np.exp(-max(0,u)/4))+.8*s[...,None]); o=bg*(1-m[...,None])+lt*m[...,None]
    o=sobre(o,_empurra(T,1+.03*z,540,h)); g=float(eo((f-483)/13,2.0)); gr=sm(1335,1470,YY)*.975*g; o=o*(1-gr[...,None])+PRE*.35*gr[...,None]
    def sobe(mask,t0,base,alt):
        k=float(eo((f-t0)/11,3.6))
        if k<=0: return np.zeros((H,W),np.float32)
        d=(1-k)*(alt+30); r=desloca(mask,0,d) if d>.05 else mask; return r*(YY<base+18)
    a=_fig('l1',lambda:arc('Agende no direct','arc_650.ttf',46,540,1442)); b=_fig('l2',lambda:arc('@hs.cortes','any_ext.ttf',72,540,1546))
    o=o+(TAL*.92-o)*sobe(a,499,1442,60)[...,None]; o=o+(TAL*1.05-o)*sobe(b,507,1546,100)[...,None]
    return cv2.warpAffine(o.astype(np.float32),np.float32([[1,0,0],[0,1,-40*q]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT_101)      # sobe com o recuo: o @ fica acima da legenda do Reels

# ---------- cenas 1, 2 e 3: camadas do rasterizador de fios + ferramentas do Cycles
def camada(d,f,s=''):
    p=f'{d}/{int(f):04d}{s}.npy'; b=p.replace(d+'/',d+'b/'); p=b if (d=='r1' and f>=40 or d=='r3' and f>=240) and os.path.exists(b) else p; return np.load(p).astype(np.float32) if os.path.exists(p) else None
def sombra(o,al,dx,dy,larga,curta): "sombra macia da ferramenta sobre o fundo"; return o*(1-np.clip(desloca(bl4(al,30),dx,dy)*larga+desloca(bl4(al,10),dx*.4,dy*.35)*curta,0,.78)[...,None])
def s1(f,k='k1'):
    "HS raspado no cabelo: campo de fios, maquina, fios soltos na frente"
    b=camada('r1',f).copy()
    if f>=40: b[...,:3]*=(1-.97*(1-sm(4,30,YY))*(1-sm(50,180,np.minimum(XX,W-XX))))[...,None]      # canto de cima: fim do campo de cabelo
    bg=np.zeros((H,W,3),np.float32)+PRE*.25+(np.array([.0016,.0075,.050])*np.exp(-(((XX-600)/760)**2+((YY-560)/640)**2))[...,None]).astype(np.float32)
    o=sobre(bg,b); T=ferr(k,f); o=sobre(o,T) if T is not None else o; F=camada('r1',f,'_f'); return (sobre(o,F) if F is not None else o).astype(np.float32)
def s3(f,k='k3'):
    "BARBA em espuma; parada antes de 196"
    o=camada('r3',160 if f<196 else f)[...,:3]; T=ferr(k,f)
    return (sobre(sombra(o,T[...,3],24,40,.42,.20),T) if T is not None else o).astype(np.float32)
def s2(f,k='k2'):
    "CORTE: cortina de fios sobre fundo preto; depois do corte revela a cena 3"
    c=camada('r2',f); a=c[...,3]
    if f<156: bg=np.zeros((H,W,3),np.float32)+PRE*.25+(np.array([.0014,.0065,.045])*np.exp(-(((XX-540)/640)**2+((YY-960)/820)**2))[...,None]).astype(np.float32)
    else:
        bg=s3(f); sh=desloca(bl4(a,26),18,34)*.55; bg=bg*(1-np.clip(sh,0,.8)[...,None])*(.30+.70*float(sm(158,172,f)))      # a cortina tapa a luz ate cair
    o=sobre(bg,c); T=ferr(k,f)
    if T is None: return o.astype(np.float32)
    return sobre(sombra(o,T[...,3],26,58,.55,.22),T).astype(np.float32)
