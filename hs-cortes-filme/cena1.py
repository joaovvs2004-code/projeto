"Cena 1: maquina. A (0-39): macro, a lamina vem contra a camera. B (40-119): duas passadas, sobra HS em cabelo."
import sys,os,time
from comum import *
RD=4.2; SA,SB=1.0,1.9; TIP=np.array([0,.965,-.105]); COR=40
dome=lambda x,y:-(x*x+y*y)/(2*RD)
# ---------- maquina ----------
def ybA(t): t=np.asarray(t,float); return .10-.0215*t-.0024*np.maximum(t-24,0)**2.1
def zbA(t): return .006+1.42*ei((t-25)/16,2.3)
PAS=((40.,-.56),(60.,.56))
def ybB(t,t0): u=(np.asarray(t,float)-t0)/20.; return -2.45+8.45*np.where(u<0,.42*u,.42*u+.58*np.maximum(u,0)**2.3)
def pose(t,f):
    "f decide o plano (corte seco no quadro 40)"
    v=vibra(t,5,2.3)
    if f<COR:
        y=float(ybA(t)); z=dome(0,y)+zbA(t); a=-13-44*float(ei((t-24)/16,1.8)); return TR((.012*vibra(t,8,.5),y,z+.0025*v),rot('z',pi+.05*vibra(t,2,.12)-.02)@rot('x',rad_(a-atan2(-y,RD)*57.3*.0)),SA)@TR(-TIP)
    k=0 if t<60 else 1; t0,xc=PAS[k]; y=float(ybB(t,t0)); z=dome(xc,min(y,2.4))+.02
    return TR((xc+.01*v,y,z),rot('z',(.05,-.045)[k])@rot('x',rad_(-9)),SB)@TR(-TIP)
rad_=lambda d:d*pi/180
def corta(t): return .011*(1 if int(floor(t*2+1e-6))%2 else -1)       # vaivem da lamina de cima
# ---------- camera ----------
def cam(t,f):
    if f<COR:
        k=eo(t/40,2); return (.20-.10*k,-1.50+.04*k,1.10+.05*k),(-.12+.03*k,-.16-.14*k,.0),(.07,0,1)
    k=float(eo((t-40)/50,3)); dr=.03*float(sm(80,120,t)); w=.012*vibra(t,31,1.3)*float(1-sm(74,86,t)); return (.10*(1-k)+w,-1.30+.22*k,5.05+.55*k-dr*3),(w*.6,.04*(1-k)-.02,0),(0,1,0)
LENS={0:38.,1:52.}
def optica(t,f):
    "distancia de foco e raio da lente"
    if f<COR: e=np.array(cam(t,f)[0]); d=np.array(cam(t,f)[1])-e; d/=np.linalg.norm(d); p=np.array([0,float(ybA(t)),dome(0,float(ybA(t)))+.05]); return max(.45,float((p-e)@d)),.020
    e=np.array(cam(t,f)[0]); return float(np.linalg.norm(e)),.030
# ---------- luzes (loc, alvo, tamanho, watts, cor, sy) ----------
def luzes(t,f):
    if f<COR: return [((-1.6,1.7,1.25),(0,-.3,0),.9,70,(.30,.52,1),1.2),((1.9,.7,1.0),(0,-.4,0),.7,30,(.50,.68,1),1.2),((-1.3,-1.7,1.9),(0,-.4,0),.9,26,(.94,.97,1),.9)]
    x=-2.9+5.6*float(eio((t-82)/38,2)); k=1-float(sm(58,84,t)); return [((x,-2.6,.95),(x*.1,.2,0),.7,30+22*k,(.80,.88,1),.5),((-2.5,2.3,1.5),(0,0,0),.9,70,(.55,.70,1),1.6),((2.3,.9,2.8),(0,0,0),.9,74,(.80,.88,1),1.2),((1.6+.3*k,-2.7,1.15),(.5,.2,0),.8,4+34*k,(.62,.78,1),.6)]
# ---------- cabelo ----------
def ruido(x,y,f,s):
    q=np.random.default_rng(s); return sum(np.sin((x*cos(a)+y*sin(a))*f*b+c) for a,b,c in zip(q.uniform(0,6.28,5),q.uniform(.6,1.5,5),q.uniform(0,6.28,5)))/5
