"Trilha do filme THRDXI: a melodia e tocada pelas pecas. Re maior, 112.5 BPM, 16 quadros por tempo. Cada estalo cai no contato calculado em onda.py."
from som import *; import subprocess,re,os,onda as O
from scipy.signal import resample_poly
from scipy.ndimage import minimum_filter1d
Q=lambda f:f/FPS
def marimba(k,v=1.,d=1.3,bar=1.):
    "barra de madeira: fundamental, 4a e 10a parciais; baqueta mais dura com mais forca"
    f=nota(k); t=T(d); a=(330/max(f,60))**.55; x=np.sin(2*pi*f*t)*np.exp(-t/(.42*a))+.34*v*np.sin(2*pi*f*3.94*t+.3)*np.exp(-t/(.085*a))+.13*v*np.sin(2*pi*f*9.6*t+1.)*np.exp(-t/.022); n=filt(ruido(len(t)),500,4200)*np.exp(-t/.0035)*.30*v*bar
    r=.16*np.sin(2*pi*f*.5*t)*np.exp(-t/.10); return fim((x+n+r)*np.minimum(t/.0012,1)*v,40)
def laje(v=1.,tom_=1.):
    "placa grande de resina batendo em outra: corpo grave, estalo seco"
    t=T(.42); x=anel(t,np.array([233,418,968,1710,2630,4020])*tom_,np.array([.070,.048,.030,.019,.012,.007]),[.9,1.,.75,.55,.4,.28])*.42; b=np.sin(2*pi*np.cumsum(92*tom_*(1+.8*np.exp(-t/.012)))/SR)*np.exp(-t/.075)*.75; n=filt(ruido(len(t)),900,12000)*(np.exp(-t/.0016)+.55*np.where(t>.0042,np.exp(-(t-.0042)/.0014),0))*.62; return fim((x+b+n)*np.minimum(t/.0004,1)*v,20)
def pecinha(tom_): t=T(.05); return anel(t,np.array([1080,2290,3870,5630])*tom_,np.array([.011,.008,.005,.0035]),[1.,.9,.6,.4])*.4+filt(ruido(len(t)),1500,12000)*np.exp(-t/.0010)*.5
def tecla(v=1.): t=T(.10); return (filt(ruido(len(t)),1200,8000)*(np.exp(-t/.0022)+.35*np.where(t>.018,np.exp(-(t-.018)/.003),0))*.5+np.sin(2*pi*265*t)*np.exp(-t/.011)*.6)*v
def palma(v=1.): t=T(.32); p=sum(np.where(t>=d,np.exp(-np.maximum(t-d,0)/s),0)*a for d,s,a in((0,.004,.8),(.011,.004,.7),(.022,.075,1.))); return fim(filt(ruido(len(t)),950,7500)*p*.6*v)
def pluma(k,v=1.,d=.5):
    "corda de sintetizador curta: serra com filtro que fecha"
    t=T(d); f=nota(k); x=sum(np.sin(2*pi*f*n*t+n)*(1/n)*np.exp(-t*(3+n*1.6)) for n in range(1,14)); return fim(x*np.minimum(t/.002,1)*.5*v,30)
# ================= abertura: teclado e silencio
for i,f in enumerate(O.TL):
    if f>=0: poe('foley',tecla(.75+.25*(i%3==0)),f,2.0,.25+.02*i,sala=-17)
