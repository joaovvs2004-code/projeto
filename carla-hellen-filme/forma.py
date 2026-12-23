"Forma: palpebras em coordenadas elipticas (abre e fecha), globo, cilios em leque, sobrancelha, penugem. Milimetros; x: nariz->tempora, y: testa, z: para fora"
import numpy as np,cv2
from math import *
from olho import normais,f32
R=12.;A=14.;X0=-.6;T=1.7;SC=12.2
def sm(a,b,x): d=np.asarray(b)-a; x=np.clip((np.asarray(x)-a)/np.where(d==0,1e-9,d),0,1); return x*x*(3-2*x)
def mix(a,b,t): return a+(b-a)*t
canto=lambda x:-.5+1.5*np.clip((x-X0)/A,-1.35,1.35)
def yc(u): return -3.1*(1-u*u)
def yu(u): return 5.3*np.maximum(1-np.abs(u-.02)**2.25,0)**.88
def yl(u): return -5.0*np.maximum(1-np.abs(u-.06)**2.5,0)**.92
def comp(x): a=np.abs(x); return np.sign(x)*(a-.148*((a-9.5)+np.sqrt((a-9.5)**2+16.))+.148*(-9.5+sqrt(9.5**2+16.)))
def smax(a,b,k): return .5*(a+b+np.sqrt((a-b)**2+k*k))
def rosto(x,y):
    z=7.4+6.2*np.exp(-((y-24.5-.05*x)/7.8)**2)*(1-.45*sm(14,36,x))+2.4*sm(-12,-34,y)-1.0*np.exp(-((y-13)/4.)**2)*np.exp(-((x+2)/14)**2)
    d=-15.5-x; z=z+.80*(.5*(d+np.sqrt(d*d+9)))*(1-.35*sm(18,40,d)); d=x-13; z=z-.020*np.maximum(d,0)**2/(1+.012*np.maximum(d,0)**2*.5); return z
def casca(nu,s,o=1.,ol=None,olhar=(0,0),lab=False):
    "posicao da pele em (nu,s). o: abertura da palpebra de cima, ol: da de baixo"
    ol=o if ol is None else ol; nu,s=np.broadcast_arrays(np.asarray(nu,float),np.asarray(s,float)); sp=np.maximum(s,0); mu=np.arcsinh(sp/A); c,sn=np.cos(nu),np.sin(nu); x=X0+A*np.cosh(mu)*c; h=sp*np.abs(sn); u=c; cima=sn>=0
    base=canto(x)+yc(u)*np.exp(-(sp/15)**2); m=o*(yu(u)-yc(u)); ml=ol*(yl(u)-yc(u)); hc=SC*np.abs(sn)**1.1*(1-.10*c); lift=1.1*o*np.abs(sn); hp=np.maximum(hc+lift-m,.22*hc+.02); hp=np.minimum(hp,hc); q=np.clip((h-hp)/np.maximum(hc-hp,1e-3),0,1)
    yp=np.where(h<=hp,m+h,np.where(h<hc,m+hp-.06*np.sin(pi*q),h+(m+hp-hc)*np.exp(-((h-hc)/7.)**2))); y=np.where(cima,base+yp,base-h+ml*np.exp(-(h/7.)**2))
    ab=np.where(cima,1,1)*np.clip((m-ml)/2.,0,1); t=np.clip(-s/2.2,0,1); e=.52*ab*sm(0,1,t); y=y+np.where(cima,-e,e)*(s<0)
    r=R+T-.38*np.exp(-sp/.30)-(T-.36)*sm(.10,1.,t)*(s<0); gx,gy=olhar; cx,cy=R*sin(radians(gx)),R*sin(radians(gy)); xs=comp(x); r=r+.75*np.exp(-((xs-cx)**2+(y-cy)**2)/22.)*(1-.4*o); zg=np.sqrt(np.maximum(r*r-xs*xs-y*y,.01))
    zg=np.where(r*r-xs*xs-y*y>.01,zg,-(np.hypot(xs,y)-r)*1.2); z=np.where(s<0,zg,smax(zg,rosto(x,y),mix(.05,2.4,sm(.0,5.,sp)))-mix(0,1.2,sm(0,5.,sp)))
    f=np.abs(sn)**.7*sm(0,.12,np.abs(sn)); dg=np.minimum(1.,(hc-hp)/3.5); gr=-1.9*dg*np.sin(pi*q)**.6*(h>hp)*(h<hc)-.45*dg*np.exp(-np.maximum(hp-h,0)/.7)*(h<=hp); lab_=np.maximum(h-hc,0); lip=1.35*dg*np.sqrt(np.clip(1-np.maximum(1-lab_/1.1,0)**2,0,1))*np.exp(-lab_/6.)*(h>=hc)-.10*(1-dg)*np.exp(-((h-hc)/.55)**2)
    z=z+np.where(cima,(gr+lip)*f,-.16*np.exp(-((h-5.2-.8*c)/.8)**2)*f-.10*np.exp(-((h-8.4)/1.0)**2)*f)*(s>=0)
    P=np.stack([x,y,z],-1); return (P,dict(x0=x,y0=base+np.where(cima,h,-h),h=h,hc=hc,hp=hp,q=q,cima=cima,u=u,sn=sn,s=s)) if lab else P
