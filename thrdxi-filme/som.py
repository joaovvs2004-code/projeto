"Trilha da HS Cortes: tudo afinado no zumbido da maquina (rede de 60 Hz = zumbido de 120 Hz, a tonica). 90 BPM, 20 quadros por tempo."
import sys,numpy as np,soundfile as sf,pedalboard as pb
from scipy.signal import butter,sosfilt,fftconvolve,stft,istft
SR=48000; FPS=30.; FIM=432; N=int(FIM/FPS*SR)+2*SR; pi=np.pi; G=np.random.default_rng(7)
q=lambda f:int(round(f/FPS*SR)); T=lambda d:np.arange(int(d*SR))/SR; dB=lambda x:10**(x/20); nota=lambda k:146.832*2**(k/12)
def filt(x,lo=None,hi=None,o=2):
    if lo and hi: s=butter(o,[lo,hi],'band',fs=SR,output='sos')
    else: s=butter(o,lo or hi,'high' if lo else 'low',fs=SR,output='sos')
    return sosfilt(s,x)
def forma(x,ganho,n=1024):
    "filtro que muda no tempo: ganho(freq[:,None], t[None]) no espectrograma"
    f,t,Z=stft(x,SR,nperseg=n,noverlap=n*3//4); _,y=istft(Z*ganho(f[:,None]+1e-3,t[None]),SR,nperseg=n,noverlap=n*3//4); y=y[:len(x)]; return np.pad(y,(0,len(x)-len(y)))
faixa=lambda f,fc,oit:np.exp(-.5*(np.log2(f/fc)/oit)**2)
ruido=lambda n:G.normal(0,1,n)
def rosa(n): X=np.fft.rfft(ruido(n)); f=np.maximum(np.fft.rfftfreq(n,1/SR),20); y=np.fft.irfft(X/np.sqrt(f),n); return y/np.abs(y).max()
BUS={k:np.zeros((2,N)) for k in('bat','baixo','mus','foley','fx','sala','placa')}
def poe(b,x,f,g=0.,pan=0.,sala=None,placa=None):
    "x mono ou (2,n) no quadro f; g em dB; pan -1..1 (numero ou curva); envios em dB"
    i=q(f); x=np.asarray(x,float)
    if x.ndim==1: a=(np.asarray(pan)+1)*pi/4; x=np.stack([x*np.cos(a),x*np.sin(a)])*1.19
    n=min(x.shape[1],N-i); x=x[:,:n]*dB(g)
    if b: BUS[b][:,i:i+n]+=x
    for k,v in(('sala',sala),('placa',placa)):
        if v is not None: BUS[k][:,i:i+n]+=x*dB(v)
def env(t,a,d,h=0.): return np.minimum(t/a,1)*np.exp(-np.maximum(t-a-h,0)/d)
def fim(x,ms=6): n=int(ms*SR/1000); x=x.copy(); x[...,-n:]*=np.linspace(1,0,n)**2; return x
# ---------------- bateria
def bumbo(v=1.,cauda=.17):
    t=T(.55); f=46+112*np.exp(-t/.030)+520*np.exp(-t/.0045); x=np.sin(2*pi*np.cumsum(f)/SR)*env(t,.0006,cauda,.035); x=np.tanh(1.9*x)/np.tanh(1.9); c=filt(ruido(len(t)),2200,9000)*np.exp(-t/.0035)*.22; return fim((x+c)*v)
def caixa(v=1.):
    t=T(.40); b=np.sin(2*pi*np.cumsum(178+60*np.exp(-t/.012))/SR)*env(t,.0008,.060)*.75+np.sin(2*pi*331*t)*env(t,.0008,.035)*.30; n=ruido(len(t)); r=filt(n,1500,10500)*env(t,.0008,.085)*.40
    p=sum(np.where(t>=d,np.exp(-np.maximum(t-d,0)/s),0)*a for d,s,a in((0,.0045,.9),(.010,.0045,.7),(.021,.075,.85))); r2=filt(ruido(len(t)),900,6500)*p*.42; return fim(np.tanh(1.5*(b+r+r2))*.72*v)
MET=np.array([2870,4310,5890,7640,9820.]); MA=np.array([.45,.9,1,.7,.5])
def anel(t,fs,ts,am): return sum(a*np.sin(2*pi*f*t+p)*np.exp(-t/d) for f,d,a,p in zip(fs,ts,am,G.uniform(0,6.28,len(fs))))
def tesoura(v=1.,dur=.042,m=1.,r=1.):
    "duas laminas: desliza (chiado que sobe) e fecha (estalo metalico)"
    m=m*G.uniform(.97,1.03); t=T(dur+.10+.10*r); n=ruido(len(t)); fc=lambda x:(3900+4600*np.clip(x/dur,0,1)**1.4)*m; s=forma(n,lambda f,x:faixa(f,fc(x),.32),256)*np.where(t<dur,(t/dur)**1.3,np.exp(-(t-dur)/.004))*.95; u=np.maximum(t-dur,0); on=t>=dur
    k=(anel(u,MET*m,np.array([.034,.028,.020,.014,.009])*r,MA)*.30+filt(ruido(len(t)),1800,12000)*np.exp(-u/.0016)*.75)*on; return fim((s+k)*v)
def sub808(k,dur,v=1.,desl=0.,k2=None):
    t=T(dur+.06); f=nota(k)*(1+.55*np.exp(-t/.020)); 
    if k2 is not None: f=f*2**((k2-k)/12*np.clip((t-dur*.55)/(dur*.25),0,1))
    x=np.sin(2*pi*np.cumsum(f)/SR); e=env(t,.003,max(dur*1.1,.18))*np.clip((dur+.05-t)/.05,0,1); y=np.tanh(2.6*x*e)*.62+x*e*.45; h=filt(np.tanh(7*x*e),170,1100)*.72; return (filt(y,None,520)+h)*v
# ---------------- harmonia
def rhodes(ks,dur,v=.8,arp=.0):
    o=np.zeros((2,int((dur+1.2)*SR)))
    for i,k in enumerate(ks):
        d=dur+1.1; t=T(d); f=nota(k); e=np.exp(-t/(1.5-.012*k))*np.minimum(t/.002,1)*np.where(t>dur,np.exp(-(t-dur)/.14),1); idx=(1.15*v+.25)*np.exp(-t/.55)+.12; c=np.sin(2*pi*f*t+idx*np.sin(2*pi*f*1.0008*t)); tine=np.sin(2*pi*f*t+.55*v*np.exp(-t/.09)*np.sin(2*pi*f*14.02*t))*.32*np.exp(-t/.5); x=(c*.8+tine)*e*(1-.004*k)
        i0=int(i*arp*SR); n=min(len(x),o.shape[1]-i0); p=(i/(max(len(ks)-1,1))-.5)*.7; o[0,i0:i0+n]+=x[:n]*np.sqrt(.5-p*.5); o[1,i0:i0+n]+=x[:n]*np.sqrt(.5+p*.5)
    t=np.arange(o.shape[1])/SR; tr=.20*np.sin(2*pi*4.5*t); o=o*np.stack([1+tr,1-tr]); return np.tanh(o*.42*(1+.5*v))*.8
def pad(ks,dur,ab=.25,lp=900):
    t=T(dur+.5); o=np.zeros((2,len(t)))
    for k in ks:
        for c in(0,1):
            for de in(-.09,.02,.11): f=nota(k+de*(1 if c else -1)); ph=(f*t+G.random())%1; o[c]+=(2*ph-1)*.12
    e=np.minimum(t/ab,1)**1.5*np.where(t>dur,np.exp(-(t-dur)/.15),1); return np.stack([filt(filt(x,None,lp),110)*e for x in o])
def assobio(notas,v=1.):
    "assobio de barbeiro: seno com portamento, vibrato tardio e sopro. notas = (quadro, meio-tom, duracao)"
    f0=notas[0][0]; n=q(notas[-1][0]+notas[-1][2]-f0)+int(.25*SR); t=np.arange(n)/SR; al=np.zeros(n); amp=np.zeros(n)
    for f,k,d in notas:
        a,b=q(f-f0),q(f-f0+d); al[a:]=k; u=t[:n]-a/SR; g=np.clip(u/.028,0,1)*np.clip((d/FPS+.02-u)/.060,0,1); amp=np.maximum(amp,g*(.80+.20*np.clip(u/.12,0,1)))
    al[:q(1)]=notas[0][1]-1.1; c=int(.026*SR); ker=np.hanning(2*c+1); ker/=ker.sum(); kk=np.convolve(np.pad(al,c,mode='edge'),ker,'valid'); vib=np.zeros(n)
    for f,k,d in notas:
        a=q(f-f0); u=t-a/SR; m=(u>=0)&(u<d/FPS+.05); vib[m]=.24*np.clip((u[m]-.17)/.20,0,1)*np.sin(2*pi*5.4*u[m])
    w=np.interp(t,np.arange(0,t[-1]+.1,.03),G.normal(0,.05,len(np.arange(0,t[-1]+.1,.03)))); fr=nota(kk+vib+w); ph=2*pi*np.cumsum(fr)/SR; x=(np.sin(ph)+.055*np.sin(2*ph+.4)+.02*np.sin(3*ph))*amp; b=forma(ruido(n),lambda f,x_:faixa(f,np.interp(x_,t,fr),.10)+.10*faixa(f,3800,.8))*amp; return (x+b*.42)*(1+.10*np.interp(t,np.linspace(0,t[-1],60),G.normal(0,1,60)))*v
# ---------------- objetos
def maquina(d,carga,tom_=lambda t:1+0*t):
    "maquina de corte: motor vibratorio a 120 Hz, ressonancias da carcaca, batida da lamina"
    t=T(d); ca=carga(t); ji=np.interp(t,np.arange(0,d+.1,.012),G.normal(0,.0016,len(np.arange(0,d+.1,.012)))); f=120*tom_(t)*(1-.020*ca+ji); ph=2*pi*np.cumsum(f)/SR; x=np.zeros(len(t))
    for k in range(1,75):
        fk=120*k; a=k**-.75*(1+2.6*np.exp(-((fk-480)/170)**2)+2.4*np.exp(-((fk-1320)/330)**2)+2.8*np.exp(-((fk-2750)/520)**2)+2.2*np.exp(-((fk-4600)/900)**2)); x+=a*(.55 if k%2 else 1.)*np.sin(k*ph+G.uniform(0,6.28))
    r=filt(ruido(len(t)),2800,11000)*np.maximum(np.sin(ph*1.),0)**5; return (x*.052+r*.16)*(1+.18*ca)
def crepita(d,taxa,lo=1800,hi=7500,mole=.0012):
    "milhares de fios cortados: impulsos ao acaso; taxa(t) por segundo"
    t=T(d); p=np.clip(taxa(t)/SR,0,1); x=(G.random(len(t))<p)*G.gamma(1.4,.6,len(t))*G.choice([-1,1],len(t)); k=np.exp(-np.arange(int(mole*8*SR))/SR/mole); return filt(fftconvolve(x,k*ruido(len(k)))[:len(t)],lo,hi)
def navalha(d,vel,brilho=1.):
    "lamina raspando: chiado com trepidacao fina; vel(t) 0..1"
    t=T(d); v=vel(t); n=ruido(len(t)); x=forma(n,lambda f,u:faixa(f,(2300+3300*np.interp(u,t,v))*brilho,.62),512); tre=.62+.38*np.interp(t,np.arange(0,d+.02,.0042),G.random(len(np.arange(0,d+.02,.0042)))); return (x*tre*.9+crepita(d,lambda u:900*np.interp(u,t,v)+1,2600,9000,.0007)*.8)*v**.8
def sopro(d,pico,f0,f1,larg=.7,forma_=2.2):
    "passagem de ar: pico em 0..1 da duracao, centro varre f0 -> f1"
    t=T(d); u=t/d; e=np.where(u<pico,(u/pico)**forma_,np.maximum(1-(u-pico)/(1-pico),0)**1.8); return forma(rosa(len(t))*6,lambda f,x:faixa(f,f0*(f1/f0)**np.clip(x/d,0,1),larg)*np.sqrt(f/400),1024)*e
def lamina(v=1.,r=1.,d=1.6): t=T(d); return fim((anel(t,np.array([2417,3868,5231,6712,8893,10950]),np.array([.55,.42,.34,.22,.14,.08])*r,[.6,1,.9,.7,.45,.3])*.22+filt(ruido(len(t)),4000,14000)*np.exp(-t/.010)*.35)*np.minimum(t/.002,1)*v,60)
def vidro(v=1.): t=T(.9); return fim((anel(t,np.array([2093,4460,6985,9310]),np.array([.22,.15,.08,.05]),[.9,.8,.5,.35])*.4+filt(ruido(len(t)),3000,12000)*np.exp(-t/.0015)*.4)*v,40)
def dente(f,v=1.,tom_=1.): t=T(.16); return ((np.sin(2*pi*f*t)*np.exp(-t/.022)+.5*np.sin(2*pi*f*2.76*t)*np.exp(-t/.010))*tom_+filt(ruido(len(t)),1800,9000)*np.exp(-t/.0022)*(1.15-.65*tom_))*v
def baque(f=95,v=1.,d=.12): t=T(.5); return (np.sin(2*pi*np.cumsum(f*(1+.9*np.exp(-t/.02)))/SR)*env(t,.001,d)+filt(ruido(len(t)),None,900)*np.exp(-t/.02)*.5)*v
def ir(t60,pre,corte,seed,n=None):
    g=np.random.default_rng(seed); d=t60*1.25; t=T(d); o=[]
    for c in(0,1):
        x=g.normal(0,1,len(t)); y=sum(filt(x,lo,hi)*np.exp(-6.9*t/(t60*k)) for lo,hi,k in((120,500,1.05),(500,2000,1.),(2000,6000,.62),(6000,14000,.32))); y=filt(y,None,corte); o.append(np.concatenate([np.zeros(int(pre*SR)),y]))
    o=np.stack(o); return o/np.sqrt((o**2).sum(1,keepdims=True))
def rever(x,h): return np.stack([fftconvolve(x[c],h[c])[:x.shape[1]] for c in(0,1)])
