"""Trilha do filme 2 da HS Cortes: funk a 150 BPM (12 quadros por tempo) montado so com sons de barbearia. A maquina de corte e o instrumento solo: o zumbido dela canta o riff.
0-144 relogio e catraca do contador | 144-168 silencio e sopro | 168-312 batida, giro e corte | 312 trava | 360 assinatura. Sol menor."""
from som import *; import subprocess,re,cena2 as C2
from scipy.signal import resample_poly
from scipy.ndimage import minimum_filter1d
Q=lambda f:f/FPS; F=np.arange(0,FIM+1,.05); S16=3
def tique(v=1.,t_=1.): "escapamento de relogio"; t=T(.09); return (anel(t,np.array([1840,3120,5260,7900])*t_,np.array([.016,.010,.006,.004]),[.7,1.,.7,.4])*.42+filt(ruido(len(t)),1500,12000)*np.exp(-t/.0009)*.55+np.sin(2*pi*310*t_*t)*np.exp(-t/.012)*.35)*v
def trava(v=1.): "contador travando: ferro com corpo"; t=T(.7); return fim((anel(t,np.array([212,447,903,1622,2840,4410]),np.array([.13,.10,.07,.045,.03,.018]),[.9,1.,.8,.7,.5,.35])*.36+np.sin(2*pi*np.cumsum(58*(1+1.2*np.exp(-t/.016)))/SR)*np.exp(-t/.16)*.9+filt(ruido(len(t)),900,11000)*(np.exp(-t/.0018)+.5*np.where(t>.017,np.exp(-(t-.017)/.002),0))*.6)*v,60)
def tapa(v=1.): "caixa do funk: palma seca com estalo de tesoura"; t=T(.26); p=sum(np.where(t>=d,np.exp(-np.maximum(t-d,0)/s),0)*a for d,s,a in((0,.0035,.8),(.008,.0035,.6),(.016,.048,1.))); return fim((filt(ruido(len(t)),1100,9500)*p*.55+np.sin(2*pi*np.cumsum(215+90*np.exp(-t/.01))/SR)*np.exp(-t/.045)*.6+anel(t,MET*.9,np.array([.030,.024,.018,.012,.008]),MA)*.16)*v)
def riff(notas,dur,v=1.,corte=5200):
    "a maquina canta: lista (quadro relativo, meio-tom, duracao em quadros)"
    n=int(dur/FPS*SR)+int(.1*SR); t=np.arange(n)/SR; k=np.zeros(n); g=np.zeros(n); u0=0
    for f,s,d in notas: a,b=q(f),q(f+d); k[a:]=s; e=np.clip((t-a/SR)/.004,0,1)*np.clip((b/SR+.012-t)/.018,0,1); g=np.maximum(g,e)
    c=int(.007*SR); ker=np.hanning(2*c+1); ker/=ker.sum(); k=np.convolve(np.pad(k,c,mode='edge'),ker,'valid'); f=97.999*2**(k/12); ph=2*pi*np.cumsum(f)/SR; x=np.zeros(n)
    for h in range(1,42): fk=98*h; x+=h**-.72*(1+2.2*np.exp(-((fk-520)/190)**2)+2.6*np.exp(-((fk-1400)/360)**2)+1.8*np.exp(-((fk-2900)/600)**2))*(.6 if h%2 else 1.)*np.sin(h*ph+G.uniform(0,6.28))
    r=filt(ruido(n),2600,10500)*np.maximum(np.sin(ph),0)**4; return filt((np.tanh(x*.10*1.6)*.55+r*.09),None,corte)*(g*.94+.06*(t<dur/FPS))*v
# ---------------- 0-144: relogio, catraca, cabelo esticando
di=C2.dia(F); 
def catraca(a,b,sinal,ga):
    m=(F>=a)&(F<=b); f,d=F[m],np.floor(di[m]+1e-6); i=np.where(np.diff(d)!=0)[0]; vs=[dente(1500*z,.8,.35) for z in np.linspace(.8,1.35,12)]
    for k in i: poe('foley',vs[int(d[k])%10+(1 if d[k]%10==9 else 0)]*(1.5 if int(d[k+1])%10==0 else 1.)*G.uniform(.75,1.),f[k+1],ga,-.12+.24*(k%2),sala=-20)
