"""Narracao do filme 2 da THRDXI: trata voz.wav, abaixa a trilha so enquanto ela fala e junta ao video pronto.
python narra.py   ->   narrado.wav e thrdxi-2-narrado.mp4 (a imagem e copiada, nao recodificada)"""
from som import *
from falas import FALAS
GRAVE=(9,8)                                                                     # desce 2 semitons (fala 12% mais lenta)
ENTER=[48.6,108.6,228.6,348.6,423.6,468.6,476.1,479.9,483.6,487.4,491.1,498.6]  # golpes da imagem: aqui a trilha nao abaixa

v,sr=sf.read('voz.wav'); v=v if v.ndim==1 else v.mean(1); v=resample_poly(v,SR//sr,1); v=resample_poly(v,*GRAVE); esc=GRAVE[0]/GRAVE[1]
assert all(p[2]+(p[1]-p[0])*esc<=n[2] for p,n in zip(FALAS,FALAS[1:])),'uma frase entra em cima da outra'
eq=pb.Pedalboard([pb.HighpassFilter(58),pb.LowShelfFilter(130,2.5,.7),pb.PeakFilter(290,-2.5,.9),pb.PeakFilter(3300,3.5,.8),pb.HighShelfFilter(7500,2.5,.7),pb.Compressor(-24,3.2,4,90)])
tr,_=sf.read('trilha.wav'); tr=np.pad(tr.T,((0,0),(0,N-len(tr))))
r_=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9); banda=lambda x:filt(x,300,4500)   # a faixa que faz entender a fala
seco=np.zeros(N); fala=np.zeros(N); FOLGA=10.
for a,b,t,g in FALAS:
    x=v[int(a*esc*SR):int(b*esc*SR)].copy(); n=len(x); r=int(.012*SR); x[:r]*=np.linspace(0,1,r); x[-3*r:]*=np.linspace(1,0,3*r)
    x=eq(np.pad(x,(0,2400)).astype(np.float32),SR)[:n].astype(float); e=np.sqrt(np.convolve(x**2,np.ones(1440)/1440,'same')); x*=dB(-17+g)/np.sqrt((x[e>e.max()*.12]**2).mean())
    x=np.tanh(x*1.7)/1.7*1.06                                                   # um pouco de saturacao: o grave aparece no alto-falante do celular
    i=int(t*SR); seco[i:i+n]+=x; fala[i:i+n]=np.clip(FOLGA-r_(banda(x))+r_(banda(tr[0])[i:i+n]),3,14)      # quantos dB a trilha abaixa nesta frase
sala=rever(np.stack([seco]*2),ir(.35,.004,9000,21))*dB(-19); placa=np.stack([filt(c,260,6500) for c in rever(np.stack([seco]*2),ir(1.7,.018,7000,22))])*dB(-21)
voz=np.stack([seco]*2)+sala+placa

def rampa(alvo,sobe,desce,antes):                                               # curva que chega antes da fala e solta devagar
    alvo=np.concatenate([alvo[int(antes*SR):],np.zeros(int(antes*SR))]); o=np.empty(N//48+1); a=0.; cs,cd=np.exp(-1/(1000*sobe)),np.exp(-1/(1000*desce))
    for k,x in enumerate(alvo[::48][:len(o)]): a=x+(a-x)*(cs if x>a else cd); o[k]=a
    return np.interp(np.arange(N),np.arange(len(o))*48,o)
ab=rampa(fala,.030,.16,.07); livre=np.ones(N)
for f in ENTER: i=q(f); d=np.arange(-int(.02*SR),int(.22*SR)); j=i+d; ok=(j>=0)&(j<N); livre[j[ok]]=np.minimum(livre[j[ok]],np.clip(np.maximum(-d/(.02*SR),d/(.22*SR)),0,1)[ok])
ab=ab*livre
from scipy.signal import sosfiltfilt
bx=lambda x,f:sosfiltfilt(butter(2,f,'low',fs=SR,output='sos'),x,axis=1)
gr=bx(tr,180); ag=tr-bx(tr,5500); md=tr-gr-ag
s=gr*dB(-.45*ab)+md*dB(-ab)+ag*dB(-.6*ab)+voz
i=q(FIM); cau=np.ones(N); cau[q(570):i]=np.linspace(1,0,i-q(570))**1.5; cau[i:]=0; gan=0.
for _ in range(3): o=teto(s*dB(gan))*cau; sf.write('narrado.wav',o[:,:i].T,SR,'PCM_24'); L=lufs('narrado.wav'); gan+=-14.0-L[0]
print('LUFS %.1f LRA %.1f pico %.1f dBTP'%L)
for a,b,t,g in FALAS:
    k=slice(int(t*SR),int((t+(b-a)*esc)*SR)); V,R=r_(banda(voz[0])[k]),r_(banda((s-voz)[0])[k]); print('%5.2f-%5.2f s  voz %.1f  trilha %.1f  folga %.1f dB'%(t,t+(b-a)*esc,V,R,V-R))
subprocess.run('ffmpeg -y -v error -i thrdxi-2.mp4 -i narrado.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -movflags +faststart thrdxi-2-narrado.mp4',shell=True,check=True)
