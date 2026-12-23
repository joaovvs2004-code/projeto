"Monta e renderiza um estado do olho: pele com glitter, globo com cornea refrativa, cilios, sobrancelha, luz do ceu + sol + anel"
import numpy as np,cv2,os,time
from math import *
import olho as O, forma as F
from forma import sm,mix,f32
D=os.path.dirname(os.path.abspath(__file__))
_t={}
def tex(n):
    if n not in _t: _t[n]=dict(np.load(f'{D}/tex_{n}.npz'))
    return _t[n]
def pega(I,x,y,L):
    "amostra telha periodica de L mm"
    n=I.shape[0]; a=np.mod(x/L*n,n).astype(np.float32); b=np.mod(y/L*n,n).astype(np.float32); return cv2.remap(I,a,b,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
def fib_hemi(n,z0=.03): i=np.arange(n)+.5; z=z0+(1-z0)*(i/n); a=pi*(1+5**.5)*i; r=np.sqrt(1-z*z); return np.stack([r*np.cos(a),r*np.sin(a),z],1)
def base_de(d): d=np.asarray(d,float)/np.linalg.norm(d); u=np.cross([1.,0,0] if abs(d[0])<.9 else [0,1.,0],d); u/=np.linalg.norm(u); return d,u,np.cross(d,u)
def disco(d,ang,n): d,u,v=base_de(d); i=np.arange(n)+.5; r=np.sqrt(i/n)*tan(ang); a=2.39996*i; q=d+u*(r*np.cos(a))[:,None]+v*(r*np.sin(a))[:,None]; return q/np.linalg.norm(q,axis=1,keepdims=True)
def anel(d,ang,n): d,u,v=base_de(d); a=2*pi*(np.arange(n)+.5)/n; q=d*cos(ang)+(u*np.cos(a)[:,None]+v*np.sin(a)[:,None])*sin(ang); return q
class Luz:
    "ceu em gradiente (5 paradas de elevacao em torno de 'up'), sol, anel de luz. ganhos em irradiancia"
    def __init__(s,cores,elev=(-1,-.02,.14,.45,1),sol=(0,1,.1),solr=.03,solc=(0,0,0),solE=(0,0,0),halo=(0,0,0),halok=.3,an=(0,0,1),a0=0,a1=0,anE=(0,0,0),anL=(0,0,0),corte=(0,0),nd=44,ns=10,na=18,sols=.035,ceuk=1.,frente=None):
        q=s.q=O.Ceu(); q.up[:]=(0,0,1); q.e[:]=elev; q.c[:]=[float(v) for c in cores for v in c]; so=np.asarray(sol,float); so/=np.linalg.norm(so); q.sol[:]=so; q.solr=solr; q.solc[:]=solc; q.halo[:]=halo; q.halok=halok; q.an[:]=np.asarray(an,float)/np.linalg.norm(an); q.a0,q.a1=radians(a0),radians(a1); q.am=.012; q.ac[:]=anL; q.corte0,q.corte1=corte
        d=fib_hemi(nd); c=O.ceu(q,f32(d),0)+np.asarray(halo)*np.exp(-np.arccos(np.clip(d@so,-1,1))/halok)[:,None]; s.L=[np.concatenate([d,c*2*pi/nd*ceuk,np.zeros((nd,1))],1)]
        if frente is not None: s.L.append(np.array([[0,-.68,.73,*frente,0.]]))
        if max(solE)>0: d=disco(so,sols,ns); s.L.append(np.concatenate([d,np.tile(np.asarray(solE)/ns,(ns,1)),np.ones((ns,1))],1))
        if max(anE)>0: d=anel(an,radians((a0+a1)/2),na); s.L.append(np.concatenate([d,np.tile(np.asarray(anE)/na,(na,1)),np.full((na,1),2.)],1))
        s.L=f32(np.concatenate(s.L)); s.cg=[*solE,*anE]
def grade_s(d0=.045,ate=50.,fim=.16,dens=1.):
    "linhas em s: borda, dobra e testa, com passo crescente"
    a=[np.linspace(-2.2,0,int(26*dens))[:-1],np.linspace(0,.6,int(18*dens))[:-1]]; s=[.6]
    while s[-1]<ate: s.append(s[-1]+(d0 if s[-1]<13.6 else min(fim,d0*(1+(s[-1]-13.6)*.06)))/dens)
    return np.concatenate(a+[np.array(s)])
class Pele:
    def __init__(s,Nu=2400,ss=None,ouro=1.,jan=None):
        s.ss=grade_s() if ss is None else ss; s.Nc=300; s.nuc=np.arange(s.Nc)*2*pi/s.Nc; s.jan=jan; s.fecha=0 if jan else 1; s.nu=np.linspace(*jan,Nu) if jan else np.arange(Nu)*2*pi/Nu; s.ss=s.ss.astype(np.float32); s.ouro=ouro; s.det=None
    def base(s,o,ol,olhar):
        P=F.casca(s.nuc[:,None],s.ss[None],o,ol,olhar).astype(np.float32); return F.interp_nu(P,s.nuc,s.nu).transpose(1,0,2)      # linhas s, colunas nu
    def mapas(s,o):
        "cores, relevo e brilho em coordenadas do material"
        _,q=F.casca(s.nuc[:,None],s.ss[None],0.,0.,(0,0),lab=True); g=lambda a:F.interp_nu(a.astype(np.float32)[...,None],s.nuc,s.nu)[...,0].T; x0,y0,h,hc=[g(q[k]) for k in('x0','y0','h','hc')]; cima=(np.sin(s.nu)>=0)[None] if s.jan is None else np.full((1,len(s.nu)),np.sin((s.jan[0]+s.jan[1])/2)>=0); u=np.cos(s.nu)[None]; S=s.ss[:,None].astype(np.float32)+0*x0; sn=np.abs(np.sin(s.nu))[None]
        T=tex('pele'); L=float(T['L']); hp=pega(T['h'],x0,y0,L); hp2=pega(T['h'],x0*2.6+7,y0*2.6+3,L); cor=pega(T['cor'],x0+3.1,y0+5.7,L); man=pega(T['man'],x0*.7,y0*.7,L)
        t=tex('ouro'); Lo=float(t['L']); ho=pega(t['h'],x0,y0,Lo); zo=pega(t['z'],x0,y0,Lo)
        fino=sm(.05,1.2,S); lid=np.where(cima,1-sm(.9,1.35,h/np.maximum(hc,.5)),0)*sm(.0,.5,S)
        mo=np.where(cima,(1-sm(.93,1.42,h/np.maximum(hc,.5)))*sm(-.02,.6,S)*sm(-1.02,-.80,u)*(1-.35*sm(.55,1.,u)),sm(.45,1.0,S)*(1-sm(2.0,4.6,S))*.75*sm(-.96,-.5,u)); mo=mo*s.ouro*np.clip(.92+.16*man,0,1); s.mo=mo
        em=sm(.0,.30,sn); mo=mo*em; s.mo=mo
        esf=em*np.where(cima,np.exp(-((h-hc*1.10)/(2.6+2.*sm(-.2,1,u)))**2)*(.80*sm(-.95,.1,u)+.12),np.exp(-((S-1.5)/2.2)**2)*.30*sm(-.4,.9,u))*sm(0,1.5,S); lin=np.exp(-(np.maximum(S-.18,0)/np.where(cima,.62,.22))**2)*np.where(cima,1.,.62)*sm(-.85,-.02,S)*sm(-1.0,-.86,u)
        pele=f32((.375,.192,.118)); verm=np.exp(-(((x0+13)/6)**2+((y0+3)/6)**2))+.55*np.exp(-((y0+11)/5)**2-((x0+2)/12)**2); A=pele*(1+.45*(cor-1)+.022*man)[...,None]*(1-.22*verm[...,None]*f32((.45,1.,.75))); A=A*(1-(esf*.80)[...,None]*f32((.86,.93,.96))); ro=np.full(S.shape,.44,np.float32)+.05*man; F0=np.full(S.shape+(3,),.030,np.float32)
        br=(S<0).astype(np.float32)*sm(0,-.35,S); rosa=f32((.375,.158,.128)); A=A*(1-br[...,None])+rosa*br[...,None]*(1+.12*man)[...,None]; ro=ro*(1-br)+.22*br
        cg=f32((.62,.330,.095)); kg=mo[...,None]; A=A*(1-.86*kg)+cg*.17*kg*(.6+.7*zo)[...,None]; F0=F0*(1-kg)+cg*(1.15*(.45+.9*zo))[...,None]*kg; ro=ro*(1-mo)+(.36+.10*(1-zo))*mo
        A=A*(1-.965*lin[...,None]); F0=F0*(1-.75*lin[...,None]); ro=ro*(1-lin)+.5*lin
        rg=lambda a,b,c:np.minimum(np.sin(h*a+b*man+c+.9*np.sin(x0*.33+c)),.25)*np.clip(.5+.6*pega(T['man'],x0*1.7+c*9,y0*1.7,L),0,1.2)
        ruga=.028*(rg(7.1,2.3,.3)+.8*rg(4.3,2.0,2.1))*np.where(cima,sm(2.5,6,h)*(1-sm(hc*.96,hc*1.05,h)),0)*em+.022*(rg(5.2,2.2,4.)+rg(8.3,2.7,1.1)*.6)*np.where(cima,0,sm(2,4,h)*(1-sm(8,12,h)))*em
        s.relevo=((hp*.62+hp2*.22)*fino*(1-.55*mo)+ruga+ho*1.05*mo*(1-lin)); s.A,s.F0,s.ro,s.S,s.br=A,F0,ro,S,br; s.x0,s.y0=x0,y0; s.sn=sn; s.cima=cima; s.lin=lin
    def faz(s,o0,o1,olhar0,olhar1):
        if s.det is None: s.mapas(0); s.det=1
        P=[s.base(o,o,g) for o,g in((o0,olhar0),(o1,olhar1))] if (o0,olhar0)!=(o1,olhar1) else [s.base(o0,o0,olhar0)]; o=[]
        for p in P: n=O.normais(p,s.fecha,-1.); o.append(p+n*s.relevo[...,None])
        s.P0,s.P1=o[0],o[-1]; s.P=(o[0]+o[-1])*.5 if len(o)>1 else o[0]; s.lisa=(P[0]+P[-1])*.5; s.N=O.normais(s.P,s.fecha,-1.); s.Nl=O.normais(s.lisa,s.fecha,-1.); return s
    def ocl(s,ku=None,ks=5):
        ku=ku or max(1,s.lisa.shape[1]//260); j=np.unique(np.concatenate([np.arange(0,min(48,len(s.ss)),3),np.arange(48,len(s.ss),ks),[len(s.ss)-1]])); i=np.arange(0,s.lisa.shape[1],ku); V=s.lisa[np.ix_(j,i)]-s.Nl[np.ix_(j,i)]*.05; a,b=len(j),len(i); return V.reshape(-1,3),tri_grade(a,b,s.fecha)
def tri_grade(a,b,fecha): m=b if fecha else b-1; j,i=np.meshgrid(np.arange(a-1),np.arange(m),indexing='ij'); k=(i+1)%b; q=lambda y,x:y*b+x; return np.concatenate([np.stack([q(j,i),q(j,k),q(j+1,k)],-1).reshape(-1,3),np.stack([q(j,i),q(j+1,k),q(j+1,i)],-1).reshape(-1,3)]).astype(np.int32)
def sobe(E,j,i,sh):
    "amplia uma grade reduzida (linhas j, colunas i) para a grade cheia"
    a=np.interp(np.arange(sh[0]),j,np.arange(len(j))).astype(np.float32); b=np.interp(np.arange(sh[1]),i,np.arange(len(i))).astype(np.float32); X,Y=np.meshgrid(b,a); return cv2.remap(E,X,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
class Olho:
    def __init__(s,peles=None,nro=520,nfi=1500,romax=1.75,cil=None): s.peles=peles or [Pele()]; s.gl=None; s.cil=cil or F.Cilios(); s.cb=F.CiliosBaixo(); s.sob=F.Sobrancelha(); s.pen=F.Penugem(); s.nro,s.nfi,s.romax=nro,nfi,romax; s.pup=2.3
    def fios(s,e0,e1,mix_=1.,mix1=None,vib=(None,None),com=('cil','baixo','sob','pen'),extra=()):
        "todos os fios num K comum; material: 0 cilio, 1 cilio de baixo, 2 sobrancelha, 3 penugem"
        K=s.cil.K; P0,P1,R,M=[],[],[],[]
        def junta(a,b,r,m):
            k=a.shape[1]
            if k!=K: u=np.linspace(0,k-1,K); i=np.minimum(u.astype(int),k-2); w=(u-i).astype(np.float32); f=lambda q:q[:,i]*(1-w).reshape((1,-1)+(1,)*(q.ndim-2))+q[:,i+1]*w.reshape((1,-1)+(1,)*(q.ndim-2)); a,b,r=f(a),f(b),f(r)
            P0.append(a);P1.append(b);R.append(r);M.append(np.full(len(a),m))
        if 'cil' in com: a,r=s.cil.pontos(*e0,mix_,vib=vib[0]); b,r1=s.cil.pontos(*e1,mix_ if mix1 is None else mix1,vib=vib[1]); junta(a,b,(r+r1)/2,0)
        if 'baixo' in com: a,r=s.cb.pontos(*e0); b,_=s.cb.pontos(*e1); junta(a,b,r,1)
        if 'sob' in com: a,r=s.sob.pontos(e0[0]); b,_=s.sob.pontos(e1[0]); junta(a,b,r,2)
        if 'pen' in com: a,r=s.pen.pontos(e0[0],e0[2]); b,_=s.pen.pontos(e1[0],e1[2]); junta(a,b,r,3)
        for a,b,r,m in extra: junta(a,b,r,m)
        s.P0,s.P1,s.R,s.M=np.concatenate(P0),np.concatenate(P1),np.concatenate(R),np.concatenate(M); v=(s.R.max(1)>0); s.P0,s.P1,s.R,s.M=s.P0[v],s.P1[v],s.R[v],s.M[v]
    def ocluder(s,e): 
        nu=np.arange(260)*2*pi/260; ss=np.concatenate([np.linspace(-2.2,0,7)[:-1],np.linspace(0,14.2,46),np.geomspace(14.8,52,16)]); P=F.casca(nu[:,None],ss[None],*e).astype(np.float32).transpose(1,0,2); N=O.normais(P,1,-1.); return (P-N*.05).reshape(-1,3),tri_grade(len(ss),260,1)
    def pinta(s,luz,eye,e0,e1,H=30.,cen=(0,2,12),SM=1024,exp_pele=1.,extra=None,red=4,bias=.05,foco=None,spec=(.20,.16,.09,.22)):
        "ilumina tudo uma vez, no meio do obturador"
        t0=time.time(); Pm=(s.P0+s.P1)*.5; gr=s.M<3; V,T=s.ocluder(e0)
        if extra is not None: T=np.concatenate([T,extra[1]+len(V)]); V=np.concatenate([V,extra[0]])
        oc=O.Ocl(Pm[gr],s.R[gr],V,T); s.oc=oc; L=luz.L; dm,ky=L[L[:,6]==0],L[L[:,6]>0]; s.foco=foco; fc=lambda P:1. if foco is None else (foco[3]+(1-foco[3])*np.exp(-(((P[...,0]-foco[0])**2+(P[...,1]-foco[1])**2)/foco[2]**2)**1.2))[...,None]; med=[]
        for p in s.peles:
            sh=p.P.shape[:2]; jj=np.unique(np.r_[np.arange(0,min(60,sh[0]),2),np.arange(60,sh[0],red),sh[0]-1]); ii=np.unique(np.r_[np.arange(0,sh[1],red),sh[1]-1]); q=np.ix_(jj,ii); m=lambda a:a[q].reshape(-1,a.shape[-1]) if a.ndim==3 else a[q].reshape(-1,1)
            mat=np.concatenate([np.clip(p.ro,.05,1)[...,None],p.F0],-1); Ed,Sd=O.luz(dm,oc,512,cen,H,bias*1.6,m(p.P),m(p.Nl*.6+p.N*.4),eye,m(np.concatenate([np.maximum(mat[...,:1],.5),mat[...,1:]],-1)),.12); E=sobe(Ed.reshape(len(jj),len(ii),3),jj,ii,sh); S=sobe(Sd.reshape(len(jj),len(ii),3),jj,ii,sh)
            if len(ky): Ek,Sk=O.luz(ky,oc,SM,cen,H,bias,p.P,p.N,eye,mat,.10); E=E+Ek.reshape(sh+(3,)); S=S+Sk.reshape(sh+(3,))
            fp=fc(p.lisa); E=E*fp; S=S*fp; Eb=O.difunde(p.lisa,E,(1.25,.48,.26),p.fecha,2); w=f32((.16,.34,.48)); kd=(1-p.mo*.75)[...,None]; Ef=E*(1-kd)+(E*w+Eb*(1-w))*kd; p.C=p.A*Ef*.3183*exp_pele+S; med.append(Eb.mean((0,1))); z=np.where(p.br.max(1)>.02)[0]
            if len(z): z=slice(0,z[-1]+1); Pz,Nz=p.P[z],p.Nl[z]*.75+p.N[z]*.25; v=Pz-f32(eye); v/=np.linalg.norm(v,axis=-1,keepdims=True); nv=np.maximum(-(v*Nz).sum(-1,keepdims=True),.02); rf=v+Nz*2*nv; a=O.ceu(luz.q,rf.reshape(-1,3),3).reshape(rf.shape); vis=np.clip(E[z].sum(-1,keepdims=True)/3,0,1); p.C[z]+=np.minimum(a,30)*(.022+.5*(1-nv)**5)*p.br[z][...,None]*vis*.8*(fp[z] if foco is not None else 1.)
        s.Ep=np.mean(med,0)
        # globo
        ro=np.concatenate([np.linspace(1e-3,.60,int(s.nro*.62)),np.linspace(.60,s.romax,s.nro-int(s.nro*.62)+1)[1:]])[:,None]; fi=(np.arange(s.nfi)*2*pi/s.nfi)[None]; g=[F.globo(ro,fi,e[2]) for e in(e0,e1)]; s.G0,s.G1=g; Pg=(g[0]+g[1])*.5; olh=tuple((a+b)/2 for a,b in zip(e0[2],e1[2])); Ng=O.normais(Pg,1,-1.); Ng*=np.sign((Ng*Pg).sum(-1,keepdims=True)); s.Cg=s._globo(luz,oc,eye,Pg,Ng,ro,fi,olh,Pm,gr,SM,cen,H,e0)
        # fios
        cor=f32([(.0060,.0052,.0056),(.012,.008,.007),(.020,.012,.009),(.30,.20,.13)])[s.M]; A=np.repeat(cor[:,None],s.P0.shape[1],1); Dg=np.zeros_like(Pm); G=np.zeros(Pm.shape[:2]+(4,),np.float32)
        for mt in range(4):
            z=np.where(s.M==mt)[0]
            if len(z): d_,g_=O.luzfio(L,oc,SM,cen,H,bias*1.4,Pm[z],s.R[z],A[z],eye,spec[mt],.17); ff=fc(Pm[z]); Dg[z]=d_*ff; g_[...,::2]*=ff; G[z]=g_
        v=Pm-f32(eye); v/=np.linalg.norm(v,axis=-1,keepdims=True); rim=O.ceu(luz.q,v.reshape(-1,3),0).reshape(v.shape); s.rim=rim*np.where(s.M==3,.05,.028)[:,None,None]; s.D,s.G,s.Pm=Dg,G,Pm; s.t=time.time()-t0; return s
    def glitter(s,luz,eye,e0,e1,n=15000,raio=(.013,.042),area=(-19,18,-9,20),foco=None,tilt=.42,g=5,ganho=1.,areia=0.):
        "plaquetas hexagonais douradas presas a palpebra, cada uma um espelho"
        if 1: 
            r=np.random.default_rng(g); m=n*4; x=r.uniform(area[0],area[1],m); y=r.uniform(area[2],area[3],m); nu,ss=F.pele_z(x,y+3.1*np.clip(1-((x-F.X0)/F.A)**2,0,1),0.); _,q=F.casca(nu,ss,0.,0.,(0,0),lab=True); h,hc,u,sn=q['h'],q['hc'],q['u'],np.abs(q['sn']); ci=q['cima']; d=np.where(ci,(1-.93*sm(.80,1.12,h/np.maximum(hc,.5)))*(1-sm(1.1,1.7,h/np.maximum(hc,.5)))*sm(.25,1.2,ss)*sm(-1.02,-.7,u),.55*sm(.7,1.4,ss)*(1-sm(1.8,5.5,ss))*sm(-.9,-.3,u) if not areia else areia*sm(.5,2.,ss)*(1-sm(9,24,ss)))*sm(.0,.22,sn)*(1. if not areia else ~ci); k=r.random(m)<d; nu,ss=nu[k][:n],ss[k][:n]; m=len(nu); s._fl=((n,area),nu,ss,r.uniform(*raio,m)*(1+.8*(r.random(m)<.06)),r.normal(0,tilt,(m,2)),r.uniform(0,6.28,m),r.random(m))
        _,nu,ss,ra,ti,an,rn=s._fl; o=[]
        for e in(e0,e1): a,d,x,nn=F.quadro_raiz(nu,ss,*e); o.append((a,d,x,nn))
        hx=np.arange(6)*pi/3; V=[]
        for a,d,x,nn in o: nf=nn+x*ti[:,:1]+d*ti[:,1:]; nf/=np.linalg.norm(nf,axis=1,keepdims=True); u=x-nf*(x*nf).sum(1,keepdims=True); u/=np.linalg.norm(u,axis=1,keepdims=True); v=np.cross(nf,u); w=an[:,None]+hx[None]; V.append((a+nn*(ra*.55+.018)[:,None])[:,None]+(u[:,None]*np.cos(w)[...,None]+v[:,None]*np.sin(w)[...,None])*ra[:,None,None])
        c=V[0].mean(1); vv=c-np.asarray(eye); vv/=np.linalg.norm(vv,axis=1,keepdims=True); nf=nf*np.sign(-(vv*nf).sum(1,keepdims=True)); rf=vv-2*(vv*nf).sum(1,keepdims=True)*nf; q=O.Ceu.from_buffer_copy(luz.q); q.solr=max(q.solr*2.6,.13); a=O.ceu(q,f32(rf),3); E=O.luz(luz.L,s.oc,1024,(0,2,12),30.,.06,f32(c+nn*.05),f32(nn),eye,None,.3); lum=np.clip(E.sum(1)/3/2.,0,1.2)[:,None]; cg=np.where((rn<.80)[:,None],f32((1.,.60,.20)),np.where((rn<.93)[:,None],f32((1.,.80,.52)),f32((.95,.42,.30)))); C=(np.minimum(a,13)*lum*.9+E*.07)*cg*ganho
        if foco is not None: C=C*(foco[3]+(1-foco[3])*np.exp(-(((c[:,0]-foco[0])**2+(c[:,1]-foco[1])**2)/foco[2]**2)**1.2))[:,None]
        m=len(c); b=np.arange(m)[:,None]*6; T=np.concatenate([b+np.int32([[0,i,i+1]]) for i in range(1,5)]); s._pl=getattr(s,'_pl',[])+[(f32(V[0]),f32(V[1]),f32(C),ra.astype(np.float32),f32(nf))]; s.gl=(s.gl or [])+[dict(P0=f32(V[0].reshape(-1,3)),P1=f32(V[1].reshape(-1,3)),C=f32(np.repeat(C[:,None],6,1).reshape(-1,3)),T=T.astype(np.int32))]; return s
    def _globo(s,luz,oc,eye,P,N,ro,fi,olh,Pm,gr,SM,cen,H,e):
        sh=P.shape[:2]; v=P-f32(eye); v/=np.linalg.norm(v,axis=-1,keepdims=True); n1=N; nv=np.maximum(-(v*n1).sum(-1),1e-3)
        E=O.luz(luz.L,oc,SM,cen,H,.12,P[::2,::3],N[::2,::3],eye,None,.35).reshape(P[::2,::3].shape); E=sobe(np.concatenate([E,E[:,:1]],1),np.arange(0,sh[0],2),np.r_[np.arange(0,sh[1],3),sh[1]],sh)
        # cor da esclera
        X=F.gira(P,olh,True); rr=np.hypot(X[...,0],X[...,1]); V=tex('veias')['m']; n=V.shape[0]; ve=cv2.remap(V,((X[...,0]/14.5*.5/1.1+.5)*n).astype(np.float32),((X[...,1]/14.5*.5/1.1+.5)*n).astype(np.float32),cv2.INTER_LINEAR); lado=sm(6.5,13.5,np.abs(P[...,0]))
        es=f32((.66,.555,.50))*(1-.22*lado[...,None]*f32((.25,.9,1)))*(1-np.clip(ve*(.10+.42*lado),0,1)[...,None]*f32((.18,.72,.78))); C=es*E*.3183*1.05
        # iris refratada
        eta=1/1.336; vl=F.gira(v,olh,True); nl=F.gira(n1,olh,True); c=nv[...,None]; k=np.sqrt(np.maximum(1-eta*eta*(1-c*c),0)); d=vl*eta+nl*(eta*c-k); zi=9.62; t=(zi-X[...,2])/np.minimum(d[...,2],-1e-3); q=X+d*t[...,None]; ri=np.hypot(q[...,0],q[...,1]); an=np.arctan2(q[...,1],q[...,0])%(2*pi); I=tex('iris'); hI,wI=I['h'].shape; RI=5.95; tt=(ri-s.pup)/(RI-s.pup)
        fx=(an/2/pi*wI).astype(np.float32); fy=np.clip(tt*hI-.5,0,hI-1.01).astype(np.float32); g=lambda a:cv2.remap(a,fx,fy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP); A=np.dstack([g(I['A'][...,k]) for k in range(3)])
        # luz dentro da iris: direcoes refratadas, relevo das fibras e a mancha clara do lado oposto a luz
        if 'dt' not in I: h=I['h']; I['dt']=np.gradient(h,axis=0)*hI/3.6; I['da']=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*wI/2/pi
        dr=g(I['dt']); da=g(I['da'])/np.maximum(ri,1); ca,sa=np.cos(an),np.sin(an); nx=-(dr*ca-da*sa)*1.5; ny=-(dr*sa+da*ca)*1.5; nz=1/np.sqrt(1+nx*nx+ny*ny); nx,ny=nx*nz,ny*nz; Ei=np.zeros(sh+(3,),np.float32); L=luz.L; Pq=F.gira(np.stack([q[...,0],q[...,1],np.full(sh,zi,np.float32)],-1),olh)
        for gi in(0,1,2):
            Lg=L[L[:,6]==gi]
            if not len(Lg): continue
            if gi==0: gps=[Lg]
            else: gps=[Lg[i::3] for i in range(3)] if gi==2 else [Lg]
            for Lq in gps:
                w=Lq[:,3:6].sum(1); dm=(Lq[:,:3]*w[:,None]).sum(0)/w.sum(); dm/=np.linalg.norm(dm); dl=F.gira(f32(dm[None]),olh,True)[0]
                if dl[2]<=.02: continue
                r2=f32((dl[0]*eta,dl[1]*eta,0)); r2[2]=sqrt(max(.05,1-r2[0]**2-r2[1]**2)); en=Pq[::3,::4]+F.gira(f32(r2[None]),olh)*3.6; V_=O.luz(np.concatenate([Lq[:,:3],np.repeat(Lq[:,3:6],1,1),Lq[:,6:]],1),oc,512,cen,H,.12,en,np.repeat(np.repeat(f32(dm)[None,None],en.shape[0],0),en.shape[1],1),eye,None,1.).reshape(en.shape); V_=sobe(np.concatenate([V_,V_[:,:1]],1),np.arange(0,sh[0],3),np.r_[np.arange(0,sh[1],4),sh[1]],sh)
                nd=np.maximum(nx*r2[0]+ny*r2[1]+nz*r2[2],0); op=np.exp(-((q[...,0]/6+r2[0]*1.05)**2+(q[...,1]/6+r2[1]*1.05)**2)/.30); Ei+=V_*(nd*(.55+1.9*op*(np.hypot(r2[0],r2[1])*1.6)))[...,None]
        ci=A*Ei*.3183*2.1; ci=ci*sm(-.012,.012,tt)[...,None]+f32((.0012,.0010,.0010)); bord=sm(5.70,6.05,ri); ci=ci*(1-.93*bord)[...,None]
        w=1-sm(.512,.560,ro+.010*np.sin(fi*3+1)); w=w[...,None]; lim=np.exp(-((ro-.545)/.040)**2)[...,None]; C=C*(1-.50*lim*f32((.8,.95,1))); C=ci*w+C*(1-w)
        # filme de lagrima: reflexo do ceu, do sol e do anel, tapado por cilios e palpebras
        rf=v+N*(2*nv)[...,None]; a=O.ceu(luz.q,rf.reshape(-1,3),3).reshape(sh+(3,)); fr=.024+.976*(1-nv)**5; fr=np.minimum(fr,.5)*(w[...,0]+(1-w[...,0])*.55); s.ref_ok=None
        cap=s._capsulas(Pm,gr,e); hit=O.reflexo(*cap,P+N*.03,rf).reshape(sh); a=np.where((hit==1)[...,None],f32((.010,.009,.010)),a); a=np.where((hit==2)[...,None],s.Ep*f32((.36,.19,.12))*.3183*.7,a); s.hit=hit
        return C*(1-fr)[...,None]+a*fr[...,None]
    def molhado(s,luz,eye,e0,e1,foco=None):
        "linha de lagrima sobre a palpebra de baixo e carunculo no canto do nariz"
        o=[]; g=[]; m,n=9,420; nu=np.linspace(pi+.10,2*pi-.10,n); al=np.linspace(-.35,1.25,m)
        for e in(e0,e1): a=F.casca(nu,np.full(n,-2.15),*e); b=F.casca(nu,np.full(n,-1.5),*e); d=b-a; d/=np.linalg.norm(d,axis=1,keepdims=True); t=np.gradient(a,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); k=np.cross(d,t); k*=np.sign(k[:,2:]); r=.17*np.sin(np.linspace(0,pi,n))[:,None]**.4; c=a+d*.05; o.append(np.stack([c+r*(d*(1-np.sin(x))*.9-0*k)+r*k*np.cos(x)*.55-d*r*.2 for x in al]))
        P=(o[0]+o[1])*.5; N=O.normais(P,0,1.); N*=np.sign(N[...,2:]+1e-9); v=P-np.asarray(eye); v/=np.linalg.norm(v,axis=-1,keepdims=True); nv=np.maximum(-(v*N).sum(-1,keepdims=True),.03); a=O.ceu(luz.q,f32((v+N*2*nv).reshape(-1,3)),3).reshape(P.shape); E=O.luz(luz.L,s.oc,512,(0,2,12),30.,.15,f32(P+N*.06),f32(N),eye,None,.4).reshape(P.shape); C=E*f32((.42,.27,.23))*.3183+np.minimum(a,40)*(.03+.6*(1-nv)**5)*np.clip(E.sum(-1,keepdims=True)/3,0,1); g.append(dict(P0=f32(o[0]),P1=f32(o[1]),C=C))
        o=[]; th=np.linspace(0,pi,26)[:,None]; fi=np.linspace(0,2*pi,49)[None]; q=np.stack([np.cos(th)*np.ones_like(fi),np.sin(th)*np.cos(fi),np.sin(th)*np.sin(fi)],-1); ru=.06*np.sin(q[...,0]*9+2*q[...,1])*np.sin(q[...,1]*11+1)+.04*np.sin(q[...,0]*19)*np.sin(q[...,1]*17)
        for e in(e0,e1): a=F.casca(np.array([pi-.16,pi+.16]),np.array([-1.6,-1.6]),*e).mean(0); ab=float(np.clip(e[0],.05,1)); o.append(a+np.array([.75,.0,-.55])+q*(1+ru)[...,None]*np.array([1.55,.95*ab+.05,1.0]))
        P=(o[0]+o[1])*.5; N=O.normais(P,0,1.); N*=np.sign((N*(P-P.mean((0,1)))).sum(-1,keepdims=True)); v=P-np.asarray(eye); v/=np.linalg.norm(v,axis=-1,keepdims=True); nv=np.maximum(-(v*N).sum(-1,keepdims=True),.03); a=O.ceu(luz.q,f32((v+N*2*nv).reshape(-1,3)),3).reshape(P.shape); E=O.luz(luz.L,s.oc,512,(0,2,12),30.,.2,f32(P+N*.08),f32(N),eye,None,.5).reshape(P.shape); C=E*f32((.50,.20,.165))*.3183+np.minimum(a,30)*(.03+.5*(1-nv)**5)*np.clip(E.sum(-1,keepdims=True)/3,0,1)*.8; g.append(dict(P0=f32(o[0]),P1=f32(o[1]),C=C))
        if foco is not None:
            for x in g: q=(x['P0']+x['P1'])*.5; x['C']=x['C']*(foco[3]+(1-foco[3])*np.exp(-(((q[...,0]-foco[0])**2+(q[...,1]-foco[1])**2)/foco[2]**2)**1.2))[...,None]
        s.mol=[dict(P0=x['P0'],P1=x['P1'],C=f32(x['C'])) for x in g]; return s
    def adesivo(s,luz,eye,e0,e1,nv=150,nu=900,esp=.62,foco=None,cor=(.80,.765,.735),txt=None):
        "adesivo de gel branco sob o olho, como na aplicacao de verdade"
        a=np.linspace(0,1,nu); n_=pi+.30+a*(pi-.30-.02); larg=np.interp(a,[0,.12,.35,.65,.88,1],[3.2,6.6,9.8,11.6,10.2,5.6]); v=np.linspace(0,1,nv)[:,None]; v=.75*v+.25*(.5-.5*np.cos(pi*v)); S=.62+v*larg[None]; borda=np.minimum(np.minimum(v,1-v)*larg[None],np.minimum(a,1-a)[None]*30.); th=esp*np.sqrt(np.clip(1-np.clip(1-borda/.62,0,1)**2,0,1)); T=tex('pele'); L=float(T['L']); o=[]
        for e in(e0,e1): p,q=F.casca(n_[None],S,*e,lab=True); p=p.astype(np.float32); n=O.normais(p,0,1.); n*=np.sign(n[...,2:]+1e-6); x0,y0=q['x0'],q['y0']; tr=.010*np.sin(x0*9.)*np.sin(y0*9.)+.05*pega(T['man'],x0*.8,y0*.8,L)+.035*np.sin(1.1*(y0-.16*x0)+.8*np.sin(x0*.4)); o.append(f32(p+n*(th*(1+tr))[...,None]))
        P=(o[0]+o[1])*.5; N=O.normais(P,0,1.); N*=np.sign(N[...,2:]+1e-6); m=np.concatenate([np.full(P.shape[:2]+(1,),.42,np.float32),np.full(P.shape,.035,np.float32)],-1).reshape(-1,4); dm=luz.L[luz.L[:,6]==0]; ky=luz.L[luz.L[:,6]>0]; E,S_=O.luz(dm,s.oc,512,(0,2,12),30.,.12,P,N,eye,m,.25)
        if len(ky): E2,S2=O.luz(ky,s.oc,2048,(0,2,12),30.,.05,P,N,eye,m,.15); E,S_=E+E2,S_+S2
        E=E.reshape(P.shape); Eb=O.difunde(P,E,(.55,.42,.34),0,2); al=np.broadcast_to(f32(cor),P.shape).copy()
        if txt is not None:
            I,ppm,vc,xc=txt; k=int(round(vc*(nv-1))); l=P[k]; X=np.r_[0,np.cumsum(np.linalg.norm(np.diff(l,axis=0),axis=1))]; X=X-np.interp(xc,l[:,0],X); Y=np.cumsum(np.concatenate([np.zeros((1,nu),np.float32),np.linalg.norm(np.diff(P,axis=0),axis=2)]),0); Y=Y-Y[k:k+1]; m=cv2.remap(I,(np.repeat(X[None],nv,0)*ppm+I.shape[1]/2).astype(np.float32),(Y*ppm+I.shape[0]/2).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0)[...,None]; al=al*(1-m)+f32((.030,.022,.026))*m
        C=(E*.45+Eb*.55)*al*.3183+S_.reshape(P.shape)
        if foco is not None: C=C*(foco[3]+(1-foco[3])*np.exp(-(((P[...,0]-foco[0])**2+(P[...,1]-foco[1])**2)/foco[2]**2)**1.2))[...,None]
        s.mol=getattr(s,'mol',[])+[dict(P0=o[0],P1=o[1],C=f32(C))]; return s
    def _capsulas(s,Pm,gr,e):
        f=s.M<2; a=Pm[f][:,:-1].reshape(-1,3); b=Pm[f][:,1:].reshape(-1,3); r=np.maximum((s.R[f][:,:-1]+s.R[f][:,1:]).reshape(-1)*.5,.02); m=np.zeros(len(a),np.uint8); A,B,R_,M_=[a],[b],[r],[m]
        for sinal in(1,-1):
            nu=np.linspace(.03,pi-.03,70); nu=nu if sinal>0 else 2*pi-nu
            for s0,ra in((.75,.80),(2.4,1.2),(4.6,1.6),(8,2.2)): q=F.casca(nu,np.full(70,s0),*e); g=F.casca(nu,np.full(70,s0+.3),*e)-q; t=np.gradient(q,axis=0); n=np.cross(g,t); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; n*=np.sign(n[:,2:]+1e-9); q=q-n*ra*.98; A.append(q[:-1]);B.append(q[1:]);R_.append(np.full(69,ra));M_.append(np.ones(69,np.uint8))
        return np.concatenate(A),np.concatenate(B),np.concatenate(R_),np.concatenate(M_)
    def quadro(s,W,H,S,c0,c1,luz,fundo=None,mais=(),malhas=(),s0=0):
        g=[*[dict(P0=p.P0,P1=p.P1,C=p.C,fecha=p.fecha) for p in s.peles],dict(P0=s.G0,P1=s.G1,C=s.Cg,fecha=1),*getattr(s,'mol',[]),*mais]; malhas=[*malhas,*(s.gl or [])]
        if fundo is None: fundo=ceu_fundo(luz,W,H,c0)
        dis=[]
        if s.gl:
            malhas=list(malhas)[:len(malhas)-len(s.gl)]; hx=np.int32([[0,i,i+1] for i in range(1,5)])
            for V0,V1,C,ra,nf in s._pl:
                x,z,coc,_=tela((V0.mean(1)+V1.mean(1))*.5,c0,c1,.5,W,H); FH=c0[3]*H/2; fora=(coc>2.0)&(coc>ra*FH/z*1.1); k=np.where(~fora)[0]
                if len(k): malhas.append(dict(P0=V0[k].reshape(-1,3),P1=V1[k].reshape(-1,3),C=np.repeat(C[k][:,None],6,1).reshape(-1,3),T=(np.arange(len(k))[:,None,None]*6+hx[None]).reshape(-1,3).astype(np.int32)))
                k=np.where(fora&(C.sum(1)>.02))[0]
                if len(k): dis.append((V0[k].mean(1),V1[k].mean(1),C[k],ra[k],nf[k]))
        o,Z=O.render(W,H,S,c0,c1,g,malhas,dict(P0=s.P0,P1=s.P1,R=s.R,D=s.D,G=s.G,rim=s.rim),luz.cg,fundo,s0)
        for a,b,C,ra,nf in dis:
            for j in range(5): t=(j+.5)/5; x,z,coc,v=tela(a*(1-t)+b*t,c0,c1,t,W,H); FH=(c0[3]*(1-t)+c1[3]*t)*H/2; ar=2.598*ra**2*np.abs((nf*v).sum(1))*(FH/z)**2; k=(z>.5)&(x[:,0]>-60)&(x[:,0]<W+60)&(x[:,1]>-60)&(x[:,1]<H+60); O.brilhos(o,Z,np.concatenate([x[k],z[k,None],np.maximum(coc[k],1.)[:,None]],1),C[k]*(ar[k]/5)[:,None])
        return o,Z
def tela(P,c0,c1,t,W,H):
    "projeta pontos no instante t do obturador: x,y (px), profundidade, raio do desfoque (px), direcao de visao"
    m=lambda i:np.asarray(c0[i],float)*(1-t)+np.asarray(c1[i],float)*t; e,g,up,Fc,fo,ab=[m(i) for i in range(6)]; f=g-e; f/=np.linalg.norm(f); r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f); d=P-e; z=np.maximum(d@f,.02); FH=Fc*H/2; return np.stack([W/2+FH*(d@r)/z,H/2-FH*(d@u)/z],1),z,np.abs(ab*FH*(1/fo-1/z)),d/np.linalg.norm(d,axis=1,keepdims=True)
def anel_tela(cam,W=1080,H=1920,g0=0.,g1=0.):
    "centro e raio (px) do reflexo do anel de luz na cornea (olho reto), pela otica do espelho convexo"
    e=np.asarray(cam[0],float); a=np.arange(48)*2*pi/48; th=radians(43.25); L=np.stack([sin(th)*np.cos(a),sin(th)*np.sin(a),np.full(48,cos(th))],1); n=np.tile([0,0,1.],(48,1))
    for _ in range(60): P=np.array([0,0,5.45])+7.8*n; v=e-P; v/=np.linalg.norm(v,axis=1,keepdims=True); n=v+L; n/=np.linalg.norm(n,axis=1,keepdims=True)
    x,_,_,_=tela(P,cam,cam,0.,W,H); c=x.mean(0); return c,float(np.hypot(*(x-c).T).mean())
def janelas(cam,e,W,H,passo=1.35,maxnu=3600,maxs=1500,marg=.12,ouro=1.):
    "recorta a pele ao que a camera ve e escolhe a malha pelo tamanho do pixel e do desfoque"
    ey,tg,up=[np.asarray(x,float) for x in cam[:3]]; f=tg-ey; f/=np.linalg.norm(f); r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f); FH=cam[3]*H/2; sc=np.concatenate([[-2.2,-1.6,-1.,-.5],np.linspace(0,14,57),np.geomspace(14.4,52,40)]); P=[]
    for i0 in(0,1):
        nu=np.linspace(0,pi,181)+pi*i0; p=F.casca(nu[:,None],sc[None],*e)-ey; z=p@f; ok=z>.6; zz=np.maximum(z,.6); X=(p@r)/zz*FH/(W/2); Y=(p@u)/zz*FH/(H/2); v=ok&(np.abs(X)<1+marg*2)&(np.abs(Y)<1+marg)
        v[:-1]|=v[1:].copy(); v[1:]|=v[:-1].copy(); v[:,:-1]|=v[:,1:].copy(); v[:,1:]|=v[:,:-1].copy()
        if not v.any(): continue
        a=np.where(v.any(1))[0]; b=np.where(v.any(0))[0]; coc=np.abs(cam[5]*FH*(1/cam[4]-1/zz)); st=np.maximum(passo,coc/4.)*zz/FH; dn=np.linalg.norm(np.diff(p,axis=0),axis=2); Nu=int(np.clip((np.where(v[1:],dn/st[1:],0).sum(0)).max(),200,maxnu)); ds=np.linalg.norm(np.diff(p,axis=1),axis=2); den=np.where(v[:,1:],ds/st[:,1:],0).max(0)/np.diff(sc); den=np.maximum(den,1/.6); den[:4]=np.maximum(den[:4],9.); den[4:7]=np.maximum(den[4:7],14); den=np.minimum(den,140); den[:max(0,b[0]-1)]=1.; den[b[-1]:]=0
        cu=np.r_[0,np.cumsum(den*np.diff(sc))]; ns=int(min(cu[-1],maxs)); ss=np.interp(np.linspace(0,cu[-1],ns),cu,sc); nu0,nu1=nu[a[0]],nu[a[-1]]; P.append(Pele(Nu,ss,ouro,(nu0,nu1)))
    return P
def _fbm(n=1024,s=3,ax=1.,b=1.75): g=np.random.default_rng(s); f=np.fft.fftfreq(n)*n; fx,fy=np.meshgrid(f,f); r=np.sqrt((fx*ax)**2+fy**2+1.); z=np.fft.ifft2(np.fft.fft2(g.normal(size=(n,n)))*r**-b*(r>2)).real; return ((z-z.min())/(z.max()-z.min())).astype(np.float32)
_nv={}
def ceu_fundo(luz,W,H,c,parte=1,nuvem=0.):
    e,t,u=[np.asarray(x,float) for x in c[:3]]; f=t-e; f/=np.linalg.norm(f); r=np.cross(f,u); r/=np.linalg.norm(r); u=np.cross(r,f); y,x=np.mgrid[0:H,0:W]; X=(x+.5-W/2)/(H/2)/c[3]; Y=(H/2-y-.5)/(H/2)/c[3]; d=f+X[...,None]*r+Y[...,None]*u; d/=np.linalg.norm(d,axis=-1,keepdims=True); o=O.ceu(luz.q,f32(d.reshape(-1,3)),parte).reshape(H,W,3)
    if nuvem>0:
        if not _nv: _nv['a']=_fbm(1024,3,3.4,1.9); _nv['b']=_fbm(1024,5,2.2,1.5)
        az=np.arctan2(d[...,0],d[...,1]); el=np.arcsin(np.clip(d[...,2],-1,1)); p=lambda I,a,b:cv2.remap(I,((az*a)%1*1024).astype(np.float32),((el*b)%1*1024).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP); w=p(_nv['b'],.55,1.7)-.5; n=p(_nv['a'],.42,1.15)+.22*w; k=sm(.50,.72,n)*sm(.02,.16,el)*(1-sm(.62,.95,el))*nuvem; so=np.array(luz.q.sol[:]); an=np.arccos(np.clip(d@so,-1,1)); lum=.55+1.6*np.exp(-an/.30)+.5*np.exp(-an/.8); base=f32(luz.q.c[3:6])*.62+f32((.55,.20,.16))*.5; o=o*(1-.62*k)[...,None]+(base*(lum*k*.80)[...,None]).astype(np.float32)
    return o
def tom(o,exp=1.,sat=1.):
    "curva de filme (ACES aproximado, com cor preservada)"
    x=np.maximum(o[...,:3]*exp,0); l=x@f32((.2126,.7152,.0722)); x=np.maximum(l[...,None]+(x-l[...,None])*sat,0); f=lambda x:(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); a=f(x*.62); m=x.max(-1,keepdims=True); b=x/np.maximum(m,1e-6)*f(m*.62); y=np.clip(.62*a+.38*b,0,1); return np.where(y<.0031308,y*12.92,1.055*y**(1/2.4)-.055)
def grava(p,o): import OpenEXR; OpenEXR.File({'compression':OpenEXR.ZIP_COMPRESSION,'type':OpenEXR.scanlineimage},{'RGBA':np.ascontiguousarray(o,np.float16)}).write(p)