poe('foley',trava(.55),0,-8,0.,sala=-13); poe('baixo',sub808(-24+12,.5,.5),0); catraca(C2.F_G0,C2.F_G1,1,-7.)
B=[(12,1.,1.),(24,1.,.94),(36,1.,1.),(48,1.,.94)]+[(f,.9,1.+.02*j) for j,f in enumerate(range(54,96,6))]+[(f,.8+.02*j,1.12+.018*j) for j,f in enumerate(range(96,141,3))]
for j,(f,v,t_) in enumerate(B): poe('foley',tique(v,t_),f,1.5,(-.35 if j%2 else .35),sala=-13)
for f in(48,72,96,108,120,126,132,136,139): poe('bat',bumbo(.6+.35*(f/144),.10),f,-6.)
cr=filt(rosa(q(136)),180,2600); tt=np.arange(len(cr))/SR*FPS; cr=forma(rosa(q(136))*4,lambda f,x:faixa(f,np.interp(x*FPS,[0,60,136],[260,520,1500]),.45),1024)*(.35+.65*np.abs(np.interp(tt,np.arange(0,137,.55),G.random(len(np.arange(0,137,.55)))))**2.2)*np.interp(tt,[0,20,90,130,134],[0,.25,.6,1.,0]); poe('fx',cr,10,-9,np.linspace(-.5,.5,len(cr)),sala=-12,placa=-20)
t=T(Q(134)); u=t/t[-1]; gl=sum(np.sin(2*pi*np.cumsum(nota(k)*2**(u**1.6*1.0))/SR+k)*a for k,a in((-12,.8),(-5,.5),(0,.6),(3,.4),(7,.3)))*(u**1.4)*.16; poe('mus',np.stack([gl*(1+.2*np.sin(2*pi*5*t*u)),gl*(1-.2*np.sin(2*pi*5*t*u))]),10,-1,placa=-12); poe('fx',sopro(Q(40),.95,300,5200,.8,2.6),104,-12,np.linspace(.5,-.2,q(40)),placa=-14)
# ---------------- 144: trava. Silencio, tique, sopro na franja
poe('foley',trava(1.),144,-3.,0.,sala=-10,placa=-9); poe('bat',bumbo(1.),144,-4,placa=-18)
sp=sopro(Q(12),.22,1500,900,1.1,.7); lb=.55+.45*np.sin(2*pi*np.cumsum(np.interp(np.arange(len(sp))/len(sp),[0,.5,1],[24,31,19]))/SR); poe('foley',filt(sp,250,9000)*lb,150.6,-5.5,.05,sala=-15); poe('foley',tique(.7,.94),156,-12,.35,sala=-10)
poe('foley',dente(980,1.,.25),C2.F_ON,-3,-.5,sala=-15); z=maquina(Q(8),lambda x:0*x,lambda x:.30+.52*np.clip(x/.16,0,1)**.6); poe('mus',z*np.minimum(np.arange(len(z))/SR/.02,1),C2.F_ON,-10,-.5,sala=-16); poe('fx',sopro(Q(9),.96,400,6500,.8,2.),159.5,-9,np.linspace(-.6,.1,q(9)),placa=-14)
# ---------------- 168-312: batida
def compasso(f0,nivel=1.,kick=(0,8,10),snare=(3,6,12),chap=True,vira=False):
    for s in kick: poe('bat',bumbo(1. if s==0 else .86,.13),f0+s*S16,-4.2+20*np.log10(nivel),sala=-32)
    for s in snare: poe('bat',tapa(1. if s!=6 else .82),f0+s*S16,-3.2+20*np.log10(nivel),.05,sala=-14,placa=-20)
    if chap:
        for s in range(16):
            if s%4==2: poe('bat',tesoura(.8,.020,1.15,.6),f0+s*S16-.6,-15.5,.40,sala=-19)
            elif s%2==1: poe('bat',dente(5200,.55,.12),f0+s*S16,-18.5,-.40 if s%4==1 else .3,sala=-20)
    if vira:
        for j,s in enumerate((13,14,14.5,15,15.5)): poe('bat',tapa(.55+.1*j),f0+s*S16,-9,-.3+.15*j,sala=-15)
R1=[(0,0,5),(9,0,4),(18,3,5),(24,0,3),(30,5,5),(36,3,8)]; R2=[(0,0,5),(9,0,4),(18,3,5),(24,7,3),(30,5,5),(36,3,4),(42,-2,5)]; R3=[(0,0,5),(9,0,4),(18,3,5),(24,10,3),(30,7,5),(36,5,3),(39,3,3)]
for j,(f0,r) in enumerate(((168,R1),(216,R2),(264,R3))):
    compasso(f0,vira=j==1) if j<2 else compasso(f0,kick=(0,8,10,13),snare=(3,6,12))
    y=riff([n for n in r if not(j==2 and n[0]>39)],48,1.); poe('mus',y,f0,-3.2,-.22,sala=-17,placa=-23)
    for s,k,d in((0,-12,7),(8,-12,2),(10,(-9 if j<1 else -7 if j<2 else -5),8)): poe('baixo',sub808(k,Q(d*S16),.95),f0+s*S16)
