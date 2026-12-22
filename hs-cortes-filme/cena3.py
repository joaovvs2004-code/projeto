"Cena 3 (160-279): espuma branca sobre esmalte cobalto. A navalha desce entre 198 e 236 e deixa BARBA em relevo. Vista de cima: x direita, y cima, z para a camera."
import sys,os,time
from comum import *
X0,X1,Y0,Y1=-1.24,1.24,-2.14,2.14; NX,NY=640,1104      # malha
ESC=1.2; rad_=lambda d:d*pi/180
def e1(t): return 2.55-5.1*eio((np.asarray(t,float)-195.5)/22,1.6)          # passada 1: desce pela esquerda
def e2(t): return -2.6+7.6*ei((np.asarray(t,float)-216.5)/24.5,1.45)        # passada 2: sobe pela direita e sai com o cabo
INCL=.07; TROCA=217.
def pose(t,f):
    v=vibra(t,3,1.5)
    if f<TROCA: return TR((.02+.30*ESC,float(e1(t))+.02,.075+.003*v),rot('z',-atan(INCL)+.02*vibra(t,7,.35))@rot('y',pi)@rot('x',rad_(24)),ESC)@TR((0,.20,0))
    return TR((-.02-.30*ESC,float(e2(t))-.02,.075+.003*v),rot('z',-atan(INCL)+.02*vibra(t,9,.35))@rot('x',pi)@rot('x',rad_(24)),ESC)@TR((0,.20,0))