poe('foley',tecla(.6),0,-1,.2,sala=-17); poe('foley',dente(1500,.35,.5),30,-9,.35,sala=-14); poe('foley',dente(1900,.45,.5),33,-7,.35,sala=-14)
poe('fx',sopro(Q(13),.95,190,760,.8,2.8),35,-5,np.linspace(.35,.1,q(13)),sala=-14); poe('fx',filt(ruido(q(12)),300,1400)*np.linspace(0,1,q(12))**3*(.5+.5*np.sin(2*pi*31*T(Q(12))[:q(12)])),36,-24,.3)
poe('mus',pad([-12,0],Q(46),1.1,520),2,-12,placa=-14)
# ================= tarefas: cada queda e uma nota
MEL=[0,4,7,9,12,14,16,19,21]; TT=O.T
for i in range(9):
    f=TT[i]; v=[1.,.86,.9,.95,.8,.84,.88,.92,1.][i]; pan=-.15+.05*(i%4); poe('foley',laje(v,[.86,.93,.95,.98,1.02,1.05,1.08,1.12,1.18][i]),f,-1.5,pan,sala=-13,placa=-22); poe('mus',marimba(MEL[i],v),f,-6.5,-.1+.05*i,sala=-15,placa=-14)
    if i<4: poe('mus',marimba(MEL[i]-12,.6),f,-11,-.1,placa=-17); poe('bat',bumbo(.95 if i==0 else .8),f,-6.5,sala=-30)
    elif i%2==0: poe('bat',bumbo(.8),f,-6.5,sala=-30)
for f,k,d,v in((48,-24,1.5,.95),(80,-24,.8,.6),(112,-17,.9,.9),(144,-15,.55,.9),(160,-13,.42,.8)): poe('baixo',sub808(k,d,v),f)
for f,v in((56,.3),(72,.35),(88,.4),(104,.5)): poe('bat',dente(3100,v,.25),f,-18,.3,sala=-18)
# ================= a onda: um clique por peca, no instante do contato
r,m=O.PE[:,0],O.PE[:,1]; te=O.T[r]+(O.LAG[r,m])*O.DT; te=np.where(r<O.NC+O.FAN,O.T[r],te); y=O.YM[m]/58; vs=[pecinha(z) for z in np.linspace(.72,1.42,20)]; ond=np.zeros((2,N)); g=np.random.default_rng(3)
for f,yy,rr in zip(te,y,r):
    i=q(f+g.uniform(-.25,.25)); z=vs[int(np.clip(g.normal(6+8*np.clip((f-150)/150,0,1),4),0,19))]; a=g.uniform(.4,1.)*(1. if rr>O.NC+6 else 1.5); p=(np.clip(yy*.9,-1,1)+1)*pi/4; n=min(len(z),N-i); ond[0,i:i+n]+=z[:n]*a*np.cos(p); ond[1,i:i+n]+=z[:n]*a*np.sin(p)
f=np.arange(N)/SR*FPS; dens=np.interp(f,[140,160,176,200,290,304,330],[1.4,1.0,.55,.30,.40,.50,.5]); pu=1-.34*(np.clip(1-((f-176)%16)/9,0,1)**1.5)*((f>=176)&(f<304)); se=1+.30*np.cos(2*pi*(f-176)/4)*((f>=176)&(f<304))
poe('onda' if 'onda' in BUS else 'foley',ond*dens*pu*se,0,-2.0,sala=-16)
x=forma(rosa(q(170)),lambda fr,t:faixa(fr,np.interp(t*FPS,[0,30,60,150,165],[500,900,1300,3400,4200]),.9),1024)*np.interp(np.arange(q(170))/SR*FPS,[0,25,60,140,157,160,170],[0,.25,.55,.75,1.,.10,0]); poe('fx',x,146,-15,placa=-18)
# subida antes da batida cheia
poe('fx',sopro(Q(34),.95,260,3600,.9,2.4),143,-11,np.linspace(-.3,.2,q(34)),placa=-15)
for i,fq in enumerate(np.linspace(152,175,13)): poe('mus',marimba([21,24,26,28,31,33,36,38,40,43,45,48,50][i],.42+.03*i,.5),fq,-13.5,-.5+i*.08,placa=-13)
# ================= batida cheia: 176 a 304
for f in range(176,304,16): poe('bat',bumbo(1.),f,-4.5,sala=-30)
for f in(192,224,256,288): poe('bat',palma(1.),f,-8.5,.04,sala=-14,placa=-17)
for f in(182,198,214,230,246,262,278): poe('bat',dente(4200,.6,.2),f+2,-19,.25,sala=-20)
for f in(296,300): poe('bat',palma(.7),f,-10,-.1,sala=-14)
GM=[5,9,12,16]; AA=[7,12,14,16]; BM=[9,12,16,19]
SEQ=[(176,-19,[5,9,12,16,21]),(208,-17,[7,11,14,16,23]),(240,-15,[9,12,16,21,24]),(272,-19,[5,9,12,16,21]),(288,-17,[7,12,14,19,26])]
for (f0,b,ac),f1 in zip(SEQ,[s[0] for s in SEQ[1:]]+[304]):
    pat=[0,2,4,1,3,2,4,3]
    for j,f in enumerate(np.arange(f0,f1,4)): k=ac[pat[j%8]]+(12 if j%8==6 else 0); v=[1.,.45,.62,.8,.5,.78,.55,.7][j%8]; poe('mus',marimba(k,v,.9),f,-9.5,[-.45,.35,-.2,.5,-.35,.2,-.5,.45][j%8],sala=-18,placa=-15)
    for j,f in enumerate(range(f0,f1,16)):
        poe('baixo',sub808(b,.20,.95),f); poe('baixo',sub808(b,.14,.75),f+6); poe('baixo',sub808(b+(12 if j%2 else 0),.13,.7),f+12)
    for k in ac[:4]: poe('mus',pluma(k+12,.55,.5),f0,-17,(k%5-2)*.2,placa=-11); poe('mus',pluma(k+12,.38,.35),f0+12,-19,(k%5-2)*-.2,placa=-11)
    poe('mus',pad([b+12,*ac[:3]],Q(f1-f0),.05,1500),f0,-19,placa=-16)
