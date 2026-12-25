"""Trilha do filme 2 da THRDXI. 120 BPM, re menor que abre em re maior so na marca. Quadros: 0 maquina | 199 mosaico | 304 celular | 499 marca. Tudo cai na grade que comeca no primeiro Enter (1,62 s)."""
from som import *; import subprocess,re
from scipy.signal import resample_poly
from scipy.ndimage import minimum_filter1d
import cena1,cena2,cena3
Q=lambda f:f/FPS
S2,S3=199,304; F=lambda t,s=0:s+t*FPS; B=lambda k:48.6+15*k                       # B(k): quadro do tempo k
ACO=dict(Dm=[5,8,12,15,19],Bb=[1,5,8,12,15],C=[3,7,10,15,17],D=[5,12,17,19,21,24])
def fala(txt,TK,s,g=-6.,larg=.5,grave_=None,tons=None,gs=-22.):   # uma tecla por letra, andando no som como andam na tela
    for i,tk in enumerate(TK):
        x=tecla(.72 if txt[i]==' ' else G.uniform(.88,1.05),.7 if txt[i]==' ' else 1.,(i*5)%7-3); x=filt(x,None,grave_) if grave_ else x; p=(-larg+2*larg*i/max(len(TK)-1,1)); poe('foley',x,F(tk,s),g,p,sala=-15,placa=-24)
        if tons and txt[i]!=' ': poe('sinos',sino(tons[i%len(tons)],.8,1.8,.7),F(tk,s),gs,p,placa=-9)
def batida(f,v=1.,g=-4.5): poe('bat',bumbo(v,.16),f,g,placa=-28)
def zumbe(d,f0,f1,v=1.): t=T(d); f=f0*(f1/f0)**np.clip(t/d,0,1); p=2*pi*np.cumsum(f)/SR; return (np.sin(p)+.4*np.sin(2*p)+.22*np.sin(3*p))*np.sin(pi*np.clip(t/d,0,1))**.7*v*.35
# ================= 1. a maquina (0-199)
poe('mus',pad([-7,0,5],Q(50),.05,420)*1.3,0,-8.,placa=-14); poe('fx',filt(rosa(q(56)),None,240)*np.linspace(.5,1,q(56)),0,-15)
z=T(1.5); poe('foley',filt(np.tanh(np.sin(2*pi*120*z)*3+.6*np.sin(2*pi*240*z)),300,4200)*np.minimum(z/.02,1)*np.minimum((1.5-z)/.1,1)*.25,0,-22,placa=-16)
fala(cena1.TXT,cena1.TK,0,-5.,.45,None,[17,20,24,0,17,20,22,24,27,29,32],-21.)
e=B(0); poe('fx',sopro(Q(7),.9,500,3800,.8,2.),e-7,-13,placa=-18); poe('bat',impacto(1.,42,.62),e,-1.,placa=-13); poe('baixo',sub808(-19,1.7,1.,0.),e); poe('foley',tecla(1.2,1.6,-4),e,-1.,0.,sala=-10,placa=-14)
poe('fx',sopro(Q(34),.10,5200,260,1.1,1.),e,-5.5,np.linspace(0,.0,q(34)),placa=-9); poe('foley',chuva_letras(1.0,lambda u:240*np.exp(-u*2.2)+30,.55,.15,1.,2),e+.5,-5.5,placa=-13)
r=B(4); poe('mus',pad(ACO['Dm']+[-7],Q(r-e),.10,900),e,-6.,placa=-11); poe('mus',coro([5,12,17,20,24],Q(r-e-14),1.5,1.),e+14,-7.5,placa=-8)
poe('foley',chuva_letras(1.45,lambda u:30+360*np.sin(pi*np.clip(u*1.02,0,1))**1.2,.10,1.,1.,3),F(2.10),-2.5,placa=-12)                             # as letras voando e pousando
vento=sopro(1.5,.80,260,1500,.9,1.6); poe('fx',vento,F(2.05),-7.,.8*np.sin(np.linspace(0,4*pi,len(vento))),placa=-12)                              # o redemoinho
for j in range(4): batida(e+15*j,.75 if j else 1.,-9 if j else -6)
for j,k in enumerate((-19,-19,-19)): poe('baixo',sub808(k,.30,.75),e+15*(j+1))
for j,k in enumerate((17,20,24,27,29,32,36,39)): poe('sinos',sino(k,.6+.05*j,2.2,.8),F(2.45)+j*3.75,-19,-.6+.17*j,placa=-7)
poe('fx',sopro(Q(26),.96,400,7200,.9,2.8),r-25,-8.5,placa=-13); w=sino(36,.9,1.0)[::-1]; poe('fx',w,r-len(w)/SR*FPS,-15,placa=-12)
# trava: tres estagios, um atras do outro
for j,(g,k,p) in enumerate(((-1.,1.,0.),(-6.,1.26,-.35),(-7.5,1.5,.35))): poe('bat',garra(1.,k,.9),r+1.5*j,g,p,placa=-12)
poe('mus',metais([-7,0,5,8,12,17],1.7,.035,600,3800),r,-1.5,placa=-11); poe('mus',coro([12,17,20,24,29],1.7,.08,1.),r,-5.5,placa=-8); poe('baixo',sub808(-19,.55,1.),r)
for j,k in enumerate((17,20,24,29,32,36,41,44)): poe('sinos',sino(k,.9,2.6),r+j*1.875,-14.5,-.6+.17*j,placa=-7)
# a maquina gira: dentes nas semicolcheias, baixo que anda, bumbo reto
for j in range(17):
    f=r+j*3.75; ac=1. if j%4==0 else .72 if j%2==0 else .5
    if j: poe('foley',dente((0,7,3,10)[j%4]+(0 if j<8 else 2),ac),f,4.+.18*j,(-.55,.4,-.2,.6)[j%4],sala=-16,placa=-15); poe('foley',dente(-12+(j%3)*2,ac*.8),f+1.875,-1.+.18*j,(.5,-.4)[j%2],sala=-18)