# giro: um sopro por volta, passando de um lado ao outro; cabelo caindo; contador voltando
W=np.abs(C2.W_)/np.abs(C2.W_).max(); PH=np.radians(C2.PSI); n=q(150); tt=162+np.arange(n)/SR*FPS; ph=np.interp(tt,C2.T_,PH); w=np.interp(tt,C2.T_,W); x=forma(rosa(n)*5,lambda f,u:faixa(f,420+1500*np.interp(u*FPS+162,C2.T_,W)*(.6+.4*np.sin(np.interp(u*FPS+162,C2.T_,PH))),.75),1024)*w**1.4*(.45+.55*np.clip(np.sin(ph),0,1)**1.5); poe('fx',x,162,-8.5,np.clip(np.cos(ph)*.85,-.85,.85),placa=-19)
cz=crepita(Q(140),lambda u:np.interp(u*FPS+172,[172,180,230,270,300,308],[0,1500,2600,3200,2800,0])+1,1900,8500,.0010); poe('foley',cz*np.interp(np.arange(len(cz))/SR*FPS+172,[172,180,300,310],[0,1,1,0]),172,-20.5,-.42,sala=-18); catraca(C2.F_C0,C2.F_C1+1,-1,-15)
# freio
y=riff([(0,0,3),(3,-1,2),(5,-3,2),(7,-6,2),(9,-10,2.5)],12,1.); poe('mus',y,300,-4,np.linspace(-.3,-.9,len(y)),sala=-14); poe('fx',navalha(Q(12),lambda u:np.clip(np.sin(u/Q(12)*pi),0,1),.55),299.5,-11,.1,sala=-13)
# ---------------- 312: dia 1. Trava, acorde, frase
def acorde(ks,f,v=1.,g=-6.,d=.9):
    for i,k in enumerate(ks): t=T(d+.5); x=sum(np.sin(2*pi*nota(k)*h*t+h)*np.exp(-t*(2.2+h*1.1))/h for h in range(1,10))*np.minimum(t/.002,1); poe('mus',fim(x*.30*v,60),f,g-6.5,(-.5+i/(len(ks)-1)),sala=-15,placa=-11)
poe('foley',trava(1.),312,-1.5,0.,sala=-10,placa=-10); poe('bat',bumbo(1.),312,-3.2,placa=-20); poe('bat',tapa(1.),312,-7,sala=-12,placa=-13); poe('baixo',sub808(-12,1.0,1.),312); acorde([0,7,12,15,19],312,1.); poe('foley',lamina(.8,1.2,1.4),312,-15,.3,placa=-10)
for j in range(8): poe('foley',dente(1700+190*j,.8,.6),318.5+j*.75,-12.5,-.6+j*.17,sala=-15)
for s,v in((3,.8),(6,.7),(12,.9)): poe('bat',tapa(v),312+s*S16,-9.5,.05,sala=-13)
for s in(8,10): poe('bat',bumbo(.8,.13),312+s*S16,-6)
poe('mus',riff([(27,7,3),(30,5,3),(33,3,3),(36,0,8)],47,.9),312,-6,-.1,sala=-14,placa=-17); poe('baixo',sub808(-5,.35,.8),342)
for j,f in enumerate(np.linspace(357.6,366,9)): poe('foley',dente(1500+70*j,.75,.35),f,-13,-.6+j*.15,sala=-16)
# ---------------- 360-456: assinatura; 456 ultimo golpe e a maquina desliga
for j,(f0,r) in enumerate(((360,R1),(408,R2))):
    compasso(f0,.92,vira=j==1); poe('mus',riff(r,48,1.),f0,-4.5,.0,sala=-16,placa=-20)
    for s,k,d in((0,-12,7),(8,-12,2),(10,(-9,-5)[j],8)): poe('baixo',sub808(k,Q(d*S16),.92),f0+s*S16)
