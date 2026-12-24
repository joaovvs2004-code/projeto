"cena3.py: o filme estava na tela de um celular. 'um site' abre o site real da THRDXI; o celular vira o cursor, que escreve 'a sua ideia' e termina como o I de THRDXI."
import numpy as np
from lib import *
import maquina as mq
rng=np.random.default_rng(23)
T1='um site'; K1=[.80+.070*i for i in range(7)]; E1=1.487; GIRO=3.567; T2='a sua ideia'; K2=[4.067+.066*i for i in range(11)]; E2=5.487; T3='THRDX'; K3=[E2+.25+.125*i for i in range(5)]; EI=6.487; DUR=9.5
SF=2.3; YF=.735*SF-.08; ZP=1.95; ALT=.43; ALTB=.52; ALT3=1.25; BASE=.16; EZ0=.30*.1*SF+.957*.362*SF*2*1.2/.5625*.985
def prep(txt,alt,esp,dx):
    G,P,L=linha(txt,alt,esp); x=0.; adv=[]
    for ch in txt: x+=(.30+esp if ch==' ' else ADV[LETRAS.index(ch)]+esp)*alt; adv.append(x)
    x0=-L/2+dx; return G,P,L,x0,lambda n:x0+(adv[n-1] if n else 0)+.13*alt+.09
A1=prep(T1,ALT,.02,-.12); A2=prep(T2,ALTB,.02,-.12); A3=prep(T3,ALT3,.035,-.245)
XI=A3[3]+A3[2]+.035*ALT3+ADV[LETRAS.index('I')]*ALT3/2                  # onde o I termina a marca
def cama():
    n1=10600; x1=rng.uniform(-10.5,10.5,n1); z1=rng.uniform(-12,21.5,n1); s1=rng.uniform(.30,.55,n1); y1=rng.uniform(.0,.16,n1); n2=5200; x2=rng.uniform(-46,46,n2); z2=rng.uniform(-70,-11,n2); s2=rng.uniform(.6,1.2,n2); y2=rng.uniform(.0,.3,n2)
    x,y,z,s=[np.concatenate(a) for a in((x1,x2),(y1,y2),(z1,z2),(s1,s2))]; k=~((np.abs(z-ZP)<.26)&(np.abs(x)<2.9))&~((np.abs(z)<.2)&(np.abs(x)<1.)); x,y,z,s=x[k],y[k],z[k],s[k]; n=len(x)
    k=(np.abs(x)<1.1)&(z>0)&(z<1.5); y[k]=np.minimum(y[k],.03); s[k]=np.minimum(s[k],.36)      # nada pode tapar a tela no primeiro quadro
    ax=rng.uniform(0,6.283,n); e=np.stack([np.cos(ax),0*ax,np.sin(ax)],1); q=qmul(quat(e,rng.normal(0,.20,n)),qmul(quat((0,1,0),rng.uniform(0,6.283,n)),quat((1,0,0),np.full(n,-np.pi/2)))); return dict(g=rng.integers(0,52,n),p=np.stack([x,y,z],1),q=q,s=s,v=rng.uniform(.6,1.5,n)[:,None],e=e,r=rng.uniform(0,1,(n,3)))
B=cama()
def salto(d,dt,amp): a=np.clip(dt/.5,0,1); return 4*a*(1-a)*(dt>0)*amp,eo(a,2)*(dt>0)
def est_cama(t):
    p=B['p'].copy(); q=B['q']; r=B['r']; emi=np.zeros(len(p))
    for tk,x0,vel,amp,cor in((GIRO+.42,0.,16.,.16,0.),(E2,A2[4](11),20.,.34,1.),(EI,XI,24.,.55,1.)):     # ondas: celular vira cursor, Enter, o I crava
        if t<tk: continue
        d=np.hypot(p[:,0]-x0,p[:,2]-ZP); dt=t-tk-d/vel; h,a=salto(d,dt,amp*(.35+r[:,0]**2*1.4)*np.exp(-d/16)); p[:,1]+=h; q=qmul(quat(B['e'],a*(r[:,1]-.5)*3.*np.exp(-d/16)*(amp>.2)),q); emi+=cor*np.exp(-((dt-.02)/.035)**2)*np.exp(-d/14)*sm(.6,3,d)
    if t>E2:                                         # as gigantes sobem e empurram as pequenas para os lados
        for i,k in enumerate(K3+[EI]):
            xc=(A3[3]+A3[1][i,0]+A3[2]/2) if i<5 else XI; d=np.abs(p[:,0]-xc); w=np.exp(-((p[:,2]-ZP)/.55)**2)*np.exp(-(d/.55)**2)*sm(k-.16,k+.05,t); p[:,2]+=np.sign(p[:,2]-ZP+.01)*w*.62; p[:,1]+=w*(.10*np.exp(-max(t-k,0)*3)-.02)
    for tk,(G_,P_,L_,x0,_),n in[(k,A1,i) for i,k in enumerate(K1)]+[(k,A2,i) for i,k in enumerate(K2)]:
        if t<tk or t>tk+.7: continue
        d=np.hypot(p[:,0]-(x0+P_[n,0]+L_/2),p[:,2]-ZP); k=d<1.5; u=t-tk-.02-d[k]*.03; p[k,1]+=np.where(u>0,np.abs(np.sin(u*21))*np.exp(-u*9)*.15*np.exp(-d[k]*1.6),0)
    return p,q,B['s'],np.clip(emi,0,1)