for j in range(5): batida(r+15*j,1. if j%2==0 else .88,-5.)
for j in (1,3): poe('bat',garra(.6,2.6,.22),r+15*j,-9.,.15,sala=-13,placa=-15)
for s,k,d in((15,-19,.20),(22.5,-7,.12),(26.25,-19,.14),(30,-23,.34),(41.25,-23,.12),(45,-21,.20),(52.5,-9,.12),(56.25,-21,.16)): poe('baixo',sub808(k,d,.95),r+s)
poe('mus',metais([-11,1,5,8,13],.95,.05,500,3000),r+30,-4.5,placa=-12); poe('mus',coro([13,17,20,25,29],.95,.10,1.),r+30,-7.5,placa=-8); poe('mus',metais([-9,3,7,10,15],.5,.05,500,3400),r+45,-4.5,placa=-12); poe('mus',coro([15,19,22,27,31],.5,.10,1.),r+45,-7.,placa=-8)
for j in range(4,34): poe('bat',ganza(.9 if j%4==2 else .5,.042),r+j*1.875,-17.5,.3 if j%2 else -.3,sala=-20)
poe('fx',sopro(Q(40),.94,300,3600,1.1,2.4),r+24,-6.5,np.sin(np.linspace(0,5,q(40)))*.3,placa=-15)
# dentro da maquina: o tempo quase para
c=r+61.5; poe('bat',filt(impacto(1.,36,.7,.2),None,260),c,-2.,placa=-10); n=T(.95); poe('fx',np.sin(2*pi*np.cumsum(70-34*np.clip(n/.5,0,1))/SR)*np.exp(-n/.6)*.8,c,-6.,placa=-14)
for p,pa,g in zip(cena1.PASSA,(-.5,.5,-.4),(-6.5,-6.,-5.)): x=passa(.62,.62,15,1.); poe('fx',x,F(p)-.62*.62*30,g,pa*np.linspace(-.2,1,len(x)),placa=-12)
f=c+3.; d=4.2
while f<F(6.42): poe('foley',filt(dente(-7,1.),None,3600),f,5.,.4*np.sin(f),sala=-11,placa=-9); f+=d; d*=.97 if f<F(6.2) else .72
for j in range(3): poe('bat',filt(bumbo(1.,.2),None,500),c+7.5*j+3,-6.5,placa=-14)
poe('mus',coro([5,12,17,24],.75,.35,1.),c+2,-13.,placa=-7)
poe('fx',filt(sopro(Q(17),.985,400,9000,1.,3.2),None,5500),B(10)-16.6,-1.,placa=-16); w=sino(41,1.,.7)[::-1]; poe('fx',w,B(10)-len(w)/SR*FPS,-11,placa=-14); x=metais([5,12,17,24],.5,.45,300,5200)[:,:q(15)]; poe('mus',x*np.linspace(0,1,x.shape[1])**2,B(10)-15,-2.)
# ================= 2. um filme (199-304)
z=T(1.1); poe('foley',filt(np.tanh(np.sin(2*pi*120*z)*3+.6*np.sin(2*pi*240*z)),300,4200)*np.minimum((1.1-z)/.1,1)*(.25+.5*np.exp(-z/.12)),S2,-17,placa=-16); poe('mus',pad([-7,0,5],Q(29),.10,420)*1.3,S2+1,-9.,placa=-14)
fala(cena2.TXT,cena2.TK,S2,-4.5,.40,None,[17,20,0,24,27,29,32,36],-20.)
e=B(12); poe('fx',sopro(Q(7),.9,500,4200,.8,2.),e-7,-12,placa=-18); poe('bat',impacto(1.,43,.50),e,-1.5,placa=-13); poe('baixo',sub808(-23,.9,1.),e); poe('foley',tecla(1.2,1.6,-4),e,-1.5,.3,sala=-10,placa=-14)
poe('foley',chuva_letras(.85,lambda u:420*np.exp(-u*2.6)+20,.75,.35,1.,5),e+.6,-3.5,placa=-14)                                                      # entram em formacao
n=q(29); u=np.linspace(0,1,n); fl=filt(ruido(n),900,7500)*(.35+.65*np.abs(np.sin(2*pi*np.cumsum(20+26*u)/SR)))*np.sin(pi*np.clip(u*1.02,0,1))**.8; poe('foley',fl,F(cena2.VEM,S2),-9.5,placa=-13); poe('foley',chuva_letras(1.0,lambda u:80+420*np.sin(pi*np.clip(u,0,1)),.35,1.,1.,7),F(cena2.VEM,S2),-5.,placa=-13)      # as letras viram, do horizonte ate aqui
poe('mus',pad([1,8,12,15,17],Q(30),.25,1500),e,-5.,placa=-10); poe('mus',coro([13,20,24,27],1.0,.6,1.),e+2,-7.5,placa=-7); poe('fx',sopro(Q(34),.93,350,5200,1.,2.4),e+1,-8.,placa=-13)
g=B(14); poe('bat',impacto(.9,46,.40,1.1),g,-3.5,placa=-12); poe('baixo',sub808(-21,1.4,.95),g); poe('mus',metais([-9,3,7,10,15],1.5,.05,600,3600),g,-3.,placa=-11); poe('mus',coro([15,19,22,27,31],1.5,.10,1.),g,-6.,placa=-8)
for j,k in enumerate((15,19,22,27,31,34,39,43)): poe('sinos',sino(k,.9,2.4),g+j*1.875,-14.5,-.6+.17*j,placa=-7)
for j in range(3): batida(g+15*j,1. if j==0 else .85,-6.)
for j in range(1,24): poe('bat',ganza(.9 if j%4==2 else .5,.042),g+j*1.875,-18.,.3 if j%2 else -.3,sala=-20)
for j in range(6): poe('foley',chuva_letras(.18,lambda u:260*np.sin(pi*u),.6,.8,1.,20+j),g+7.5*j+7.5,-13.,placa=-14)                                 # a onda que corre na tela
for s in(15,): poe('bat',estalo(1.),g+s,-3.,.10,sala=-11,placa=-14)
# ================= 3. o celular e um site (304-424)
poe('foley',chuva_letras(.5,lambda u:520*np.sin(pi*np.clip(u,0,1)),.9,1.,1.,9),F(cena3.E1*0+.18,S3),-9.,placa=-11); poe('fx',zumbe(.42,420,1500),F(.18,S3),-14,placa=-10); poe('fx',sopro(Q(30),.40,900,3400,.9,1.6),F(.15,S3),-11.,placa=-12)
poe('mus',pad([1,8,12,15,17,20],Q(43),.20,1500),S3+1,-6.5,placa=-10); poe('baixo',sub808(-23,1.2,.55),S3)
fala(cena3.T1,cena3.K1,S3,-4.5,.35,None,[17,20,0,24,27,29,32],-20.)
e=F(cena3.E1,S3); poe('fx',sopro(Q(16),.94,500,5200,.8,2.4),e-15.5,-11,placa=-16); poe('bat',impacto(.75,50,.30),e,-5.,placa=-15); poe('foley',tecla(1.1,1.4,2),e,-2.5,.2,sala=-12); poe('fx',sopro(Q(10),.25,1200,6500,.7,1.4),e,-10,placa=-14); poe('sinos',sino(41,.9,1.4,.8),e+4,-15,.1,placa=-9); poe('sinos',sino(36,.9,1.4,.8),e+1,-15,-.1,placa=-9)
for s in(0,11.25,22.5,30,37.5,52.5,60): batida(e+s,1. if s in(0,30,60) else .85,-4.)
for s in(15,45): poe('bat',estalo(1.),e+s,-2.,.10,sala=-11,placa=-14); poe('bat',estalo(.7),e+s+.35,-9,-.4,sala=-13)
for j in range(33): poe('bat',ganza((1. if j%4==2 else .7 if j%2 else .45),.05 if j%4==2 else .036),e+j*1.875,-14.5,.35 if j%2 else -.30,sala=-20)
for j in range(16): poe('foley',dente((0,7,3,10)[j%4],.7 if j%4 else 1.),e+j*3.75,-6.,(-.5,.4)[j%2],sala=-18)                                       # a mesma engrenagem, agora no site
for k,s,d in((-19,0,.34),(-19,11.25,.16),(-19,22.5,.2),(-23,30,.34),(-23,41.25,.14),(-21,52.5,.16),(-21,60,.10)): poe('baixo',sub808(k,d,.95),e+s)
poe('mus',rhodes(ACO['Dm'],.62,.95,.008),e,-5.,sala=-18,placa=-14); poe('mus',rhodes(ACO['Dm'],.16,.8),e+22.5,-7.,sala=-18); poe('mus',rhodes(ACO['Bb'],.55,.95,.008),e+30,-5.,sala=-18,placa=-14); poe('mus',rhodes(ACO['C'],.45,.95,.008),e+52.5,-5.,sala=-18,placa=-14)
for j,(k,s) in enumerate(((29,3.75),(27,7.5),(24,11.25),(27,18.75),(29,22.5),(32,26.25),(36,30),(34,33.75),(32,37.5),(29,41.25),(31,48.75),(34,52.5),(39,56.25))): poe('sinos',sino(k,.8,.9,.5),e+s,-15.5,(-.4,.4)[j%2],placa=-11)
i0=e+25.8
for j in range(16): u=(j+.5)/16; f=i0+31*(.5+.5*np.sign(u-.5)*abs(2*u-1)**.42); poe('foley',filt(ruido(q(.6)),2500,11000)*np.exp(-np.arange(q(.6))/SR/.0022),f,-15.5,.15,sala=-18)
v=F(cena3.GIRO,S3); poe('fx',sopro(Q(14),.86,400,4800,.9,2.2),v,-3.5,np.linspace(.4,-.5,q(14)),placa=-14); poe('fx',zumbe(.42,900,210),v,-13,np.linspace(.2,-.4,q(12.6)),placa=-14)
l=v+12.6; poe('bat',baque(74,1.,.20),l,-3.,placa=-13); poe('foley',tecla(1.1,1.5,-3),l,-2.,-.35,sala=-11); poe('sinos',sino(36,.8,1.6),l,-14,-.35,placa=-7)
# ================= 4. a sua ideia (424-469) e a marca (469-589)
poe('mus',pad([-7,0,5,8],Q(40),.3,520)*1.2,l,-8.5,placa=-13); poe('foley',filt(np.tanh(np.sin(2*pi*120*T(1.4))*3),300,4200)*.25*np.minimum((1.4-T(1.4))/.1,1),l,-23,.2,placa=-16); fala(cena3.T2,cena3.K2,S3,-4.5,.45,None,[17,0,20,24,27,0,29,32,36,39,41],-19.5)
b0=cena3.K2[-1]+.12
for t_ in (b0+.17,b0+.42): poe('foley',filt(ruido(q(.4)),2000,9000)*np.exp(-np.arange(q(.4))/SR/.0016),F(t_,S3),-13,.35,sala=-12,placa=-14)
e=F(cena3.E2,S3); f=F(cena3.EI,S3); poe('fx',sopro(Q(9),.9,500,4200,.8,2.),e-9,-11,placa=-16); poe('bat',impacto(.95,44,.42),e,-2.5,placa=-13); poe('foley',tecla(1.2,1.6,-4),e,-1.5,.3,sala=-10); poe('baixo',sub808(-19,.24,1.),e); poe('foley',chuva_letras(1.0,lambda u:260*np.exp(-u*1.4)+40,.3,.8,1.,9),e,-4.,placa=-12)
for j,(tk,k) in enumerate(zip(cena3.K3,(-7,-4,0,3,7))): g=F(tk,S3); poe('bat',impacto(.8+.05*j,52+5*j,.20,1.),g,-5.+.5*j,-.5+.22*j,placa=-13); poe('baixo',sub808(k-12,.11,.9),g); poe('mus',metais([k,k+12,k+19],.10,.012,900,3200),g,-3.5+.5*j,placa=-12); poe('sinos',sino(k+24,.9,1.6),g,-13.5,-.5+.22*j,placa=-8)
poe('fx',sopro(Q(30),.965,300,7600,.95,2.6),f-29,-5.,placa=-13); w=sino(29,1.,1.1)[::-1]; poe('fx',w,f-len(w)/SR*FPS,-13,placa=-11)
poe('bat',impacto(1.05,37,.95,1.2),f,0.,placa=-10); poe('bat',garra(.8,1.,1.1),f,-5.,placa=-10); poe('bat',bumbo(1.,.3),f,-3.); poe('foley',tecla(1.3,1.8,-6),f,-.5,.35,sala=-9,placa=-12); poe('baixo',sub808(-19,2.4,1.),f); poe('mus',metais([-7,0,5,9,12,17],1.8,.030,700,4200),f,0.,placa=-10); poe('mus',coro([17,21,24,28,33],2.1,.06,1.),f,-3.5,placa=-7); poe('mus',pad([5,12,17,19,21,24],Q(76),.05,2300),f,-5.,placa=-8)
poe('foley',chuva_letras(1.3,lambda u:380*np.exp(-u*4)+6,.75,.35,1.,12),f,-5.,placa=-11)
x=passa(1.25,.42,11,1.); poe('fx',filt(x,None,1800),f+1,-7.,placa=-10)                                                                               # a engrenagem nasce no horizonte
for j in range(11): poe('foley',filt(dente((-5,2)[j%2],1.),None,5200),f+7.5+7.5*j,-1.-.55*j,(-.4,.4)[j%2],sala=-14,placa=-9)
for j,k in enumerate((17,21,24,28,29,33,36,40,41,45)): poe('sinos',sino(k,1.,3.),f+j*1.875,-11.5,-.6+.13*j,placa=-6)
for s,k,g in((11.4,36,-14.),(13.2,41,-14.),(18.6,45,-14.),(20.4,48,-15.),(45,29,-17.),(48.75,33,-17.),(52.5,36,-17.)): poe('sinos',sino(k,.8,2.4),f+s,g,.2,placa=-7)
# ================= espaco, compressao lateral, master
IS,IP=ir(.45,.007,9500,1),ir(2.4,.022,8000,2); KS=[B(0),B(4),B(6),B(12),B(14),B(20),B(22),e,f]; sc=np.ones(N)
for k in KS: i=q(k); n=min(q(11),N-i); sc[i:i+n]=np.minimum(sc[i:i+n],1-.55*np.exp(-np.arange(n)/SR/.10))
k=int(.002*SR); sc=np.convolve(np.pad(sc,k,mode='edge'),np.ones(2*k+1)/(2*k+1),'valid'); BUS['mus']*=1-(1-sc)*.7; BUS['baixo']*=1-(1-sc)*.55; BUS['fx']*=1-(1-sc)*.4
sala=rever(BUS['sala'],IS); placa=rever(BUS['placa'],IP)*dB(1.); placa=np.stack([filt(x,200) for x in placa])*(1-(1-sc)*.35)
def corta(x,f0,f1,piso=.06):          # silencio de verdade na luz branca: a cauda tambem para
    g=np.ones(N); a,b=q(f0),q(f1); g[a:b]=piso; m_=np.hanning(int(.012*SR)); g=np.convolve(np.pad(g,len(m_),mode='edge'),m_/m_.sum(),'same')[len(m_):-len(m_)]; return x*g