acorde([0,7,12,15,19,24],360,1.,-7,1.3); poe('foley',lamina(.9,1.3,1.6),360,-14,-.3,placa=-9); poe('foley',vidro(.7),372,-14,-.2,placa=-11); poe('foley',vidro(.9),384,-13,.2,placa=-11); acorde([-2,5,10,14,17],408,.8,-9,1.)
poe('bat',bumbo(1.),456,-3,placa=-18); poe('bat',tapa(1.),456,-6.5,sala=-11,placa=-11); poe('baixo',sub808(-12,.7,1.),456); acorde([0,7,12,15,19,24],456,1.,-5.5,1.2); y=maquina(Q(14),lambda x:0*x,lambda x:.8167*(1-.72*np.clip((x-.10)/.32,0,1)**1.5)); poe('mus',y*np.interp(np.arange(len(y))/SR,[0,.01,.14,.44],[0,1,.8,0]),456,-14,0.,sala=-14); poe('foley',dente(980,.9,.25),459,-6,-.1,sala=-12)
poe('fx',rosa(N)*.5,0,-55)
# ================= espaco, compressao lateral, master (mesma cadeia do filme 1)
IS,IP=ir(.40,.006,9500,1),ir(1.35,.014,7600,2); KS=[f0+s*3 for f0 in(168,216,264,360,408) for s in(0,8,10)]+[144,312,336,342,456]; sc=np.ones(N)
for f in KS: i=q(f); n=min(q(10),N-i); sc[i:i+n]=np.minimum(sc[i:i+n],1-.62*np.exp(-np.arange(n)/SR/.070))
k=int(.002*SR); sc=np.convolve(np.pad(sc,k,mode='edge'),np.ones(2*k+1)/(2*k+1),'valid'); BUS['mus']*=1-(1-sc)*.62; BUS['baixo']*=1-(1-sc)*.75; BUS['fx']*=1-(1-sc)*.5
corta=np.ones(N); a,b=q(146.5),q(150.5); corta[a:b]=np.linspace(1,.12,b-a); corta[b:q(162)]=.12; corta[q(162):q(164)]=np.linspace(.12,1,q(164)-q(162))      # silencio de verdade antes do sopro
sala=rever(BUS['sala'],IS)*dB(1.)*(1-(1-corta)*.35); placa=rever(BUS['placa'],IP)*dB(.5)*corta; placa=np.stack([filt(x,200) for x in placa])*(1-(1-sc)*.5)
FAD=dict(bat=0.,baixo=-3.5,mus=8.5,foley=2.,fx=0.); EST={k:BUS[k]*dB(FAD[k]) for k in FAD}; EST['espaco']=sala+placa; s=sum(EST.values()); i=q(FIM); cau=np.ones(N); cau[q(470):i]=np.linspace(1,0,i-q(470))**1.5; cau[i:]=0
mole=lambda x,a=.72:np.where(np.abs(x)<a,x,np.sign(x)*(a+(1-a)*np.tanh((np.abs(x)-a)/(1-a))))
m=pb.Pedalboard([pb.HighpassFilter(28),pb.LowShelfFilter(75,-1.5,.7),pb.PeakFilter(300,-1.8,.8),pb.PeakFilter(3000,.6,.7),pb.HighShelfFilter(9000,1.5,.7),pb.Compressor(-13,1.8,20,120)]); g0=dB(-15.5)/np.sqrt((s[:,q(168):q(312)]**2).mean()); s=mole(m((s*g0).astype(np.float32),SR))
def lufs(p): r=subprocess.run(['ffmpeg','-hide_banner','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; z=r[r.rindex('Summary'):]; return float(re.search(r'I:\s+(-?[\d.]+)',z)[1]),float(re.search(r'LRA:\s+(-?[\d.]+)',z)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',z)[1])
md=s.mean(0); la=(s[0]-s[1])/2; la=la+filt(la,220)*.35; s=np.stack([md+la,md-la])
def teto(x,db=-1.7):      # sobra 0,7 dB para a compressao AAC
    p=np.abs(resample_poly(x,4,1,axis=1)).max(0)[:x.shape[1]*4].reshape(-1,4).max(1); g=np.minimum(1,dB(db)/np.maximum(p,1e-9)); w=int(.003*SR); g=minimum_filter1d(g,2*w+1); r=np.exp(-1/(SR*.070)); o=np.empty(len(g)); a=1.
    for k,v in enumerate(g.tolist()): a=v if v<a else v+(a-v)*r; o[k]=a
    ke=np.hanning(w+2); return x*np.convolve(np.pad(o,w,mode='edge'),ke/ke.sum(),'same')[w:-w]
gan=0.
for _ in range(3): o=teto(s*dB(gan))*cau; sf.write('trilha.wav',o[:,:i].T,SR,'PCM_24'); L=lufs('trilha.wav'); gan+=-14.0-L[0]
print('LUFS %.1f LRA %.1f pico %.1f dBTP'%L,'ganho',round(gan,1)); TR_=((0,12),(12,96),(96,144),(146,150),(150,162),(168,216),(216,264),(264,312),(312,360),(360,456),(456,480)); rms=lambda z,a,b:20*np.log10(np.sqrt((z[:,q(a):q(b)]**2).mean())+1e-9)
print('trechos',[f'{a}-{b}' for a,b in TR_])
for k,v in EST.items(): print(k.ljust(7),' '.join(f'{rms(v*g0,a,b):6.1f}' for a,b in TR_))
print('total  ',' '.join(f'{rms(o,a,b):6.1f}' for a,b in TR_)); fa=((40,120),(120,400),(400,1500),(1500,4000),(4000,12000))
for a,b,nm in((12,144,'crescimento'),(168,312,'batida'),(360,456,'final')): print(nm); [print('  ',k.ljust(7),' '.join('%6.1f'%(20*np.log10(np.sqrt((filt(v[:,q(a):q(b)]*g0,lo,hi)**2).mean())+1e-9)) for lo,hi in fa)) for k,v in EST.items()]