def cursor(t):                                       # centro x, base y, altura(escala), giro do celular, liga
    if t<GIRO+.30:
        n=sum(t>=k-.045 for k in K1); x=A1[4](n)
        if n: x=A1[4](n-1)+(A1[4](n)-A1[4](n-1))*float(eo((t-K1[n-1]+.045)/.07,3))
        u=(t-E1+.20)/.20; y=(.5*np.sin(min(u/.7,1)*np.pi/2) if u<.7 else .5*(1-((u-.7)/.3)**2)) if 0<u<1 else 0.
        on=(1-float(sm(E1+.22,E1+.40,t)))*float(sm(.48,.68,t)); y-=.55*(1-float(sm(.48,.68,t))); return x,y,ALT*1.12*on,on
    if t<E2-.30 or True:
        n=sum(t>=k-.045 for k in K2); x=A2[4](n)
        if n: x=A2[4](n-1)+(A2[4](n)-A2[4](n-1))*float(eo((t-K2[n-1]+.045)/.07,3))
    y=0.; esc=ALTB*1.12; u=(t-E2+.24)/.24
    if 0<u<1: y=.62*np.sin(min(u/.72,1)*np.pi/2) if u<.72 else .62*(1-((u-.72)/.28)**2)
    if t>=E2:                                        # cresce, corre ate o fim da marca e crava como I
        v=np.clip((t-E2-.06)/(EI-E2-.06),0,1); g=v*v*(3-2*v); x=x+(XI-x)*g; esc=esc+(ALT3*1.0-esc)*g; y=1.9*np.sin(np.pi*min(v,1)**1.35)*(v<1) if v<1 else -.0
        if t>EI: y=-.05*np.exp(-(t-EI)*9)*np.cos((t-EI)*30)
    return x,y,esc,1.
def celular(t):                                      # posicao, giro, espessura extra, quanto ja e cursor
    u=np.clip((t-GIRO)/.40,0,1); g=u*u*(3-2*u); return g
def camera(t):
    y0=YF; K=[[0, 0,y0,EZ0, 0,y0,0, 1.2],[.30, .02,y0+.01,EZ0+.30, 0,y0,0, 1.2],[.74, .42,y0+.16,6.0, .02,y0-.14,0, 1.2],[1.15, .92,2.00,8.2, .02,1.40,0, 1.2],[1.487, .84,1.95,8.05, .02,1.42,0, 1.2],
        [2.00, .36,1.84,5.7, 0,1.665,0, 1.2],[2.60, .16,1.76,4.95, 0,1.655,0, 1.2],[3.25, .08,1.72,4.80, 0,1.645,0, 1.2],[3.60, .14,1.74,6.2, 0,1.50,.2, 1.2],
        [4.08, .34,1.62,11.4, -.05,.82,ZP, 1.2],[4.80, .18,1.52,13.0, 0,.74,ZP, 1.2],[5.20, .14,1.51,13.6, 0,.72,ZP, 1.2],[5.487, .08,1.46,15.6, 0,.62,ZP, 1.2],[5.75, -.02,1.36,17.9, 0,.50,ZP, 1.2],[6.20, -.08,1.27,19.0, 0,.38,ZP, 1.2],[6.90, 0,1.22,19.35, 0,.30,ZP, 1.2],[9.1, 0,1.22,19.35, 0,.30,ZP, 1.2]]
    v=spline(K,t); return v[:3],v[3:6],v[6]
def tremor(t):
    a=0.
    for tk,k in((GIRO+.42,.02),(E2,.035),(EI,.085),(E1,.012)): a+=k*np.exp(-(t-tk)*7) if t>=tk else 0.
    for tk in K3: a+=.022*np.exp(-(t-tk)*12) if t>=tk else 0.
    return np.array([np.sin(t*71)*.6,np.sin(t*83+1),0])*a