def cam(t): p=.16*float(sm(196,285,t)); k=max(0.,(t-243)/37)**1.7; a=rad_(-15)*k; z=5.55-p+.13*k; return (z*sin(a),-.55+.10*p,z*cos(a)),(0,-.02,0),(0,1,0)      # depois da navalha a camera arqueia e acelera ate o corte do 280
LENS=52.
def luzes(t): th=rad_(142.43-104.86*float(sm(239,277,t))); return [((3.28*cos(th),3.28*sin(th),1.45-.45*float(sm(239,262,t))),(0,0,0),.75,82*(1+.42*float(sm(244,272,t))),(1,.985,.96),1.0),((2.6,-1.4,1.25),(0,0,0),.8,20,(.22,.45,1),1.6),((.4,-2.6,2.6),(0,0,0),1.2,18,(.62,.78,1),.8)]
def ruido2(sh,cel,seed):
    g=np.random.default_rng(seed); a=g.normal(size=(sh[0]//cel+3,sh[1]//cel+3)).astype(np.float32); return cv2.resize(a,(sh[1],sh[0]),interpolation=cv2.INTER_CUBIC)
def prepara():
    import letras; E=type('E',(),{})(); xs=np.linspace(X0,X1,NX,dtype=np.float32); ys=np.linspace(Y0,Y1,NY,dtype=np.float32); E.x,E.y=np.meshgrid(xs,ys); sh=(NY,NX); wx=X1-X0; wy=Y1-Y0
    m=letras.mascara('BARBA',NX,NY,NX/2,NY/2,NX*1.90/wx,alt=NY*2.70/wy,f='c560_62.ttf',estica=1.,track=.06)[::-1].copy(); dx=wx/(NX-1); E.dx=dx
    # borda irregular e topo abaulado: distancia ate a borda
    j=.0050*ruido2(sh,16,3)+.0022*ruido2(sh,6,4); d=cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5)*dx-cv2.distanceTransform((m<=.5).astype(np.uint8),cv2.DIST_L2,5)*dx+j*.55; E.d=d
    # textura da espuma: pinceladas largas, picos e bolhas finas
    def risco(ang,cx,cy,seed):          # ruido esticado e girado: marca de pincel
        g=np.random.default_rng(seed); n=int(hypot(*sh))+8; a=cv2.resize(g.normal(size=(n//cy+3,n//cx+3)).astype(np.float32),(n,n),interpolation=cv2.INTER_CUBIC); M=cv2.getRotationMatrix2D((n/2,n/2),ang,1); return cv2.warpAffine(a,M,(n,n),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)[(n-sh[0])//2:(n-sh[0])//2+sh[0],(n-sh[1])//2:(n-sh[1])//2+sh[1]]
    wv=6*np.stack([ruido2(sh,150,40+i) for i in range(4)]); wv=np.exp(wv-wv.max(0)); wv/=wv.sum(0); st=sum(w*(risco(a_,9,130,50+i)*.62+risco(a_,22,190,60+i)) for i,(w,a_) in enumerate(zip(wv,(28,-34,72,-8))))
    E.tx=.0105*st+.024*ruido2(sh,75,11)+.009*ruido2(sh,30,12)*(ruido2(sh,60,15)>.2)+.0016*ruido2(sh,4,13)+.0009*ruido2(sh,2,14); E.tx=cv2.GaussianBlur(E.tx.astype(np.float32),(0,0),1.0)
    r=np.sqrt(cl(1-(1-cl(d/.075))**2)); E.hl=(r*(.150+E.tx*.85)).astype(np.float32); E.hf=(.165+E.tx).astype(np.float32); E.res=(np.maximum(0,ruido2(sh,9,21)-1.55)*.012*(d>-.35)).astype(np.float32)
    # triangulos
    i=np.arange(NX*NY).reshape(NY,NX); a,b,c,e=i[:-1,:-1].ravel(),i[:-1,1:].ravel(),i[1:,1:].ravel(),i[1:,:-1].ravel(); E.tri=np.concatenate([np.stack([a,b,c],1),np.stack([a,c,e],1)]).astype(np.int32); E.rn=ruido2(sh,12,30); E.rn2=ruido2(sh,5,31); return E
def incha(t):      # 0..~1: a espuma cresce a cada batida e balanca antes de assentar
    return sum(g*(1-exp(-(t-b)/3.6)*cos(2*pi*(t-b)/10.5)) for b,g in ((240,.28),(260,.42),(270,.30)) if t>b)
def altura(E,t):
    "espuma no instante t: inteira, raspada na esquerda (acima de e1) e na direita (abaixo de e2); um rolo se junta na frente do fio"
    if t<196: return E.hf.copy()
    xm=.012*E.rn+.006*E.rn2; esq=cl(.5-(E.x-xm)/.030); y1=E.y-(e1(t)-INCL*E.x); y2=(e2(t)-INCL*E.x)-E.y
    def faixa(y,ac,lado): u=-y; g_=lado*(u>-.02); return cl(y/.030+.5),ac*(np.exp(-((u-.075)/.060)**2)*(1+.40*E.rn+.14*E.rn2)+.35*np.exp(-np.maximum(u,0)/.20))*g_
    q1,r1=faixa(y1,.085*float(sm(197,203,t)),esq); q2,r2=faixa(y2,.085*float(sm(217,223,t))*(t>=TROCA),1-esq); q2=q2*(t>=TROCA)
    q=q1*esq+q2*(1-esq); pr=E.hf+r1+r2; g=incha(t); hl=E.hl if g==0 else (np.sqrt(cl(1-(1-cl((E.d+.021*g)/(.075+.012*g)))**2))*(.150*(1+.30*g)+E.tx*.85)).astype(np.float32); dep=np.where(hl>.004,hl,E.res); tau=np.where(E.x<0,np.maximum(y1,0),np.maximum(y2,0))/.16; dep=dep*(1+.10*np.exp(-tau*.35)*np.cos(tau*.9)*(E.hl>.01)); return (pr*(1-q)+dep*q).astype(np.float32)
def malha(E,h):
    V=np.stack([E.x,E.y,h],-1); gx=np.gradient(h,E.dx,axis=1); gy=np.gradient(h,E.dx,axis=0); N=np.stack([-gx,-gy,np.ones_like(h)],-1); N/=np.linalg.norm(N,axis=-1,keepdims=True); return V.reshape(-1,3).astype(np.float32),N.reshape(-1,3).astype(np.float32)
def quadro(E,f,W_,H_,S,th=4):
    # altura em f-.22: a espuma cede no inicio da exposicao, sem vao entre o fio e o rolo
    import fio; t0,t1=f-OBT,f+OBT; h=altura(E,f-.22); V,N=malha(E,h); O=np.load('ocl.npz'); ocl=None
    if 194<f<242: ocl=dict(V0=ap(pose(t0,f),O['nav_V']),V1=ap(pose(t1,f),O['nav_V']),tri=O['nav_T'])
    # base esmaltada: rastro umido some aos poucos
    TW,TH=620,1070; g=np.random.default_rng(6); T=np.zeros((TH,TW,8),np.float32); T[...,:3]=(.012,.088,.86); mo=np.zeros((TH,TW)); st=cv2.resize(g.normal(size=(1,TW//5)).astype(np.float32),(TW,TH),interpolation=cv2.INTER_CUBIC); T[...,3]=.34-.10*mo; T[...,4]=.026; T[...,5]=np.gradient(st,axis=1)*.05*mo
    lz=[fio.luz(*l) for l in luzes(f)]; com=dict(ocl=ocl,SM=2048,cen=(0,0,.05),raio=2.75,bias=.012,th=th); cm0,cm1=cam(t0),cam(t1); fo=float(np.linalg.norm(np.subtract(*cam(f)[:2])))-.10; ma=dict(V0=V,N=N,C=np.zeros_like(V),tri=E.tri,spec=.028,rough=.42)
    # luz espalhada dentro da espuma: irradiancia por vertice, borrada em duas escalas
    q=fio.monta(64,64,14,cm0,cm1,LENS,fo,0,None,None,None,lz,malha=ma,**com); I=fio.irradia(q,V,N).reshape(NY,NX,3); hh=(h>.02).astype(np.float32); W1=cv2.GaussianBlur(hh,(0,0),4)+1e-3; a=cv2.GaussianBlur(I*hh[...,None],(0,0),5)/W1[...,None]; W2=cv2.GaussianBlur(hh,(0,0),13)+1e-3; b=cv2.GaussianBlur(I*hh[...,None],(0,0),13)/W2[...,None]
    oc=np.clip(1+(cv2.GaussianBlur(h,(0,0),5)-h)*-11,.42,1.10)*np.clip(1+(cv2.GaussianBlur(h,(0,0),18)-h)*-3.2,.55,1.1); C=(.50*I+.32*a+.18*b)*.3183*np.array([.93,.94,.95])+oc[...,None]*np.array([.150,.168,.205]); base=np.array([.012,.088,.86]); C=np.where((h>.006)[...,None],C,0).astype(np.float32)
    V[:,2]=np.where(h.ravel()>.006,V[:,2],-.03); ma=dict(ma,V0=V,C=C.reshape(-1,3))
    return fio.render(W_,H_,S,cm0,cm1,LENS,fo,.016,None,None,None,lz,malha=ma,base=dict(tex=T,RD=0,ext=(X0,X1,Y0,Y1),amb=(.10,.14,.20)),env=((.10,.17,.40),(.02,.04,.12)),fundo=(0,0,0),**com)
if __name__=='__main__':
    fs=eval(sys.argv[1]); W_,H_,S=[int(x) for x in sys.argv[2:5]]; out=sys.argv[5]; os.makedirs(out,exist_ok=True); E=prepara()
    for f in fs:
        if os.path.exists(f'{out}/{f:04d}.npy'): continue
        t=time.time(); b=quadro(E,f,W_,H_,S); np.save(f'{out}/{f:04d}.npy',b.astype(np.float16)); print('q',f,round(time.time()-t,1),flush=True)