placa=corta(placa,199.2,203.5,.10); sala=corta(sala,199.2,203.5,.10)
FAD=dict(bat=0.,baixo=-5.5,mus=1.,sinos=3.5,foley=1.5,fx=-1.); EST={k:BUS[k]*dB(FAD[k]) for k in FAD}; EST['espaco']=sala+placa; s=sum(EST.values()); i=q(FIM); cau=np.ones(N); cau[q(558):i]=np.linspace(1,0,i-q(558))**1.5; cau[i:]=0; cau[:240]*=np.linspace(0,1,240)
mole=lambda x,a=.72:np.where(np.abs(x)<a,x,np.sign(x)*(a+(1-a)*np.tanh((np.abs(x)-a)/(1-a))))
m=pb.Pedalboard([pb.HighpassFilter(28),pb.LowShelfFilter(75,-.8,.7),pb.PeakFilter(300,-1.5,.8),pb.PeakFilter(3400,.8,.7),pb.HighShelfFilter(9500,1.5,.7),pb.Compressor(-15,1.8,20,160)]); g0=dB(-16.)/np.sqrt((s[:,q(109):q(168)]**2).mean()); s=mole(m((s*g0).astype(np.float32),SR))
def lufs(p): r=subprocess.run(['ffmpeg','-hide_banner','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; z=r[r.rindex('Summary'):]; return float(re.search(r'I:\s+(-?[\d.]+)',z)[1]),float(re.search(r'LRA:\s+(-?[\d.]+)',z)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',z)[1])
md=s.mean(0); la=(s[0]-s[1])/2; la=la+filt(la,220)*.25; s=np.stack([md+la,md-la])
def teto(x,db=-1.7):
    p=np.abs(resample_poly(x,4,1,axis=1)).max(0)[:x.shape[1]*4].reshape(-1,4).max(1); g=np.minimum(1,dB(db)/np.maximum(p,1e-9)); w=int(.003*SR); g=minimum_filter1d(g,2*w+1); r=np.exp(-1/(SR*.070)); o=np.empty(len(g)); a=1.
    for k,v in enumerate(g.tolist()): a=v if v<a else v+(a-v)*r; o[k]=a
    ke=np.hanning(w+2); return x*np.convolve(np.pad(o,w,mode='edge'),ke/ke.sum(),'same')[w:-w]
