"cena1.py: 'uma maquina' digitada no mar de letras; o Enter solta a onda, as letras voam e montam a engrenagem do site da THRDXI, que vira metal, gira, e a camera atravessa por dentro."
import numpy as np
from lib import *
import maquina as mq
rng=np.random.default_rng(11)
# ---- tempos (s)
TXT='uma máquina'; TK=[.18,.28,.37,.47,.57,.66,.75,.84,.94,1.03,1.15]; ENTER=1.62; CRAVA=3.62; PASSA=(5.80,6.08,6.33); FIM=199/30
ZF=111.; BASE=.27; ALT=.54                                    # frase: profundidade, base e altura das maiusculas
G,PP,LARG=linha(TXT,ALT,.02); ADVX=[]                         # posicao do cursor depois de cada tecla
x=0.
for ch in TXT: x+=(.30+.02 if ch==' ' else ADV[LETRAS.index(ch)]+.02)*ALT; ADVX.append(x)
DES=-.16; X0=-LARG/2+DES; CX=lambda n:X0+(ADVX[n-1] if n else 0)+.13*ALT+.10
# ---- mar de letras: miudas perto da camera, grandes ao longe
def cama():
    n1=6400; x1=rng.uniform(-9,9,n1); z1=rng.uniform(98,128.5,n1); s1=rng.uniform(.30,.55,n1); y1=rng.uniform(.0,.16,n1)
    n2=9000; x2=rng.uniform(-62,62,n2); z2=rng.uniform(34,100,n2); s2=rng.uniform(.8,1.35,n2); y2=rng.uniform(.02,.34,n2)
    n3=3000; x3=rng.uniform(-80,80,n3); z3=rng.uniform(-24,34,n3); s3=rng.uniform(.8,1.4,n3); y3=rng.uniform(.02,.30,n3); k=(np.abs(z3)>4)|(np.abs(x3)>14); x3,z3,s3,y3=x3[k],z3[k],s3[k],y3[k]
    n4=2600; x4=rng.uniform(-140,140,n4); z4=rng.uniform(-170,-24,n4); s4=rng.uniform(1.4,2.7,n4); y4=rng.uniform(.05,.5,n4)              # ate o horizonte
    x,y,z,s=[np.concatenate(a) for a in((x1,x2,x3,x4),(y1,y2,y3,y4),(z1,z2,z3,z4),(s1,s2,s3,s4))]; n=len(x)
    xq=X0+PP[6,0]+LARG/2; k=~((np.abs(z-ZF)<.30)&(np.abs(x)<2.6))&~((np.abs(x-xq+.02)<.34)&(z>ZF)&(z<ZF+1.5)&(y>.03)); x,y,z,s=x[k],y[k],z[k],s[k]; n=len(x)      # abre espaco para a frase e para a perna do q
    ax=rng.uniform(0,6.283,n); q=qmul(quat(np.stack([np.cos(ax),0*ax,np.sin(ax)],1),rng.normal(0,.20,n)),qmul(quat((0,1,0),rng.uniform(0,6.283,n)),quat((1,0,0),np.full(n,-np.pi/2))))
    return dict(g=rng.integers(0,52,n),p=np.stack([x,y,z],1),q=q,s=s,v=rng.uniform(.6,1.5,n)[:,None],e=np.stack([np.cos(ax),0*ax,np.sin(ax)],1),r=rng.uniform(0,1,(n,3)),d=np.hypot(x-.9,z-ZF))
