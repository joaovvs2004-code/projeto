"Sons da trilha da Carla Hellen Studio, todos sintetizados aqui. 100 BPM, 18 quadros por tempo. nota(0) = la 110 Hz"
import sys,numpy as np,soundfile as sf,pedalboard as pb
from scipy.signal import butter,sosfilt,fftconvolve,stft,istft,lfilter
SR=48000; FPS=30.; FIM=522; N=int(FIM/FPS*SR)+2*SR; pi=np.pi; G=np.random.default_rng(11)
q=lambda f:int(round(f/FPS*SR)); T=lambda d:np.arange(int(d*SR))/SR; dB=lambda x:10**(x/20); nota=lambda k:110.*2**(k/12)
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
BUS={k:np.zeros((2,N)) for k in('bat','baixo','mus','harpa','foley','fx','sala','placa')}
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
def anel(t,fs,ts,am): return sum(a*np.sin(2*pi*f*t+p)*np.exp(-t/d) for f,d,a,p in zip(fs,ts,am,G.uniform(0,6.28,len(fs))))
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
def sopro(d,pico,f0,f1,larg=.7,forma_=2.2):
    "passagem de ar: pico em 0..1 da duracao, centro varre f0 -> f1"
    t=T(d); u=t/d; e=np.where(u<pico,(u/pico)**forma_,np.maximum(1-(u-pico)/(1-pico),0)**1.8); return forma(rosa(len(t))*6,lambda f,x:faixa(f,f0*(f1/f0)**np.clip(x/d,0,1),larg)*np.sqrt(f/400),1024)*e
def ir(t60,pre,corte,seed,n=None):
    g=np.random.default_rng(seed); d=t60*1.25; t=T(d); o=[]
    for c in(0,1):
        x=g.normal(0,1,len(t)); y=sum(filt(x,lo,hi)*np.exp(-6.9*t/(t60*k)) for lo,hi,k in((120,500,1.05),(500,2000,1.),(2000,6000,.62),(6000,14000,.32))); y=filt(y,None,corte); o.append(np.concatenate([np.zeros(int(pre*SR)),y]))
    o=np.stack(o); return o/np.sqrt((o**2).sum(1,keepdims=True))
def rever(x,h): return np.stack([fftconvolve(x[c],h[c])[:x.shape[1]] for c in(0,1)])

# ---------------- instrumentos deste filme
def harpa(k,v=1.,d=2.6,brilho=.5,t60=None):
    "corda dedilhada (Karplus-Strong afinado)"
    f=nota(k); P=SR/f; s=np.clip(.5-.011*max(k-12,0),.10,.5); M=int(P-s); fr=P-s-M; n=int(d*SR); L=int(P); e=ruido(L); e=filt(np.concatenate([e,np.zeros(400)]),None,min(1500+9000*brilho*(.5+v*.5),20000),1); e=np.concatenate([e,np.zeros(n)])[:n]; p=max(int(P*.22),1); e[p:]-=e[:-p].copy()*.9; g=10**(-3*P/SR/(t60 or 3.4*2**(-k/26))); c=np.convolve([1-s,s],[1-fr,fr])*g; a=np.zeros(M+4); a[0]=1; a[M:M+3]-=c; y=lfilter([1.],a,e); t=T(d)[:n]; y=y*np.minimum(t/.0008,1); y=filt(y,max(f*.7,60)); return fim(y/np.abs(y).max()*v,80)
def sino(k,v=1.,d=2.4,r=1.):
    "copo de cristal com aro de ouro: parciais inarmonicas, ataque macio"
    t=T(d); f=nota(k); return fim((anel(t,f*np.array([1,2.005,2.76,4.07,5.43,8.2]),np.array([1.1,.62,.42,.22,.13,.06])*r,[1.,.36,.42,.20,.13,.07])*.5+filt(ruido(len(t)),5000,15000)*np.exp(-t/.0016)*.22)*np.minimum(t/.0012,1)*v,80)
def estalo(v=1.):
    "estalo de dedos"
    t=T(.22); p=sum(np.where(t>=d,np.exp(-np.maximum(t-d,0)/s),0)*a for d,s,a in((0,.0016,.5),(.007,.0020,.55),(.0125,.017,1.))); n=ruido(len(t)); return fim((filt(n,1500,3400)*p*.62+filt(n,3400,11000)*p*np.exp(-t/.03)*.34+np.sin(2*pi*1720*t)*np.where(t>.0125,np.exp(-(t-.0125)/.010),0)*.25)*v)
def ganza(v=1.,d=.050): t=T(d+.05); return fim(filt(ruido(len(t)),6200,14500)*np.where(t<d*.45,(t/(d*.45))**1.6,np.exp(-(t-d*.45)/(d*.34)))*.42*v)
def bipe(k,d=.075,v=1.): "despertador digital"; t=T(d+.02); f=nota(k); x=np.sin(2*pi*f*t)+.33*np.sin(2*pi*3*f*t)+.12*np.sin(2*pi*5*f*t); return x*np.clip(t/.0025,0,1)*np.clip((d-t)/.006,0,1)*.4*v
def obturador(v=1.):
    "clique de camera: espelho sobe, cortina, espelho desce; e o assobio do flash carregando"
    t=T(.9); o=np.zeros(len(t))
    for d,a,g in((0,1.,1.),(.030,.75,1.5),(.088,.9,.8)): u=np.maximum(t-d,0); on=t>=d; o+=on*a*(filt(ruido(len(t)),1200*g,9500)*np.exp(-u/.0045)*.6+anel(u,np.array([690,1480,2740,4450])*g,np.array([.018,.012,.008,.005]),[.8,1.,.7,.4])*.24+np.sin(2*pi*118*u)*np.exp(-u/.022)*.5)
    w=np.sin(2*pi*np.cumsum(5200+2600*(1-np.exp(-t/.22)))/SR)*np.exp(-t/.26)*np.minimum(t/.05,1)*.022; return fim((o+w)*v,80)
def baque(f=95,v=1.,d=.12): t=T(.9); return fim((np.sin(2*pi*np.cumsum(f*(1+.9*np.exp(-t/.02)))/SR)*env(t,.001,d)+filt(ruido(len(t)),None,900)*np.exp(-t/.02)*.5)*v,60)
def pousa(v=1.): "ponta da pinca encosta"; t=T(.5); return fim((anel(t,np.array([3120,5010,7740,10800]),np.array([.10,.07,.045,.03]),[1.,.8,.5,.3])*.36+filt(ruido(len(t)),3500,14000)*np.exp(-t/.0012)*.5)*v,40)
def cilios(d,v=1.,taxa=26.): "bater de cilios: pincel de fios batendo no ar"; t=T(d); return forma(rosa(len(t))*5,lambda f,x:faixa(f,2100,1.0),512)*(.5+.5*np.sin(2*pi*taxa*t-pi/2))**1.5*np.sin(pi*np.clip(t/d,0,1))**.8*v