# leitura de "A IA faz.": duas batidas que assinam as palavras
for f,k in((203,28),(218,31)): poe('mus',marimba(k,.9),f,-10,.1,placa=-11)
# ================= ultima peca: acorde que resolve
F0=304; poe('foley',laje(1.,.80),F0,-5.5,0.,sala=-12,placa=-13); poe('bat',bumbo(1.),F0,-3.5,placa=-26); poe('fx',baque(58,1.,.30),F0,-9,placa=-13); poe('baixo',sub808(-24,2.6,.95),F0)
for i,k in enumerate([0,7,12,16,19,23]): poe('mus',marimba(k,.95 if i<3 else .7,2.2),F0+i*.35,-8.5,-.5+.2*i,placa=-9); poe('mus',pluma(k+12,.7,1.1),F0,-15,.5-.2*i,placa=-9)
poe('mus',pad([-12,0,7,12,16,23],3.6,.04,1500),F0,-15.5,placa=-13); poe('fx',filt(ruido(q(46)),5200,14000)*np.exp(-T(Q(46))/.42)[:q(46)],F0,-27,0.,placa=-12)
# assinatura: cinco notas, depois o cursor pisca esperando a proxima ordem
for f,k,v in((320,16,.72),(328,19,.78),(336,21,.82),(352,24,.95),(360,28,.7),(384,16,.5),(392,19,.55),(400,21,.6),(408,26,.72)): poe('mus',marimba(k,v,1.7),f,-7.5,np.sin(f)*.35,sala=-18,placa=-10)
for f,v in((336,.55),(352,.45),(368,.8),(384,.45),(400,.55)): poe('bat',bumbo(v),f,-9.5)
for f,k,d,v in((368,-19,.9,.6),(400,-17,.7,.55)): poe('baixo',sub808(k,d,v),f)
for f in(320,336,352,368,384,400,416): poe('foley',dente(1650 if (f//16)%2 else 1980,.4,.55),f,-17.5,-.55,sala=-14)
poe('mus',marimba(12,.9,.9),416,-9,0.,placa=-10); poe('mus',marimba(24,.55,.9),416,-11,0.,placa=-10)
poe('fx',rosa(N)*.5,0,-54)
# ================= espaco, compressao lateral, master
IS,IP=ir(.38,.005,9500,1),ir(1.7,.016,7600,2); KS=[f for f in(48,64,80,96,112,128,144)]+list(range(176,304,16))+[304,368]
sc=np.ones(N)
for f in KS: i=q(f); n=min(q(12),N-i); sc[i:i+n]=np.minimum(sc[i:i+n],1-.58*np.exp(-np.arange(n)/SR/.090))
k=int(.002*SR); sc=np.convolve(np.pad(sc,k,mode='edge'),np.ones(2*k+1)/(2*k+1),'valid'); BUS['mus']*=1-(1-sc)*.7; BUS['baixo']*=1-(1-sc)*.7; BUS['fx']*=1-(1-sc)*.45
sala=rever(BUS['sala'],IS)*dB(1.); placa=rever(BUS['placa'],IP)*dB(1.); placa=np.stack([filt(x,190) for x in placa])*(1-(1-sc)*.5)
FAD=dict(bat=1.,baixo=-3.,mus=2.8,foley=3.,fx=0.); EST={k:BUS[k]*dB(FAD[k]) for k in FAD}; EST['espaco']=sala+placa
s=sum(EST.values()); i=q(FIM); cau=np.ones(N); cau[q(422):i]=np.linspace(1,0,i-q(422))**1.5; cau[i:]=0
mole=lambda x,a=.72:np.where(np.abs(x)<a,x,np.sign(x)*(a+(1-a)*np.tanh((np.abs(x)-a)/(1-a))))
m=pb.Pedalboard([pb.HighpassFilter(28),pb.LowShelfFilter(75,-1.5,.7),pb.PeakFilter(300,-1.8,.8),pb.PeakFilter(3000,.8,.7),pb.HighShelfFilter(9000,1.5,.7),pb.Compressor(-13,1.8,25,150)]); g0=dB(-15.5)/np.sqrt((s[:,q(176):q(304)]**2).mean()); s=mole(m((s*g0).astype(np.float32),SR))
def lufs(p): r=subprocess.run(['ffmpeg','-hide_banner','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; z=r[r.rindex('Summary'):]; return float(re.search(r'I:\s+(-?[\d.]+)',z)[1]),float(re.search(r'LRA:\s+(-?[\d.]+)',z)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',z)[1])
md=s.mean(0); la=(s[0]-s[1])/2; la=la+filt(la,220)*.40; s=np.stack([md+la,md-la])
def teto(x,db=-1.3):
    p=np.abs(resample_poly(x,4,1,axis=1)).max(0)[:x.shape[1]*4].reshape(-1,4).max(1); g=np.minimum(1,dB(db)/np.maximum(p,1e-9)); w=int(.003*SR); g=minimum_filter1d(g,2*w+1); r=np.exp(-1/(SR*.080)); o=np.empty(len(g)); a=1.
    for k,v in enumerate(g.tolist()): a=v if v<a else v+(a-v)*r; o[k]=a
    ke=np.hanning(w+2); return x*np.convolve(np.pad(o,w,mode='edge'),ke/ke.sum(),'same')[w:-w]
gan=0.
for _ in range(3): o=teto(s*dB(gan))*cau; sf.write('trilha.wav',o[:,:i].T,SR,'PCM_24'); L=lufs('trilha.wav'); gan+=-14.0-L[0]
print('LUFS %.1f LRA %.1f pico %.1f dBTP'%L,'ganho',round(gan,1))
for k,v in EST.items(): z=v[:,:i]*g0; print(k.ljust(7),' '.join(f'{20*np.log10(np.sqrt((z[:,q(a):q(b)]**2).mean())+1e-9):6.1f}' for a,b in((0,48),(48,112),(112,176),(176,240),(240,304),(304,368),(368,432))))
z=o[:,:i]; print('total  ',' '.join(f'{20*np.log10(np.sqrt((z[:,q(a):q(b)]**2).mean())+1e-9):6.1f}' for a,b in((0,48),(48,112),(112,176),(176,240),(240,304),(304,368),(368,432))))

fa=((40,120),(120,400),(400,1500),(1500,4000),(4000,12000)); EST['onda']=np.stack([c*dens*pu*se for c in ond])*dB(FAD['foley']-2)
for a,b,nm in((0,48,'abertura'),(48,112,'tarefas'),(176,304,'batida'),(304,432,'final')):
    print(nm); [print('  ',k.ljust(7),' '.join('%6.1f'%(20*np.log10(np.sqrt((filt(v[:,q(a):q(b)]*g0,lo,hi)**2).mean())+1e-9)) for lo,hi in fa)) for k,v in EST.items()]