C1=cama()
frente=lambda t:0. if t<ENTER else 9.*(t-ENTER)/.12 if t<ENTER+.12 else 9+88*((t-ENTER-.12)/.60)**1.25   # raio da onda (m)
tfr=lambda d:np.where(d<9,ENTER+.12*d/9,ENTER+.12+.60*(np.maximum(d-9,0)/88)**(1/1.25))
# ---- a maquina: letras que saem do mar, giram no redemoinho e pousam nas pecas
w=mq.relogio(CRAVA,[[0,0],[CRAVA,0],[3.70,1.9],[3.95,.8],[4.7,1.05],[5.35,1.5],[5.66,.42],[6.33,.42],[6.52,3.],[9,3.]]); AP=[float(w(p)) for p in PASSA]
Q0,N0=mq.alvo(0.,AP[0]); NC=len(Q0); rq=np.random.default_rng(21); ang=np.arctan2(Q0[:,1]-mq.YC,Q0[:,0]); vira=np.mod(np.pi/2-ang,2*np.pi)/(2*np.pi)         # desenha no sentido do relogio, a partir do alto
BP=np.stack([rq.uniform(-36,36,NC),rq.uniform(.02,.4,NC),rq.uniform(5,74,NC)],1); BQ=qmul(quat((0,1,0),rq.uniform(0,6.283,NC)),quat((1,0,0),np.full(NC,-np.pi/2))); GE=rq.normal(size=(NC,3)); GE/=np.linalg.norm(GE,axis=1,keepdims=True); RC=rq.uniform(0,1,NC)
TL=2.80+.70*vira+.10*RC; TS=np.maximum(TL-1.12,tfr(np.hypot(BP[:,0]-.9,BP[:,2]-ZF)*.92)); GIR=rq.uniform(2.,6.,NC)*rq.choice([-1,1],NC)
def slerp(a,b,u): d=(a*b).sum(-1,keepdims=True); b=np.where(d<0,-b,b); q=a+(b-a)*u[:,None]; return q/np.linalg.norm(q,axis=-1,keepdims=True)
def polar(r,a,z): return np.stack([np.cos(a)*r,mq.YC+np.sin(a)*r,z],1)
def est_maq(t):
    u=np.clip((t-TS)/(TL-TS),0,1); P,Q=mq.alvo(float(w(t)),AP[0]); e=eo(u,2.4); rT=np.hypot(Q0[:,0],Q0[:,1]-mq.YC); a=ang-(1-e)*(2.3+1.2*RC); r=rT+(27+7*RC-rT)*(1-e)**1.2; z=Q0[:,2]+(1-e)*(10+26*(RC-.3))
    v=polar(r,a,z); s=sm(0,.62,u)[:,None]; p=np.where((u<1)[:,None],BP*(1-s)+v*s+np.array([0,1,0])*(np.sin(np.pi*np.minimum(u*1.6,1))*4*(1-s[:,0]))[:,None],P); q=np.where((u<1)[:,None],qmul(quat(GE,(1-u)**1.5*np.minimum(u*8,1)*GIR),slerp(BQ,N0,sm(.1,.95,u))),Q); return p,q,u
# ---- roda de agua de letras: saem do mar de um lado e mergulham do outro
NR=1500; rr=np.random.default_rng(33); OR=rr.uniform(24.5,43,NR)**1.; OA=rr.uniform(0,2*np.pi,NR); OZ=rr.normal(2,9,NR); OV=.50*(26/OR)**1.3; OG=rr.integers(0,52,NR); OS=rr.uniform(.45,1.0,NR); OE=rr.normal(size=(NR,3)); OE/=np.linalg.norm(OE,axis=1,keepdims=True); OW=rr.uniform(.6,2.4,NR); OL=rr.random(NR)<.07; ON=2.35+rr.uniform(0,.9,NR)
NT=420; TA=rr.uniform(0,2*np.pi,NT); TR=3.+9*rr.random(NT)**.7; TZ=rr.uniform(-66,-23,NT); TP=np.stack([np.cos(TA)*TR*.8,33+np.sin(TA)*TR*1.3,TZ],1); TQ=quat(np.stack([np.sin(TA*7),np.cos(TA*3),np.sin(TA*5)+.2],1)/np.linalg.norm(np.stack([np.sin(TA*7),np.cos(TA*3),np.sin(TA*5)+.2],1),axis=1,keepdims=True),TA*3); TG=rr.integers(0,52,NT); TS_=rr.uniform(.35,.8,NT)
def est_roda(t): a=OA-OV*(1.1*(t-2.3)+1.6*float(w(t))); n=sm(0,.7,t-ON); return polar(OR*(1.5-.5*n)-6*(1-n),a,OZ),quat(OE,OW*(1.1*t+1.5*float(w(t)))),OS*n
def est_cama(t):
    c=C1; p=c['p'].copy(); q=c['q']; dt=t-tfr(c['d']); a=np.clip(dt/.55,0,1); alto=(.35+1.5*c['r'][:,0]**2)*np.where(c['d']<30,.45+c['d']/55,1.)*(c['s']/.9)**.5*np.exp(-np.maximum(c['d']-70,0)/40)
    h=4*a*(1-a)*alto*(dt>0); p[:,1]+=h; q=qmul(quat(c['e'],np.where(dt>0,eo(a,2)*(c['r'][:,1]-.5)*5.5*np.minimum(1,alto),0)),q)
    for i,tk in enumerate(TK):
        if TXT[i]==' ' or t<tk: continue
        d=np.hypot(p[:,0]-(X0+PP[i,0]+LARG/2),p[:,2]-ZF); k=d<1.6; u=(t-tk-.02-d[k]*.03); f=np.where(u>0,np.abs(np.sin(u*21))*np.exp(-u*9)*.16*np.exp(-d[k]*1.6),0); p[k,1]+=f
    brilho_=np.exp(-((dt-.02)/.035)**2)*(t>ENTER)*np.exp(-np.maximum(c['d']-60,0)/50)*(.35+.65*sm(1.5,9,c['d']))
    return p,q,c['s'],brilho_
