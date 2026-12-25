"Sons da trilha do filme 2 da THRDXI, todos sintetizados aqui. 120 BPM (15 quadros por tempo). nota(0) = la 110 Hz"
import sys,re,subprocess,numpy as np,soundfile as sf,pedalboard as pb
from scipy.signal import butter,sosfilt,fftconvolve,stft,istft,lfilter,resample_poly
from scipy.ndimage import minimum_filter1d
SR=48000; FPS=30.; FIM=589; N=int(FIM/FPS*SR)+2*SR; pi=np.pi; G=np.random.default_rng(11)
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
BUS={k:np.zeros((2,N)) for k in('bat','baixo','mus','sinos','foley','fx','sala','placa')}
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
def sino(k,v=1.,d=2.4,r=1.):
    t=T(d); f=nota(k); return fim((anel(t,f*np.array([1,2.005,2.76,4.07,5.43,8.2]),np.array([1.1,.62,.42,.22,.13,.06])*r,[1.,.36,.42,.20,.13,.07])*.5+filt(ruido(len(t)),5000,15000)*np.exp(-t/.0016)*.22)*np.minimum(t/.0012,1)*v,80)
def baque(f=95,v=1.,d=.12): t=T(1.2); return fim((np.sin(2*pi*np.cumsum(f*(1+.9*np.exp(-t/.02)))/SR)*env(t,.001,d)+filt(ruido(len(t)),None,900)*np.exp(-t/.02)*.5)*v,60)
def tecla(v=1.,peso=1.,tom=0):
    "tecla mecanica que solta uma letra de pedra: clique, corpo e baque"
    t=T(.42); c=filt(ruido(len(t)),2600,9000)*(np.exp(-t/.0018)+.45*np.where(t>.021,np.exp(-(t-.021)/.0022),0))*.55; p=anel(t,np.array([410,690,1130,1870,2650])*2**(tom/24),np.array([.055,.040,.028,.018,.010]),[1.,.8,.7,.45,.3])*.20; b=np.sin(2*pi*np.cumsum(88*(1+1.1*np.exp(-t/.012)))/SR)*env(t,.0008,.060*peso)*.95*peso; return fim((c+p+b)*v,30)
def impacto(v=1.,f=44,d=.55,brilho=1.):
    "porta de cofre caindo num chao de pedra"
    t=T(2.6); s=np.sin(2*pi*np.cumsum(f*(1+3.2*np.exp(-t/.045)))/SR)*env(t,.001,d); n=filt(ruido(len(t)),60,1400)*np.exp(-t/.055)*.9+filt(ruido(len(t)),1400,9000)*np.exp(-t/.020)*.55*brilho; r=anel(t,np.array([131,211,343,517,811,1290]),np.array([.5,.42,.30,.22,.15,.09]),[1.,.8,.6,.5,.35,.2])*.16; return fim(np.tanh((s*1.25+n+r)*1.5)*.75*v,120)
