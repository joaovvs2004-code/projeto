"Cena 2 (120-199): cortina de fios com CORTE pintado. A tesoura fecha em 160; o resto cai em 180. x direita, z cima, camera em -y."
import sys,os,time
from comum import *
ZT,ZB,XL=2.45,-2.45,1.36; F0,SNAP,CAI=120,160,180; INCL=-.115        # linha de corte inclinada
zc=lambda x:INCL*x
PV=np.array([.74,-.30,0.]); ES=1.58
def fecha(t): return float(156.2)
def abre(t):
    "meio angulo de abertura, em graus"
    a=9+12*float(eo((t-138)/14,3)); b=1-float(ei((t-155.4)/4.6,2.6)); a=a*b if t>155.4 else a
    if t>=160: a=.35*float(mola(t-160,2.2,.45))+7*float(sm(171,180,t))
    return max(a,0.)
def pose(t):
    e=2.75*(1-float(eo((t-133)/15,3.4))); s=3.1*float(ei((t-169)/12,2.4)); a=atan(INCL); dx=e+s; k=float(mola(t-160,1.5,.35))*(t>=160)*.010
    B=np.array([[0,-1,0],[0,0,-1],[1,0,0]],float)          # modelo: +Y->-x, +Z->-y(camera), +X->z
    return TR((PV[0]+dx*cos(a),PV[1],zc(PV[0])+dx*sin(a)+k),rot('y',-a)@rot('x',.20+.05*sin(t*.09))@B,ES)
def cam(t): p=.20*float(sm(120,200,t)); k=float(mola(t-160,2.4,.42))*(t>=160); return (.012*k,-5.72+p,.018*k),(.004*k,0,0),(0,0,1)
LENS=52.
def luzes(t): return [((-1.5,-3.4,2.5),(0,0,.2),.8,17,(.92,.96,1),.5),((2.7,-2.2,-2.1),(0,0,-.3),.8,24,(.12,.32,1),.6),((-2.9,-1.2,-.3),(0,0,0),.4,9,(.25,.48,1),.8)]
K=14; G=.0142
def prepara():
    import letras; E=type('E',(),{})(); g=np.random.default_rng(21); n=E.n=16000; nl=210; lx=np.sort(g.uniform(-XL,XL,nl)); ly=g.uniform(-.09,.09,nl); l=E.l=g.integers(0,nl,n); w=.030
    dx=g.normal(0,1,n)*w*.62; fu=np.arange(n)<n*.30; E.x=np.where(fu,g.uniform(-XL,XL,n),lx[l]+dx).astype(np.float32); l=E.l=np.where(fu,np.clip(np.searchsorted(lx,E.x),0,nl-1),l); E.y=np.where(fu,.12+.03*g.random(n),ly[l]+g.normal(0,.020,n)).astype(np.float32); E.lx=lx[l].astype(np.float32)
    f=lambda s:g.uniform(0,6.28,nl)[l].astype(np.float32); E.p1,E.p2,E.p3,E.p4=[f(0) for _ in range(4)]; E.p5=g.uniform(0,6.28,n).astype(np.float32); E.nl1=g.normal(size=nl)[l].astype(np.float32); E.nl2=g.normal(size=nl)[l].astype(np.float32); E.n1,E.n2,E.n3=[g.normal(size=n).astype(np.float32) for _ in range(3)]
    E.dl=g.random(nl)[l].astype(np.float32); E.ds=g.random(n).astype(np.float32); E.rnd=g.random(n).astype(np.float32); E.zc=(zc(E.x)+.006*E.n3+.010*E.nl1*.6).astype(np.float32)
    E.tc=156.6+3.4*cl((PV[0]-E.x)/(PV[0]+1.06)); E.tr=E.tc+2.3*E.dl+.8*E.ds; E.t2=CAI-.5+4.2*E.dl+1.0*E.ds
    MW,MH=1360,2450; E.mask=letras.mascara('CORTE',MW,MH,MW/2,MH/2,MW*1.90/(2*XL),alt=MH*2.70/(ZT-ZB),f='c560_62.ttf' if os.path.exists('c560_62.ttf') else 'c640_62.ttf',estica=1.,track=.06)[::-1].copy()
    E.r=(.0034*(.8+.45*g.random(n))).astype(np.float32); o=np.argsort(E.y)      # da frente para tras: menos pixels refeitos
    for k,v in list(vars(E).items()):
        if isinstance(v,np.ndarray) and v.shape==(n,): setattr(E,k,v[o])
    return E
def forma(E,z,t):
    "repouso + balanco; z (n,K)"
    d=((ZT-z)/(ZT-ZB)).astype(np.float32); ph=lambda p:p[:,None]; x=ph(E.x)+.011*np.sin(z*2.2+ph(E.p1))*d+.0045*np.sin(z*5.6+ph(E.p2))+.0018*np.sin(z*11+ph(E.p5)); y=ph(E.y)+.016*np.sin(z*1.9+ph(E.p3))+.004*np.sin(z*6+ph(E.p4))
    s=.085*float(mola(t-119,.17,.050))+.0; x=x+d**1.25*(s*(1+.12*ph(E.nl1))+.0055*np.sin(t*.12+ph(E.p1))); y=y+d*.012*np.sin(t*.10+ph(E.p2)); return x,y,d