def cursor(t):
    n=sum(t>=k-.045 for k in TK); x=CX(n)
    if n: x=CX(n-1)+(CX(n)-CX(n-1))*eo((t-TK[n-1]+.045)/.07,3)
    y=0.; ab=0.
    u=(t-1.40)/(ENTER-1.40)
    if 0<u<1: y=.85*np.sin(min(u/.72,1)*np.pi/2) if u<.72 else .85*(1-((u-.72)/.28)**2)
    if t>=ENTER: v=t-ENTER; y=-.10*np.exp(-v*7)*np.cos(v*26); ab=np.exp(-v*9)
    return x,y,ab
def camera(t):
    xc=X0+.12
    K=[[0,  xc+1.15,.92,115.3, xc+.18,.66,111, 1.22],[.30, xc+1.05,.95,116.0, xc+.45,.68,111, 1.21],[.80, .72,1.30,121.6, -.35,.86,111, 1.19],[1.30, .50,1.72,125.6, .0,.98,111, 1.18],[1.66,.42,1.86,126.4, 0,1.10,110, 1.17],
       [2.30, 1.6,9.5,125.5, 0,10.5,60, 1.12],[2.95, 4.6,17.5,119., 0,18.8,8, 1.09],[3.62, 5.4,20.6,107., 0,20.4,0, 1.08],[4.30, 3.2,21.6,95., 0,21.0,0, 1.06],[4.95, 1.0,24.6,68., 0,24.0,-3, 1.0],
       [5.45, .2,30.6,31., 0,31.4,-14, .78],[5.80, 0,33.0,8.0, 0,33.2,-26, .62],[6.08, 0,33.2,-3.5, 0,33.0,-40, .58],[6.33, 0,33.1,-15., 0,32.9,-56, .58],[6.46, 0,33.,-28., 0,33.,-70,.60],[FIM-.034, 0,33.,-62., 0,33.,-90, .62],[FIM+.05, 0,33.,-66., 0,33.,-94, .62]]
    v=spline(K,t); return v[:3],v[3:6],v[6]
def tremor(t):
    a=0.
    if t>=ENTER: a+=.055*np.exp(-(t-ENTER)*6)
    if t>=CRAVA: a+=.42*np.exp(-(t-CRAVA)*7)
    if 5.2<t: a+=.05*sm(5.2,5.9,t)
    for tk in TK:
        if t>=tk: a+=.004*np.exp(-(t-tk)*22)
    return np.array([np.sin(t*71)*.6,np.sin(t*83+1),0])*a
