"Arranjo e mixagem: cada golpe cai num quadro da imagem."
from som import *; import subprocess,re,os
import cena1 as C1,cena3 as C3,cena5 as C5
Q=lambda f:f/FPS
sw=lambda f:f+(.6 if f%10==5 else 0)      # balanco: semicolcheia fraca atrasa 20 ms
# ================= bateria
KS=[(0,.85),(40,1.),(55,.6),(80,1.),(110,.85),(115,.55),(120,1.),(160,1.),(200,1.),(210,.75),(240,1.),(255,.6),(280,1.),(290,.7),(310,.8),(320,1.),(330,.7),(345,.75),(350,.8),(400,1.),(410,.8),(430,.75),(435,.55),(440,1.),(465,.7),(480,1.),(490,.95),(510,.75),(520,.9),(530,.6),(560,1.)]
for f,v in KS: poe('bat',bumbo(v),sw(f),-5.5,sala=-30)
for f,v in[(60,.9),(100,1.),(140,1.),(180,1.),(220,1.),(260,1.),(300,1.),(340,1.),(420,1.),(460,1.),(500,1.),(540,1.)]: poe('bat',caixa(v),f,-5.,.02,sala=-13,placa=-17)
for f,v in[(352.5,.30),(355,.45),(357.5,.62),(475,.35),(477.5,.45),(552.5,.28),(555,.40),(557.5,.55)]: poe('bat',caixa(v),f,-8,-.1,sala=-14)
def chimbal(a,b,sem=()):
    for k,f in enumerate(np.arange(a,b,5)):
        if f in sem: continue
        v=[.80,.30,.55,.36][int(f//5)%4]; poe('bat',tesoura(v,.030,1.12,.7),sw(f)-.9,-15.5,[.22,-.18,.30,-.26][int(f//5)%4],sala=-20)
chimbal(40,80,(40,)); chimbal(80,120); chimbal(120,150); chimbal(180,240); chimbal(240,280); chimbal(280,355,(330,335)); chimbal(405,480); chimbal(480,550)
for f in(77.5,237.5,277.5,297.5,317.5,437.5,517.5): poe('bat',tesoura(.42,.022,1.2,.5),f-.7,-16,.25)
for f in(130,190,250,430,450,530): poe('bat',tesoura(.8,.050,.98,2.2),f-1.5,-15,-.28,sala=-14,placa=-22)
# ================= baixo
for f,k,d,v,k2 in[(0,-12,1.0,.45,None),(40,-12,.42,1.,None),(55,-12,.14,.7,None),(80,-12,.75,1.,None),(110,-12,.14,.8,None),(115,-9,.14,.7,None),(120,-16,.80,1.,None),(160,-7,.50,1.,-19),(200,-5,.28,.95,None),(210,-5,.24,.8,None),(230,-2,.22,.8,None),(240,-12,.42,1.,None),(255,-12,.14,.7,None),(270,-9,.20,.8,None),(280,-7,.30,1.,None),(290,-7,.22,.8,None),(310,-5,.26,.9,None),(320,-4,.30,1.,None),(330,-4,.24,.8,None),(345,-5,.14,.8,None),(350,-5,.24,.9,None),(400,-12,.88,1.1,None),(430,-12,.15,.8,None),(435,-9,.14,.7,None),(440,-16,.62,1.05,None),(465,-14,.26,.85,None),(480,-12,.30,1.1,None),(490,-9,.30,1.,None),(510,-16,.28,.95,None),(520,-16,.30,.95,None),(530,-14,.30,.9,None),(560,-12,1.25,1.1,None)]: poe('baixo',sub808(k,d,v,0,k2),sw(f),-6.5)
# ================= harmonia
Bm9=[3,7,10,14]; G9=[0,3,7,10]; Em9=[3,7,8,12]; F7=[-1,5,10,14]; Fm7=[-2,5,7,14]; A13=[2,5,8,12]; FIMAC=[0,7,10,14,15,19]
for f,ks,d,v in[(80,Bm9+[19],1.15,.9),(120,G9+[14],.95,.8),(160,Em9,.55,.7),(200,Fm7,.26,.8),(210,Fm7,.45,.65),(240,Bm9,.40,.9),(270,Bm9,.22,.6),(280,Em9,.28,.9),(290,Em9,.2,.6),(300,F7,.28,.9),(310,F7,.2,.65),(320,G9,.28,.9),(330,G9,.2,.65),(340,F7,.45,1.),(400,Bm9+[19],.95,1.),(430,Bm9,.18,.7),(440,G9+[14],.75,.9),(465,A13,.35,.8),(480,Bm9+[19],.30,1.),(490,Bm9+[19],.30,.95),(500,A13,.30,.8),(510,G9+[14],.55,.9),(530,A13,.75,.85),(560,FIMAC,1.4,1.)]: poe('mus',rhodes(ks,d,v,.004 if f not in(560,) else .012),f,-9.5,sala=-17,placa=-15)
for f,ks,d in[(80,[0,7,10],1.2),(400,[0,7,14],1.25),(440,[-4,3,10],1.25),(480,[0,7,14],.95),(510,[-4,3,10],1.6),(560,[0,7,14],1.2)]: poe('mus',pad(ks,d,.12,1100),f,-15,placa=-16)
poe('mus',pad([-12,-5],1.30,.5,340),360,-13,placa=-14)
for notas,g in(([(85,36,5),(90,39,10),(100,36,5),(105,34,5),(110,31,8)],-24),([(410,36,5),(415,39,10),(425,36,5),(430,34,8),(440,31,22)],-21.5),([(465,34,5),(470,36,5),(475,38,5),(480,39,18),(500,38,5),(505,36,5),(510,34,8),(520,31,8),(530,34,10),(540,32,8),(550,34,8),(560,36,30)],-21.5)): poe('mus',assobio(notas),notas[0][0],g,.10,sala=-15,placa=-9)
# ================= cena 1: maquina
t1=np.linspace(0,40,400); d=Q(40.3)
dop=lambda t:1+.030*np.clip((t*FPS-22)/16,0,1)**1.5
y=maquina(d,lambda t:np.where(t*FPS<25,.85,0)*np.clip((27-t*FPS)/3,0,1),dop); u=np.arange(len(y))/SR*FPS; y=y*np.minimum(u/.25,1)*dB(np.interp(u,[0,22,30,38,40,40.3],[0,0,.5,6.5,7,-60])); y=filt(y,None,9000); poe('foley',fim(y,8),0,-9.5,np.interp(u,[0,40],[.12,.05]),sala=-15)
poe('foley',crepita(d,lambda t:np.interp(t*FPS,[0,3,22,28],[800,1100,900,0]),1700,7000,.0014),0,-21,.05,sala=-22)
poe('fx',sopro(Q(20),.86,160,520,.8,2.6),23,-9,.05)
for k,(t0,xc) in enumerate(C1.PAS):
    d=Q(23); y=maquina(d,lambda t:np.clip((17-t*FPS)/6,0,1),lambda t:1.012-.05*np.clip((t*FPS-9)/9,0,1)); u=np.arange(len(y))/SR*FPS; y=y*dB(np.interp(u,[0,1,8,15,20,23],[-9,-1,0,-1,-9,-45])); poe('foley',fim(filt(y,None,7000),20),t0,-12.5,-.42 if k==0 else .42,sala=-13)
    poe('foley',crepita(d,lambda t:np.interp(t*FPS,[0,2,16,20],[500,1500,1700,0]),1900,8000,.0011),t0,-20,-.35 if k==0 else .35,sala=-18); poe('fx',sopro(Q(21),.66,300,1500,.7),t0+1,-15,np.linspace(-.5,-.3,q(21)) if k==0 else np.linspace(.3,.5,q(21)))
poe('foley',baque(150,.5,.03),0,-10); poe('foley',dente(1900,.8),0,-15)
poe('fx',sopro(Q(34),.45,900,3200,.6,1.5),84,-25,np.linspace(-.7,.7,q(34)),placa=-14)          # vento no cabelo
# ================= cena 2: tesoura
poe('fx',sopro(Q(22),.55,380,1500,.7,1.8),131,-19,np.linspace(.9,.35,q(22)),sala=-16)
for f,v in((140,.5),(147,.35)): poe('foley',lamina(v*.35,.35,.5),f,-22,.35)
t=T(Q(4.6)); s=forma(ruido(len(t)),lambda f,x:faixa(f,2600*(2.7)**np.clip(x/Q(4.4),0,1),.30)+.5*faixa(f,5200*(1.7)**np.clip(x/Q(4.4),0,1),.16),512)*(t/t[-1])**1.2; poe('foley',s,155.4,-9,np.linspace(.35,-.1,len(t)),sala=-13)
poe('foley',tesoura(1.,.012,.82,3.2),159.7,-3.5,.05,sala=-9,placa=-10); poe('foley',lamina(1.,.75,1.3),160,-12,.1,placa=-9); poe('foley',baque(120,1.,.07),160,-7,sala=-12)
poe('foley',crepita(Q(6),lambda t:2600*np.exp(-t*14),1500,6500,.0016),157.5,-17,-.1,sala=-14)
poe('fx',sopro(Q(26),.42,1100,240,.9,1.3),180,-12,0.,placa=-15); poe('foley',crepita(Q(24),lambda t:np.interp(t*FPS,[0,4,16,24],[200,900,500,0]),1200,5200,.0018),182,-25,0.,sala=-14)
# ================= cena 3: navalha na espuma
for a,b,e,pan in((195.5,217.4,C3.e1,-.32),(216.6,241.2,C3.e2,.32)):
    x=np.linspace(a,b,300); v=np.abs(np.gradient(e(x),x)); v=v/v.max(); vel=lambda t,v=v:np.interp(t,np.linspace(0,Q(b-a),300),v); poe('foley',navalha(Q(b-a),vel),a,-17,pan,sala=-14)
    poe('foley',forma(ruido(q(b-a)),lambda f,x_:faixa(f,900,.9),1024)*vel(np.arange(q(b-a))/SR)*.8,a,-22,pan)
poe('foley',lamina(.9,.9,1.5),240.5,-19,.4,placa=-10)
poe('foley',crepita(Q(74),lambda t:260+0*t,5200,13000,.0006),206,-35,0.)       # espuma estourando
# ================= montagem
for f in(280,290,300,310,320,330,340): poe('fx',sopro(Q(7),.45,500,1900,.6,1.2),f-2.4,-20,(-1)**(f//10)*np.linspace(-.6,.6,q(7)))
poe('foley',np.concatenate([np.zeros(1),vidro(.7)]),280,-17,-.2,placa=-14); poe('foley',vidro(1.),290,-12,.25,sala=-14,placa=-14)
y=maquina(Q(10.5),lambda t:.3+0*t,lambda t:1+.0*t); poe('foley',fim(filt(y,None,8000),14),299.6,-13,-.1,sala=-14)
for i in range(19): z=i/18; poe('foley',dente(820*2**(1.55*z)*G.uniform(.98,1.02),.75+.25*np.sin(i*2.1),.38),310.6+8.2*z**.86,-15-2*z,-.6+1.2*z,sala=-13)
poe('foley',forma(ruido(q(10)),lambda f,x:faixa(f,3300,.8),512)*np.sin(pi*np.linspace(0,1,q(10))**.6)**1.5,319.8,-19,np.linspace(-.5,.5,q(10)),sala=-14)
for f in(330,335): poe('foley',tesoura(1.,.040,.93,1.7),f-1.2,-7,.15,sala=-12)
x=np.linspace(0,Q(11),200); poe('foley',navalha(Q(11),lambda t:np.sin(pi*np.clip(t/Q(11),0,1)**1.5)**.8,1.15),345,-15,np.linspace(-.7,.7,q(11)),sala=-14); poe('foley',lamina(1.,1.2,2.4),355.4,-9.5,np.linspace(.4,.1,q(72)),placa=-7)
# ================= capa
poe('foley',baque(58,.9,.16),360,-9,placa=-12); poe('foley',baque(56,.6,.14),380,-13,placa=-13)
n=q(18); x=forma(rosa(n)*5,lambda f,t:faixa(f,1500,1.0)*np.sqrt(f/900),1024); fl=np.interp(np.arange(n)/SR,np.arange(0,Q(18)+.05,.021),G.random(len(np.arange(0,Q(18)+.05,.021)))**1.6); poe('foley',x*fl*np.sin(pi*np.linspace(0,1,n))**.7,372,-17,.05,sala=-13)
n=q(12); t=np.arange(n)/SR; x=sopro(Q(12),.74,130,900,1.0,2.4); bat=.60+.40*np.sin(2*pi*(13*t+9*t*t)); poe('fx',x*bat,388.6,-1.5,np.linspace(-.1,.5,n),sala=-15); poe('fx',sopro(Q(11),.80,700,3600,.7,3.),389,-12,np.linspace(0,.6,q(11)),sala=-15)
for nm,f,g,off in(('whoosh-cinematic',400,-15,None),('impact-bass-1',400,-10,0.)):
    a,sr=sf.read(f'../.claude/skills/media-use/audio/assets/sfx/{nm}.mp3',always_2d=True); a=a.T; a=pb.Resample(48000)(a.astype(np.float32),sr) if sr!=SR else a; a=np.repeat(a,2,0) if a.shape[0]==1 else a; en=np.abs(a).mean(0); en=np.convolve(en,np.ones(480)/480,'same'); p=int(en.argmax()); print(nm,a.shape,sr,'pico em',round(p/SR,3)); a=a/np.abs(a).max(); poe('fx',a,f-p/SR*FPS*(1 if off is None else .0)-(1.5 if off is None else 0),g)
# ================= cadeira
fr=np.arange(399,456,.02); ps=np.array([C5.psi(f) for f in fr])*180/pi; w=np.abs(np.gradient(ps,fr)); w=w/w.max(); n=q(57); W=np.interp(np.arange(n)/SR*FPS+399,fr,w); x=forma(rosa(n)*5,lambda f,t:faixa(f,240,.8)+.35*faixa(f,2100,.5),1024); poe('foley',x*W**.8*(.8+.2*np.sin(2*pi*np.interp(np.arange(n)/SR*FPS+399,fr,ps)/60)),399,-15,.5*np.sin(np.interp(np.arange(n)/SR*FPS+399,fr,ps)*pi/180),sala=-14)
cr=np.floor(ps/24); [poe('foley',dente(2300+300*(i%2),.5),fr[i],-24+6*(1-w[i]),.3*np.sin(ps[i]*pi/180),sala=-15) for i in np.where(np.diff(cr)!=0)[0]]
poe('foley',baque(105,.9,.05),455,-9,.1,sala=-11); poe('foley',dente(980,.9),455,-14,.1,sala=-11); poe('foley',dente(1450,.6),456.2,-17,.1,sala=-11)
# ================= letras, direct e assinatura
for f,g in((410,-12),(420,-12),(480,-9),(490,-10)): poe('fx',baque(82,1.,.10),f,g,placa=-12); poe('fx',filt(ruido(q(3)),700,6000)*np.exp(-T(Q(3))/.018)[:q(3)],f,g-6,placa=-12)
poe('fx',sopro(Q(15),.93,260,1500,.8,2.6),466,-17,np.linspace(-.25,.1,q(15)),sala=-16); poe('fx',sopro(Q(26),.09,1900,210,.9,1.2),479.2,-13.5,0.,placa=-14)      # avanco e recuo da camera no HS
for b,g in((240,-23),(260,-19),(270,-21)): poe('foley',crepita(Q(10),lambda t:3000*np.exp(-t*8),900,5200,.0017),b-.4,g,.12,sala=-15); poe('foley',baque(150,.6,.06),b,g+5,.0,sala=-14)      # espuma incha
poe('fx',sopro(Q(17),.94,240,1400,.8,2.5),264,-17,np.linspace(.2,-.2,q(17)),sala=-16)      # arco da camera ate o corte
t=T(.09); poe('fx',np.sin(2*pi*np.cumsum(520+900*np.clip(t/.05,0,1)**2)/SR)*np.minimum(t/.004,1)*np.exp(-np.maximum(t-.03,0)/.018),510,-13,.0,sala=-12,placa=-16)
poe('fx',lamina(.8,1.6,1.8)[::-1][-q(18):]*np.linspace(0,1,q(18))**2,548,-22,np.linspace(-.6,.2,q(18)),placa=-10)
for f in(575,580): poe('foley',tesoura(1.,.045,.92,2.0),f-1.4,-9.5,.18,sala=-10,placa=-16)
for a,b in((80,150),(180,358),(400,598)): x=filt(fftconvolve((G.random(q(b-a))<9/SR)*G.gamma(.8,1.,q(b-a)),np.exp(-np.arange(60)/9.)*G.normal(0,1,60))[:q(b-a)],900,7000); poe('mus',fim(x,200),a,-24,.1)      # estalo de vinil, some no silencio da capa
poe('fx',rosa(N)*.5,0,-52)                                     # ar da sala
# ================= espaco, compressao lateral, master
IS,IP=ir(.42,.006,9000,1),ir(1.9,.018,7000,2); IR400=ir(1.6,0,5000,4)
ch=np.zeros((2,q(60))); c=rhodes(Bm9+[19],.6,1.); ch[:,:min(c.shape[1],ch.shape[1])]=c[:,:ch.shape[1]]; r=rever(ch,IR400)[:,:q(20)]; r=r[:,::-1]*np.linspace(0,1,q(20))**2.2; poe('fx',r/np.abs(r).max(),380,-9)       # reverso que puxa para o 400
i0,i1=q(360),q(398.5); corta_=np.ones(N); corta_[q(359.6):q(360)]=np.linspace(1,0,q(360)-q(359.6)); corta_[q(360):q(372)]=0; corta_[q(372):]=1
for k in('bat','baixo'): BUS[k]*=corta_
sc=np.ones(N); 
for f,v in KS:
    i=q(sw(f)); m=min(q(12),N-i); e=1-.62*v*np.exp(-np.arange(m)/SR/.085); sc[i:i+m]=np.minimum(sc[i:i+m],e)
k=int(.002*SR); sc=np.convolve(np.pad(sc,k,mode='edge'),np.ones(2*k+1)/(2*k+1),'valid')
BUS['mus']*=sc; BUS['baixo']*=1-(1-sc)*.75; BUS['fx']*=1-(1-sc)*.35
sala=rever(BUS['sala'],IS)*dB(1.5); placa=rever(BUS['placa'],IP)*dB(1.5); placa=np.stack([filt(x,170) for x in placa])*(1-(1-sc)*.6)
FAD=dict(bat=1.5,baixo=-2.5,mus=-.5,foley=5.5,fx=1.); EST={k:BUS[k]*dB(FAD[k]) for k in FAD}; EST['espaco']=sala+placa
s=sum(EST.values()); i=q(FIM); cau=np.ones(N); cau[q(594):i]=np.linspace(1,0,i-q(594))**1.6; cau[i:]=0
mole=lambda x,a=.72:np.where(np.abs(x)<a,x,np.sign(x)*(a+(1-a)*np.tanh((np.abs(x)-a)/(1-a))))
m=pb.Pedalboard([pb.HighpassFilter(28),pb.LowShelfFilter(75,-1.5,.7),pb.PeakFilter(280,-2.0,.8),pb.PeakFilter(3200,1.0,.7),pb.HighShelfFilter(9000,2.0,.7),pb.Compressor(-12,1.7,30,160)]); g0=dB(-15.5)/np.sqrt((s[:,q(400):q(560)]**2).mean()); s=m((s*g0).astype(np.float32),SR); print('antes do limitador: pico %.1f dB, crista %.1f dB'%(20*np.log10(np.abs(s).max()),20*np.log10(np.abs(s[:,q(400):q(560)]).max()/np.sqrt((s[:,q(400):q(560)]**2).mean())))); s=mole(s)
def lufs(p): r=subprocess.run(['ffmpeg','-hide_banner','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; z=r[r.rindex('Summary'):]; return float(re.search(r'I:\s+(-?[\d.]+)',z)[1]),float(re.search(r'LRA:\s+(-?[\d.]+)',z)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',z)[1])
md=s.mean(0); la=(s[0]-s[1])/2; la=la+filt(la,220)*.45; s=np.stack([md+la,md-la])      # abre o estereo acima de 220 Hz
from scipy.signal import resample_poly
def teto(x,db=-1.3):
    "limitador de pico real: ganho calculado em 4x, com antecipacao de 3 ms e soltura de 80 ms"
    p=np.abs(resample_poly(x,4,1,axis=1)).max(0)[:x.shape[1]*4].reshape(-1,4).max(1); g=np.minimum(1,dB(db)/np.maximum(p,1e-9)); w=int(.003*SR)
    from scipy.ndimage import minimum_filter1d; g=minimum_filter1d(g,2*w+1); r=np.exp(-1/(SR*.080)); o=np.empty(len(g)); a=1.
    for k,v in enumerate(g.tolist()): a=v if v<a else v+(a-v)*r; o[k]=a
    ke=np.hanning(w+2); return x*np.convolve(np.pad(o,w,mode='edge'),ke/ke.sum(),'same')[w:-w]
gan=0.
for _ in range(3): o=teto(s*dB(gan))*cau; sf.write('trilha.wav',o[:,:i].T,SR,'PCM_24'); L=lufs('trilha.wav'); gan+=-14.0-L[0]
print('LUFS %.1f LRA %.1f pico %.1f dBTP'%L,'ganho',round(gan,1))
os.makedirs('st',exist_ok=True); [sf.write(f'st/{k}.wav',(v[:,:i]*g0*dB(gan)*.7).T.astype(np.float32),SR,'FLOAT') for k,v in EST.items()]