def interp_nu(Pc,nuc,nu):
    "Catmull-Rom periodico ao longo de nu: malha grossa -> fina (nuc uniforme em 0..2pi)"
    n=len(nuc); t=np.asarray(nu)/(2*pi)*n; i=np.floor(t).astype(int); w=(t-i).astype(np.float32).reshape((-1,)+(1,)*(Pc.ndim-1)); a,b,c,d=[Pc[(i+k)%n] for k in(-1,0,1,2)]; return b+.5*w*(c-a+w*(2*a-5*b+4*c-d+w*(3*(b-c)+d-a)))
def globo_raio(ro): c,Rc=5.55,7.8; r=c*np.cos(ro)+np.sqrt(np.maximum(Rc*Rc-(c*np.sin(ro))**2,.01)); r=np.where(ro<1.2,r,0); return smax(np.full_like(r,R),r,.22)-.11
def gira(p,olhar,inv=False):
    a,b=radians(olhar[0]),radians(olhar[1]); Ry=np.array([[cos(a),0,sin(a)],[0,1,0],[-sin(a),0,cos(a)]]); Rx=np.array([[1,0,0],[0,cos(b),sin(b)],[0,-sin(b),cos(b)]]); M=(Ry@Rx).astype(np.float32); return p@(M if inv else M.T)
_tx=np.linspace(-40,40,4001); _ty=comp(_tx)
def estica(P): P=P.copy(); P[...,0]=np.interp(P[...,0],_ty,_tx); return P
def globo(ro,fi,olhar): ro,fi=np.broadcast_arrays(ro,fi); r=globo_raio(ro); p=np.stack([np.sin(ro)*np.cos(fi)*r,np.sin(ro)*np.sin(fi)*r,np.cos(ro)*r],-1).astype(np.float32); return estica(gira(p,olhar))
# ---------- cilios
def quadro_raiz(nu,s,o,ol,olhar):
    "raiz, direcao D (sai da borda), X (ao longo da borda), N (para fora)"
    a=casca(nu,s,o,ol,olhar); b=casca(nu,s+.9,o,ol,olhar); d=a-b; d/=np.linalg.norm(d,axis=1,keepdims=True); e=casca(nu+.02,s,o,ol,olhar)-casca(nu-.02,s,o,ol,olhar); e/=np.linalg.norm(e,axis=1,keepdims=True); e*=np.sign(e[:,:1]); n=np.cross(e,d); n*=np.sign(n[:,2:]+1e-6); n/=np.linalg.norm(n,axis=1,keepdims=True); e=e-(e*d).sum(1,keepdims=True)*d; e/=np.linalg.norm(e,axis=1,keepdims=True); return a,d,e,n