def acende(t): return float(.40*sm(2.3,3.1,t)*(t<CRAVA)+(t>=CRAVA)*(1+1.1*np.exp(-(t-CRAVA)*6)))          # forca da luz atras da maquina
def luzes(t):
    x,y,ab=cursor(t); yc=BASE+y+.52*ALT*1.12; L=[]; ab0=1-sm(ENTER+.2,ENTER+1.1,t)
    if ab0>0: L.append(luz((-4.6,6.2,116.2),(2.2,0,1.1),(.5,1.5,-1.4),np.array([1.,.965,.90])*13.5*(ab0*.85+.15),1)); L.append(luz((6.,3.4,104.5),(1.4,0,1.4),(0,1.6,0),np.array([.72,.84,1.])*8.*ab0,1))
    p=10.5*(1+2.6*ab)*(1. if t<ENTER+.4 else np.exp(-(t-ENTER-.4)*4)); e=.115*ALT; h=.62*ALT
    if p>.05:
        for sg in(1,-1): L.append(luz((x,yc,ZF+sg*.09),(sg*e,0,0),(0,h,0),LIMA*p*2.6,0))
    r=frente(t)
    if r>1.2 and r<190:
        p=22*np.exp(-r/70)
        for sg in(1,-1): L.append(luz((.9,.75,ZF-r),(sg*max(1.,r*.75),0,0),(0,.55,0),LIMA*p*1.5/(1+r*.035),0))
        if t<ENTER+.16: L.append(luz((.9,.6,ZF+r),(-max(1.,r*.75),0,0),(0,.4,0),LIMA*p*.5,0))
    b=float(sm(2.0,3.0,t)); f=acende(t)
    if b>0:
        L.append(luz((-46,mq.YC+46,62),(16,0,12),(5,14,-8),np.array([1.,.965,.90])*(9.*(f<1)+8.*(f>=1))*b,1)); L.append(luz((0,mq.YC,-62),(26,0,0),(0,26,0),np.array([.86,.94,1.])*3.*f,0))
        for k in range(3):
            c=mq.giros(float(w(t)),k,AP[k])[0]+np.pi/3
            for j in range(3): a=c+j*2*np.pi/3; L.append(ponto((np.cos(a)*.66*mq.SC,mq.YC+np.sin(a)*.66*mq.SC,-mq.PASSO*k),LIMA*(70*f+(10*b if k==0 else 0)),1.4))
    return L
