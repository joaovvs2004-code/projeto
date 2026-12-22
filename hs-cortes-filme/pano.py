"Capa sobre a cadeira: assenta, e em 400 e arrancada. Gera pano.npz com os vertices por quadro (360..FIM)."
import ctypes as C,sys,time
from comum import *
lib=C.CDLL('./libpano.so'); fp=np.ctypeslib.ndpointer(np.float32,flags='C'); ip=np.ctypeslib.ndpointer(np.int32,flags='C')
lib.passo.argtypes=[C.c_int,C.c_int,fp,fp,fp,fp,fp,ip,C.c_int,C.c_float,fp,C.c_int,C.c_int]+[C.c_float]*10+[C.c_int]
def caixa(c,h,r,R=np.eye(3)): return np.concatenate([np.float32(c),np.float32(R).ravel(),np.float32(h),[np.float32(r)]]).astype(np.float32)
def cadeira():
    B=TR((0,.262,.50),rot('x',(90-13)*pi/180)); H_=.62; L=[]
    def noB(c,h,r,ex=0): M=B@TR(c,rot('x',ex)); L.append(caixa(M[:3,3],h,r,M[:3,:3]))
    L.append(caixa((0,-.005,.52),(.285,.28,.085),.05)); noB((0,H_/2+.035,0),(.272,.325,.075),.05); noB((0,H_+.175,0),(.155,.078,.058),.045,8*pi/180)
    for s in(-1,1): L.append(caixa((s*.333,-.01,.60),(.048,.255,.165),.035))
    L.append(caixa((0,-.33,.31),(.205,.05,.12),.03,rot('x',16*pi/180))); L.append(caixa((0,-.565,.150),(.215,.125,.022),.012,rot('x',-9*pi/180))); L.append(caixa((0,-.45,.20),(.20,.12,.03),.02,rot('x',40*pi/180)))
    L.append(caixa((0,0,.22),(.11,.11,.22),.06)); L.append(caixa((0,0,.02),(.33,.33,.028),.02)); return np.stack(L)
NU,NV,ESP=107,157,.0145; PUXA=389.6
def simula(fim=408,quiet=False):
    Bx=cadeira(); u=(np.arange(NU)-(NU-1)/2)*ESP; w_=(np.arange(NV))*ESP; X=np.zeros((NV,NU,3),np.float32); X[...,0]=u[None]; g=np.random.default_rng(5)
    s=w_-.62; X[...,1]=(.46-s)[:,None]*1.0; X[...,2]=1.43+.004*g.normal(size=(NV,NU)); 
    # canto arredondado: os cantos nascem recolhidos, o caimento fica de capa e nao de toalha
    x=X.reshape(-1,3).copy(); v=np.zeros_like(x); m=np.ones(len(x),np.float32); vazio=np.zeros((0,3),np.float32); no=np.zeros(0,np.int32)
    par=dict(L=ESP); t0=time.time()
    def roda(n,sub,grav,arr,am,mu,pin=no,a0=vazio,a1=vazio,ac=1,cB=2e-5,cS=2e-6): lib.passo(NU,NV,x,v,m,np.ascontiguousarray(a0,np.float32),np.ascontiguousarray(a1,np.float32),pin,len(pin),ESP,Bx.ravel(),len(Bx),sub,1/30.,grav,arr,am,1e-8,cS,cB,mu,.007,0.,ac)
    for k in range(110): roda(1,14,9.8,2.5,1.2 if k<70 else 3.0,.35)
    if not quiet: print('assentou',round(time.time()-t0,1),x.min(0),x.max(0),flush=True)
    # ponto de pega: topo do encosto de cabeca
    top=np.array([.02,.40,1.385]); d=np.linalg.norm(x-top,axis=1); pin=np.where(d<.055)[0].astype(np.int32)
    if len(pin)<6: pin=np.argsort(d)[:30].astype(np.int32)
    P0=x[pin].copy(); c0=P0.mean(0); O=[]
    def pega(t):
        "beliscao, subida curta e arrancada por cima da lente"
        a=float(sm(372,389,t)); q=max(0.,t-PUXA); s=.120*q**1.75; sobe=.30*float(np.sin(min(1,s/1.0)*pi*.5)); desce=.72*float(sm(.7,3.9,s))+.12*max(0,s-3.9); r=c0+np.array([0,.0,.075])*a+np.array([.02*s,-s,sobe-desce]); k=1-.55*float(sm(PUXA-3,PUXA+3,t)); return (r+(P0-c0)*k).astype(np.float32)
    O.append(x.copy())      # O[k] = estado em t = 359.5+k
    for f in range(360,fim+1):
        for h in range(2):
            a=f-.5+.5*h; b=a+.5
            if f>=371: m[pin]=0; lib.passo(NU,NV,x,v,m,np.ascontiguousarray(pega(a)),np.ascontiguousarray(pega(b)),pin,len(pin),ESP,Bx.ravel(),len(Bx),28 if f>=386 else 16,1/60.,9.8,2.2 if f<386 else 1.4,3.0 if f<386 else .2,1e-8,2e-6,2e-5,.35 if f<386 else .06,.007,0.,1)
        O.append(x.copy())
    return np.stack(O),pin,time.time()-t0
if __name__=='__main__':
    O,pin,t=simula(); print(O.shape,round(t,1)); np.savez('pano.npz',V=O.astype(np.float32),pin=pin)