K=5; U=np.linspace(0,1,K,dtype=np.float32)[None]
class Campo:
    def __init__(s,n,ext,seed,Lt,R,cel):
        g=s.g=np.random.default_rng(seed); X0,X1,Y0,Y1=s.ext=ext; k=int(sqrt(n*(X1-X0)/(Y1-Y0))); r=n//k; a,b=np.meshgrid((np.arange(k)+.5)/k,(np.arange(r)+.5)/r); n=s.n=k*r
        s.x=(X0+(a.ravel()+g.uniform(-.65,.65,n)/k)*(X1-X0)).astype(np.float32); s.y=(Y0+(b.ravel()+g.uniform(-.65,.65,n)/r)*(Y1-Y0)).astype(np.float32); s.z=dome(s.x,s.y)
        s.Lt=Lt; s.vl=(1+.10*ruido(s.x,s.y,13,1)+g.normal(0,.06,n)).astype(np.float32); s.rnd=g.random(n).astype(np.float32); s.R=(R*(.85+.3*s.rnd)[:,None]*(1-.62*U**2)).astype(np.float32)
        s.na=g.normal(size=n).astype(np.float32); s.ni=g.normal(size=n).astype(np.float32)
        from scipy.spatial import cKDTree      # mechas: cada fio pende para o centro da mecha mais proxima
        nc=int((X1-X0)*(Y1-Y0)/(cel*cel*1.5)); C=np.stack([g.uniform(X0,X1,nc),g.uniform(Y0,Y1,nc)],1); q=np.stack([s.x+.018*ruido(s.x,s.y,17,7),(s.y+.018*ruido(s.x,s.y,17,8))],1); _,i=cKDTree(C*[1,.72]).query(q*[1,.72]); s.cx=(C[i,0]-s.x).astype(np.float32); s.cy=(C[i,1]-s.y).astype(np.float32); s.ch=g.random(nc)[i].astype(np.float32)-.5
    def pontos(s,L,ang,inc,clump=.55,dy=None):
        L=L[:,None]; f=(U**1.45); q=(L/s.Lt)*clump*U**2; si=np.sin(inc)[:,None]*L; P=np.empty((len(L),K,3),np.float32)
        P[...,0]=s.x[:,None]+np.sin(ang)[:,None]*si*f+s.cx[:,None]*q; P[...,1]=s.y[:,None]+np.cos(ang)[:,None]*si*f+s.cy[:,None]*q; P[...,2]=s.z[:,None]+np.cos(inc)[:,None]*L*U
        if dy is not None: P[...,1]+=dy[:,None]*U**1.3
        return P
class Solto:
    "pelos cortados: balistica simples com arrasto"
    def __init__(s,c,idx,tc,v0,g,arr,vida,seed,m=30):
        q=np.random.default_rng(seed); n0=len(idx); rp=lambda a:np.repeat(a,m,axis=0); of=q.normal(0,.013,(n0*m,3)); w=rp(q.normal(size=(n0,3))*.085); a0=rp(np.stack([q.normal(0,.35,n0),q.normal(.5,.35,n0),q.normal(.8,.3,n0)],1))+q.normal(0,.10,(n0*m,3)); cv=rp(q.normal(0,.55,(n0,3)))+q.normal(0,.10,(n0*m,3)); LL=rp(q.uniform(.45,1.0,n0)); idx=rp(idx); tc=rp(tc)+q.uniform(0,.8,n0*m); v0=rp(v0)+q.normal(0,.0016,(n0*m,3)); n=len(idx); s.i=idx; s.tc=tc; s.v0=v0.astype(np.float32); s.g=g; s.k=arr; s.vida=vida; s.L=(c.Lt*LL*q.uniform(.75,1.05,n)).astype(np.float32)
        s.p0=(np.stack([c.x[idx],c.y[idx],c.z[idx]+c.Lt*.45],1)+of).astype(np.float32); s.w=w.astype(np.float32); s.a0=a0.astype(np.float32); s.a0/=np.linalg.norm(s.a0,axis=1,keepdims=True); s.cv=cv.astype(np.float32); s.rnd=q.random(n).astype(np.float32); s.R=c.R[idx]
    def pontos(s,t,mask):
        T=(t-s.tc[mask])[:,None]; e=(1-np.exp(-s.k*T))/s.k; p=s.p0[mask]+s.v0[mask]*e; p[:,2]-=(.5*s.g*T**2/(1+.5*s.k*T))[:,0]; ch=dome(p[:,0],p[:,1])+.012; no=p[:,2]<ch; p[:,2]=np.maximum(p[:,2],ch)
        w=s.w[mask]; an=np.linalg.norm(w,axis=1,keepdims=True); ex=w/an; th=an*T; a0=s.a0[mask]; a=a0*np.cos(th)+np.cross(ex,a0)*np.sin(th)+ex*(ex*a0).sum(1,keepdims=True)*(1-np.cos(th)); a[no,2]*=.12
        u=(U[0]-.5)[None,:,None]; L=s.L[mask][:,None,None]; return (p[:,None]+a[:,None]*u*L+s.cv[mask][:,None]*(u*u-.08)*L).astype(np.float32),no