BASE_FX=[faixa_luz((-.35,.45,1),(1,.6,0),np.array([1,.97,.92])*2.8,.10,.9),faixa_luz((.5,-.1,1),(1,-.25,0),np.array([.75,.86,1.])*1.6,.06,.8),faixa_luz((0,1,.35),(0,.4,1),np.array([1,.97,.92])*2.4,.22,1.2),faixa_luz((-.1,-.8,.6),(0,1,1),LIMA*.8,.2,.9)]
def corre(t,t0,d=1.15,alt=.02,forca=5.5): v=(t-t0)/d; q=-.52+1.04*v; return [faixa_luz((np.sin(q),alt,np.cos(q)),(1,.32,0),np.array([1.,.98,.92])*forca,.060,.9)] if 0<v<1 else []      # brilho que varre as faces do metal
def faixas(t): return BASE_FX+corre(t,CRAVA+.10)+corre(t,CRAVA+1.05,.9)
def pecas(t,h):                      # h: meia abertura do obturador
    pc=Pecas(); a,b=t-h,t+h; cb=C1; p0,q0,s0,b0=est_cama(a); p1,q1,s1,b1=est_cama(b); br=(b0+b1)/2; cor=np.array([.034,.034,.038])*cb['v']; cor=cor*(1-np.clip(br,0,1))[:,None]+LIMA*np.clip(br,0,1)[:,None]
    v=cb['p'][:,2]>(-24 if t>5.8 else -1e3); pc.poe(cb['g'][v],p0[v],q0[v],s0[v],cor[v],p1[v],q1[v],s1[v],hz=.13,asp=.36,emi=br[v]*.8)
    if b>ENTER:
        p0,q0,u0=est_maq(a); p1,q1,u1=est_maq(b); um=(u0+u1)/2; met=t>=CRAVA; k=sm(.02,.45,um)[:,None]; cor=np.array([.034,.034,.038])*(1-k)+(mq.CROMO*.95 if met else mq.COR)*k
        if met: cor=np.where((mq.LP==1)[:,None],LIMA*.9,cor)
        f=(um>0)*np.exp(-(um/.22)**2)*.9+(um>.93)*(um<1)*.5; rh=np.hypot(Q0[:,0],Q0[:,1]-mq.YC); f=f+np.exp(-((t-CRAVA-.05-rh/110)/.055)**2)*1.5*(t>CRAVA-.05); g=np.clip(f,0,1)[:,None]; cor=cor*(1-g)+LIMA*g; pousa=np.where(um<1,.13,.10); inc=1. if met else 1.30
        pc.poe(mq.LG,p0,q0,mq.LS*inc,cor,p1,q1,None,hz=pousa,asp=.32,emi=f*1.3+(0 if met else .16),tela=np.where(met&(mq.LP!=1)&(f<.3),2,0))
    if b>2.35:
        p0,q0,s0=est_roda(a); p1,q1,s1=est_roda(b); pc.poe(OG,p0,q0,s0,np.where(OL[:,None],LIMA,CREME*.86),p1,q1,s1,hz=.13,asp=.36,emi=OL*1.6)
    if b>CRAVA:
        for k in range(3):
            v=(t-CRAVA-.05*k)/.11
            if v<=0: continue
            co=1-(1-min(v,1))**3; co=max(co,.04)+.0; dz=np.array([0,0,-16.*k*(1-co)])
            for (g,P,Q,S,hz,cor,asp,emi,tp),(_,P2,Q2,*_r) in zip(mq.solidos(k,float(w(a)),AP[k],co),mq.solidos(k,float(w(b)),AP[k],co)): pc.poe([g],(P+dz)[None],Q[None],S,cor,(P2+dz)[None],Q2[None],None,hz=hz,asp=asp,emi=emi*(1+2.5*np.exp(-max(t-CRAVA,0)*9)),tela=tp)
    if t>5.9: pc.poe(TG,TP+np.array([0,0,(a-5.9)*22]),TQ,TS_*float(sm(5.9,6.2,t)),CREME*.8,TP+np.array([0,0,(b-5.9)*22]),hz=.13,asp=.36)
    if t>5.5: q=float(sm(5.5,6.35,t)); pc.poe([DISCO],[[0,33.,-72.]],quat((0,0,1),0.)[None],9.5*q/KD,LIMA,hz=.02,emi=4.6,asp=.5)
    for i,ch in enumerate(TXT):
        if ch==' ' or b<TK[i]-.05 or t>ENTER+1.2: continue
        def st(t):
            u=(t-(TK[i]-.05))/.05; v=t-TK[i]; y=(1-np.clip(u,0,1))*1.5 if v<0 else .035*abs(np.sin(v*30))*np.exp(-v*16); r=0. if v<0 else .10*np.exp(-v*13)*np.sin(v*34)*(1 if i%2 else -1); kk=ENTER+.03+.02*abs(i-9); w=t-kk
            pos=np.array([X0+PP[i,0]+LARG/2,BASE+PP[i,1]+y,ZF]); rot=np.array([0,0,r])
            if w>0: vy=3.4+i%3*.5; pos=pos+np.array([(i-6)*.42*w,max(vy*w-7.5*w*w,-1.2),(1.2+i%4*.5)*w]); rot=rot+np.array([-5.*w*(1+i%2*.4),3.*w*((i%3)-1),2*w*(1 if i%2 else -1)])
            q=qmul(qmul(quat((0,0,1),rot[2]),quat((0,1,0),rot[1])),quat((1,0,0),rot[0])); return pos,q
        (pa,qa),(pb,qb)=st(a),st(b); pc.poe([G[i]],pa[None],qa[None],ALT,CREME*.86,pb[None],qb[None],hz=.17,asp=.36,frente=1)
    x0,y0,_=cursor(a); x1,y1,ab=cursor(b); yy=BASE+.52*ALT*1.12; som=1.-sm(ENTER+.5,ENTER+.9,t)
    if som>0: pc.poe([BARRA],[[x0,yy+y0,ZF]],quat((0,1,0),0.)[None],ALT*1.12*som,LIMA,[[x1,yy+y1,ZF]],None,None,hz=.10,emi=4.6*(1+1.6*ab))
    return pc
