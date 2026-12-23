"""Acabamento do filme THRDXI: curva de cor, brilho, vinheta, grao e o final com o cursor piscando. Uso: monta.py '<quadros>' saida.png colunas largura"""
import sys,os,numpy as np,cv2; from cor import exr,tom; from math import *; import grade
W,H,FIM=1080,1920,432; ULT=327; YY,XX=np.mgrid[0:H,0:W].astype(np.float32); bl=lambda a,s:cv2.GaussianBlur(a,(0,0),s); bl_=lambda a:cv2.GaussianBlur(a,(0,0),sigmaX=34,sigmaY=26); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
VIN=(1-.30*sm(.70,1.38,np.sqrt(((XX-W/2)/(W/2))**2*.55+((YY-H/2)/(H/2))**2*.75)))[...,None].astype(np.float32); _C={}
PISCA=[(336,352),(368,384),(400,416)]      # cursor apagado, no compasso
def arq(f): return f'k1/{f:04d}.exr' if f<=ULT else ('kz/0327.exr' if any(a<=f<b for a,b in PISCA) else 'k1/0327.exr')
def base(f):
    "imagem linear do quadro; depois do ultimo render vale o quadro parado, com ou sem cursor"
    p=arq(f)
    if f<ULT: return np.nan_to_num(exr(p)[...,:3])
    if p not in _C: _C[p]=np.nan_to_num(exr(p)[...,:3])
    return _C[p]
def horizonte(o,k,c=.0045):
    "funde no preto a linha do horizonte do chao; so mexe no que e mais escuro que c"
    L=np.minimum(o,c); q=bl_(cv2.resize(L,(W//4,H//4),interpolation=cv2.INTER_AREA)); return o+(cv2.resize(q,(W,H),interpolation=cv2.INTER_LINEAR)-L)*k
def tinta(s,k):
    "tinta do cartaz mais preta (k 0..1), sem mexer na lima"
    l=s.max(-1,keepdims=True); m=np.clip((l-.09)/.91,0,1)**1.12; return s*(1-k+k*m/np.maximum(l,1e-4))
def quadro(f):
    o=np.clip(base(f),0,60)
    if f<60: o=horizonte(o,1-float(sm(48,60,f)))
    if 146<f<276: o=grade.alisa(o,f)
    if f>300:      # aproximacao lenta, sem parar no final
        k=1+.032*float(sm(300,FIM+60,f)); o=cv2.warpAffine(o,np.float32([[k,0,540*(1-k)],[0,k,900*(1-k)]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    b=np.minimum(np.maximum(o-.82,0),8); q=cv2.resize(b,(W//4,H//4),interpolation=cv2.INTER_AREA); g=bl(q,4)*.5+bl(q,14)*.32+bl(q,44)*.18; o=np.maximum(o+cv2.resize(g,(W,H),interpolation=cv2.INTER_LINEAR)*.13,0)
    s=tom(o*VIN); s[...,2]-=.30*np.maximum(np.minimum(s[...,0],s[...,1])-s[...,2],0); s=tinta(s,float(sm(196,214,f))) if f>196 else s; n=np.random.default_rng(f*7+3).normal(0,1,(H,W)).astype(np.float32); n=n*.75+bl(n,1.1)*1.1; l=s.mean(-1,keepdims=True); s=s+n[...,None]*.012*(.35+.65*np.sqrt(np.clip(l*(1-l)*4,0,1)))
    return np.clip(s,0,1).astype(np.float32)
if __name__=='__main__':
    fs=eval(sys.argv[1]); n=int(sys.argv[3]); w=int(sys.argv[4]); L=[cv2.resize(quadro(f),(w,w*16//9),interpolation=cv2.INTER_AREA) for f in fs]
    while len(L)%n: L.append(L[-1]*0)
    cv2.imwrite(sys.argv[2],(np.vstack([np.hstack(L[i:i+n]) for i in range(0,len(L),n)])[...,::-1]*255).astype(np.uint8))