def prepara(plano):
    import letras; E=type('E',(),{})(); g=np.random.default_rng(11)
    if plano==0:
        c=E.c=Campo(330000,(-1.15,1.15,-1.75,1.75),3,.125,.00135,.030); ts=np.linspace(-60,45,3000); xl=.283+.006*c.na
        E.tc=np.where(np.abs(c.x)<xl,np.interp(-(c.y-.012),-ybA(ts),ts),1e6).astype(np.float32); E.tc[(c.x<-.283)&(c.x>-.86+.02*ruido(c.x,c.y,9,2))]=-1e3; E.ang=.10+.55*ruido(c.x,c.y,1.6,5)+.20*c.na; E.inc=.62+.13*c.ni+.10*c.ch
        i=np.where((E.tc<1e5)&(E.tc>-26)&(g.random(c.n)<.0125))[0]; tc=E.tc[i]; n=len(i); sp=(ybA(tc-.5)-ybA(tc+.5)); v=np.stack([g.normal(0,.013,n)+c.x[i]*.035,-sp*g.uniform(.2,1.15,n)+g.normal(0,.008,n),g.gamma(3.2,.0075,n)+.4*sp*g.random(n)],1); E.s=Solto(c,i,tc,v,.0024,.035,60,5)
    else:
        TW,TH=1000,1625; X0,X1,Y0,Y1=E.ext=(-1.6,1.6,-2.6,2.6); m=E.m=letras.mascara('HS',TW,TH,TW/2,TH*(.5+.030/5.2*1),TW*1.74/3.2,alt=TH*2.34/5.2,f='c640_62.ttf',estica=1.0,track=.07)[::-1].copy()
        c=E.c=Campo(330000,E.ext,4,.150,.0021,.040); u=np.clip((c.x-X0)/(X1-X0)*TW-.5,0,TW-1.001); v=np.clip((c.y-Y0)/(Y1-Y0)*TH-.5,0,TH-1.001); i=u.astype(int); j=v.astype(int); a=u-i; b=v-j; M=E.M=((m[j,i]*(1-a)+m[j,i+1]*a)*(1-b)+(m[j+1,i]*(1-a)+m[j+1,i+1]*a)*b).astype(np.float32)
        fy=sm(1.26,1.95,c.y+.05*ruido(c.x,c.y,2,9)); fx=sm(.97,1.26,np.abs(c.x)); E.L0=(.009+.120*(1-(1-fy)*(1-.92*fx))).astype(np.float32); ts=np.linspace(-1,24,3000)
        E.tc=np.where(c.x<0,np.interp(c.y,ybB(ts+40,40.),ts+40),np.interp(c.y,ybB(ts+60,60.),ts+60)).astype(np.float32); E.tc[np.abs(c.x)>1.125+.02*c.na]=1e6
        E.Ld=E.L0*(1-M)+c.Lt*M; E.ang=.12+.60*ruido(c.x,c.y,1.25,5)+.17*c.na; E.inc=.60+.10*c.ni+.12*c.ch
        i=np.where((E.tc<1e5)&(E.Ld<c.Lt-.035)&(g.random(c.n)<.0040))[0]; tc=E.tc[i]; n=len(i); xc=np.where(c.x[i]<0,-.56,.56); v=np.stack([g.normal(0,.030,n)+(c.x[i]-xc)*.09,g.uniform(.02,.26,n),g.gamma(2.6,.024,n)],1); E.s=Solto(c,i,tc,v,.0060,.045,70,6)
    return E
def fios(E,t,f):
    c=E.c
    if f<COR:
        L=np.where(t<E.tc,c.Lt*c.vl,.0105*c.vl); d=(float(ybA(t))-c.y); q=np.where((t<E.tc)&(E.tc<1e5),cl(1-d/.085),0)*(d>-.03); v=np.sin(c.rnd*40+t*9.7)*cl(1-np.abs(d)/.5)*(np.abs(c.x)<.6)
        return c.pontos(L,E.ang+.10*v,E.inc+.05*v,dy=-q*.13)
    ap_=t>=E.tc; L=np.where(ap_,E.Ld,c.Lt)*c.vl; tau=t-E.tc; m=np.where(ap_,E.M,0); inc=E.inc+.62*m*mola(tau-2,.48,.085)*(tau>0)-.0; w=np.exp(-((c.x*.9+c.y*.35-(-2.4+5.4*float(sm(80,124,t))))/.42)**2); inc=inc+.30*w*(L/c.Lt); ang=E.ang+.55*w*(L/c.Lt)
    y0=float(ybB(t,40. if t<60 else 60.)); xc=-.56 if t<60 else .56; d=y0-c.y; v=np.sin(c.rnd*40+t*9.7)*cl(1-np.abs(d)/.45)*(np.abs(c.x-xc)<.6); return c.pontos(L,ang+.10*v,inc+.05*v)