def chuva_letras(d,dens,f0,f1,g=1.,seed=1):
    "milhares de letrinhas de pedra batendo: dens(u) batidas por segundo, tom sobe de f0 a f1"
    r=np.random.default_rng(seed); n=int(d*SR); o=np.zeros((2,n+SR//4)); t=T(.055); x=0.
    G_=[filt(r.normal(0,1,len(t)),1200*k,min(6500*k,20000))*np.exp(-t/.0035)*.5+anel(t,np.array([900,1610,2480])*k,np.array([.014,.009,.006]),[1.,.7,.5])*.30 for k in np.linspace(.55,1.9,14)]
    while True:
        u=x/d; q_=max(dens(u),1.); x+=r.exponential(1/q_)
        if x>=d: break
        k=np.clip((f0+(f1-f0)*(x/d)+r.normal(0,.12))*13,0,13); a=G_[int(k)]*r.uniform(.15,1.)**2; p=r.uniform(-.9,.9); i=int(x*SR); o[0,i:i+len(a)]+=a*np.sqrt(.5-p/2); o[1,i:i+len(a)]+=a*np.sqrt(.5+p/2)
    return o*g
def metais(ks,d,ab=.10,lp0=300,lp1=2600,v=1.):
    "metais de cinema: serras juntas, filtro que abre"
    t=T(d+.7); o=np.zeros((2,len(t)))
    for k in ks:
        for c in(0,1):
            for de in(-.07,.0,.08): f=nota(k+de*(1 if c else -1))*(1+.0025*np.sin(2*pi*5.1*t+k)); o[c]+=(2*((np.cumsum(f)/SR+G.random())%1)-1)*.11
    e=np.minimum(t/ab,1)**1.3*np.where(t>d,np.exp(-(t-d)/.22),1); return np.stack([forma(x,lambda f,u:1/(1+(f/(lp0+(lp1-lp0)*np.clip(u/max(ab*1.6,.05),0,1)*np.exp(-np.maximum(u-ab*2,0)/1.6)))**4),2048)*e for x in o])*v
def coro(ks,d,ab=.5,v=1.):
    "vozes: serras com formantes de 'a'"
    t=T(d+1.); o=np.zeros((2,len(t)))
    for k in ks:
        for c in(0,1):
            for de in(-.10,.03,.12): f=nota(k+de*(1 if c else -1))*(1+.004*np.sin(2*pi*(4.6+de)*t+k*c)); o[c]+=(2*((np.cumsum(f)/SR+G.random())%1)-1)*.10
    e=np.minimum(t/ab,1)**1.4*np.where(t>d,np.exp(-(t-d)/.4),1); return np.stack([forma(x,lambda f,u:faixa(f,720,.33)+.62*faixa(f,1180,.28)+.22*faixa(f,2700,.30)+.35*faixa(f,260,.5),2048)*e for x in o])*2.4*v
def dente(tom=0,v=1.):
    "um dente da engrenagem encaixa no outro"
    t=T(.16); k=2**(tom/12); return fim((anel(t,np.array([1180,1930,3150,4720])*k,np.array([.040,.028,.018,.010]),[1.,.8,.55,.35])*.30+filt(ruido(len(t)),3200,11000)*np.exp(-t/.0016)*.35)*v,20)
def garra(v=1.,k=1.,d=1.):
    "peca de metal do tamanho de um predio travando no lugar"
    t=T(3.); f=np.array([61,97,143,219,331,487,742,1130,1710])*k; r_=anel(t,f,np.array([1.1,.95,.8,.62,.46,.33,.22,.14,.09])*d,[.8,1.,.9,.8,.62,.5,.36,.25,.16])*.20; b=np.sin(2*pi*np.cumsum(41*(1+2.6*np.exp(-t/.05)))/SR)*env(t,.001,.42); n=filt(ruido(len(t)),120,2600)*np.exp(-t/.030)*.9+filt(ruido(len(t)),2600,11000)*np.exp(-t/.010)*.5
    return fim(np.tanh((b*1.15+r_*1.3+n)*1.5)*.76*v,200)
def passa(d,pico,dt,v=1.):
    "engrenagem passando rente: ar que incha, cortado pelos dentes (dt por segundo), com o tom caindo na passagem"
    t=T(d); u=t/d; e=np.where(u<pico,(u/pico)**2.6,np.maximum(1-(u-pico)/(1-pico),0)**2.2); fc=520*np.where(u<pico,1.25,1.25-.65*np.clip((u-pico)*5,0,1)); am=.45+.55*np.abs(np.sin(pi*dt*t))**.7; return np.tanh(forma(rosa(len(t))*7,lambda f,x:faixa(f,np.interp(x,t[::256],fc[::256]),.75)+.5*faixa(f,120,.6),1024)*am*e*1.2)*v
def estalo(v=1.):
    "estalo de dedos"
    t=T(.22); p=sum(np.where(t>=d,np.exp(-np.maximum(t-d,0)/s),0)*a for d,s,a in((0,.0016,.5),(.007,.0020,.55),(.0125,.017,1.))); n=ruido(len(t)); return fim((filt(n,1500,3400)*p*.62+filt(n,3400,11000)*p*np.exp(-t/.03)*.34+np.sin(2*pi*1720*t)*np.where(t>.0125,np.exp(-(t-.0125)/.010),0)*.25)*v)
def ganza(v=1.,d=.050): t=T(d+.05); return fim(filt(ruido(len(t)),6200,14500)*np.where(t<d*.45,(t/(d*.45))**1.6,np.exp(-(t-d*.45)/(d*.34)))*.42*v)
# ---------------- medida e teto do master
def lufs(p): r=subprocess.run(['ffmpeg','-hide_banner','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; z=r[r.rindex('Summary'):]; return float(re.search(r'I:\s+(-?[\d.]+)',z)[1]),float(re.search(r'LRA:\s+(-?[\d.]+)',z)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',z)[1])
def teto(x,db=-1.7):
    p=np.abs(resample_poly(x,4,1,axis=1)).max(0)[:x.shape[1]*4].reshape(-1,4).max(1); g=np.minimum(1,dB(db)/np.maximum(p,1e-9)); w=int(.003*SR); g=minimum_filter1d(g,2*w+1); r=np.exp(-1/(SR*.070)); o=np.empty(len(g)); a=1.
    for k,v in enumerate(g.tolist()): a=v if v<a else v+(a-v)*r; o[k]=a
    ke=np.hanning(w+2); return x*np.convolve(np.pad(o,w,mode='edge'),ke/ke.sum(),'same')[w:-w]
