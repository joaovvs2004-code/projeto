"Tempo, curvas, camera e revelacao de cor do filme HS Cortes. 30 qps, 90 BPM: 20 quadros por tempo."
import os; os.environ.setdefault('OPENCV_IO_ENABLE_OPENEXR','1')
import numpy as np
try: import cv2
except ImportError: cv2=None      # dentro do Blender
from math import *
W,H=1080,1920; OBT=.30     # meia abertura do obturador, em quadros
AZ=np.array([0x2a,0x66,0xff])/255.; lin=lambda c:np.where(np.asarray(c)<=.04045,np.asarray(c)/12.92,((np.asarray(c)+.055)/1.055)**2.4)
AZL=lin(AZ)
def cl(x,a=0.,b=1.): return np.clip(x,a,b)
def sm(a,b,x): t=cl((np.asarray(x,float)-a)/(b-a)); return t*t*(3-2*t)
def eo(x,p=3): return 1-(1-cl(x))**p
def ei(x,p=3): return cl(x)**p
def eio(x,p=3): x=cl(x); return np.where(x<.5,2**(p-1)*x**p,1-(2-2*x)**p/2)
def mola(t,w=.6,k=.12): t=np.asarray(t,float); return np.where(t<0,0,np.exp(-k*np.maximum(t,0))*np.cos(w*t))
def rot(eixo,a): c,s=cos(a),sin(a); return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1]])}[eixo]
def TR(p=(0,0,0),R=None,s=1.):
    M=np.eye(4); M[:3,:3]=(np.eye(3) if R is None else R)*s; M[:3,3]=p; return M
def ap(M,V): return V@M[:3,:3].T+M[:3,3]
def vibra(t,seed,f=1.): # ruido suave e deterministico
    q=np.random.default_rng(seed); return sum(sin(t*f*a+b) for a,b in zip(q.uniform(1.2,3.1,4),q.uniform(0,6.28,4)))/4
def tom(c,exp=1.):
    "linear -> tela (0..1): curva de filme que segura o matiz do cobalto e so clareia no brilho forte"
    c=np.maximum(c*exp,0); m=c.max(-1,keepdims=True)+1e-6; f=(m*(2.51*m+.03))/(m*(2.43*m+.59)+.14); f=np.clip(f,0,1)
    r=c/m; w=np.clip((m-1.3)/9.,0,1)**.7; r=r+(1-r)*w*np.array([.80,1.,1.])**1.0*np.concatenate([w**.55,np.minimum(1,w*1.25+.02*0),np.ones_like(w)],-1); o=np.clip(r*f,0,1); return np.where(o<=.0031308,o*12.92,1.055*o**(1/2.4)-.055)

def exr(p):
    import OpenEXR
    with OpenEXR.File(p) as f:
        c=f.channels(); c=c['RGBA'].pixels if 'RGBA' in c else np.stack([c[k].pixels for k in 'RGBA'],-1)
        return np.array(c,dtype=np.float32)
def npy(p): return np.load(p).astype(np.float32)
def sobre(b,a): "a (premultiplicado) sobre b"; k=a[...,3:]; o=b*(1-k)+a if b.shape[2]==4 else b*(1-k)+a[...,:3]; return o
