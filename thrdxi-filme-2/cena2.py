"cena2.py: 'um filme' digitado; as letras do mar entram em formacao e viram a tela do primeiro filme da THRDXI (quadro real de thrdxi.mp4), lida do alto."
import numpy as np
from lib import *
rng=np.random.default_rng(17)
TXT='um filme'; TK=[.20+.074*i for i in range(8)]; ENTER=.987; ALT=.46; BASE=.16; ZF=0.; QF=224     # QF: quadro do primeiro filme
G,PP,LARG=linha(TXT,ALT,.02); X0=-LARG/2-.12; ADVX=[]; x=0.
for ch in TXT: x+=(.30+.02 if ch==' ' else ADV[LETRAS.index(ch)]+.02)*ALT; ADVX.append(x)
CX=lambda n:X0+(ADVX[n-1] if n else 0)+.13*ALT+.09
# ---- a tela: 86 x 128 letras, 36 x 64 m (9:16), topo ao longe
NCOL,NLIN=86,128; LX,LZ=36.,64.; ZT=-54.; ZC=ZT+LZ/2; PX,PZ=LX/NCOL,LZ/NLIN
_im=cv2.cvtColor(cv2.resize(cv2.imread(f'{AQ}/f1/hd/{QF:04d}.png'),(NCOL,NLIN),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB)/255.; _im=np.where(_im<=.04045,_im/12.92,((_im+.055)/1.055)**2.4)
ACESA=(_im[...,1]>.16).ravel(); lin,col=np.divmod(np.arange(NCOL*NLIN),NCOL); NT=NCOL*NLIN
PF=np.stack([(col+.5)*PX-LX/2,np.full(NT,.06),ZT+(lin+.5)*PZ],1); QF_=quat((1,0,0),np.full(NT,-np.pi/2)); larga=[LETRAS.index(c) for c in 'ABDEGHKNOPQRSUXaeghn']; GT=rng.choice(larga,NT); ST=PZ*.96
ax=rng.uniform(0,6.283,NT); EB=np.stack([np.cos(ax),0*ax,np.sin(ax)],1); QB=qmul(quat(EB,rng.normal(0,.22,NT)),qmul(quat((0,1,0),rng.uniform(0,6.283,NT)),quat((1,0,0),np.full(NT,-np.pi/2)))); PB=PF+np.stack([rng.uniform(-.30,.30,NT),rng.uniform(-.04,.12,NT),rng.uniform(-.30,.30,NT)],1); SB=rng.uniform(.30,.52,NT); VB=rng.uniform(.6,1.5,NT); RB=rng.random((NT,3))
k_=(np.abs(PB[:,2]-ZF)<.26)&(np.abs(PB[:,0])<2.4); PB[k_,1]-=.10
DF=np.hypot(PF[:,0],PF[:,2]-ZF); TF=ENTER+.02+DF/62+.05*RB[:,0]                     # hora de entrar em formacao
VEM=1.16; TV=VEM+(PF[:,2]-ZT)/41.6*.90+np.abs(PF[:,0])*.012+.05*RB[:,1]                 # hora de virar: a frente vem do horizonte
_z=ZT+LZ*.655; TV=np.where(PF[:,2]>_z+1.5,99.,TV)                                    # abaixo da frente do quadro real ninguem vira
# ---- mar em volta
nf=5200; xf=rng.uniform(-62,62,nf); zf=rng.uniform(-96,24,nf); k=(np.abs(xf)>LX/2+.3)|(zf<ZT-.3)|(zf>ZT+LZ+.3); xf,zf=xf[k],zf[k]; nf=len(xf); a2=rng.uniform(0,6.283,nf)
FORA=dict(g=rng.integers(0,52,nf),p=np.stack([xf,rng.uniform(0,.2,nf),zf],1),s=rng.uniform(.45,1.0,nf),q=qmul(quat(np.stack([np.cos(a2),0*a2,np.sin(a2)],1),rng.normal(0,.2,nf)),qmul(quat((0,1,0),rng.uniform(0,6.283,nf)),quat((1,0,0),np.full(nf,-np.pi/2)))),v=rng.uniform(.6,1.5,nf)[:,None])
def tela(t):                       # posicao, giro, tamanho, cor, luz
    u=np.clip((t-TF)/.24,0,1); e=eo(u,3); d=(QB*QF_).sum(1,keepdims=True); q=QB+(np.where(d<0,-QF_,QF_)-QB)*e[:,None]; q/=np.linalg.norm(q,axis=1,keepdims=True)
    p=PB+(PF-PB)*e[:,None]; p[:,1]+=np.sin(np.pi*u)*(.30+.45*RB[:,2]); s=SB+(ST-SB)*e
    v=np.clip((t-TV)/.26,0,1); p[:,1]+=np.sin(np.pi*v)*(.75+.5*RB[:,0]); q=np.where((v>0)[:,None],qmul(quat((1,0,0),-2*np.pi*eo(v,1.6)),q),q); viu=(v>.42)[:,None]
    b=np.exp(-((DF-(t-ENTER)*62+1)/2.2)**2)*(t>ENTER)*np.exp(-DF/46)*.95; esc=np.array([.040,.040,.045])*VB[:,None]
    pulso=np.maximum(np.sin((PF[:,2]*.32-PF[:,0]*.10)-(t-2.2)*7.),0)**6*sm(2.3,2.7,t); p[:,1]+=pulso*.16*(v>=1)
    lima=ACESA[:,None]&viu; cor=np.where(lima,LIMA*(.80+.20*RB[:,2:3]),np.where(viu,np.array([.020,.022,.018]),esc)); emi=np.where(lima[:,0],.55+1.1*np.exp(-np.maximum(t-TV-.11,0)*9)+.25*pulso,0.)
    cor=cor*(1-np.clip(b,0,1))[:,None]+LIMA*np.clip(b,0,1)[:,None]; return p,q,s,cor,emi+b*.8
def cursor(t):
    n=sum(t>=k-.045 for k in TK); x=CX(n)
    if n: x=CX(n-1)+(CX(n)-CX(n-1))*float(eo((t-TK[n-1]+.045)/.07,3))
    y=0.; u=(t-ENTER+.20)/.20
    if 0<u<1: y=.6*np.sin(min(u/.72,1)*np.pi/2) if u<.72 else .6*(1-((u-.72)/.28)**2)
    ab=np.exp(-(t-ENTER)*9) if t>=ENTER else 0.; return x,y,ab
def camera(t):
    c=CX(0); h=BASE+.62*ALT
    K=[[0, c,h,.225, c,h,0, 1.2],[.07, c+.03,h+.02,.55, c+.01,h,0, 1.2],[.24, c+.50,h+.18,2.7, c+.28,h+.04,0, 1.2],[.55, .30,1.02,6.05, -.17,.60,0, 1.2],[.95, .16,1.22,7.3, 0,.68,-.2, 1.2],
       [1.13, .06,2.1,7.9, 0,1.2,-7, 1.18],[1.34, 0,7.4,8.4, 0,.6,-17, 1.13],[1.60, 0,20.,4.5, 0,0,-21, 1.08],[1.92, 0,38.5,-6.5, 0,0,-21.7, 1.03],[2.30, 0,53.,-16.6, 0,0,-22, 1.01],[2.80, 0,60.8,-20.6, 0,0,-22, 1.],[3.5, 0,64.,-21.62, 0,0,-22, 1.],[9., 0,64.,-21.62, 0,0,-22, 1.]]
    v=spline(K,t); return v[:3],v[3:6],v[6]
def tremor(t):
    a=.05*np.exp(-(t-ENTER)*6) if t>=ENTER else 0.
    for tk in TK: a+=.004*np.exp(-(t-tk)*22) if t>=tk else 0.
    return np.array([np.sin(t*71)*.6,np.sin(t*83+1),0])*a
def luzes(t):
    L=[]; x,y,ab=cursor(t); yc=BASE+y+.55*ALT*1.12; e0=float(sm(.05,.40,t)); alto=float(sm(.99,1.30,t))
    L.append(luz((-5.2,6.4,6.6),(2.4,0,1.2),(.5,1.7,-1.5),np.array([1.,.965,.90])*13.5*e0*(1-alto),1)); L.append(luz((6.5,4.2,-8.5),(1.8,0,1.6),(0,2.0,0),np.array([.72,.84,1.])*9.5*e0*(1-alto),1))
    if alto>0: L.append(luz((-44,54,18),(15,0,12),(6,10,-10),np.array([1.,.97,.92])*15.*alto,1)); L.append(luz((34,40,-70),(14,0,10),(0,12,0),np.array([.75,.87,1.])*6.*alto,1))
    p=10.5*(1+2.2*ab)*float(1-sm(ENTER+.10,ENTER+.45,t))
    if p>.05:
        for sg in(1,-1): L.append(luz((x,yc,ZF+sg*.08),(sg*.115*ALT,0,0),(0,.62*ALT,0),LIMA*p*2.5,0))
    r=(t-ENTER)*62
    if 1<r<70: L.append(luz((0,.7,ZF-r),(max(1.,r*.75),0,0),(0,.5,0),LIMA*20*np.exp(-r/30),0))
    z=ZT+41.6*(t-VEM)/.90                                                                 # a frente lima ilumina o que vem adiante
    if t>VEM+.05: z=min(z,_z); a=float(sm(VEM+.05,VEM+.35,t)); L.append(luz((0,3.2,z+1.5),(15,0,0),(0,0,2.5),LIMA*2.4*a,0)); L.append(luz((0,4.,(ZT+z)/2),(15,0,0),(0,0,-max((z-ZT)/2,1.)),LIMA*.30*a,1))
    return L
def pecas(t,h):
    pc=Pecas(); a,b=t-h,t+h; p0,q0,s0,c,e=tela(t); pa,qa,sa,_,_=tela(a); pb,qb,sb,_,_=tela(b); pc.poe(GT,pa,qa,sa,c,pb,qb,sb,hz=.13,asp=.36,emi=e); F=FORA; pc.poe(F['g'],F['p'],F['q'],F['s'],np.array([.034,.034,.038])*F['v'],hz=.13,asp=.36)
    for i,ch in enumerate(TXT):
        if ch==' ' or b<TK[i]-.05 or t>ENTER+.75: continue
        def st(t):
            u=np.clip((t-TK[i]+.05)/.05,0,1); v=t-TK[i]; y=(1-u)*1.4 if v<0 else .032*abs(np.sin(v*30))*np.exp(-v*16); r=0. if v<0 else .10*np.exp(-v*13)*np.sin(v*34)*(1 if i%2 else -1); pos=np.array([X0+PP[i,0]+LARG/2,BASE+PP[i,1]+y,ZF]); rot=np.array([0,0,r]); g=t-ENTER-.02-.015*abs(i-4)
            if g>0: vy=3.0+i%3*.5; pos=pos+np.array([(i-4)*.40*g,max(vy*g-7.5*g*g,-1.3),(1.3+i%4*.5)*g]); rot=rot+np.array([-5.*g*(1+i%2*.4),3.*g*((i%3)-1),2*g*(1 if i%2 else -1)])
            return pos,qmul(qmul(quat((0,0,1),rot[2]),quat((0,1,0),rot[1])),quat((1,0,0),rot[0]))
        (A,qa),(B_,qb)=st(a),st(b); pc.poe([G[i]],A[None],qa[None],ALT,CREME*.86,B_[None],qb[None],hz=.17,asp=.36,frente=1)
    x0,y0,_=cursor(a); x1,y1,ab=cursor(b); yy=BASE+.62*ALT*1.12-.02; som=float(1-sm(ENTER+.18,ENTER+.45,t))
    if som>0: pc.poe([BARRA],[[x0,yy+y0,ZF]],quat((0,1,0),0.)[None],ALT*1.12*som,LIMA,[[x1,yy+y1,ZF]],None,None,hz=.10,emi=4.6*(1+1.6*ab))
    return pc
