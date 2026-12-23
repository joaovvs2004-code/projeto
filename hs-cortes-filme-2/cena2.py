"""HS Cortes, filme 2: um plano so. Tudo e cobalto, so o cabelo e preto. Uso: cena2.py '<quadros>' L A S pasta [threads]
Compassos (150 BPM, 12 quadros por tempo): 0 dia 1 | 12-144 cresce ate o dia 90 | 144-168 silencio e sopro | 168-312 torno | 312 freio | 360 assinatura"""
import sys,os,time,numpy as np,fio; from comum import *; from cabelo import *; import cabeca as CB
from scipy.ndimage import gaussian_filter1d,map_coordinates
FIM=480; PX,D_=30.,120.; COB=np.float32((.018,.118,.93)); NV=4; EM=9.4; T_=np.arange(0,FIM+1,.25); DT=.25; OBT=.24
F_G0,F_G1,F_SOP,F_ON,F_C0,F_C1,F_FR=10,144,151,162,177,300,312; F_P=432      # cresce, sopro, maquina liga, primeiro e ultimo corte, freio, tudo parado
# ---- giro (graus): meia volta calma, recuo, torno, freio no angulo de capa
HERO=128.
def _giro():
    p=HERO+4-(HERO-14)*sm(4,146,T_)-9*sm(152,168,T_)      # recuo antes de girar
    v=np.where(T_<182,sm(166,182,T_),np.where(T_>292,1-sm(292,F_FR,T_),1.)); c=np.cumsum(v)*DT; c/=c[-1]
    ini=p[np.searchsorted(T_,168)]; p=p+(HERO+360*NV-ini)*c; f=T_-F_FR; p=p+np.where(f>0,5.5*np.exp(-f/9.)*np.sin(f*.36),0); return p+3.0*sm(330,F_P,T_)
PSI=_giro(); psi=lambda t:np.interp(t,T_,PSI); W_=np.gradient(PSI,DT); 
MX=int(os.environ.get('MX',900))
def dia(t): t=np.asarray(t,float); u=cl((t-F_G0)/(F_G1-F_G0)); g=1+89*(.62*u+.38*u*u*(3-2*u)); c=cl((t-F_C0)/(F_C1-F_C0)); return np.where(t<F_C0,g,90-89*(c**.92))
def zc(t): return np.interp(t,[F_C0-14,F_C0,188,262,284,F_C1,F_C1+6],[-10.5,-9.6,-7.4,6.4,11.0,14.2,15.5])
LARG=2.45      # meia altura util da lamina
def _mola(alvo,w0,z):
    x=v=0.; o=np.empty(len(alvo))
    for i,a in enumerate(alvo):
        for _ in range(4): v+=(w0*w0*(a-x)-2*z*w0*v)*DT/4; x+=v*DT/4
        o[i]=x
    return o
