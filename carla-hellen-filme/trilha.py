"""Trilha da Carla Hellen Studio. 100 BPM, la maior, 18 quadros por tempo. O despertador das 06:00 (la, dois toques curtos) vira o motivo da harpa; a tonica so chega na logo.
0 mar | 18 despertador | 90 olho abre | 126 e 234 camera | 180 pinca | 184-216 harpa acompanha a onda dos cilios | 306, 342, 378 aros | 414 logo"""
from som import *; import subprocess,re
from scipy.signal import resample_poly
from scipy.ndimage import minimum_filter1d
Q=lambda f:f/FPS
AC=dict(D=[5,12,16,19,21],E=[7,14,19,21,23],Fm=[9,12,16,19,23],Cm=[4,11,14,19,23],Es=[7,12,14,19,21],A=[0,7,12,14,16,19])
def dedilha(ks,f,v=.8,passo=1.1,g=-7.,abre=.55,br=.5):
    for i,k in enumerate(ks): poe('harpa',harpa(k,v*(1-.03*i),3.2,br),f+i*passo,g,-abre+2*abre*i/max(len(ks)-1,1),sala=-17,placa=-11)
def nota_h(k,f,v=.8,g=-6.5,p=0.,br=.6): poe('harpa',harpa(k,v,2.6,br),f,g,p,sala=-16,placa=-9)
def motivo(f,a,b,c,v=.75,g=-7.): nota_h(a,f,v,g,-.25); nota_h(a,f+4.5,v*.8,g,-.10); nota_h(b,f+9,v,g,.20); c is not None and nota_h(c,f+18,v*.9,g,.05)
def aceno(nome,f,d,v=.7,g=-9.,arp=.012): poe('mus',rhodes(AC[nome],Q(d),v,arp),f,g,sala=-18,placa=-14)
# ---------------- 0-90: mar, despertador, sol
for f0,d,pk,g,p in((0,66,.55,-10.,-.45),(40,70,.60,-9.,.40),(476,46,.80,-17.,-.2)):
    n=q(d); x=forma(rosa(n)*5,lambda f,u:faixa(f,420+900*np.clip(np.sin(pi*u/Q(d)),0,1),1.25),2048); u=np.arange(n)/n; e=np.where(u<pk,(u/pk)**1.8,((1-u)/(1-pk))**1.3); poe('fx',x*e,f0,g,p*np.cos(pi*u),placa=-14)
poe('fx',filt(rosa(q(150)),None,170)*np.interp(np.arange(q(150))/SR*FPS,[0,30,90,150],[.6,1,.8,0]),0,-11)
for f,v in((18,1.),(22.5,1.),(36,.75),(40.5,.75)): poe('foley',filt(bipe(48,.082,v),500,9000),f,-8.5,.12,sala=-13,placa=-15)
poe('foley',cilios(Q(8),.8,24.),13.5,-17,.1,sala=-14)
pd=pad([5,12,16,21],Q(60),1.5,1100); poe('mus',pd,0,-7.,placa=-10); pd=pad(AC['Es'],Q(40),.8,1700); poe('mus',pd*np.linspace(.6,1.35,pd.shape[1]),52,-6.5,placa=-10)
nota_h(31,54,.55,-9,-.3); nota_h(31,58.5,.45,-9,-.2); nota_h(36,72,.65,-8,.3); nota_h(36,76.5,.55,-8,.2); nota_h(38,81,.7,-8,.35)
for f,g in((54,-13.),(72,-10.5)): poe('bat',bumbo(.8,.12),f,g,placa=-22)
poe('fx',sopro(Q(34),.97,350,5200,.85,2.8),57,-8.5,np.linspace(-.6,.2,q(34)),placa=-13)
# ---------------- bateria e baixo
def bateria(f0,bum=(0,27,36),est=(18,54),gan=True,fim_=72,v=1.):
    for s in bum:
        if s<fim_: poe('bat',bumbo(1. if s in(0,36) else .8,.15),f0+s,-4.5+20*np.log10(v),placa=-30)
    for s in est:
        if s<fim_: poe('bat',estalo(1.),f0+s,-2.5+20*np.log10(v),.10,sala=-11,placa=-13); poe('bat',estalo(.7),f0+s+.35,-9+20*np.log10(v),-.45,sala=-13)
    if gan:
        for j in range(int(fim_/4.5)): poe('bat',ganza((.95 if j%4==2 else .62 if j%2 else .42)*G.uniform(.9,1.05),.055 if j%4==2 else .040),f0+j*4.5-(.7),-15.5+20*np.log10(v),.35 if j%2 else -.30,sala=-20)
