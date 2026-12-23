"""Cabelo do filme 2 da HS Cortes: raizes, corte do dia 1 (degrade), crescimento por dia e fios prontos por quadro. Unidade: cm."""
import numpy as np, ctypes as C, os
from math import *
from comum import sm,cl
import cabeca as CB
_f,_i,_p=C.c_float,C.c_int,C.c_void_p
class Pr(C.Structure): _fields_=[('N',_i),('K',_i)]+[(k,_p) for k in('R','Nn','F','L','inc','ph','ca','kf','cl','clw')]+[(k,_f) for k in('Lb','kg','cent','lag','ax','ay','c','s','gx','gy')]+[('D',_p),('nx',_i),('ny',_i),('nz',_i),('lo',_f*3),('h',_f),('th',_i),('out',_p),('fx',_p)]
_l=C.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'libgera.so')); _l.fios.argtypes=[C.POINTER(Pr)]
AX,AY=0.,-1.2       # eixo do giro
TAXA=.056      # cm por dia, exagerado para o cinema
CROA=np.array([-.9,-6.9,11.3])
def ruido(p,f,s,n=6):
    g=np.random.default_rng(s); d=g.normal(size=(n,3)); d/=np.linalg.norm(d,axis=1,keepdims=True); return sum(np.sin(p@(d[i]*f*g.uniform(.6,1.5))+g.uniform(0,6.28)) for i in range(n))/n*1.4
_TH=np.radians([0,18,32,44,51,56,60,64,67,79,82,92,103,110,117,124,132,145,180]); _ZL=np.array([8.15,8.1,7.75,6.7,5.3,3.7,2.5,.6,-2.3,-2.4,3.95,4.25,3.85,2.2,-.2,-2.8,-4.8,-5.9,-6.2])      # linha do cabelo: altura minima por angulo (0 = testa)
_ZB=np.array([9,9,9,8.6,7.2,5.6,4.3,3.3,2.9,3.6,4.9,5.3,4.8,3.4,1.6,.1,-1.2,-2.3,-2.7])          # abaixo disso, pele
_ZT=np.array([9.5,9.5,9.8,9.8,9.5,9.2,9.,8.8,8.7,8.8,9.,9.1,8.9,8.6,8.2,7.8,7.4,7.,6.9])       # acima disso, comprimento do topo
def angulo(p): return np.arctan2(np.abs(p[:,0]),p[:,1]+1.0)
def linha(p,soft=0.): return p[:,2]-np.interp(angulo(p),_TH,_ZL)
def dia1(p):
    "comprimento do corte recem feito"
    th=angulo(p); zb=np.interp(th,_TH,_ZB); zt=np.interp(th,_TH,_ZT); s=(p[:,2]-zb)/(zt-zb); L=.012+.95*np.clip(s,0,1)**1.9; L=np.where(s<=0,.012*np.clip(1+s*2.2,0,1),L); t=sm(.86,1.30,s); topo=3.5+.5*ruido(p,.9,5)+.5*sm(2,7,p[:,1]); return np.maximum(L*(1-t)+topo*t,0)