om=np.radians(W_); CENT=np.maximum(_mola(om*om*34.,.42,.30),-.2); LAG=_mola(-om*2.6-np.gradient(om,DT)*26.,.42,.22)
AC=radians(140.)      # onde a maquina encosta (visto de cima, a partir de +x)
class Cena:
    def __init__(s,dens=270):
        s.c=c=Cabelo(dens=dens); Z=np.load('cabeca.npz'); s.V,s.N,s.F,s.AO=[Z[k] for k in('V','N','F','AO')]; s.D,s.lo,s.h=c.D,c.lo,c.h; s._raio(); s._corte(); s._capa(); s.M=dict(np.load('maquina.npz'))
        h=linha(s.V.astype(float)); v=s.V.astype(float); am=np.concatenate([np.abs(s.V[:,:1]),s.V[:,1:]],1); s.vo=(CB.orelha(am)>.3); s.vL=np.where(s.vo&(h>-.05)&(v[:,2]>-7),dia1(v),-1); s.vtc=s.tcorte(v)
        q=(v[:,1]>1.0)&(v[:,2]<np.interp(v[:,1],[1,3,5.2,6.6,8.2,9.3],[-2.3,-2.8,-3.9,-4.0,-3.6,-3.65]))&(v[:,2]>np.interp(v[:,1],[1,4,7,8.6],[-6.6,-9.2,-10.4,-10.4])); s.vb=s.vo&q&~((v[:,0]/2.35)**2+((v[:,2]+5.25)/.86)**2<1)
    def am(s,P): return map_coordinates(s.D,((P-s.lo)/s.h).T,order=1,mode='nearest')
    def _raio(s):
        "raio da cabeca por azimute e altura, com folga da largura da lamina"
        az=np.radians(np.arange(0,360,3.)); z=np.arange(-12,14.4,.6); A,Zz=np.meshgrid(az,z,indexing='ij'); r=np.full(A.shape,13.5); vivo=np.ones(A.shape,bool)
        for _ in range(260):
            P=np.stack([AX+r*np.cos(A),AY+r*np.sin(A),Zz],-1).reshape(-1,3); d=s.am(P).reshape(A.shape); vivo&=(d>.03)&(r>.4); r=np.where(vivo,r-np.maximum(d*.6,.03),r)
            if not vivo.any(): break
        from scipy.ndimage import maximum_filter
        s.rz=z; s.rr=maximum_filter(r,size=(9,7),mode=('wrap','nearest')); f=np.arange(140,FIM,.25); a=np.degrees(AC)-psi(f); s.rf=f; q=map_coordinates(s.rr,[np.mod(a,360)/3.,(np.clip(zc(f),-12,14.2)+12)/.6],order=1,mode='grid-wrap'); s.rt=gaussian_filter1d(q,6.); s.inc=gaussian_filter1d(np.gradient(gaussian_filter1d(np.interp(np.clip(zc(f),-12,14.),z,s.rr.mean(0)),8),.25)/np.maximum(np.gradient(zc(f),.25),.04),10.)
    def tcorte(s,R):
        "instante em que a maquina alcanca cada raiz: primeira passagem com a lamina na altura"
        a=np.degrees(np.arctan2(R[:,1]-AY,R[:,0]-AX)); f=np.arange(166,F_FR,.1); p=psi(f); alvo=np.degrees(AC)-a; k0=np.ceil((p[0]-alvo)/360); tc=np.full(len(R),1e6); g=np.random.default_rng(5); jz=g.normal(0,.10,len(R))
        for k in range(NV+2):
            q=alvo+360*(k0+k); ok=(q>=p[0])&(q<=p[-1]); t=np.interp(q,p,f); ok&=(zc(t)+LARG+jz>=R[:,2])&(t>=F_C0-3); tc=np.where(ok,np.minimum(tc,t),tc)
        return np.where(tc>1e5,F_C1+4+g.uniform(0,3,len(R)),tc)
    def _corte(s): c=s.c; s.tc=s.tcorte(c.R); s.tc[c.t>=3]=1e6
    def _capa(s,n=360,m=150):
        a=np.linspace(0,2*pi,n,endpoint=False); q=np.array([(5.75,5.95,-3.3,-10.7),(6.15,6.35,-3.3,-10.55),(6.32,6.5,-3.3,-10.9),(6.34,6.55,-3.3,-11.9),(6.55,6.75,-3.35,-12.3),(7.6,7.5,-3.5,-12.75),(10.2,8.6,-3.8,-13.9),(13.6,9.7,-4.1,-15.7),(16.6,10.9,-4.3,-18.3),(18.6,12.,-4.4,-21.8),(20.1,13.4,-4.4,-26.5),(21.8,15.5,-4.4,-34),(23.6,18,-4.4,-44)])
        from scipy.interpolate import PchipInterpolator
        u=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]); u/=u[-1]; uu=np.concatenate([np.linspace(0,.11,46),np.linspace(.11,1,m-45)[1:]]); rx,ry,cy,z=PchipInterpolator(u,q)(uu).T; g=np.random.default_rng(4); S=np.clip((uu-.10)/.9,0,1); dob=np.zeros((m,n))
        for nn,am,fs in((5,.55,.3),(8,.50,.7),(13,.26,1.1),(21,.11,1.6)): ph=g.uniform(0,6.28)+g.normal(0,1.)*S*2.2; dob+=am*(1-np.abs(np.sin(nn/2*a[None]+ph[:,None]+.5*np.sin(a[None]*2+nn)))**.55)*(S[:,None]**.55)*(1.25)
        dob*=2.3; dob+=.05*np.sin(34*a)[None]*np.exp(-((uu-.115)/.05)**2)[:,None]*(uu>.10)[:,None]; rp=np.full(n,12.); vivo=np.ones(n,bool)
        for _ in range(200):
            d=np.min([s.am(np.stack([rp*np.cos(a),-3.3+rp*np.sin(a),np.full(n,zz)],1)) for zz in(-10.6,-11.6)],0); vivo&=d>.02; rp=np.where(vivo,rp-np.maximum(.6*d,.02),rp)
        rp=gaussian_filter1d(rp,4,mode='wrap'); el=1/np.sqrt((np.cos(a)/6.32)**2+(np.sin(a)/6.5)**2); jus=(rp+.34-el)[None]*(1-sm(.10,.42,uu))[:,None]; X=(rx[:,None]+dob+jus)*np.cos(a); Y=cy[:,None]+(ry[:,None]+dob+jus)*np.sin(a); Zz=np.repeat(z[:,None],n,1)-.35*dob*S[:,None]; s.cV=np.stack([X,Y,Zz],-1).reshape(-1,3).astype(np.float32); s.cS=np.repeat(S,n); i,j=np.meshgrid(np.arange(m-1),np.arange(n),indexing='ij'); A=i*n+j; B=i*n+(j+1)%n; s.cF=np.stack([np.stack([A,B,B+n],-1),np.stack([A,B+n,A+n],-1)],2).reshape(-1,3).astype(np.int32)
        dd=dob-gaussian_filter1d(dob,14,axis=1,mode='wrap'); s.cAO=np.clip(.88+dd*.62-.35*np.exp(-((uu-.105)/.012)**2)[:,None],.25,1).reshape(-1).astype(np.float32); s.nm=(m,n); s._pousa()
    def _pousa(s):
        "mechas cortadas pousadas na capa: ponto da malha, direcao no tecido e quadro em que pousam"
        g=np.random.default_rng(12); up=np.where((s.cS>.10)&(s.cS<.62))[0]; w=np.exp(-((s.cS[up]-.24)/.17)**2); n=330; k=g.choice(up,n,p=w/w.sum()); m=g.integers(3,16,n); s.pk=np.repeat(k,m); j=np.repeat(np.arange(n),m); N=len(j); an=g.uniform(0,6.28,n)[j]+g.normal(0,.35,N); s.pa=an; s.pL=(g.uniform(.7,2.6,n)[j]*g.uniform(.7,1.1,N)); s.pc=g.normal(0,.5,n)[j]+g.normal(0,.12,N); s.po=g.normal(0,.10,(N,2)); s.pt=np.sort(g.uniform(F_C0+10,F_FR+6,n))[g.permutation(n)][j]; s.pr=g.uniform(.0050,.0066,N); s.prn=g.random(N)
    def pousados(s,V,Nn,f):
        i=s.pk; p,n=V[i].astype(float),Nn[i].astype(float); t1=np.cross(n,[0,0,1.]); t1/=np.linalg.norm(t1,axis=1,keepdims=True)+1e-9; t2=np.cross(n,t1); u=np.linspace(-.5,.5,9); x=u[None]*s.pL[:,None]; y=s.pc[:,None]*(x*x/np.maximum(s.pL[:,None],.3)-s.pL[:,None]*.08); a,b=np.cos(s.pa)[:,None],np.sin(s.pa)[:,None]; X=x*a-y*b+s.po[:,:1]; Y=x*b+y*a+s.po[:,1:]; h=.035+.05*np.abs(u[None])*(1+s.prn[:,None])
        return (p[:,None]+t1[:,None]*X[...,None]+t2[:,None]*Y[...,None]+n[:,None]*h[...,None]).astype(np.float32),s.pr*np.clip((f-s.pt)/2.5,0,1)
    def capa(s,t):
        tw=np.radians((psi(t)-psi(t-5))*.42); a=np.radians(psi(t))-tw*np.clip(s.cS*1.6,0,1); inch=1+.10*np.clip(CENT[int(cl(t,0,FIM)/DT)],0,1.4)*np.clip(s.cS*1.3-.15,0,1); x=(s.cV[:,0]-AX)*inch; y=(s.cV[:,1]-AY)*inch; co,si=np.cos(a),np.sin(a); return np.stack([AX+x*co-y*si,AY+x*si+y*co,s.cV[:,2]],1).astype(np.float32)
    def normais(s,V): m,n=s.nm; P=V.reshape(m,n,3); du=np.gradient(P,axis=0); dv=np.roll(P,-1,1)-np.roll(P,1,1); N=np.cross(dv,du); N/=np.linalg.norm(N,axis=2,keepdims=True)+1e-9; return -N.reshape(-1,3).astype(np.float32)
    def maquina(s,t):
        "matriz da maquina: encosta no perfil, sobe com ele, sai com um golpe de pulso"
        r=float(np.interp(t,s.rf,s.rt)); z=float(zc(t)); k=float(np.interp(t,s.rf,s.inc)); L=float(np.interp(z,[-12,1,6,9,12,14],[.15,.25,.55,1.2,2.4,3.0])); er=np.array([cos(AC),sin(AC),0]); ez=np.array([0,0,1.]); tg=ez+er*np.clip(k,-1.6,.25); tg/=np.linalg.norm(tg); n=er-tg*(er@tg); n/=np.linalg.norm(n); b=np.cross(tg,n)
        inc=radians(24+6*sin(t*.21)); y=tg*cos(inc)-n*sin(inc); zz=n*cos(inc)+tg*sin(inc); gi=radians(16); x=np.cross(y,zz); R=np.stack([x*cos(gi)+zz*sin(gi),y,zz*cos(gi)-x*sin(gi)],1)      # lamina para cima, HS virado para a camera
        p=np.array([AX,AY,z])+er*(r+L+.35)+vibra(t,3,.05)*.10; e=float(1-eo((t-F_ON+4)/18.,3.2)); q=float(ei((t-F_C1-1)/15.,2.2)); p=p+np.array([-19.,3.,-13.])*e+np.array([-30.,5.,-7.])*q; R=rot('y',.55*e+.35*q)@R; return p-R@np.array([0,.985*EM,-.10*EM]),R
    def malhas(s,t0,t1,f):
        c0,c1=radians(psi(t0)),radians(psi(t1)); cm=radians(psi(f)); ax=np.array([AX,AY,0]); g=lambda V,a:((V-ax)@rot('z',a).T+ax).astype(np.float32); LV=np.where(s.vL>=0,np.where(f<s.vtc,np.maximum(s.vL,0)+TAXA*(float(dia(min(f,F_G1)))-1),s.vL),0); cob=np.clip(LV/.9,0,1)**.7*(s.vL>=0); cb=s.vb*np.where(f<s.vtc,np.clip(.034*(float(dia(min(f,F_G1)))-1)/1.4,0,1)*.62,0); cob=np.maximum(cob,cb)
        C0,C1,CM=s.capa(t0),s.capa(t1),s.capa(f); P=[(g(s.V,c0),g(s.V,c1),g(s.N,cm)-g(np.zeros((1,3)),cm),COB*(1-.90*cob[:,None]),s.F,s.AO,np.tile((.035,.40),(len(s.V),1))),(C0,C1,s.normais(CM),np.tile(COB*.92,(len(C0),1)),s.cF,s.cAO,np.tile((.012,.62),(len(C0),1)))]
        if F_ON-4<f<F_C1+16:
            M=s.M; ve=M['V'].astype(float)*EM; o=[]
            for t in(t0,t1): p,R=s.maquina(t); v=ve.copy(); v[:,0]+=M['CO']*.35*sin(t*5.1); o.append((v@R.T+p).astype(np.float32))
            p,R=s.maquina(f); mt=M['MT']; k=np.where(mt[:,:1]>.3,1.35,np.where(mt[:,:1]<.06,.55,1.)); P.append((o[0],o[1],(M['N']@R.T).astype(np.float32),COB*k*1.25,M['F'],M['AO']**.6,mt*np.float32((.55,1.15))))
        k=0; F=[]
        for x in P: F.append(x[4]+k); k+=len(x[0])
        q=[np.concatenate([x[i] for x in P]).astype(np.float32) for i in(0,1,2,3,5,6)]; return dict(V0=q[0],V1=q[1],N=q[2],C=q[3],tri=np.concatenate(F),ao=q[4],mat=q[5],dif=1.,spec=.035,rough=.4,ambT=(.11,.14,.24),ambG=(.035,.05,.13))
    def sopro(s,t):
        "ele sopra a franja: empurrao para cima e para a frente so no cabelo da testa"
        u=t-F_SOP
        if u<0 or u>26: return None
        R=s.c.R; w=np.exp(-(R[:,0]/3.6)**2)*sm(1.5,6.,R[:,1])*(s.c.t==0)*(R[:,2]>5); e=float(sm(0,2.2,u)*(1-sm(6.5,10,u))+(-.20*np.exp(-(u-10)/5)*sin((u-10)*.9) if u>10 else 0)); fl=1+.35*np.sin(t*2.6+s.c.rnd*3+R[:,0]); return (w*e*fl)[:,None]*np.array([0,1.9,1.9])+(w*e)[:,None]*np.stack([R[:,0]*.30,0*R[:,0],0*R[:,0]],1)
    def L(s,t): c=s.c; g=c.comprimento(float(dia(min(t,F_G1)))); return np.where((t<s.tc)|(c.t>=3),g,np.where(c.t==0,np.minimum(c.L1,g),0.))
    def din(s,t): i=int(cl(t,0,FIM)/DT); return dict(cent=float(CENT[i]),lag=float(LAG[i]))
    _lot={}
    def lote(s,k):
        "mecha cortada no quadro k: forma no instante do corte e velocidade de saida"
        if k in s._lot: return s._lot[k]
        c=s.c; i=np.where((s.tc>=k)&(s.tc<k+1)&(c.t!=1))[0]; g=np.random.default_rng(900+k); Lo=c.comprimento(90.)
        if len(i)>MX: i=i[np.argsort(((c.idm[i]*2654435761)%1000)*10.+c.rnd[i])[:MX]]
        if len(i)==0: s._lot[k]=None; return None
        P=c.pontos(Lo,radians(psi(k+.5)),sel=i,K=9,**s.din(k+.5)); f0=np.where(c.t[i]==0,c.L1[i],0)/np.maximum(Lo[i],1e-3); f0=np.clip(f0,0,.9); u=f0[:,None]+(1-f0[:,None])*np.linspace(0,1,6); a=np.clip((u*8).astype(int),0,7); b=u*8-a; r=np.arange(len(i))[:,None]; Q=P[r,a]*(1-b[...,None])+P[r,a+1]*b[...,None]
        m=c.idm[i]*7+(c.rnd[i]*2.5).astype(int); _,j=np.unique(m,return_inverse=True); n=j.max()+1; q=lambda sg:g.normal(0,sg,(n,3))[j]; cen=np.stack([np.bincount(j,Q[:,2,e])/np.bincount(j) for e in range(3)],1)[j]; e=cen-np.array([AX,AY,0]); e[:,2]=0; rl=np.linalg.norm(e,axis=1,keepdims=True); e/=rl; tg=np.stack([-e[:,1],e[:,0],0*rl[:,0]],1); w=radians(abs(float(np.interp(k+.5,T_,W_)))); fo=g.uniform(.45,1.35,n)[j][:,None]
        v=tg*(rl*w*.95*fo)+e*(.75+.85*g.gamma(2.,.5,n)[j][:,None])+np.array([0,0,1.])*(.55+.55*g.normal(size=n)[j][:,None])+q(.22)+g.normal(0,.06,(len(i),3)); gi=q(.17)+g.normal(0,.03,(len(i),3)); s._lot[k]=dict(Q=Q,cen=cen,v=v,gi=gi,i=i,t0=k+.5); return s._lot[k]
    def soltos(s,t,ks):
        P=[]
        for k in ks:
            o=s.lote(k); T=max(t-o['t0'],0.); a=.055; e=(1-exp(-a*T))/a; d=o['v']*e; d[:,2]-=.5*.155*T*T/(1+.02*T); an=np.linalg.norm(o['gi'],axis=1,keepdims=True); ex=o['gi']/an; th=an*T; X=(o['Q']-o['cen'][:,None])*(1+.012*min(T,14)); co,si=np.cos(th)[...,None],np.sin(th)[...,None]; ex=ex[:,None]; Y=X*co+np.cross(ex,X)*si+ex*(ex*X).sum(2,keepdims=True)*(1-co); P.append(Y+(o['cen']+d)[:,None])
        return np.concatenate(P).astype(np.float32)
    def quadro(s,f,W,H,S,th=4):
        c=s.c; K=9; U=np.linspace(0,1,K); t0,t1=f-OBT,f+OBT; L=s.L(f); k=L>.004; Ls=L; fz=s.sopro(f); P0=c.pontos(Ls,radians(psi(t0)),sel=k,K=K,forca=s.sopro(t0),**s.din(t0)); P1=c.pontos(Ls,radians(psi(t1)),sel=k,K=K,forca=s.sopro(t1),**s.din(t1)); R=c.rad[k][:,None]*(1-.55*U**2.5); es=np.clip(.10+L[k]/2.6,.1,1)*np.where(c.t[k]==2,.55,1.); rnd=c.rnd[k]
        ks=[q for q in range(max(int(F_C0)-4,int(f)-34),int(ceil(f))) if s.lote(q) is not None]
        if ks:
            Q0,Q1=s.soltos(t0,ks),s.soltos(t1,ks); i=np.concatenate([s.lote(q)['i'] for q in ks]); id_=np.concatenate([np.full(len(s.lote(q)['i']),f-q) for q in ks]); e=lambda Q:np.concatenate([Q,np.repeat(Q[:,-1:],K-6,1)],1); P0=np.concatenate([P0,e(Q0)]); P1=np.concatenate([P1,e(Q1)]); q=np.zeros((len(i),K)); q[:,:6]=c.rad[i][:,None]*1.15*(1-.35*np.linspace(-1,1,6)**2)*(1-sm(26,34,id_))[:,None]; R=np.concatenate([R,q]); es=np.concatenate([es,np.full(len(i),.30)]); rnd=np.concatenate([rnd,c.rnd[i]])
        if f>F_C0+10:
            A0,A1=s.capa(t0),s.capa(t1); Q0,r=s.pousados(A0,s.normais(A0),f); Q1,_=s.pousados(A1,s.normais(A1),f); v=r>0; P0=np.concatenate([P0,Q0[v]]); P1=np.concatenate([P1,Q1[v]]); R=np.concatenate([R,np.repeat(r[v][:,None],K,1)]); es=np.concatenate([es,np.full(v.sum(),.35)]); rnd=np.concatenate([rnd,s.prn[v]])
        cor=np.empty((len(P0),K,3),np.float32); cor[:]=(.0085,.0095,.0125); c0,c1=cam(t0),cam(t1); lz=[fio.luz((-52,46,46),(0,0,2),24,25000,(.82,.91,1.)),fio.luz((60,-18,18),(0,0,0),24,20000,(.70,.82,1),46),fio.luz((-24,-58,54),(0,0,4),32,18000,(.80,.90,1))]
        return fio.render(W,H,S,c0[:2],c1[:2],c0[2],D_-3.,.55,P0,P1,R.astype(np.float32),lz,cor=cor,rnd=rnd.astype(np.float32),esp=es.astype(np.float32),cab=dict(spec=.30,beta=.10,shift=.06,tt=.10,trt=.7,dif=1.,amb=(.42,.56,.95),cTRT=(.034,.042,.066)),malha=s.malhas(t0,t1,f),SM=1400,teto=.42,psm=2,cen=(0,-1,-2),raio=25,bias=.06,env=((.10,.13,.22),(.03,.05,.14)),th=th)
