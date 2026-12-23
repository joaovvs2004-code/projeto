"""Cabeca de busto esculpida em campo de distancia (cm). x = lado esquerdo do modelo, y = frente do rosto, z = cima. Origem na altura do ouvido, no meio da cabeca.
Gera cabeca.npz: malha (V,N,F,AO), grade do campo (para o cabelo nao atravessar a pele) e marcas da orelha."""
import numpy as np, sys
from math import *
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def elip(P,c,r,R=None):
    q=P-np.array(c,np.float32); 
    if R is not None: q=q@np.asarray(R,np.float32)
    r=np.array(r,np.float32); k0=np.sqrt(((q/r)**2).sum(-1)); k1=np.sqrt(((q/(r*r))**2).sum(-1))+1e-9; return k0*(k0-1)/k1
def caps(P,a,b,ra,rb=None):
    a,b=np.array(a,np.float32),np.array(b,np.float32); rb=ra if rb is None else rb; ab=b-a; h=np.clip(((P-a)@ab)/(ab@ab),0,1); return np.linalg.norm(P-a-h[...,None]*ab,axis=-1)-(ra+(rb-ra)*h)
def tubo(P,pts,rs,k=0):
    d=np.full(P.shape[:-1],1e9,np.float32)
    for i in range(len(pts)-1): d=np.minimum(d,caps(P,pts[i],pts[i+1],rs[i],rs[i+1]))
    return d
def curva(pts,n):
    from scipy.interpolate import splprep,splev
    t,_=splprep(np.array(pts,float).T,s=0,k=min(3,len(pts)-1)); return np.stack(splev(np.linspace(0,1,n),t),1)
def RX(a): c,s=cos(a),sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def RY(a): c,s=cos(a),sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def RZ(a): c,s=cos(a),sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
# ---------------- orelha: eixos locais u (cima), v (tras), w (para fora). Lado x>0; o outro e espelho
OC=np.array([7.05,-.75,.10]); OM=RZ(rad:=radians(-24))@RX(radians(-11))      # abre para tras e inclina
def loc_orelha(P):
    q=(P-OC.astype(np.float32))@OM.astype(np.float32); return np.stack([q[...,2],-q[...,1],q[...,0]],-1)      # u,v,w
def orelha(P):
    Q=loc_orelha(P); u,v,w=Q[...,0],Q[...,1],Q[...,2]
    he=curva([(-.15,.10,.30),(.55,-.62,.62),(1.75,-1.02,.72),(2.85,-.45,.80),(3.18,.55,.92),(2.75,1.62,1.12),(1.55,2.20,1.28),(.15,2.12,1.25),(-1.10,1.55,1.02),(-1.95,.95,.80)],64); rh=np.interp(np.linspace(0,1,64),[0,.12,.35,.6,.85,1],[.13,.27,.36,.37,.29,.20])
    d=tubo(Q,he,rh,.16)
    an=curva([(2.25,.05,.62),(1.45,.82,.82),(.45,1.22,.98),(-.65,1.02,.92),(-1.42,.42,.74)],36); d2=tubo(Q,an,np.interp(np.linspace(0,1,36),[0,.3,.7,1],[.20,.36,.36,.27]),.2)
    an2=curva([(1.72,-.40,.52),(1.52,.12,.66),(1.30,.72,.80)],16); d2=smin(d2,tubo(Q,an2,np.linspace(.13,.28,16)),.22)
    # casca: superficie que sobe do meato para a borda
    r=np.sqrt(((u-.35)/3.0)**2+((v-.55)/1.75)**2); wb=.10+.95*np.clip(r,0,1.15)**1.7+.12*v; ca=smax(np.abs(w-wb)-.15,(r-.985)*1.6,.30)
    d=smin(d,ca,.24); d=smin(d,d2,.24)
    lo=elip(Q,(-2.12,.46,.70),(1.02,.92,.34)); d=smin(d,lo,.60)
    tr=elip(Q,(-.62,-.72,.62),(.52,.36,.34)); d=smin(d,tr,.26); at=elip(Q,(-1.38,.38,.80),(.32,.36,.30)); d=smin(d,at,.2)
    fu=elip(Q,(-.55,.12,.50),(.95,.62,.62)); d=smax(d,-fu,.22)      # concha
    pe=elip(Q,(.0,-.25,-.55),(2.3,.95,.95)); return smin(d,pe,.35)      # raiz presa na cabeca