def grave(k,f,d,v=.9,k2=None): poe('baixo',sub808(k,Q(d),v,0.,k2),f)
# ---------------- 90: o olho abre (D | E)
poe('bat',baque(62,1.,.22),90,-6,placa=-16); poe('foley',cilios(Q(9),1.,22.),88.5,-13,0.,sala=-13); poe('foley',sino(33,.7,2.6),90,-17,-.2,placa=-8)
bateria(90); aceno('D',90,34,.85); aceno('E',126,32,.85); dedilha([5,12,16,19,21,28,33],90,.95); dedilha([7,14,19,23,26,31],126,.85); motivo(108,36,33,None); motivo(144,35,31,None)
grave(-7,90,24); grave(-7,117,7,.8); grave(-5,126,24); grave(-5,153,7,.8,-3)
# ---------------- 126 e 234: clique de camera, foto real
for f,g in((126,-3.5),(234,-3.)): poe('foley',obturador(1.),f-.9,g,.0,sala=-14,placa=-19); poe('fx',filt(ruido(q(8)),2500,14000)*np.exp(-np.arange(q(8))/SR/.045)*.5,f,-17,placa=-15)
# ---------------- 162: pinca e onda dos cilios (F#m | C#m)
poe('foley',cilios(Q(9),.9,24.),157,-14,0.,sala=-13); poe('fx',sopro(Q(10),.6,900,2600,.8,2.),156,-17,np.linspace(.5,-.4,q(10)))
aceno('Fm',162,34,.6,-10.5); aceno('Cm',198,34,.7,-9.5); grave(-3,162,26,.8); grave(-8,198,22,.9); grave(-8,225,7,.8); dedilha([9,16,21,28],162,.6,1.6,-9)
poe('fx',sopro(Q(17),.93,1500,5200,.7,2.4),163.5,-17,np.linspace(.8,.35,q(17)),sala=-12)
poe('foley',pousa(1.),180,-4.5,.35,sala=-9,placa=-10); nota_h(40,180,.9,-7,.35); poe('foley',sino(52,.5,1.6),180,-19,.35,placa=-7)
for j in range(16): u=j/15; f=184.5+31*(u**.92); poe('harpa',harpa([12,14,16,19,21,24,26,28,31,33,36,38,40,43,45,48][j],.62+.30*u,2.8,.55),f,-8.2,.65-1.3*u,sala=-15,placa=-8.5)
poe('fx',sopro(Q(36),.72,900,4200,1.,1.6),183,-15.5,np.linspace(.6,-.6,q(36)),placa=-14); bateria(198,(0,27),(18,),True,36,.9); bateria(162,(),(),True,36,.62)
motivo(216,40,36,None,.75,-7.5)
# ---------------- 234: foto real, so a mao dela (respiro) | 270: abre e mergulha
aceno('D',234,38,.55,-10.,.03); grave(-7,234,30,.75); nota_h(12,234,.7,-9,-.3); nota_h(28,243,.6,-8.5,-.2); nota_h(26,252,.55,-8.5,.1); nota_h(24,261,.6,-8.5,.25); poe('bat',estalo(.8),252,-9,.1,sala=-9,placa=-9)
for f,g,p in((243,-15.5,-.3),(249,-17,.25),(256.5,-16,-.1)): poe('foley',cilios(Q(5),.8,30.),f,g,p,sala=-14)
poe('foley',cilios(Q(9),1.,22.),269,-14,0.,sala=-13); aceno('Es',270,32,.7,-10.); p2=pad(AC['Es']+[31],Q(35),1.0,2600); poe('mus',p2*np.linspace(.25,1.3,p2.shape[1])**1.5,270,-6,placa=-12); grave(-5,270,15,.8); grave(-5,288,15,.9)
for j,(k,f) in enumerate(((31,270),(31,274.5),(33,279),(33,283.5),(35,288),(35,292.5),(38,297),(38,301.5))): nota_h(k,f,.55+.05*j,-8.5+.3*j,(-.4 if j%2 else .4))
poe('bat',bumbo(.8,.13),270,-7); poe('bat',bumbo(.9,.13),288,-6)
for j,f in enumerate((288,292.5,297,299.25,301.5,303.75)): poe('bat',estalo(.45+.09*j),f,-7.5,-.35+.14*j,sala=-11)
poe('fx',sopro(Q(37),.965,300,6800,.9,2.6),269.5,-6.5,np.linspace(-.5,.0,q(37)),placa=-14); r=sino(45,.8,1.2)[::-1]; poe('fx',r,306-len(r)/SR*FPS,-15,.2,placa=-14)
# ---------------- 306: aros de ouro com as fotos dela (D | E | F#m E)
def tinido(f,ks,g=-9.):
    for i,k in enumerate(ks): poe('foley',sino(k,1.-.25*i,2.6,1.2),f+i*.25,g,(-.25,.25,0)[i],sala=-16,placa=-8)