def cam(t):
    "camera: aproxima no crescimento, sobe com a maquina, assenta no final"
    z=1+.045*sm(0,146,t)-.045*sm(166,190,t)+.05*sm(306,330,t)+.02*sm(330,F_P,t); el=radians(1.5-3.5*sm(20,146,t)+3.5*sm(166,200,t)+6.5*sm(226,296,t)-4.5*sm(300,326,t)); a=np.array([0,-.8,1.6+.5*sm(100,146,t)*(1-sm(166,186,t))]); v=vibra(t,7,.010)*.10*(1-sm(390,F_P,t)); return a+D_*np.array([0,cos(el),sin(el)])+v,a,PX*z*D_/960*18
def grava(p,o): import OpenEXR; OpenEXR.File({'compression':OpenEXR.ZIP_COMPRESSION,'type':OpenEXR.scanlineimage},{'RGBA':np.ascontiguousarray(o,np.float16)}).write(p)
def le(d,f):
    import OpenEXR
    with OpenEXR.File(f'{d}/{f:06.1f}.exr') as x: return np.nan_to_num(np.array(x.channels()['RGBA'].pixels,np.float32))
def cor_fundo(W,H,f=0): yy,xx=np.mgrid[0:H,0:W]; r=np.sqrt(((xx/W-.5)/.80)**2+((yy/H-.43)/.60)**2); return np.array([.024,.138,.98],np.float32)*(1.02-.80*sm(.05,1.25,r))[...,None]
if __name__=='__main__':
    fs=[float(x) for x in eval(sys.argv[1])]; W,H,S=[int(x) for x in sys.argv[2:5]]; out=sys.argv[5]; th=int(sys.argv[6]) if len(sys.argv)>6 else 4; os.makedirs(out,exist_ok=True); fs=[f for f in fs if not os.path.exists(f'{out}/{f:06.1f}.exr')]; s=Cena(float(os.environ.get('DENS',270))) if fs else None
    for f in fs: t=time.time(); o=s.quadro(f,W,H,S,th); grava(f'{out}/tmp{os.getpid()}.exr',o); os.replace(f'{out}/tmp{os.getpid()}.exr',f'{out}/{f:06.1f}.exr'); print('q',f,round(time.time()-t,1),flush=True)
