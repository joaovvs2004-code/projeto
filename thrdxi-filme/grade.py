"""A camera chega a andar uma fileira de dominos por quadro: a grade parada pareceria tremer (efeito de roda de carro).
Aqui a grade ganha a exposicao longa que falta, so nas pecas deitadas, e as letras impressas continuam nitidas."""
import numpy as np,cv2
Z=np.load('anim.npz'); CAM,X=Z['cam'],Z['X']; W0,H0,D0=[float(v) for v in Z['dims']]; NC=8; W,H=1080,1920; OBT=.22; X0,X1,YB,ES=float(X[NC+1])-4,float(Z['XF'])+8,57.,21.6
_t=cv2.imread('art/cartaz1.png')[...,1].astype(np.float32); TINTA=cv2.resize(1-np.clip((_t-30)/200,0,1),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)      # 1 onde ha tinta
def camera(f,j):
    c=CAM[f,j]; e,a,u=c[:3],c[3:6],c[6:9]; F=a-e; F=F/np.linalg.norm(F); R=np.cross(F,u); R/=np.linalg.norm(R); U=np.cross(R,F); k=c[9]/36*H; return np.array([[k,0,W/2],[0,-k,H/2],[0,0,1.]])@np.stack([R,U,F]),e
def proj(f,j,P): A,e=camera(f,j); q=(P-e)@A.T; return q[:,:2]/q[:,2:],q[:,2]
def plano(f,j,z):
    "homografia: pixel da arte reduzida -> pixel da tela, no plano das pecas deitadas"
    A,e=camera(f,j); s=2/ES; M=np.array([[0,s,X0],[s,0,-YB],[0,0,z]]); M=M-np.outer(e,[0,0,1.]); return A@M
def ritmo(f):
    "por fileira visivel: altura na tela, quantas fileiras a camera anda por quadro, passo e velocidade em px"
    P=np.stack([X[NC+1:],0*X[NC+1:],0*X[NC+1:]+D0*1.5],1); a,z=proj(f,1,P); b0,_=proj(f,0,P); b1,_=proj(f,2,P); i=np.where((z[:-1]>0)&(a[:-1,1]>-80)&(a[:-1,1]<H+80)&(np.abs(a[:-1,0]-W/2)<1200))[0]
    if len(i)<3: return None
    p=a[i+1]-a[i]; v=(b1[i]-b0[i])/(2*OBT); n=np.linalg.norm(p,axis=1); o=np.argsort(a[i,1]); return a[i,1][o],(np.abs((v*p).sum(1))/n**2)[o],float(np.median(np.abs(p[:,1]))),float(np.median(np.abs(v[:,1])))
FORCA=.5      # mais que isso apaga os dominos
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,np.float32)-a)/(b-a),0,1))
def alisa(o,f):
    r=ritmo(f)
    if r is None: return o
    y,q,passo,vel=r; k=np.interp(np.arange(H),y,sm(.30,.50,q)).astype(np.float32)
    if k.max()<.02: return o
    m=sum(cv2.warpPerspective(TINTA,plano(f,j,D0*1.5),(W,H),flags=cv2.INTER_LINEAR|cv2.WARP_FILL_OUTLIERS) for j in range(3))/3; m=cv2.GaussianBlur(cv2.dilate(m,np.ones((19,13),np.uint8)),(0,0),3)
    nv=int(np.clip(9+2*OBT*vel,9,33))|1; pv=max(int(round(passo)),5); c=cv2.morphologyEx(o,cv2.MORPH_CLOSE,np.ones((nv,1),np.uint8)); c2=cv2.morphologyEx(c,cv2.MORPH_CLOSE,np.ones((1,9),np.uint8)); l=sm(.12,.34,cv2.GaussianBlur(c2[...,1],(0,0),5))*(1-np.clip(m*1.6,0,1)); lm=l[...,None]+1e-4
    med=lambda d,n:cv2.blur(d*lm,(1,n))/cv2.blur(l+1e-4,(1,n))[...,None]
    s=c2-med(c-o,pv)-med(c2-c,2*pv); w=(FORCA*l*k[:,None])[...,None]; return o*(1-w)+np.maximum(s,0)*w