bateria(306); bateria(378,(0,),(18,),True,36)
for f,nm,ks,st,kb in((306,'D',[45,33],[5,12,16,19,21,28,33],-7),(342,'E',[47,35],[7,14,19,23,26,31,35],-5),(378,'Fm',[48,40],[9,16,19,21,28,33,36],-3)): tinido(f,ks); aceno(nm,f,34 if f<378 else 17,.9,-8.5); dedilha(st,f,.95); grave(kb,f,24 if f<378 else 14)
aceno('E',396,16,.9,-8.5); grave(-7,333,7,.8); grave(-5,369,7,.8,-3); grave(-1,396,14,.9); motivo(324,36,33,None,.8); motivo(360,35,38,None,.8)
for f in(324,360): poe('fx',sopro(Q(26),.52,700,3600,.8,2.),f-13.5,-13,np.linspace(-.6,.6,q(26)) if f==324 else np.linspace(.6,-.6,q(26)),placa=-17)
poe('fx',sopro(Q(30),.93,400,6200,.9,2.4),385,-8.5,np.linspace(-.4,.1,q(30)),placa=-14)
for j,k in enumerate((31,33,35,38,40,43)): nota_h(k,396+3*j,.6+.06*j,-7.5,-.5+.2*j)
for j,f in enumerate((405,407.25,409.5,411.75)): poe('bat',estalo(.55+.12*j),f,-7,-.3+.2*j,sala=-11)
# ---------------- 414: logo (A, a tonica)
poe('bat',bumbo(1.,.26),414,-2.5,placa=-17); poe('bat',baque(55,1.,.34),414,-4.5,placa=-14); poe('bat',estalo(1.),414,-5,0.,sala=-9,placa=-8); grave(-12,414,40,1.); tinido(414,[52,40,48],-7.5); dedilha([0,7,12,16,19,24,28,31,36,40],414,1.,.8,-5.5,.7); aceno('A',414,56,.95,-7.); p3=pad([0,12,16,19,26],Q(70),.05,1900); poe('mus',p3*np.linspace(1,.25,p3.shape[1]),414,-9,placa=-11)
g_=np.random.default_rng(5); PT=[48,50,52,55,57,60,62,64]
for i in range(150): f=411+g_.gamma(1.5,9.); poe('foley',sino(PT[g_.integers(8)],g_.uniform(.25,1.),.35,.35),f,-27-.12*(f-411),g_.uniform(-.9,.9),placa=-10)
n=q(44); poe('fx',filt(ruido(n),5000,15000)*np.exp(-np.arange(n)/SR/.40)*np.minimum(np.arange(n)/SR/.05,1)*.4,410,-19,np.sin(np.arange(n)/SR*5)*.5,placa=-15)
for f,k,p in((421,36,-.3),(428,31,.25),(438,33,-.15),(443,40,.2)): nota_h(k,f,.6,-8.5,p)
bateria(414,(),(18,54),True,72,.62); poe('bat',bumbo(.8,.15),441,-8); poe('bat',bumbo(.9,.18),450,-7.5); grave(-12,450,30,.8); dedilha([12,16,19,26,28],450,.6,1.4,-9); motivo(468,36,40,None,.6,-8.5); poe('bat',bumbo(.8,.2),486,-9); grave(-12,486,26,.65); dedilha([0,12,19,28,36],486,.55,2.2,-9.5); aceno('A',486,30,.5,-11.)
# ================= espaco, compressao lateral, master
IS,IP=ir(.45,.007,9500,1),ir(2.1,.020,8200,2); KS=[90,117,126,153,198,225,270,288,306,333,342,369,378,414]; sc=np.ones(N)
for f in KS: i=q(f); n=min(q(10),N-i); sc[i:i+n]=np.minimum(sc[i:i+n],1-.50*np.exp(-np.arange(n)/SR/.085))
k=int(.002*SR); sc=np.convolve(np.pad(sc,k,mode='edge'),np.ones(2*k+1)/(2*k+1),'valid'); BUS['mus']*=1-(1-sc)*.75; BUS['baixo']*=1-(1-sc)*.70; BUS['harpa']*=1-(1-sc)*.25; BUS['fx']*=1-(1-sc)*.4
sala=rever(BUS['sala'],IS); placa=rever(BUS['placa'],IP)*dB(1.); placa=np.stack([filt(x,220) for x in placa])*(1-(1-sc)*.35)
FAD=dict(bat=0.,baixo=-6.5,mus=4.3,harpa=7.8,foley=2.5,fx=-2.); EST={k:BUS[k]*dB(FAD[k]) for k in FAD}; EST['espaco']=sala+placa; s=sum(EST.values()); i=q(FIM); cau=np.ones(N); cau[q(500):i]=np.linspace(1,0,i-q(500))**1.4; cau[i:]=0; cau[:240]*=np.linspace(0,1,240)
mole=lambda x,a=.72:np.where(np.abs(x)<a,x,np.sign(x)*(a+(1-a)*np.tanh((np.abs(x)-a)/(1-a))))
m=pb.Pedalboard([pb.HighpassFilter(30),pb.LowShelfFilter(80,-1.,.7),pb.PeakFilter(320,-1.5,.8),pb.PeakFilter(3200,.5,.7),pb.HighShelfFilter(9500,1.5,.7),pb.Compressor(-14,1.7,25,160)]); g0=dB(-16.)/np.sqrt((s[:,q(306):q(414)]**2).mean()); s=mole(m((s*g0).astype(np.float32),SR))
def lufs(p): r=subprocess.run(['ffmpeg','-hide_banner','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; z=r[r.rindex('Summary'):]; return float(re.search(r'I:\s+(-?[\d.]+)',z)[1]),float(re.search(r'LRA:\s+(-?[\d.]+)',z)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',z)[1])
md=s.mean(0); la=(s[0]-s[1])/2; la=la+filt(la,220)*.25; s=np.stack([md+la,md-la])
def teto(x,db=-1.7):      # sobra 0,7 dB para a compressao AAC
    p=np.abs(resample_poly(x,4,1,axis=1)).max(0)[:x.shape[1]*4].reshape(-1,4).max(1); g=np.minimum(1,dB(db)/np.maximum(p,1e-9)); w=int(.003*SR); g=minimum_filter1d(g,2*w+1); r=np.exp(-1/(SR*.070)); o=np.empty(len(g)); a=1.
    for k,v in enumerate(g.tolist()): a=v if v<a else v+(a-v)*r; o[k]=a
    ke=np.hanning(w+2); return x*np.convolve(np.pad(o,w,mode='edge'),ke/ke.sum(),'same')[w:-w]