gan=0.
for _ in range(3): o=teto(s*dB(gan))*cau; sf.write('trilha.wav',o[:,:i].T,SR,'PCM_24'); L=lufs('trilha.wav'); gan+=-14.0-L[0]
print('LUFS %.1f LRA %.1f pico %.1f dBTP'%L,'ganho',round(gan,1)); TR_=((0,42),(42,64),(64,95),(95,108),(108,139),(139,169),(169,190),(190,199),(199,204),(204,228),(228,258),(258,304),(304,348),(348,411),(411,424),(424,468),(468,498),(498,540),(540,589)); rms=lambda z,a,b:20*np.log10(np.sqrt((z[:,q(a):q(b)]**2).mean())+1e-9)
print('trechos ',' '.join(f'{a:6d}' for a,b in TR_))
for k,v in EST.items(): print(k.ljust(8),' '.join(f'{rms(v*g0,a,b):6.1f}' for a,b in TR_))
print('total   ',' '.join(f'{rms(o,a,b):6.1f}' for a,b in TR_)); fa=((40,120),(120,400),(400,1500),(1500,4000),(4000,12000))
for a,b,nm in((0,48,'digita'),(48,108,'voa'),(108,169,'maquina'),(169,190,'dentro'),(228,304,'filme'),(348,411,'site'),(498,570,'marca')): print(nm.ljust(8),' '.join('%6.1f'%(20*np.log10(np.sqrt((filt(o[:,q(a):q(b)],lo,hi)**2).mean())+1e-9)) for lo,hi in fa))