def pisca(t): return 1. if t<K2[-1]+.12 or t>E2-.24 else (1. if ((t-K2[-1]-.12)%.42)>.17 else .10)
def luzes(t,tela=None):
    L=[]; k=1.; x,y,esc,on=cursor(t); e0=float(sm(.02,.55,t))
    L.append(luz((-5.2,6.4,8.6),(2.4,0,1.2),(.5,1.7,-1.5),np.array([1.,.965,.90])*e0*(14.*(1-.45*sm(E1,E1+.5,t)*(1-sm(GIRO,GIRO+.5,t)))+4*sm(E2,EI,t)+9*sm(EI,EI+.3,t)),1)); L.append(luz((6.5,4.2,-6.5),(1.8,0,1.6),(0,2.0,0),np.array([.72,.84,1.])*9.5*e0,1))
    if t>E2: b=float(sm(E2,EI+.2,t)); L.append(luz((-3.,5.5,-9.),(5,0,0),(0,2.6,0),np.array([.85,.92,1.])*5.*b,1))
    g=float(celular(t))
    if tela is not None and g<.95: c=tela.reshape(-1,3).mean(0); c=np.minimum(c*1.0,3.); a=-g*np.pi/2; X=np.array([np.cos(a),0,-np.sin(a)]); N_=np.array([np.sin(a),0,np.cos(a)]); L.append(luz(tuple(np.array([0,YF,0])+N_*.075),tuple(X*.34*SF),(0,.71*SF,0),c*2.4,0))
    if on>0:
        yc=BASE+y+.62*esc-.02 if t<E2 else BASE+y+.5*esc; p=10.5*pisca(t)*(1+1.2*np.exp(-abs(t-EI)*9)*(t>EI)); wx=.115*esc; hy=.62*esc
        for sg in(1,-1): L.append(luz((x,yc,ZP+sg*.10*max(esc,.4)),(sg*wx,0,0),(0,hy,0),LIMA*p*2.4,0))
    if 0<g: # o celular ja aceso de lado
        p=float(sm(.35,.9,g)*(1-sm(GIRO+.44,GIRO+.50,t)))*8
        if p>0: h=.7*SF*(1-g)+.62*ALTB*1.12*g; L.append(luz((0,YF*(1-g)+(BASE+.62*ALTB*1.12)*g,ZP*g+.12),(.07,0,0),(0,h,0),LIMA*p*2.4,0))
    for tk,x0,vel in((E2,A2[4](11),20.),(EI,XI,24.)):
        r=(t-tk)*vel
        if .3<r<26: q=9*np.exp(-r/9); L.append(luz((x0*.5,.6,ZP-r),(max(1.,r*.8),0,0),(0,.5,0),LIMA*q,0))
    if t>EI:
        f=acende(t); y=ygira(t); L.append(luz((-46,y+46,ZG+62),(16,0,12),(5,14,-8),np.array([1.,.965,.90])*2.6*min(f,1.),1)); L.append(luz((0,9,-44),(20,0,0),(0,8,0),np.array([1.,1.,.88])*3.2*f,0))
        for k in range(3):
            c=mq.giros(float(wf(t)),k,0.)[0]+np.pi/3
            for j in range(3): q=c+j*2*np.pi/3; L.append(ponto((np.cos(q)*.66*mq.SC,y+np.sin(q)*.66*mq.SC,ZG-mq.PASSO*k),LIMA*70*f,1.4))
    return L
def frase(pc,A,K,t,h,cai,txt,alt,hz,imp):
    G_,P_,L_,x0,_=A
    for i,ch in enumerate(txt):
        if ch==' ' or t+h<K[i]-.05: continue
        def st(t):
            u=np.clip((t-K[i]+.05)/.05,0,1); v=t-K[i]; y=(1-u)*1.5 if v<0 else .035*abs(np.sin(v*30))*np.exp(-v*16); r=0. if v<0 else .10*np.exp(-v*13)*np.sin(v*34)*(1 if i%2 else -1); pos=np.array([x0+P_[i,0]+L_/2,BASE+P_[i,1]+y,ZP]); rot=np.array([0,0,r]); w=t-cai-.015*abs(i-len(txt)/2)
            if w>0: vy=imp+i%3*.5; pos=pos+np.array([(i-len(txt)/2)*.40*w,max(vy*w-7.5*w*w,-1.3),(1.3+i%4*.5)*w]); rot=rot+np.array([-5.*w*(1+i%2*.4),3.*w*((i%3)-1),2*w*(1 if i%2 else -1)])
            return pos,qmul(qmul(quat((0,0,1),rot[2]),quat((0,1,0),rot[1])),quat((1,0,0),rot[0]))
        if t-h-cai>1.1: continue
        (a,qa),(b,qb)=st(t-h),st(t+h); pc.poe([G_[i]],a[None],qa[None],alt,CREME*.86,b[None],qb[None],hz=hz,asp=.36,frente=1)
