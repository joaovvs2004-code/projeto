"maquina.py: a engrenagem do site da THRDXI em tamanho de predio, com tres estagios em fila. As letras do mar voam e montam o primeiro; depois ele vira metal e gira."
import numpy as np
from lib import *
rng=np.random.default_rng(5)
SC=12.; YC=21.; PASSO=9.5; C0=np.array([0.,YC,0.])            # metros por unidade do site, altura do eixo, distancia entre estagios
ACO=np.array([.50,.505,.53]); CROMO=np.array([.80,.79,.76]); ESCURO=np.array([.17,.17,.185])
# ---- tempo do mundo: anda solto, quase para dentro da maquina e dispara na saida
def relogio(t0,marcas):           # marcas: [t, velocidade]; devolve a integral
    T=np.linspace(0,9,1801); v=np.interp(T,*np.array(marcas,float).T); I=np.concatenate([[0],np.cumsum((v[1:]+v[:-1])/2*np.diff(T))]); I-=np.interp(t0,T,I); return lambda t:np.interp(t,T,I)
def giros(w,k,ap):                # estagio k no tempo do mundo w; ap: hora do mundo em que a fresta dele fica no alto (a camera passa ali)
    c=np.pi/6+[.22,-.62,.50][k]*(w-ap); r=[-.30,.42,-.36][k]*w; return c,r,4*c-3*r,3*r-2*c      # braco, aro, sol, planetas
Z=lambda a:quat((0,0,1),np.asarray(a,float))
ESP=dict(aro=.21,sol=.25,pla=.18)                             # meia espessura, em unidades do site
def solidos(k,w,ap,corpo=1.):     # lista de (forma, centro, giro, escala, meia espessura, cor, aspereza, emissao, tipo)
    c,r,s,p=giros(w,k,ap); z0=-PASSO*k; O=C0+[0,0,z0]; o=[]; e=lambda F:SC/F
    o.append((ARO,O,Z(r),e(KA),ESP['aro']*KA*corpo,ACO,.30,0.,2)); o.append((FILETE,O+[0,0,ESP['aro']*SC*corpo],Z(0.),e(KA),.010,LIMA,.4,3.2*corpo,0))
    o.append((RODA,O,Z(s),e(KR),ESP['sol']*KR*corpo,LIMA*.86,.34,.42*corpo,0))
    for j in range(3):
        a=c+j*2*np.pi/3; P=O+np.array([np.cos(a),np.sin(a),0])*SC; o.append((RODA,P,Z(p+2*j*2*np.pi/3-np.pi/12),e(KR),ESP['pla']*KR*corpo,CROMO,.27,0.,2))
        o.append((DISCO,P,Z(0.),.125*SC/KD,.39*KD/.125*corpo,ESCURO,.30,0.,2)); o.append((DISCO,P+[0,0,.36*SC*corpo],Z(0.),.2*SC/KD,.03*KD/.2,ESCURO,.30,0.,2)); o.append((BRACO,O+np.array([np.cos(a)/2,np.sin(a)/2,.37*corpo])*SC,Z(a),e(KB),.035*KB,ACO*.8,.30,0.,2))
    o.append((DISCO,O+[0,0,.38*SC*corpo],Z(0.),.24*SC/KD,.06*KD/.24,ESCURO,.30,0.,2)); o.append((DISCO,O+[0,0,.45*SC*corpo],Z(0.),.1*SC/KD,.012*KD/.1,LIMA,.4,5.*corpo,0)); return o
# ---- letras: cobrem as faces do primeiro estagio, presas a cada peca
def espalha(f,k,raio,folga,seed): # pontos bem distribuidos dentro da forma; tudo em unidades do site
    r=np.random.default_rng(seed); q=r.uniform(-1.95 if f==ARO else -.6,1.95 if f==ARO else .6,(90000 if f==ARO else 24000,2)); q=q[le(f,q[:,0]*k,q[:,1]*k)/k<-folga]; cel={}; o=[]
    for a in q:                   # Poisson por grade
        i,j=int(np.floor(a[0]/raio)),int(np.floor(a[1]/raio))
        if all((a[0]-b[0])**2+(a[1]-b[1])**2>raio*raio for u in(-1,0,1) for v in(-1,0,1) for b in cel.get((i+u,j+v),())): cel.setdefault((i,j),[]).append(a); o.append(a)
    return np.array(o)
_a=espalha(ARO,KA,.0415,.012,1); _s=espalha(RODA,KR,.0415,.010,2); _p=[espalha(RODA,KR,.0415,.010,3+j) for j in range(3)]; _s=_s[np.hypot(*_s.T)>.26]; _p=[a[np.hypot(*a.T)>.21] for a in _p]
LX=np.concatenate([_a,_s,*_p]); LP=np.concatenate([np.full(len(_a),0),np.full(len(_s),1),*[np.full(len(a),2+j) for j,a in enumerate(_p)]]); NL=len(LX)
LG=rng.integers(0,26,NL); LS=.0415*SC*rng.uniform(.92,1.12,NL); LR=rng.normal(0,.12,NL)+rng.choice([0,np.pi/2,-np.pi/2],NL,p=[.7,.15,.15]); LA=rng.uniform(0,1,NL)
LH=np.choose(LP,[ESP['aro'],ESP['sol'],*[ESP['pla']]*3])*SC   # altura da face
COR=np.where((LP==1)[:,None],LIMA*.95,CREME*.80)
def alvo(w,ap,corpo=1.):          # posicao e giro de cada letra na maquina
    c,r,s,p=giros(w,0,ap); a=np.choose(LP,[r,s]+[p+2*j*2*np.pi/3-np.pi/12 for j in range(3)]); f=c+(LP-2)*2*np.pi/3; o=np.where((LP>=2)[:,None],np.stack([np.cos(f),np.sin(f)],1),0.)
    x=np.stack([np.cos(a)*LX[:,0]-np.sin(a)*LX[:,1],np.sin(a)*LX[:,0]+np.cos(a)*LX[:,1]],1); return np.concatenate([(o+x)*SC,(LH*corpo+.03)[:,None]],1)+C0,Z(a+LR)
