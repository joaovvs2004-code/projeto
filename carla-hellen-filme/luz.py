"procura degraus de luz: passo da media (tela inteira e em 4x3 blocos) muito acima dos passos vizinhos"
import cv2,numpy as np,os,sys
from multiprocessing import Pool
def m(t):
    p=f'q/{t:04d}.png'
    if not os.path.exists(p): return None
    i=cv2.imread(p,cv2.IMREAD_REDUCED_GRAYSCALE_8).astype(np.float32); h,w=i.shape; return np.array([i.mean()]+[i[a*h//4:(a+1)*h//4,b*w//3:(b+1)*w//3].mean() for a in range(4) for b in range(3)])
if __name__=='__main__':
    with Pool(2) as p: M=p.map(m,range(522),8)
    D={t:np.abs(M[t]-M[t-1]) for t in range(1,522) if M[t] is not None and M[t-1] is not None}; ac=0
    for t in D:
        v=[D[u] for u in range(t-5,t+6) if u in D and u!=t]
        if len(v)<4: continue
        z=np.median(v,0); g=D[t][0]>2.5*z[0]+3; b=(D[t][1:]>3*z[1:]+9).any()
        if g or b: ac+=1; print('quadro',t,'tela %.1f (vizinhos %.1f)'%(D[t][0],z[0]),' bloco max %.1f'%D[t][1:].max())
    print('medidos',len(D),'acusados',ac)
