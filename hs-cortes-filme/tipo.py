"Anybody com largura continua por letra: contornos compativeis interpolados entre instancias. Regra nao zero, meio esticado, acento dentro da linha do topo."
import os,numpy as np,cv2
from letras import contornos,fonte,sobe
FONTE='../hs-cortes/fontes/anybody.woff2'; WD=[50,62,75,87,100,112,125,137,150]; _m={}
def mestre(wg):
    "gera (uma vez) as instancias de largura do peso wg"
    if wg in _m: return _m[wg]
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer
    r=[]
    for w in WD:
        p=f'fv/{wg}_{w}.ttf'
        if not os.path.exists(p):
            os.makedirs('fv',exist_ok=True); g=instancer.instantiateVariableFont(TTFont(FONTE),{'wght':wg,'wdth':w}); g.flavor=None; g.save(p)
        r.append(p)
    _m[wg]=r; return r
_g={}
def glifo(ch,wg,w):
    "poligonos (altura de caixa = 1) e avanco na largura w"
    F=mestre(wg); w=float(np.clip(w,50,150)); i=min(int(np.searchsorted(WD,w,side='right'))-1,len(WD)-2); i=max(i,0); k=(w-WD[i])/(WD[i+1]-WD[i]); o=[]
    for j in(i,i+1):
        if (ch,wg,j) not in _g: P,a,_=contornos(ch,F[j]); _g[ch,wg,j]=(P,a)
        o.append(_g[ch,wg,j])
    (A,a),(B,b)=o; return [p*(1-k)+q*k for p,q in zip(A,B)],a*(1-k)+b*k
def linha(txt,wg,ws,esc,alt,track=.05):
    "layout de uma linha: esc = px por altura de caixa, alt = altura total em px. Devolve lista de (polys em px, base em y=0 para cima) e largura"
    x=0.; L=[]; e=alt/esc-1
    for ch,w in zip(txt,ws):
        P,a=glifo(ch,wg,w)
        if not P: x+=a*.55 if ch==' ' else a; L.append([]); continue
        top=max(p[:,1].max() for p in P); ei=e-max(0,top-1.02); mn=min(p[:,0].min() for p in P); Q=[]
        for p in P:
            q=p.copy(); y=q[:,1].copy(); q[:,1]+=sobe(ch,y)*ei; q[:,0]+=x; Q.append(q*esc)
        L.append(Q); x+=a+track
    return L,(x-track)*esc
def ajusta(txt,wg,rel,larg,esc,alt,track=.05):
    "acha a largura media para a linha medir larg px; rel = pesos relativos por letra (1 = igual)"
    rel=np.asarray(rel,float); a,b=20.,400.
    for _ in range(22):
        m=(a+b)/2; _,w=linha(txt,wg,np.clip(m*rel,50,150),esc,alt,track); a,b=(m,b) if w<larg else (a,m)
    return linha(txt,wg,np.clip(m*rel,50,150),esc,alt,track)
def pinta(L,W,H,ox,oy,ss=2,sel=None):
    "mascara float: linha com origem (ox, base oy)"
    I=np.zeros((H*ss,W*ss),np.float32)
    for i,Q in enumerate(L):
        if sel is not None and i not in sel: continue
        for q in Q:
            x=(q[:,0]+ox)*ss; y=(oy-q[:,1])*ss; x0,x1=int(np.floor(x.min()))-2,int(np.ceil(x.max()))+3; y0,y1=int(np.floor(y.min()))-2,int(np.ceil(y.max()))+3; X0,X1,Y0,Y1=max(x0,0),min(x1,W*ss),max(y0,0),min(y1,H*ss)
            if X1<=X0 or Y1<=Y0: continue
            t=np.zeros((Y1-Y0,X1-X0),np.uint8); cv2.fillPoly(t,[np.round(np.stack([x-X0,y-Y0],1)*16).astype(np.int32)],255,cv2.LINE_AA,4); s=np.sign((q[:,0]*np.roll(q[:,1],-1)-np.roll(q[:,0],-1)*q[:,1]).sum()); I[Y0:Y1,X0:X1]+=s*(t/255.).astype(np.float32)
    I=np.clip(np.abs(I),0,1); return cv2.resize(I,(W,H),interpolation=cv2.INTER_AREA) if ss>1 else I
def palavra(txt,wg,esc,W=1080,H=1920,cx=540,y0=320,y1=1600,larg=948,rel=None,track=.05,ss=2):
    L,w=ajusta(txt,wg,np.ones(len(txt)) if rel is None else rel,larg,esc,y1-y0,track); return pinta(L,W,H,cx-w/2,y1,ss),w
if __name__=='__main__':
    o=[]
    for t,wg,esc in(('DO',440,430),('DEGRADÊ',760,330),('AO',440,430),('PEZINHO',760,330)):
        m,w=palavra(t,wg,esc); print(t,round(w)); o.append(cv2.resize(m,(405,720),interpolation=cv2.INTER_AREA))
    cv2.imwrite('v1.png',(np.hstack(o)*255).astype(np.uint8))