_t=np.linspace(-1.12,1.12,15); _x=3.05+1.36*np.sin(_t); _z=.66-.62*np.cos(_t)**1.2; CILIO=np.stack([_x,6.75+1.35*np.sqrt(np.clip(1-((_x-3.05)/1.45)**2-((_z-.62)/1.02)**2,0,1)),_z],1)      # arco dos cilios sobre o globo
def cabeca(P):
    A=P.copy(); A[...,0]=np.abs(A[...,0]); x,y,z=P[...,0],P[...,1],P[...,2]
    d=elip(P,(0,-1.35,4.45),(7.55,9.55,8.25)); d=smin(d,elip(P,(0,-4.4,3.1),(6.85,6.3,6.4)),1.6)      # cranio e occipital
    d=smin(d,elip(P,(0,3.9,4.6),(6.35,5.0,6.0)),1.8)                                                      # testa
    d=smin(d,elip(P,(0,3.7,-2.4),(5.7,5.3,6.6)),1.8)                                                      # face
    d=smin(d,caps(A,(5.1,.65,-5.0),(1.6,6.9,-8.75),1.35,1.45),1.9)                                      # mandibula
    d=smin(d,caps(A,(5.6,.2,-1.2),(5.1,.65,-5.0),1.25,1.35),1.9)                                       # ramo
    d=smin(d,elip(P,(0,7.55,-8.65),(2.05,1.65,1.55)),1.3)                                                 # queixo
    d=smin(d,elip(A,(4.45,5.35,-1.0),(1.85,1.9,1.35)),1.9)                                               # maca
    d=smin(d,caps(A,(.6,8.25,2.55),(4.3,6.75,2.55),.85,.70),1.1)                                          # sobrancelha
    d=smax(d,-elip(A,(3.05,8.55,.75),(1.55,1.35,.95)),1.0)                                                # orbita
    d=smin(d,elip(A,(3.05,6.75,.62),(1.45,1.35,1.02)),.35)                                                # palpebra
    d=smax(d,-tubo(A,CILIO,[.075]*len(CILIO)),.10)                                                        # linha da palpebra fechada
    no=caps(P,(0,8.45,1.55),(0,10.45,-2.25),.62,.92); no=smin(no,elip(A,(1.05,9.05,-2.65),(.80,.95,.72)),.55); d=smin(d,no,.75)
    d=smax(d,-elip(A,(.62,9.25,-3.35),(.38,.62,.30)),.2)                                                  # narina
    d=smin(d,elip(P,(0,7.75,-5.35),(2.75,1.55,1.75)),1.1)                                                 # boca, volume
    d=smin(d,elip(P,(0,8.85,-4.75),(1.95,.72,.42)),.32); d=smin(d,elip(P,(0,8.72,-5.65),(1.75,.75,.50)),.32); d=smin(d,elip(P,(0,8.35,-5.18),(2.2,.92,.46)),.20)
    # pescoco (os ombros ficam sob a capa)
    d=smin(d,caps(P,(0,-1.9,-3.5),(0,-3.4,-17.),5.25,5.75),2.6)
    d=smin(d,caps(A,(5.7,-2.5,-3.0),(1.4,2.0,-15.5),.95,1.1),1.9)                                         # esternocleido
    d=smin(d,smin(caps(P,(1.7,-5.6,-1.6),(2.0,-5.6,-15.),2.6,3.1),caps(P,(-1.7,-5.6,-1.6),(-2.0,-5.6,-15.),2.6,3.1),3.2),3.6)      # nuca sem vinco no meio
    d=smin(d,elip(P,(0,3.1,-9.6),(1.3,1.4,1.7)),1.4)                                                      # pomo
    c=(A[...,0]>5.6)&(A[...,0]<12)&(y>-5.2)&(y<2.8)&(z>-5)&(z<5.6)
    if c.any(): d[c]=smin(d[c],orelha(A[c]),.30)
    return d
if __name__=='__main__':
    h=float(sys.argv[1]) if len(sys.argv)>1 else .16
    from skimage.measure import marching_cubes
    lo,hi=np.array([-10.8,-12.6,-16.]),np.array([10.8,12.4,13.8]); n=np.ceil((hi-lo)/h).astype(int)+1; D=np.empty(n,np.float32); ay,az=np.meshgrid(lo[1]+h*np.arange(n[1]),lo[2]+h*np.arange(n[2]),indexing='ij')
    from concurrent.futures import ThreadPoolExecutor
    def fatia(i):
        P=np.stack([np.full_like(ay,lo[0]+h*i),ay,az],-1).astype(np.float32); D[i]=cabeca(P)
    mid=(n[0]-1)//2; assert abs(lo[0]+h*mid)<h
    with ThreadPoolExecutor(4) as ex: list(ex.map(fatia,range(n[0])))
    V,F,N,_=marching_cubes(D,0.,spacing=(h,h,h)); V=V+lo
    ex_=lambda P:np.concatenate([cabeca(p.astype(np.float32)) for p in np.array_split(P,40)])
    def grad(P,e): return np.stack([ex_(P+v)-ex_(P-v) for v in np.eye(3)*e],1)/(2*e)
    for _ in range(3): g=grad(V,.03); d=ex_(V)[:,None]; V=V-np.clip(d,-.05,.05)*g/np.maximum((g*g).sum(1,keepdims=True),.25)      # assenta cada ponto na superficie exata
    from scipy.ndimage import map_coordinates
    am=lambda P:map_coordinates(D,((P-lo)/h).T,order=1,mode='nearest')
    g=grad(V,.055); N=g/np.linalg.norm(g,axis=1,keepdims=True)
    ao=np.ones(len(V)); 
    for s,w in((.35,.55),(.8,.35),(1.7,.20),(3.4,.10)): ao-=w*np.clip(s-am(V+N*s),0,None)/s
    ao=np.clip(ao,.06,1); print('malha',len(V),len(F),'grade',D.shape); fc=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); s=(fc*N[F[:,0]]).sum(1).mean(); F=F if s>0 else F[:,::-1]
    np.savez('cabeca.npz',V=V.astype(np.float32),N=N.astype(np.float32),F=F.astype(np.int32),AO=ao.astype(np.float32),D=D.astype(np.float16),lo=lo,h=h)