def fios(E,t):
    u=np.linspace(0,1,K,dtype=np.float32)[None]; zu=ZT+(E.zc[:,None]-ZT)*u; zl=E.zc[:,None]+(ZB-E.zc[:,None])*u
    # parte de cima
    x,y,d=forma(E,zu,t); tau=np.maximum(t-E.tc,0)[:,None]; m=np.exp(-.075*tau)*np.sin(.42*tau*(1+.12*E.nl2[:,None])); x=x+d**2*.10*E.nl1[:,None]*m; y=y-np.abs(d**2*.16*m*(1+.4*E.nl2[:,None])); z=zu+.035*d*np.exp(-.11*tau)*np.sin(.6*tau)
    q=np.maximum(t-E.t2,0)[:,None]; z=z-.5*.0185*q**2; x=x+E.n1[:,None]*.0011*q**1.5+E.nl1[:,None]*.0016*q**1.4; y=y+E.n2[:,None]*.0010*q**1.5-.004*q*E.dl[:,None]; A=np.stack([x,y,z],-1)
    # parte de baixo
    x,y,d=forma(E,zl,t); q=np.maximum(t-E.tr,0)[:,None]; zm=(E.zc[:,None]+ZB)/2; th=E.nl2[:,None]*.0105*q; dz=zl-zm; X=x-E.lx[:,None]; z=zm+dz*np.cos(th)-X*np.sin(th)-.5*G*q**2; x=E.lx[:,None]+X*np.cos(th)+dz*np.sin(th)+E.n1[:,None]*.0009*q**1.4+.010*q*0; x=x+.020*np.sin(zl*2.6+E.p3[:,None]+q*.22)*cl(q/10); y=y+E.n2[:,None]*.0012*q**1.4-.006*q*(E.dl[:,None]-.3); B=np.stack([x,y,z],-1)
    return np.concatenate([A,B]).astype(np.float32),zu,zl
def quadro(E,f,W_,H_,S,th=4):
    import fio; t0,t1=f-OBT,f+OBT; P0,zu,zl=fios(E,t0); P1,_,_=fios(E,t1); n=E.n; xx=np.concatenate([E.x,E.x])[:,None]*np.ones((1,K)); zz=np.concatenate([zu,zl]); uv=np.stack([(xx+XL)/(2*XL),(zz-ZB)/(ZT-ZB)],-1).astype(np.float32)
    R=np.concatenate([E.r,E.r])[:,None]*np.ones((1,K),np.float32); R[n:]=np.where((f+.5<E.tc)[:,None],R[n:],R[n:]); cor=np.empty((2*n,K,3),np.float32); cor[:]=(.0085,.0095,.0125); ocl=None
    if 133<=f<=182:
        O=np.load('ocl.npz'); V0=[];V1=[];T=[];k=0
        for i,sg in((0,1),(1,-1)):
            v=O[f'tes{i}_V']; a0,a1=TR((0,0,0),rot('z',-sg*rad_(abre(t0)))),TR((0,0,0),rot('z',-sg*rad_(abre(t1)))); V0.append(ap(pose(t0)@a0,v)); V1.append(ap(pose(t1)@a1,v)); T.append(O[f'tes{i}_T']+k); k+=len(v)
        ocl=dict(V0=np.concatenate(V0),V1=np.concatenate(V1),tri=np.concatenate(T))
    e=np.array(cam(f)[0]); return fio.render(W_,H_,S,cam(t0),cam(t1),LENS,float(-e[1]),.020,P0,P1,R,[fio.luz(*l) for l in luzes(f)],cor=cor,rnd=np.concatenate([E.rnd,E.rnd]),cab=dict(spec=.62,beta=.080,shift=.05,tt=.10,trt=1.1,dif=1.2,amb=(.55,.70,1.1),cTRT=(.05,.055,.078),ambu=0.),letra=dict(uv=uv,mask=E.mask,cor=(.99,.90,.72),trt=(.36,.34,.30),dif=8.5),ocl=ocl,SM=2048,cen=(0,0,0),raio=2.9,bias=.010,fundo=(0,0,0),th=th)
rad_=lambda d:d*pi/180
if __name__=='__main__':
    fs=eval(sys.argv[1]); W_,H_,S=[int(x) for x in sys.argv[2:5]]; out=sys.argv[5]; os.makedirs(out,exist_ok=True); E=prepara()
    for f in fs:
        if os.path.exists(f'{out}/{f:04d}.npy'): continue
        t=time.time(); b=quadro(E,f,W_,H_,S); np.save(f'{out}/{f:04d}.npy',b.astype(np.float16)); print('q',f,round(time.time()-t,1),flush=True)