def quadro(E,f,W_,H_,S,th=4):
    import fio; c=E.c; t0,t1=f-OBT,f+OBT; A=f<COR; P0,P1=fios(E,t0,f),fios(E,t1,f); s=E.s; mk=(s.tc<t0)&(t0-s.tc<s.vida); Q0,no=s.pontos(t0,mk); Q1,_=s.pontos(t1,mk)
    if A: frente=(c.y<float(ybA(f))+.004)
    else: frente=np.zeros(c.n,bool)
    q=np.random.default_rng(1).random(len(s.i))[mk]; Rs=s.R[mk]*(np.where(no,cl(1-(f-s.tc[mk]-24)/16),1.) if not A else 1.)[...,None] if not A else s.R[mk]
    fr=(Q0[:,K//2,1]<float(ybA(f))+.10)|(Q0[:,K//2,2]>.24) if A else (Q0[:,K//2,2]>dome(Q0[:,K//2,0],Q0[:,K//2,1])+.05)
    P0=np.concatenate([P0,Q0]); P1=np.concatenate([P1,Q1]); R=np.concatenate([c.R,Rs]); rnd=np.concatenate([c.rnd,s.rnd[mk]]); cm=np.concatenate([frente,fr]); esp=np.full(len(P0),.30,np.float32); esp[:c.n]=np.where(f>=E.tc,.45 if A else .45+.55*E.M,1.); cor=np.empty((len(P0),K,3),np.float32); cor[:]=(.0095,.0105,.0135)
    lz=[fio.luz(*l) for l in luzes(f,f)]; M0,M1=pose(t0,f),pose(t1,f); O=np.load('ocl.npz'); V=O['clip_V']; ocl=dict(V0=ap(M0,V),V1=ap(M1,V),tri=O['clip_T']); fo,ab=optica(f,f)
    TW,TH=700,1100; ext=c.ext; g=np.random.default_rng(6); T=np.zeros((TH,TW,8),np.float32); gr=cv2.GaussianBlur(g.normal(size=(TH,TW)).astype(np.float32),(0,0),1.1); T[...,:3]=(.012,.088,.86); T[...,3]=.50; T[...,4]=.030; T[...,5]=np.gradient(gr,axis=1)*.11; T[...,6]=np.gradient(gr,axis=0)*.11
    cab=dict(spec=.95 if A else .80,beta=.085,shift=.06,tt=.10,trt=1.0,dif=1.,amb=(.25,.36,.70) if A else (.42,.56,.95),cTRT=(.05,.055,.078))
    k=dict(cen=(0,-.3,-.02),raio=1.9) if A else dict(cen=(0,0,0),raio=2.9)
    return fio.render(W_,H_,S,cam(t0,f),cam(t1,f),LENS[0 if A else 1],fo,ab,P0,P1,R,lz,cor=cor,rnd=rnd,cam=cm,esp=esp,cab=cab,base=dict(tex=T,RD=RD,ext=ext,amb=(.05,.08,.13) if A else (.10,.12,.16)),ocl=ocl,SM=2048,bias=.006 if not A else .004,env=((.05,.09,.22),(.01,.02,.06)),fundo=(.0006,.0015,.005),frente=True,th=th,**k)
if __name__=='__main__':
    fs=eval(sys.argv[1]); W_,H_,S=[int(x) for x in sys.argv[2:5]]; out=sys.argv[5]; os.makedirs(out,exist_ok=True); E={}
    for f in fs:
        if os.path.exists(f'{out}/{f:04d}.npy'): continue
        a=0 if f<COR else 1
        if a not in E: E.clear(); E[a]=prepara(a)
        t=time.time(); b,fr=quadro(E[a],f,W_,H_,S); np.save(f'{out}/{f:04d}_f.npy',fr.astype(np.float16)); np.save(f'{out}/{f:04d}.npy',b.astype(np.float16)); print('q',f,round(time.time()-t,1),flush=True)