class Cabelo:
    def __init__(s,dens=270,seed=2,barba=110):
        Z=np.load('cabeca.npz'); V,F,N=Z['V'].astype(float),Z['F'],Z['N'].astype(float); s.D=np.ascontiguousarray(Z['D'],np.float32); s.lo,s.h=Z['lo'],float(Z['h']); g=np.random.default_rng(seed); a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]]; ar=.5*np.linalg.norm(np.cross(b-a,c-a),axis=1); m=(a+b+c)/3
        am=m.copy(); am[:,0]=np.abs(am[:,0]); fora=CB.orelha(am.astype(np.float32))>.42; h=linha(m)
        cab=fora&(h>-.25)&(m[:,2]>-7); nuca=fora&(~cab)&(m[:,1]<-4.2)&(m[:,2]<-4.6)&(m[:,2]>-9.6)
        q=(m[:,1]>.8)&(m[:,2]<-1.9)&(m[:,2]>-10.6); bar=fora&~cab&q&(m[:,2]<np.interp(m[:,1],[1,3,5.2,6.6,8.2,9.3],[-2.2,-2.7,-3.8,-3.9,-3.45,-3.5]))&(m[:,2]>np.interp(m[:,1],[1,4,7,8.6],[-6.8,-9.4,-10.6,-10.6]))
        boca=((m[:,0]/2.35)**2+((m[:,2]+5.25)/.86)**2<1)&(m[:,1]>6.5); bar&=~boca; cil=np.min(np.linalg.norm(np.stack([np.abs(m[:,0]),m[:,1],m[:,2]],1)[:,None]-CB.CILIO[None],axis=2),1)<.13 if 0 else np.zeros(len(m),bool); fi=np.where((np.abs(m[:,0])>1.4)&(np.abs(m[:,0])<4.7)&(m[:,1]>6.8)&(np.abs(m[:,2]-.3)<1))[0]; q3=np.stack([np.abs(m[fi,0]),m[fi,1],m[fi,2]],1); cil[fi]=np.min(np.linalg.norm(q3[:,None]-CB.CILIO[None],axis=2),1)<.16
        def semeia(mask,d):
            w=ar*mask*d; n=int(w.sum()); i=g.choice(len(F),n,p=w/w.sum()); u,v=g.random(n),g.random(n); k=u+v>1; u[k],v[k]=1-u[k],1-v[k]; P=a[i]+(b[i]-a[i])*u[:,None]+(c[i]-a[i])*v[:,None]; q=N[F[i,0]]*(1-u-v)[:,None]+N[F[i,1]]*u[:,None]+N[F[i,2]]*v[:,None]; return P,q/np.linalg.norm(q,axis=1,keepdims=True)
        u=(np.abs(m[:,0])-1.05)/3.75; zs=2.42+.62*np.sin(np.clip(u,0,1)*2.3)-.35*np.clip(u-.6,0,1); sob=(u>0)&(u<1)&(np.abs(m[:,2]-zs)<.40*(1-.62*u))&(m[:,1]>4.5)
        A=[semeia(cab,dens),semeia(nuca,48),semeia(bar,barba),semeia(sob,150),semeia(cil,520)]; s.t=np.concatenate([np.full(len(x[0]),k) for k,x in enumerate(A)]); R=s.R=np.concatenate([x[0] for x in A]); n=s.Nn=np.concatenate([x[1] for x in A]); s.n=len(R); print('fios',[len(x[0]) for x in A])
        sx=np.sign(R[:,0]); us=(np.abs(R[:,0])-1.05)/3.75
        d=R-CROA; dl=np.linalg.norm(d,axis=1,keepdims=True); f=d/dl; f+=np.cross(n,f)*np.exp(-dl/2.4)*1.3; lado=(1-sm(7.5,10.5,R[:,2]))[:,None]; f+=np.array([0,-.10,-1.])*lado*1.1+np.array([0,1.,0])*(1-lado)*.55; f=np.where((s.t==2)[:,None],np.array([0,.15,-1.]),f); f=np.where(((s.t==2)&(R[:,2]>-4.6)&(R[:,1]>7.4))[:,None],np.stack([sx*.9,0*sx+.1,-1+0*sx],1),f); f=np.where((s.t==4)[:,None],np.stack([sx*np.clip((np.abs(R[:,0])-2.6)*.35,-.3,.7),0*sx+.2,-1+0*sx],1),f); f=np.where((s.t==3)[:,None],np.stack([sx*1.0,-.45+0*sx,.75-1.55*us],1),f); f+=.28*np.stack([ruido(R,.9,k) for k in(11,12,13)],1); f-=(f*n).sum(1,keepdims=True)*n; s.F=f/np.linalg.norm(f,axis=1,keepdims=True)
        s.g1=g.normal(size=s.n); s.rnd=g.random(s.n); s.taxa=np.clip(1+.10*s.g1+.13*ruido(R,1.1,21),.6,1.5); h=linha(R); s.borda=np.where(s.t==0,np.clip(h/.10+.5+.35*g.normal(size=s.n),0,1),1.)      # linha do pezinho, nitida
        s.L1=np.where(s.t==0,dia1(R)*s.borda*np.clip(1+.05*s.g1,.8,1.2),.0); s.L1=np.where((s.t==0)&(s.borda<.5),0,s.L1)
        from scipy.spatial import cKDTree
        k=int(s.n/95); C0=R[g.choice(s.n,k,replace=False)]; _,j=cKDTree(C0).query(R+.10*np.stack([ruido(R,2.2,k_) for k_ in(31,32,33)],1)); s.cl=C0[j]; s.idm=j; g2=g.normal(size=k)[j]; g3=g.random(k)[j]; topo=sm(7.8,9.6,R[:,2])
        s.inc=np.radians(np.where(s.t==4,42,np.where(s.t==3,74,np.where(s.t==2,58,60-16*topo)))+5*s.g1+(6+9*topo)*g2); s.ph=(g3*6.28+.55*g.normal(size=s.n)); s.kf=1.15+.75*g.random(k)[j]; s.oa=.22+.30*g3+.10*np.abs(g.normal(size=s.n)); s.oa=np.where(g.random(s.n)<.035,s.oa*2.6,s.oa); s.w=np.where(s.t==0,.50+.25*topo,.45)
        s.rad=.0056*(.82+.36*s.rnd)*np.where(s.t==4,1.15,1.); s.topo=topo
        w=sm(4.2,6.2,-R[:,1])*sm(-9.6,-8.2,R[:,2]); s.pel=np.where(s.rnd<w,.3+.7*w,0)      # pelo do pescoco some aos poucos
    def comprimento(s,dia,cortado=None):
        "dia: numero ou vetor por fio"
        L=np.where(s.t==0,s.L1+TAXA*(dia-1)*s.taxa,np.where(s.t==1,.016*(dia-1)*s.taxa*s.pel,np.where(s.t==2,.034*(dia-1)*s.taxa,np.where(s.t==4,(.25+.20*np.clip((np.abs(s.R[:,0])-2)/2,0,1)+.10*s.rnd)*(s.rnd<.5),(.55+.5*s.rnd)*(1-.35*np.clip((np.abs(s.R[:,0])-3)/1.8,0,1)))))); return np.maximum(L,0)
    def pontos(s,L,psi=0.,cent=0.,lag=0.,gx=0.,gy=0.,K=9,th=4,Lb=5.2,kg=1.,sel=None,forca=None):
        i=slice(None) if sel is None else sel; f=lambda x:np.ascontiguousarray(x[i],np.float32); L=f(L); alto=np.clip((L-1.2)/4,0,1); A=dict(R=f(s.R),Nn=f(s.Nn),F=f(s.F),L=L,inc=f(s.inc)*(1-.16*np.clip(L/1.6,0,1)*(1-f(s.topo))),ph=f(s.ph),ca=f(s.oa)*(.20+1.15*alto**2.2),kf=f(s.kf),cl=f(s.cl),clw=f(s.w)); o=np.empty((len(L),K,3),np.float32); q=Pr(N=len(L),K=K,Lb=Lb,kg=kg,cent=cent,lag=lag,ax=AX,ay=AY,c=cos(psi),s=sin(psi),gx=gx,gy=gy,nx=s.D.shape[0],ny=s.D.shape[1],nz=s.D.shape[2],h=s.h,th=th)
        k=[np.ascontiguousarray(v,np.float32) for v in A.values()]; [setattr(q,n,v.ctypes.data) for n,v in zip(A,k)]; q.D=s.D.ctypes.data; q.lo[:]=s.lo; q.out=o.ctypes.data; fo=None if forca is None else np.ascontiguousarray(forca[i],np.float32); q.fx=None if fo is None else fo.ctypes.data; _l.fios(C.byref(q)); return o
