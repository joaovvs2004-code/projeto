"""Filme THRDXI: tempo, disposicao das pecas, onda de domino e camera. Gera anim.npz para o Blender, a montagem e a trilha.
30 qps, 112.5 BPM: 16 quadros por tempo. A peca gira na aresta de baixo da frente; o contato entre vizinhas e exato (sem atravessar)."""
import numpy as np
from math import *
W_,H_,D_=4.4,5.4,.55      # largura, altura, espessura da peca
OBT=.22                   # meia abertura do obturador
PC,PA=3.2,1.9             # passo das tarefas e do campo
NC=8                      # tarefas
ROT=['E-mail','Planilha','Roteiro','Legenda','Post','Vídeo','Site','App']
FAN,CA,CF=24,50,101       # fileiras do leque, do campo do meio e do cartaz final
N=1+NC+FAN+CA+CF
X=np.zeros(N); X[1:NC+1]=PC*np.arange(1,NC+1); X[NC+1:]=X[NC]+2.7+PA*np.arange(N-NC-1)
HF=177.8; XF=X[-1]; XC=XF-5-HF/2    # altura e centro do quadro final
MX=(33,69,36)              # linhas de 'A IA faz.' (a partir do fim do leque) e corpo da letra
P=np.append(np.diff(X),PA)
# ---------- tempo: T[r] = quadro em que a fileira r encosta na r+1 ----------
T=np.zeros(N); T[:NC+1]=[48,64,80,96,112,120,128,136,144]
def _tempos(dm):
    k=np.arange(N-NC-1); dt=dm+(3.4-dm)*np.exp(-k/9.); return T[NC]+np.cumsum(dt)
a,b=.3,1.5
for _ in range(50):
    m=(a+b)/2; v=_tempos(m)[-1]; a,b=(m,b) if v<304 else (a,m)