gan=0.
for _ in range(3): o=teto(s*dB(gan))*cau; sf.write('trilha.wav',o[:,:i].T,SR,'PCM_24'); L=lufs('trilha.wav'); gan+=-14.0-L[0]
print('LUFS %.1f LRA %.1f pico %.1f dBTP'%L,'ganho',round(gan,1)); TR_=((0,18),(18,54),(54,90),(90,126),(126,162),(162,184),(184,234),(234,270),(270,306),(306,342),(342,378),(378,414),(414,450),(450,486),(486,522)); rms=lambda z,a,b:20*np.log10(np.sqrt((z[:,q(a):q(b)]**2).mean())+1e-9)
print('trechos ',' '.join(f'{a:6d}' for a,b in TR_))
for k,v in EST.items(): print(k.ljust(8),' '.join(f'{rms(v*g0,a,b):6.1f}' for a,b in TR_))
print('total   ',' '.join(f'{rms(o,a,b):6.1f}' for a,b in TR_)); fa=((40,120),(120,400),(400,1500),(1500,4000),(4000,12000))
for a,b,nm in((0,90,'mar'),(90,162,'olho'),(306,414,'aros'),(414,486,'logo')): print(nm,' '.join('%6.1f'%(20*np.log10(np.sqrt((filt(o[:,q(a):q(b)],lo,hi)**2).mean())+1e-9)) for lo,hi in fa))
