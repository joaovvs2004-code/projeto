"Texturas geradas por codigo: iris (polar), relevo da pele, grao de glitter, veias da esclera. Uso: tex.py iris|pele|ouro|veias"
import numpy as np,cv2,sys
from scipy.spatial import cKDTree
def ruido(H,W,sy,sx,seed,b=0.):
    "ruido periodico filtrado: sy,sx = tamanho tipico em pixels"
    g=np.random.default_rng(seed); F=np.fft.rfft2(g.normal(size=(H,W)).astype(np.float32)); fy=np.fft.fftfreq(H)[:,None]*sy; fx=np.fft.rfftfreq(W)[None]*sx; r=np.sqrt(fy*fy+fx*fx); w=np.exp(-(r*1.6)**2) if b==0 else r**b*np.exp(-(r*1.1)**2); w[0,0]=0; n=np.fft.irfft2(F*w,(H,W)); return (n/n.std()).astype(np.float32)
def ss(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def amostra(I,y,x): return cv2.remap(I,(x%I.shape[1]).astype(np.float32),np.clip(y,0,I.shape[0]-1.01).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
def iris():
    W,H=4096,768; t=((np.arange(H)+.5)/H)[:,None].astype(np.float32); th=(np.arange(W)/W*2*np.pi)[None].astype(np.float32); X=np.arange(W,dtype=np.float32)[None]+0*t; Y=np.arange(H,dtype=np.float32)[:,None]+0*th
    w=ruido(H,W,260,150,1)*7*(.3+t)+ruido(H,W,90,60,2)*2.2; f=[amostra(ruido(H,W,sy,sx,s,1.),Y,X+w*k) for sy,sx,s,k in((420,44,3,1.),(300,22,4,1.15),(200,12,5,1.3),(120,7,6,1.4))]
    fib=(1-np.abs(f[0])*.8)*.34+(1-np.abs(f[1])*.8)*.30+(1-np.abs(f[2])*.8)*.22+f[3]*.10; fib=(fib-fib.mean())/fib.std()
    col=.27+.030*ruido(H,W,900,330,7)+.018*ruido(H,W,900,120,8); u=t-col                      # colarete ondulado
    esp=np.clip(ruido(H,W,700,30,9)-.9,0,3)*ss(-.05,.15,u)*(1-ss(.62,.95,t)); cr=np.clip(ruido(H,W,120,95,10)-1.25,0,2)*np.exp(-((u-.10)/.13)**2)  # raios escuros e criptas
    sul=np.exp(-((((t-.60)/.085+.10*ruido(H,W,400,300,11))%1-.5)/.16)**2)*ss(.5,.62,t)*(1-ss(.88,.97,t))
    c=lambda *a:np.float32(a)
    def rampa(ps): r=np.empty((H,W,3),np.float32); ts=[p[0] for p in ps]; tt=np.clip(t+.022*fib+.02*ruido(H,W,500,200,12),0,1); [r.__setitem__((...,k),np.interp(tt,ts,[p[1][k] for p in ps])) for k in range(3)]; return r
    A=rampa([(0,c(.030,.012,.004)),(.035,c(.10,.036,.010)),(.10,c(.42,.150,.028)),(.24,c(.66,.270,.045)),(.34,c(.60,.262,.050)),(.55,c(.42,.190,.040)),(.74,c(.25,.118,.030)),(.88,c(.115,.058,.021)),(.955,c(.030,.017,.011)),(1,c(.014,.009,.008))])
    A*=np.exp(.34*fib)[...,None]; A*=np.exp(-.85*esp-1.5*cr-.22*sul)[...,None]; A*=(1+.16*ruido(H,W,330,420,13))[...,None]; A[...,1]*=1+.05*ruido(H,W,500,380,14); borda=np.exp(-(u/.022)**2); A*=(1+.45*borda)[...,None]
    pz=np.exp(-((t-.012)/.016)**2); A=A*(1-pz[...,None])+c(.055,.022,.010)*(1+.5*np.sin(th*96+3*ruido(H,W,900,300,15)))[...,None]*pz[...,None]
    h=.045*fib+.16*np.exp(-(u/.05)**2)-.20*cr-.07*sul-.05*esp+.10*ss(.30,.0,t); np.savez('tex_iris.npz',A=np.clip(A,0,1.2).astype(np.float32),h=h.astype(np.float32))
    n=1000; yy,xx=(np.mgrid[0:n,0:n]-n/2+.5)/(n/2)*6.0; r=np.hypot(xx,yy); tt=(r-2.2)/(5.9-2.2); ph=np.arctan2(yy,xx)%(2*np.pi); I=np.dstack([amostra(A[...,k],tt*H,ph/2/np.pi*W) for k in range(3)])*(tt>0)[...,None]*(tt<1)[...,None]; cv2.imwrite('v_iris.png',(np.clip(I*1.7,0,1)**(1/2.2)*255)[...,::-1])
def worley(n,cel,seed,L):
    "distancias F1 e F2 periodicas numa telha de L mm"
    g=np.random.default_rng(seed); m=int(L/cel); i,j=np.mgrid[0:m,0:m]; p=((np.stack([i,j],-1)+.5+g.uniform(-.46,.46,(m,m,2)))*L/m).reshape(-1,2); T=cKDTree(p,boxsize=L); q=(np.mgrid[0:n,0:n].reshape(2,-1).T+.5)*L/n; d,k=T.query(q,2,workers=1); return d[:,0].reshape(n,n).astype(np.float32),d[:,1].reshape(n,n).astype(np.float32),k[:,0].reshape(n,n)
def pele():
    n,L=2048,36.; px=n/L; q=lambda mm:mm*px
    a1,a2,_=worley(n,.62,1,L); b1,b2,_=worley(n,.30,2,L); f=lambda x,y,w:np.exp(-((y-x)/w)**2)
    h=-.030*f(a1,a2,.055)-.012*f(b1,b2,.032)+.010*np.clip(1-(a1/.36)**2,0,1); g=np.random.default_rng(3); m=950; p=g.uniform(0,L,(m,2)); T=cKDTree(p,boxsize=L); qd=(np.mgrid[0:n,0:n].reshape(2,-1).T+.5)*L/n; d,k=T.query(qd,1); rr=g.uniform(.055,.12,m)[k]; por=np.exp(-(d/rr)**2).reshape(n,n).astype(np.float32); h-=.055*por; h+=.018*ruido(n,n,q(2.2),q(2.2),4)+.008*ruido(n,n,q(.7),q(.7),5)+.0035*ruido(n,n,q(.12),q(.12),6)
    cor=1+.10*ruido(n,n,q(5),q(5),7)+.06*ruido(n,n,q(1.2),q(1.2),8)-.22*por; man=ruido(n,n,q(3.),q(3.),9); np.savez('tex_pele.npz',h=h.astype(np.float32),cor=cor.astype(np.float32),man=man,L=L)
    cv2.imwrite('v_pele.png',np.clip(128+h[:900,:900]*1600,0,255))
def ouro():
    n,L=1536,6.; a1,a2,k=worley(n,.085,11,L); g=np.random.default_rng(12); m=k.max()+1; t=g.uniform(-1,1,(m,2)); z=g.uniform(.2,1,m); w=ruido(n,n,30,30,13); h=.022*z[k]*np.clip(1-(a1/.062)**2,0,1)**.6+.004*w; np.savez('tex_ouro.npz',h=h.astype(np.float32),tx=t[k,0].astype(np.float32),ty=t[k,1].astype(np.float32),z=z[k].astype(np.float32),L=L); cv2.imwrite('v_ouro.png',np.clip(h[:900,:900]*9000,0,255))
def veias():
    n=1400; g=np.random.default_rng(21); M=np.zeros((n,n),np.float32)
    for _ in range(46):
        a=g.uniform(0,2*np.pi); r=g.uniform(.92,1.15); x=np.array([np.cos(a),np.sin(a)])*r; d=-x/np.linalg.norm(x); e=g.uniform(.6,1.5); pil=[(x,d,e,g.uniform(.25,.62),0)]
        while pil:
            x,d,e,l,nv=pil.pop(); q=np.arctan2(d[1],d[0]); P=[x.copy()]
            for _ in range(int(l/.012)):
                q+=g.normal(0,.20); alvo=np.arctan2(-x[1],-x[0]); q+=.06*np.sin(alvo-q); x=x+.012*np.array([np.cos(q),np.sin(q)]); P.append(x.copy())
                if nv<3 and g.random()<.055: pil.append((x.copy(),np.array([np.cos(q+g.choice([-1,1])*g.uniform(.4,.9)),np.sin(q+g.choice([-1,1])*g.uniform(.4,.9))]),e*.62,l*.5,nv+1))
            p=np.int32((np.array(P)*.5/1.1+.5)*n*16); C=np.zeros_like(M); cv2.polylines(C,[p.reshape(-1,1,2)],False,1.,max(1,int(round(e*1.6))),cv2.LINE_AA,4); M=np.maximum(M,cv2.GaussianBlur(C,(0,0),.9+.5*e)*min(1,.35+.45*e))
    np.savez('tex_veias.npz',m=(cv2.GaussianBlur(M,(0,0),1.1)+.6*cv2.GaussianBlur(M,(0,0),7)).astype(np.float32)); cv2.imwrite('v_veias.png',255-np.clip(M*255,0,255))
if __name__=='__main__': globals()[sys.argv[1]]()