wf=mq.relogio(EI,[[0,0],[EI-.1,0],[EI+.05,2.2],[EI+1.1,.75],[EI+2.,.55],[12,.55]]); ZG=-92.
def ygira(t): u=np.clip((t-EI+.03)/1.15,0,1); return -27.+40.6*float(eo(u,3.2))              # altura do eixo
def acende(t): return 0. if t<EI else float(min((t-EI)/.05,1)*(1.05+.9*np.exp(-(t-EI)*4)))
def pecas(t,h):
    pc=Pecas(); a,b=t-h,t+h; p0,q0,s0,e0=est_cama(a); p1,q1,s1,e1=est_cama(b); e=(e0+e1)/2; cor=np.array([.034,.034,.038])*B['v']; cor=cor*(1-e)[:,None]+LIMA*e[:,None]; pc.poe(B['g'],p0,q0,s0,cor,p1,q1,s1,hz=.13,asp=.36,emi=e*.8)
    frase(pc,A1,K1,t,h,E1+.05,T1,ALT,.17,3.2); frase(pc,A2,K2,t,h,E2+.02,T2,ALTB,.17,3.6)
    G_,P_,L_,x0,_=A3
    for i,k in enumerate(K3):                        # T H R D X sobem do mar de letras
        if b<k-.26: continue
        def st(t): u=np.clip((t-k+.26)/.30,0,1.); e=1+2.0*(u-1)**3+1.0*(u-1)**2; v=max(t-k-.04,0); return np.array([x0+P_[i,0]+L_/2,BASE+.07+P_[i,1]-1.75*(1-e)+.018*np.sin(v*38)*np.exp(-v*14),ZP]),quat((1,0,0),np.array(-.35*(1-u)**2))
        (a_,qa),(b_,qb)=st(a),st(b); pc.poe([G_[i]],a_[None],qa[None],ALT3,CREME*.88,b_[None],qb[None],hz=.17,asp=.34,frente=1)
    x0c,y0c,s0c,on=cursor(a); x1c,y1c,s1c,_=cursor(b); I=LETRAS.index('I')
    if t<E2: 
        if on>0 and not(GIRO-.3<t<GIRO+.40): pc.poe([BARRA],[[x0c,BASE+y0c+.62*s0c-.02,ZP]],quat((0,1,0),0.)[None],s0c,LIMA,[[x1c,BASE+y1c+.62*s1c-.02,ZP]],None,s1c,hz=.10,emi=4.6*pisca(t))
    else:
        v=float(sm(E2+.05,EI-.05,t)); pc.poe([BARRA],[[x0c,BASE+y0c+.5*s0c,ZP]],quat((0,1,0),0.)[None],s0c*(1.12*(1-v)+v*.72),LIMA,[[x1c,BASE+y1c+.5*s1c,ZP]],None,s1c*(1.12*(1-v)+v*.72),hz=.10+.13*v,emi=4.6+3*np.exp(-abs(t-EI)*12))
    if t<GIRO+.40:                                   # celular: gira de lado, encolhe e vira o cursor
        def st(t): g=float(celular(t)); s=SF*(1-g)+ALTB*1.12*.98*g; x=A2[4](0)*g; y=YF*(1-g)+(BASE+.62*ALTB*1.12-.02)*g+.9*np.sin(np.pi*g)*.35; return np.array([x,y,ZP*g]),quat((0,1,0),np.array(g*np.pi/2)),s,g
        (a_,qa,sa,ga),(b_,qb,sb,gb)=st(a),st(b); g=(ga+gb)/2; l=float(sm(.45,.80,g)); pc.poe([CEL],a_[None],qa[None],sa,LIMA if l>.02 else np.array([.016,.016,.018]),b_[None],qb[None],sb,hz=.030+.085*g,asp=.22,emi=4.6*l if l>.02 else 1.,tela=0. if l>.02 else 1.)
    if b>EI:
        for k in range(3):
            for (g,P,Q,S,hz,cor,asp,emi,tp),(_,P2,Q2,*_r) in zip(mq.solidos(k,float(wf(a)),0.),mq.solidos(k,float(wf(b)),0.)): pc.poe([g],(P+[0,ygira(a)-mq.YC,ZG])[None],Q[None],S,cor,(P2+[0,ygira(b)-mq.YC,ZG])[None],Q2[None],None,hz=hz,asp=asp,emi=emi,tela=tp)
        P,Q=mq.alvo(float(wf(a)),0.); P2,Q2=mq.alvo(float(wf(b)),0.); pc.poe(mq.LG,P+[0,ygira(a)-mq.YC,ZG],Q,mq.LS,np.where((mq.LP==1)[:,None],LIMA*.9,mq.CROMO*.95),P2+[0,ygira(b)-mq.YC,ZG],Q2,None,hz=.10,asp=.32,tela=np.where(mq.LP==1,0,2))
    return pc