T[NC+1:]=_tempos(m); DT=m
def fase(t): "posicao continua da frente: inteiro r+1 no instante T[r]"; return np.maximum(0,np.asarray(t,float)-T[-1])/DT+np.interp(t,np.concatenate([[T[0]-14],T]),np.arange(0,N+1).astype(float))
def xfrente(t): return np.interp(fase(t),np.arange(N+1),np.append(X,X[-1]+PA))
FC=np.arcsin(np.clip((P-D_)/H_,0,.999))
# meia coluna m: y = (m-M//2)*passo/2
WY=4.52; M=2*26+1; YM=(np.arange(M)-M//2)*WY/2
_g=np.random.default_rng(4); _r=np.cumsum(_g.normal(0,1,(N,M)),0); _r-=_r.mean(1,keepdims=True)
from scipy.ndimage import gaussian_filter
RUI=gaussian_filter(_g.normal(0,1,(N,M)),(5,1.0)); RUI*=.55/RUI.std()
RUI*=np.clip((np.arange(N)-NC-3)/10,0,1)[:,None]
CUR=5.5*(np.abs(YM)/YM.max())**1.8*np.clip((np.arange(N)-NC-FAN)/40,0,1)[:,None]     # o meio puxa a frente
LAG=CUR+RUI
def angulos(t):
    "phi[r,m] em radianos no instante t"
    f=np.zeros((N,M)); s=fase(t)-np.arange(N)[:,None]-LAG; u=np.clip(s,0,1)
    g=np.where(np.arange(N)[:,None]==0,u**2.4,u**1.5)*FC[:,None]
    f[-1]=np.where(s[-1]<=1,g[-1],np.minimum(FC[-1]+(s[-1]-1)*.35,pi/2-.02))
    for r in range(N-2,-1,-1):
        q=f[r+1]; c=q+np.arcsin(np.clip((P[r]*np.cos(q)-D_)/H_,-.999,.999)); f[r]=np.where(s[r]<=1,g[r],np.maximum(c,FC[r]))
    return f
# ---------- pecas do campo ----------
PE=[]
for r in range(NC+1,N):
    k=r-NC-1
    if k<FAN: ms=np.arange(-k,k+1,2)
    else: ms=np.arange(-24+(k%2),25,2) if k%2==0 else np.arange(-25,26,2)
    PE+=[(r,m+M//2) for m in ms]
PE=np.array(PE)
# ---------- texto digitado ----------
TXT='Você manda'; TL=[-9,2,5,8,10,13,17,20,23,27]      # quadro em que cada letra aparece
CORPO=5.95                                           # corpo da letra em unidades
def avancos():
    from fontTools.ttLib import TTFont
    f=TTFont('fontes/bg800.ttf'); c=f.getBestCmap(); h=f['hmtx']; u=f['head'].unitsPerEm; return np.array([h[c[ord(q)]][0]/u for q in TXT])*CORPO*.985
AV=avancos(); FOLGA=.62; XL=np.concatenate([[0],np.cumsum(AV)]); XL=XL-XL[-1]-FOLGA-D_      # x de cada letra; o cursor termina com o eixo em 0
def xcursor(t):
    "o cursor pula para depois da letra que acabou de sair"
    n=np.searchsorted(TL,t,side='right'); x=XL[np.minimum(n,len(TL))]+FOLGA+D_
    if n<=0: return x
    a=XL[n-1]+FOLGA+D_; k=np.clip((t-TL[n-1])/1.6,0,1); return a+(x-a)*(1-(1-k)**2)
def anda(t):   # balanco antes de cair (graus)
    return -4.2*np.exp(-((t-34.2)/2.6)**2)*(t<T[0]-14+6)
def aceso(t):  # brilho do cursor: pisca
    return .12 if 30.<=t<33 else 1.
# ---------- camera ----------
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
CK=dict(  # quadro: azimute, elevacao, distancia, lente, alvo relativo a frente, alvo y, alvo z
 az=[(0,-90),(30,-90),(48,-70),(66,-46),(90,-39),(128,-35),(150,-26),(174,-8),(206,0),(340,0)],
 el=[(0,1.2),(30,1.2),(48,10),(66,28),(90,38),(128,42),(150,44),(174,50),(202,60),(230,68),(260,84),(278,90),(340,90)],
 di=[(0,106),(28,106),(48,48),(66,19.5),(90,15.5),(128,15.5),(150,25),(174,62),(202,128),(230,176),(260,262),(272,271.6),(340,271.6)],
 le=[(0,100),(28,100),(48,64),(66,36),(90,30),(150,30),(174,36),(206,44),(240,53),(272,55),(340,55)],
 dx=[(0,-7.6),(26,-7.4),(48,-2.0),(66,-1.2),(90,-1.5),(128,-1.4),(150,0),(174,-3),(198,-19),(228,-26),(340,-26)],
 y=[(0,0),(66,0),(128,.2),(340,0)],
 z=[(0,2.45),(40,2.4),(66,2.2),(90,1.8),(150,1.2),(186,0),(340,0)])
_t=np.arange(-20,360,.25); _S={}
for k,v in CK.items():
    q=np.array(v,float); p=np.log(q[:,1]) if k in('di','le') else q[:,1]; c=PchipInterpolator(q[:,0],p,extrapolate=False)(np.clip(_t,q[0,0],q[-1,0])); c=gaussian_filter1d(c,18,mode='nearest'); _S[k]=np.exp(c) if k in('di','le') else c
_fr=np.where(_t<34,[xcursor(q) for q in _t],xfrente(_t)); _tx=gaussian_filter1d(_fr,22,mode='nearest')+_S['dx']
_w=np.clip((_t-227)/48,0,1); _w=_w*_w*(3-2*_w)        # a camera freia no quadro final enquanto a onda passa
_tx=_tx*(1-_w)+XC*_w; _tx=gaussian_filter1d(_tx,14,mode='nearest')
def camera(t):
    q={k:np.interp(t,_t,v) for k,v in _S.items()}; a,e=radians(q['az']),radians(q['el']); d=np.array([cos(e)*cos(a),cos(e)*sin(a),sin(e)]); u=np.array([-sin(e)*cos(a),-sin(e)*sin(a),cos(e)])
    al=np.array([np.interp(t,_t,_tx),q['y'],q['z']]); return al+d*q['di'],al,u,q['le'],q['di']
FIM_MOV=int(ceil(T[-1]+22))
if __name__=='__main__':
    print('fileiras',N,'pecas',len(PE),'passo final',round(DT,3),'quadros/fileira  T fim',round(T[-1],1),'XC',round(XC,1),'XF',round(XF,1),'ultimo quadro com movimento',FIM_MOV)
    s=np.arange(0,FIM_MOV+2); sub=np.stack([s-OBT,s,s+OBT],1); A=np.stack([[angulos(t)[PE[:,0],PE[:,1]] for t in l] for l in sub]).astype(np.float32)      # quadro x 3 x peca
    C0=np.array([[angulos(t)[:NC+1,M//2] for t in l] for l in sub]).astype(np.float32); C0[...,0]+=np.array([[radians(anda(t)) for t in l] for l in sub])
    cam=np.array([[np.concatenate([*camera(t)[:3],[camera(t)[3],camera(t)[4]]]) for t in l] for l in sub])
    np.savez_compressed('anim.npz',A=A,C=C0,cam=cam,xc=np.array([[xcursor(t) for t in l] for l in sub]),ac=np.array([[aceso(t) for t in l] for l in sub]),X=X,Y=YM,PE=PE,XL=XL,TL=np.array(TL),T=T,XC=XC,XF=XF,dims=np.array([W_,H_,D_]),FIM=FIM_MOV,fr=np.array([xfrente(t) for t in s]))
    print('angulo final do campo',round(degrees(A[-1,1].mean()),1),'min',round(degrees(A[-1,1].min()),1))
