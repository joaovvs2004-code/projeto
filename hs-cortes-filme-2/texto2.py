"""Letreiro do filme 2: um odometro gigante atras da cabeca. DIA 1 ... DIA 90 ... DIA 1 -> VOLTE PRO / DIA 1 -> HS CORTES. Anybody com largura por letra."""
import numpy as np,cv2; from functools import lru_cache; from comum import cl,sm,eo,ei,eio
import tipo; import cena2 as C
LX,LARG,Y0,Y1=60,960,285,615; WG=760; W,H=1080,1920
@lru_cache(None)
def _av(ch,w10,wg): return tipo.glifo(ch,wg,w10/10.)[1]
def larg_para(ch,alvo,wg):
    "largura do eixo que faz a letra ocupar 'alvo' (em alturas de caixa)"
    a,b=50.,150.
    if _av(ch,500,wg)>=alvo: return 50.
    if _av(ch,1500,wg)<=alvo: return 150.
    for _ in range(11):
        m=(a+b)/2; a,b=(m,b) if _av(ch,int(m*10),wg)<alvo else (a,m)
    return (a+b)/2
def letra(ch,x,lg,y1,alt,esc,gap=.055,wg=WG):
    "poligonos em px da letra dentro da casa [x,x+lg], base y1, altura alt"
    if lg<26: return []
    g=gap*esc; alvo=max(lg-g,8)/esc; w=round(larg_para(ch,alvo,wg),1); L,_=tipo.linha(ch,wg,[w],esc,alt,0.); a=np.concatenate(L[0]); x0,x1=a[:,0].min(),a[:,0].max(); k=min(1.,(lg-g)/(x1-x0)); s=x+lg/2-(x0+x1)/2*k; return [np.stack([p[:,0]*k+s,y1-p[:,1]],1) for p in L[0]]
def pinta(polys,ss=3,y0=0,y1=H):
    "preenchimento por numero de voltas (o 6 e o 9 da fonte se sobrepoem), borda suave exata na horizontal"
    h=(y1-y0)*ss; A=np.zeros((h,W+2))
    for q in polys:
        x=q[:,0]; y=(q[:,1]-y0)*ss; X,Y=np.roll(x,-1),np.roll(y,-1); lo=np.clip(np.ceil(np.minimum(y,Y)-.5),0,h).astype(int); hi=np.clip(np.ceil(np.maximum(y,Y)-.5),0,h).astype(int); n=hi-lo; k=np.repeat(np.arange(len(x)),n)
        if len(k)==0: continue
        r=np.arange(n.sum())-np.repeat(np.cumsum(n)-n,n)+lo[k]; xx=np.clip(x[k]+(r+.5-y[k])*(X[k]-x[k])/(Y[k]-y[k]),0,W); i=xx.astype(int); f=xx-i; s=np.sign(Y[k]-y[k]); np.add.at(A,(r,i),s*(1-f)); np.add.at(A,(r,i+1),s*f)
    return np.clip(np.abs(np.cumsum(A,1)[:,:W]),0,1).reshape(y1-y0,ss,W).mean(1).astype(np.float32)
REL=dict(D=1.,I=.46,A=1.06,H=1.06,S=1.,C=.98,O=1.06,R=1.02,T=.92,E=.88,V=1.04,L=.86,P=.96); REL['1']=.66
def casas(txt,x=LX,lg=LARG,esp=.34,rel=None):
    r=np.array([esp if c==' ' else REL.get(c,1.) for c in txt]) if rel is None else np.array(rel,float); r=r/r.sum()*lg; return x+np.concatenate([[0],np.cumsum(r)[:-1]]),r
def dia_(t):
    "valor mostrado: assenta nos extremos"
    return float(np.clip(C.dia(t),1,90))
