"""Composicao do filme 2: fundo cobalto, letreiro atras, cabeca na frente, chamada sobre a capa. Uso: monta2.py pasta_quadros '<quadros>' saida.png [colunas]"""
import sys,os,numpy as np,cv2; from comum import *; import texto2 as T; from cena2 import cor_fundo,le
YY,XX=np.mgrid[0:H,0:W].astype(np.float32); bl=lambda a,s:cv2.GaussianBlur(a,(0,0),s); BR=np.array([1.75,1.88,2.05],np.float32); _BG=cor_fundo(W,H).astype(np.float32)
_V=(1-.20*sm(.72,1.35,np.sqrt(((XX-W/2)/(W/2))**2*.55+((YY-H/2)/(H/2))**2*.75)))[...,None].astype(np.float32)
def bl4(a,s): q=cv2.resize(a,(W//4,H//4),interpolation=cv2.INTER_AREA); return cv2.resize(bl(q,s/4),(W,H),interpolation=cv2.INTER_LINEAR)
def desloca(a,dx,dy): return cv2.warpAffine(a,np.float32([[1,0,dx],[0,1,dy]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def compoe(a,f):
    if a.shape[0]!=H: a=cv2.resize(a,(W,H),interpolation=cv2.INTER_CUBIC)
    a=np.clip(a,0,40); al=np.clip(a[...,3],0,1); m,y=T.mascara(f); tx=np.zeros((H,W),np.float32); tx[y:y+len(m)]=m; o=_BG*(1-tx[...,None])+BR*tx[...,None]
    sh=desloca(bl4(al,34),-34,46)*.50+desloca(bl4(al,12),-12,16)*.26; o=o*(1-np.clip(sh,0,.80)[...,None]*np.array([1.,.94,.80],np.float32)); o=o*(1-al[...,None])+a[...,:3]
    r=T.rodape(f)
    if r.max()>0: s=desloca(bl4(r,10),0,5)*.45; o=o*(1-np.clip(s,0,.6)[...,None]); o=o*(1-r[...,None])+BR*r[...,None]
    b=np.minimum(np.maximum(o-1.35,0),10); q=cv2.resize(b,(W//4,H//4),interpolation=cv2.INTER_AREA); g=bl(q,5)*.55+bl(q,18)*.45; o=o+cv2.resize(g,(W,H),interpolation=cv2.INTER_LINEAR)*.10*np.array([.75,.90,1.25],np.float32)
    s=tom(o*_V); n=np.random.default_rng(int(f*4)*7+3).normal(0,1,(H,W)).astype(np.float32); n=n*.75+bl(n,1.1)*1.1; l=s.mean(-1,keepdims=True); return np.clip(s+n[...,None]*.011*(.35+.65*np.sqrt(np.clip(l*(1-l)*4,0,1))),0,1).astype(np.float32)
if __name__=='__main__':
    d=sys.argv[1]; fs=eval(sys.argv[2]); n=int(sys.argv[4]) if len(sys.argv)>4 else len(fs); L=[cv2.resize(compoe(le(d,g if isinstance(g,(int,float)) else g[0]),g if isinstance(g,(int,float)) else g[1]),(540,960),interpolation=cv2.INTER_AREA) for g in fs]
    while len(L)%n: L.append(L[-1]*0)
    cv2.imwrite(sys.argv[3],(np.vstack([np.hstack(L[i:i+n]) for i in range(0,len(L),n)])[...,::-1]*255).astype(np.uint8))
