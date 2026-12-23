"Montagem do filme: 3D, fotos reais em tela cheia, mergulho nos aros, letreiros que piscam, cor de filme. Uso: monta.py '<quadros>' pasta [folha.png colunas]"
import sys,os; import numpy as np,cv2; from math import *; from functools import lru_cache; from cena import tom,sm,f32,anel_tela,tela,ceu_fundo; import plano1 as P1,plano2 as P2,zoom as Z,letra as T; from ver import le
from plano1 import suave,ei
W,H,N=1080,1920,522; CL1,C0,CL2,C3,D0,E0=126,162,234,270,306,414; D3='pf'
eo=lambda a,b,t,p=3.: 1-(1-float(np.clip((t-a)/(b-a),0,1)))**p
YY,XX=np.mgrid[0:H,0:W].astype(np.float32); VG=(1-.30*sm(.62,1.30,np.sqrt(((XX-W/2)/(W/2))**2*.52+((YY-H/2)/(H/2))**2*.62)))[...,None]
def bl(a,s): k=max(1,int(s/3)); q=cv2.resize(a,(W//k,H//k),interpolation=cv2.INTER_AREA) if k>1 else a; q=cv2.GaussianBlur(q,(0,0),s/k); return cv2.resize(q,(W,H),interpolation=cv2.INTER_LINEAR) if k>1 else q
# ---------- fotos reais em tela cheia
def real(nome,ancora,p,s,rot,cor,base_escura):
    "foto espelhada: ancora (px da foto espelhada) cai em p, escala s, rotacao rot"
    im=lin(nome); k=s/3; c,q=cos(radians(rot))*k,sin(radians(rot))*k; ax,ay=ancora[0]*3,ancora[1]*3; M=np.float32([[c,q,p[0]-c*ax-q*ay],[-q,c,p[1]+q*ax-c*ay]]); o=cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); o=np.maximum(o,0)*f32(cor); return o*(1-base_escura*sm(1230,1700,YY))[...,None]
@lru_cache(None)
def lin(n): return Z.desfaz(Z.foto(n)[:,::-1])
_c1=anel_tela(P1.cam(float(CL1)))
def foto1(t):
    "olho real (ambar) no mesmo lugar do olho 3D; segue o empurrao e freia"
    u=t-CL1; s=_c1[1]/54.*exp(.085*(1-exp(-u/7.))+.0016*u); return real('ambar',(325,428),(_c1[0][0]+4*(1-exp(-u/8.))-.35*u,_c1[0][1]+14*(1-exp(-u/8.))),s,0.,(1.20,.90,.74),.86)
def foto2(t):
    "aplicacao real: a curva dos cilios cai sobre a curva do 3D e a camera recua"
    u=t-CL2; s=3.20*exp(-.155*(1-exp(-u/8.))-.0018*u); return real('pad',(290,755),(566+6*(1-exp(-u/9.)),1020-30*(1-exp(-u/9.))),s,-2.2*exp(-u/12.),(1.08,.97,.84),.93)
# ---------- textos: (texto, peso, corpo, centro x, base, entra, sai, cor)
CR=(3.0,2.75,2.45); AM=(2.3,1.36,.46)
TX=[('Acorde pronta.',500,124,540,1560,103,154,CR),('Feito à mão.',500,124,540,1560,238,264,CR),('Por Carla Hellen',500,100,540,1512,293,338,CR),('Lash Master Internacional',500,75,540,1512,346,391,CR),
    ('Carla Hellen Studio',500,98,540,1196,421,999,(2.0,1.84,1.64)),('Cílios e cursos em Caraguatatuba, SP',400,50,540,1286,428,999,(1.25,1.12,.98)),('Agende no direct',400,56,540,1476,438,999,(1.25,1.12,.98)),('@carlahellenstudio',500,76,540,1566,442,999,AM)]
def abre(t,a,b,da=9.,db=6.): return min(eo(a,a+da,t,2.6)*1.0,1-eo(b,b+db,t,1.6)) if t<b+db else 0.
def escreve(o,t):
    for tx,pe,px,cx,ba,a,b,cor in TX:
        if t<a or t>=b+6: continue
        n=1 if a+10<t<b-1 else 3; m=sum(T.pisca(tx,pe,px,cx,ba,abre(t+(i-(n-1)/2)*.18,a,b)) for i in range(n))/n
        if m.max()<=0: continue
        s=np.clip(bl(m,14)*.55+bl(m,42)*.5,0,.62) if t<E0-8 else np.clip(bl(cv2.dilate(m,np.ones((35,45),np.uint8)),8)*1.15,0,1)*.96; o=o*(1-s)[...,None]      # no fim: limpa o brilho em volta das letras
        o=o*(1-m[...,None])+f32(cor)*m[...,None]
    return o
def relogio(o,t):
    "05:59 vira 06:00 numa piscada; fica atras dos cilios (cobertura = quanto o cilio escurece, na tela, o ceu limpo com o mesmo sol)"
    if t>52: return o
    fu=ceu_fundo(P1.luz(float(t)),W//2,H//2,P1.cam(float(t)),nuvem=1.); fu=cv2.resize(fu,(W,H),interpolation=cv2.INTER_LINEAR); fu=sol(np.dstack([fu,fu[...,0]]),t,_vis)[...,:3]; a=1-np.clip(tom(o[...,:3]).mean(-1)/np.maximum(tom(fu).mean(-1),1e-3),0,1); a=sm(.02,.42,a)*cv2.GaussianBlur((o[...,3]<9e3).astype(np.float32),(0,0),1.2)
    x,op=('05:59',1-eo(15,18,t,1.5)) if t<18 else ('06:00',min(eo(18,24,t,2.4),1-eo(42,48,t,1.6))); m=T.pisca(x,300,250,540,560,op); m=m*(1-a); return np.dstack([o[...,:3]*(1-m[...,None])+f32((.050,.012,.045))*m[...,None],o[...,3]])
_vis=0.
def sol(o,t,vis=None):
    "sol dourado: degrade no disco e clarao em volta, proporcional ao que os cilios deixam ver"
    global _vis
    if t>52: return o
    L=P1.luz(float(t)); d=np.array(L.q.sol[:],float); c=P1.cam(float(t)); x,z,_,_=tela((c[0]+d*900)[None],c,c,0.,W,H)
    if z[0]<1: return o
    R=tan(L.q.solr)*c[3]*H/2; r=np.hypot(XX-x[0,0],YY-x[0,1])/R; p=o[...,:3]; k=(np.clip((p[...,0]-4.)/5.,0,1)*np.clip((1.35-r)/.1,0,1))[...,None]; v=sm(-1.,1.,(YY-x[0,1])/R)[...,None]; _vis=vis=(float(k[r<1.].mean()) if x[0,1]>0 else 1.)*(1-float(sm(41,52,t))) if vis is None else vis      # o sol sai por cima: o clarao apaga aos poucos
    return np.dstack([p*(1-k*v*(1-f32((.80,.56,.36))))+f32((1.0,.40,.10))*(1.0*np.exp(-np.maximum(r-1.,0)/.60)+.60*np.exp(-r/2.2)+.34*np.exp(-r/6.)+.10*np.exp(-r/14.))[...,None]*vis,o[...,3]])
def cena3d(t): return le(f'{D3}/{(t if t<C3 else t-36):06.1f}.exr')
_ult=None
def quadro(t):
    global _ult; cor=1.
    if t<CL1:
        o=cena3d(t)
        if t<=60: o=relogio(sol(o,t),t)
        o=o[...,:3]
    elif t<C0: o=foto1(t)
    elif t<CL2: o=cena3d(t)[...,:3]
    elif t<C3: o=foto2(t)
    elif t<D0: o=cena3d(t)[...,:3]; c,r=anel_tela(P2.cam(float(t-36))); o=Z.entra(t,o,c,r*1.075)
    else:
        if _ult is None: _ult=cena3d(D0)[...,:3]
        o=Z.quadro(t,_ult if t<D0+PASB else None)
    if D0-20<t<E0+4: k=float(sm(D0-20,D0-8,t))*(1-float(sm(E0-14,E0-4,t))); o=o*(1-.86*k*sm(1240,1530,YY))[...,None]
    o=palpebras(np.asarray(o,np.float32),t); o=escreve(o,t)
    for f0 in(CL1,CL2):
        if t>=f0 and t<f0+9: e=exp(-(t-f0)/1.25); o=o*(1+9.*e)+f32((1.,.95,.88))*(1.6*e**1.6)
    b=np.minimum(o,24.); g=bl(b,5)*.36+bl(b,20)*.36+bl(b,75)*.28; o=o*.925+g*.075; s=tom(o*VG); n=np.random.default_rng(int(t)*7+3).normal(0,1,(H,W)).astype(np.float32); n=n*.72+cv2.GaussianBlur(n,(0,0),1.1)*1.15; l=s.mean(-1,keepdims=True); return np.clip(s+n[...,None]*.0105*(.35+.65*np.sqrt(np.clip(l*(1-l)*4,0,1))),0,1)
PASB=36
def palpebras(o,t):
    a=min([float(sm(C0-5.2,C0-1,t))*(t<C0)+(1-float(eo(C0-.6,C0+4.5,t,2.)))*(t>=C0)]+[1.])
    if a<=0: return o
    u=((XX-W/2)/(W*.62))**2; ab=(1-a)*1.12; s=H*.60-(H*.72)*ab*(1-.42*u); i=H*.60+(H*.56)*ab*(1-.42*u); m=np.clip((YY-s)/(26+60*ab),0,1)*np.clip((i-YY)/(26+60*ab),0,1); return o*(m*m*(3-2*m))[...,None]
if __name__=='__main__':
    fs=eval(sys.argv[1]); d=sys.argv[2]; os.makedirs(d,exist_ok=True); L=[]
    for t in fs:
        p=f'{d}/{t:04d}.png'
        try: i=(quadro(t)[...,::-1]*255+.5).astype(np.uint8)
        except (FileNotFoundError,RuntimeError) as e: print('falta',t); continue
        cv2.imwrite(p+'.tmp.png',i,[cv2.IMWRITE_PNG_COMPRESSION,1]); os.replace(p+'.tmp.png',p); L.append(cv2.resize(i,(405,720),interpolation=cv2.INTER_AREA))
    if len(sys.argv)>3:
        n=int(sys.argv[4]); L+=[L[0]*0]*((-len(L))%n); cv2.imwrite(sys.argv[3],np.vstack([np.hstack(L[i:i+n]) for i in range(0,len(L),n)]))