def odometro(t,y0,y1,esc):
    "poligonos do contador no instante t; cada casa gira na vertical. O numero seguinte so existe com a roda girando: parada, ele subiria junto na saida"
    v=dia_(t); alt=y1-y0; pas=alt*1.12; dz=sm(8.6,10.2,v); r=[1.,.46,1.06,.34,1.0*dz,.66+.34*sm(1.0,2.2,v)]; X,Lg=casas('DIA  0',rel=r); P=[]
    for i,c in enumerate('DIA'): P+=letra(c,X[i],Lg[i],y1,alt,esc)
    u=v%10; n=int(np.floor(v)); fr=v-n; fr=sm(.0,1.,fr) if n not in(1,90) else sm(.35,1.,fr)
    for k,f in((n,-fr),(n+1,1-fr)):
        if k<=90 and f<1: P+=letra(str(k%10),X[5],Lg[5],y1+f*pas,alt,esc)
    d=n//10; fd=sm(.0,1.,(v-n)) if n%10==9 else 0.
    for k,f in((d,-fd),(d+1,1-fd)):
        if 0<k<=9 and f<1 and Lg[4]>26: P+=letra(str(k),X[4],Lg[4],y1+f*pas,alt,esc)
    return P
FV,FH=318,358      # entra VOLTE PRO; vira HS CORTES
def mascara(f,ss=3,n=25):
    "mascara do letreiro (h x W) no quadro f, com desfoque de movimento; devolve mascara e topo"
    A,B=Y0-6,Y1+6; o=0.; par=(f<C.F_G0-1) or (F_ and FV+22<f<FH-1) or f>FH+22; n=1 if par else n
    for i in range(n):
        t=f+(0 if n==1 else ((i+.5)/n-.5)*.62); k=float(eio((t-FV)/13.,3)); q=float(eo((t-FH)/15.,3.4)) if t>FH else 0.; P=[]
        if q<1:
            y0=Y0+k*128; dy=-q*(Y1-Y0+30); P+=[p+np.array([0,dy]) for p in odometro(min(t,C.F_FR+4),y0,Y1,330)]
            if k>0:
                X,Lg=casas('VOLTE PRO',esp=.40); yb=Y0+104
                for j,c in enumerate('VOLTE PRO'):
                    if c==' ': continue
                    e=float(eo((t-FV-1-j*.7)/11.,3.2)); P+=[p+np.array([0,dy+(1-e)*-135]) for p in letra(c,X[j],Lg[j],yb,104,104,.09,700)]
        if q>0:
            X,Lg=casas('HS CORTES',esp=.30)
            for j,c in enumerate('HS CORTES'):
                if c==' ': continue
                e=float(eo((t-FH-j*.55)/15.,3.4)); P+=letra(c,X[j],Lg[j],Y1+(1-e)*(Y1-Y0+30),Y1-Y0,215,.11,600)
        o=o+pinta(P,ss,A,B)
    return o/n,A
F_=True
def rodape(f):
    "chamada sobre a capa: Agende no direct / @hs.cortes"
    o=np.zeros((H,W),np.float32)
    for txt,wg,esc,y,f0 in(('Agende  no  direct',620,50,1466,372),('@hs.cortes',800,50,1543,384)):
        e=float(eo((f-f0)/12.,3.2))
        if e<=0: continue
        L,w=tipo.linha(txt,wg,[100]*len(txt),esc,esc,.055); m=pinta([np.stack([q[:,0]+540-w/2,y+(1-e)*70-q[:,1]],1) for l in L for q in l],3); m[:int(y-esc*1.35)]=0; m[int(y+esc*.42):]=0; o=np.maximum(o,m)
    return o
if __name__=='__main__':
    L=[]
    for f in(0,24,60,100,143,250,312,324,340,362,380): m,a=mascara(f); L.append(cv2.resize(m,(540,int(m.shape[0]/2)),interpolation=cv2.INTER_AREA))
    while len(L)%3: L.append(L[-1]*0)
    cv2.imwrite('v1.png',(np.vstack([np.hstack(L[i:i+3]) for i in range(0,len(L),3)])*255).astype(np.uint8))