class Cilios:
    "extensao em leque: cada cilio natural vira um leque de fios com base unica e pontas abertas. c em 0..1 do nariz para a tempora"
    def __init__(s,n=108,m=6,K=15,seed=4):
        g=np.random.default_rng(seed); s.n,s.m,s.K=n,m,K; c=(np.arange(n)+.5)/n+g.uniform(-.32,.32,n)/n; s.c=np.repeat(c,m); s.leq=np.repeat(np.arange(n),m); s.j=np.tile(np.arange(m),n); L=2*((s.j+.5)/m)-1; s.ab=L+g.normal(0,.10,n*m)
        s.fila=np.repeat(g.integers(0,3,n),m); s.rl=np.repeat(g.normal(0,1,n),m); s.r1=g.normal(0,1,n*m); s.r2=np.repeat(g.normal(0,1,n),m); s.r3=g.normal(0,1,n*m); s.r4=np.repeat(g.normal(0,1,n),m); s.esp=np.repeat((np.arange(n)%5==2)*1.,m); s.rnd=g.random(n*m)
        x=.035+.93*s.c; s.nu=np.arccos(np.clip(-1+2*x,-1,1)); s.s=.10+.24*s.fila
    def comp_fox(s,c): return np.interp(c,[0,.12,.35,.62,.84,.95,1],[6.6,7.8,9.6,11.6,13.4,12.4,10.8])
    def comp_nat(s,c): return np.interp(c,[0,.2,.5,.8,1],[4.2,5.6,6.8,6.6,4.8])
    def pontos(s,o,ol,olhar,mix_=1.,nat=None,vib=None,forca=None):
        "mix_ (por leque ou escalar): 0 natural ralo, 1 volume fox"
        k=np.broadcast_to(np.asarray(mix_,float),(s.n,))[s.leq]; root,d,x,n=quadro_raiz(s.nu,s.s,o,ol,olhar); c=s.c; Lf=s.comp_fox(c)*(1+.035*s.rl+.045*s.r1+.13*s.esp)*(1-.10*np.abs(s.ab)**2); Ln=s.comp_nat(c)*(1+.10*s.rl); L=mix(Ln,Lf,k)
        u=np.linspace(0,1,s.K)[None]; al=radians(54)+.05*s.r2+.02*s.r3-.10*(1-k); cur=mix(radians(58),radians(108),k)*(1+.05*s.r4+.05*s.r3)*(1-.06*np.abs(s.ab)); ph=al[:,None]+cur[:,None]*(u**1.25)
        lat=mix(radians(-20),radians(40),c**1.15)+.10*s.r2; abre=np.where(k>0,1,0)*s.ab*radians(15.5)*np.clip(k,0,1); w=np.clip((u-.16)/.84,0,1); la=lat[:,None]*(.35+.65*u)+abre[:,None]*(w**.75)+(.05*s.r1)[:,None]*u
        if vib is not None: ph=ph+vib[s.leq][:,None]*u**1.5
        D=np.cos(ph)[...,None]*d[:,None]+np.sin(ph)[...,None]*n[:,None]; v=np.cos(la)[...,None]*D+np.sin(la)[...,None]*x[:,None]; du=np.diff(np.linspace(0,1,s.K)); P=np.zeros(v.shape); P[:,1:]=np.cumsum((v[:,1:]+v[:,:-1])*.5*du[None,:,None],1); P=root[:,None]+P*L[:,None,None]
        r=mix(.034,.036,k)[:,None]*(1-np.clip((u-.5)/.5,0,1)**1.6*.93); r=r*np.where((k<=.001)&(s.j!=s.m//2),0,1)[:,None]*np.where(s.j==s.m//2,1,np.clip(k*3,0,1))[:,None]; return P.astype(np.float32),r.astype(np.float32)
class CiliosBaixo:
    def __init__(s,n=74,K=11,seed=8): g=np.random.default_rng(seed); s.n,s.K=n,K; c=(np.arange(n)+.5)/n+g.uniform(-.45,.45,n)/n; s.c=c; s.r=g.normal(0,1,(4,n)); s.nu=2*pi-np.arccos(np.clip(-1+2*(.10+.86*c),-1,1)); s.s=.12+.3*g.random(n)
    def pontos(s,o,ol,olhar,tam=1.):
        root,d,x,n=quadro_raiz(s.nu,s.s,o,ol,olhar); L=np.interp(s.c,[0,.3,.75,1],[2.4,3.8,5.0,3.9])*(1+.20*s.r[0])*tam; u=np.linspace(0,1,s.K)[None]; ph=radians(50)+.10*s.r[1][:,None]+radians(74)*(1+.12*s.r[2][:,None])*u**1.2; la=mix(radians(-24),radians(34),s.c)[:,None]*(.5+.5*u)+(.16*s.r[3])[:,None]*u
        D=np.cos(ph)[...,None]*d[:,None]+np.sin(ph)[...,None]*n[:,None]; v=np.cos(la)[...,None]*D+np.sin(la)[...,None]*x[:,None]; P=np.zeros(v.shape); P[:,1:]=np.cumsum((v[:,1:]+v[:,:-1])*.5/(s.K-1),1); P=root[:,None]+P*L[:,None,None]; r=.026*(1-u**1.7*.93)*np.ones((s.n,1)); return P.astype(np.float32),r.astype(np.float32)
def pele_z(x,y,o,olhar=(0,0)):
    "acha (nu,s) aproximado para um ponto (x,y) longe da borda: inverso das coordenadas elipticas"
    x=np.asarray(x,float)-X0; y=np.asarray(y,float)-canto(x+X0); w=np.arccosh((x+1j*y)/A+0j); s=A*np.sinh(np.abs(w.real)); nu=np.where(y>=0,np.abs(w.imag),2*pi-np.abs(w.imag)); return nu,s
class Sobrancelha:
    def __init__(s,n=620,K=9,seed=6):
        g=np.random.default_rng(seed); t=g.beta(1.15,1.1,n); s.t=t; lar=np.interp(t,[0,.15,.5,.8,1],[2.6,3.3,2.9,1.7,.5]); v=np.clip(g.normal(0,.46,n),-1,1); s.K=K; s.r=g.normal(0,1,(4,n)); s.x=mix(-15.5,24.5,t); s.y=np.interp(t,[0,.25,.6,.72,1],[18.6,21.0,24.0,24.0,19.0])+v*lar; s.v=v; an=np.interp(t,[0,.10,.3,.7,1],[82,58,30,8,-24])-v*22+7*s.r[0]; s.an=np.radians(an); s.L=np.interp(t,[0,.2,.6,1],[5.2,6.6,6.4,4.2])*(1+.16*s.r[1])
    def pontos(s,o):
        dy=1.0*o; u=np.linspace(0,1,s.K)[None]; cu=(-.30-.18*s.v)[:,None]+.12*s.r[2][:,None]; a=s.an[:,None]+cu*u; dx,dyy=np.cos(a),np.sin(a); X=s.x[:,None]+np.cumsum(dx,1)*s.L[:,None]/s.K; Y=s.y[:,None]+np.cumsum(dyy,1)*s.L[:,None]/s.K; nu,ss_=pele_z(X,Y,o); P=casca(nu,ss_,o); alt=(.10+.85*np.sin(pi*np.clip(u*.62+.05,0,1))*(.55+.25*s.r[3][:,None].clip(-1,1)))*1.; P[...,2]+=alt; r=.036*(1-u**2*.9)*np.ones((len(s.t),1)); return P.astype(np.float32),r.astype(np.float32)
class Penugem:
    def __init__(s,n=4600,K=5,seed=9): g=np.random.default_rng(seed); s.K=K; s.nu=g.uniform(0,2*pi,n); s.s=np.where(np.sin(s.nu)>0,g.uniform(1.0,30,n),g.uniform(1.6,30,n)); s.r=g.normal(0,1,(4,n)); s.L=g.uniform(.6,1.9,n)*sm(0,8,s.s)*.9+.25
    def pontos(s,o,olhar=(0,0)): a,d,x,n=quadro_raiz(s.nu,s.s,o,o,olhar); u=np.linspace(0,1,s.K)[None]; an=(.5+.35*s.r[0])[:,None]; ph=.45+.25*s.r[1][:,None]-.5*u; di=(np.cos(an)[...,None]*x[:,None]*np.where(np.cos(s.nu)>0,1,-1)[:,None,None]-np.sin(an)[...,None]*d[:,None]*.6); v=np.cos(ph)[...,None]*di+np.sin(ph)[...,None]*n[:,None]; P=np.zeros(v.shape); P[:,1:]=np.cumsum(v[:,1:]/(s.K-1),1); P=a[:,None]+P*s.L[:,None,None]; r=.0062*(1-u**2*.8)*np.ones((len(s.nu),1)); return P.astype(np.float32),r.astype(np.float32)
