"Plano 2 (f162-270): olho fechado, a pinca encosta um leque no canto e a onda faz cada cilio virar leque; o olho abre e a camera entra no anel da iris. Uso igual ao plano1"
import sys; from cena import *; from plano1 import suave,ei,roda; import plano1; from pinca import *
GAP=(26,130)
F0,TOQ,ABRE,FIM=162,180,233,270
JT=84      # leque que a pinca segura (0 nariz .. 107 tempora)
_c=F.Cilios(); _cj=_c.c[::_c.m]
def mola(x): return np.where(x<=0,0,1-np.exp(-4.6*np.maximum(x,0))*np.cos(5.2*np.maximum(x,0)))
def cresce(t): d=np.abs(_cj-_cj[JT]); t0=TOQ+1.5+d*41+1.2*np.sin(np.arange(len(d))*2.3); k=mola((t-t0)/11.); k[JT]=1. if t>=TOQ else 0.; return np.clip(k,0,1.12)
def abertura(t): return float(suave(t,(ABRE,0),(ABRE+2,.22),(ABRE+5,.68),(ABRE+8,.97),(ABRE+11,1.05),(ABRE+17,1.)))
def olhar(t): return (0.,float(suave(t,(ABRE,-14),(ABRE+3,-9),(ABRE+9,.8),(ABRE+13,0))))
pupila=lambda t:float(suave(t,(ABRE,2.9),(ABRE+7,2.9),(ABRE+16,1.72),(FIM,1.95)))
ZV=9.02      # plano da imagem do anel refletido na cornea (olhar reto)
RA=7.8/2*2*sin(radians(43.25)/2)
CORTE=234
def esfera(g,az,el,d,ro,fo,ab,hf=13.): az,el,ro=radians(az),radians(el),radians(ro); f=-np.array([sin(az)*cos(el),sin(el),cos(az)*cos(el)]); r=np.cross(f,[0,1.,0]); r/=np.linalg.norm(r); u=np.cross(r,f); return (np.asarray(g,float)-f*d,np.asarray(g,float),u*cos(ro)+r*sin(ro),1/tan(radians(hf)),fo,ab)
def raio_anel(t): return float(np.exp(suave(t,(CORTE,log(122)),(CORTE+7,log(133)),(CORTE+16,log(205)),(CORTE+28,log(385)),(FIM,log(457)),(FIM+4,log(478)))))
def cam(t):
    "por esfera em torno do alvo: az (tempora +), el, d. Antes do corte: de baixo, macro nos cilios; depois: de frente, mergulho no anel"
    k=lambda *q:suave(t,*q)
    if t<CORTE-.3: d=float(np.exp(k((158,log(50)),(182,log(47)),(200,log(66)),(222,log(97)),(236,log(100))))); return esfera(k((158,(10.6,-.9,18.4)),(182,(9.3,-1.2,18.2)),(200,(4.4,-1.9,16.8)),(222,(.4,-2.7,15.2)),(236,(.3,-2.8,15.2))),float(k((158,27),(182,24),(222,7),(236,5))),float(k((158,-39),(182,-37),(222,-33),(236,-31))),d,float(k((158,17),(222,13),(236,13))),d-float(k((158,.2),(182,.2),(222,1.),(236,1.))),float(k((158,.75),(200,1.0),(236,1.4))))
    FH=960/tan(radians(13)); d=RA*FH/raio_anel(t); return esfera((0,-100*RA/raio_anel(t)*float(ei(CORTE+4,FIM-4,t)),ZV),0,0,d,float(k((CORTE,17),(FIM,7))),d-float(k((CORTE,2.),(FIM,.6))),float(k((CORTE,1.7),(CORTE+16,1.0),(FIM,.55))))
def luz(t):
    a=float(ei(ABRE-6,ABRE+12,t)); an=float(ei(ABRE+2,ABRE+9,t)); M=lambda x,y:np.array(x)*(1-a)+np.array(y)*a
    return Luz([(.03,.022,.024),(.34,.21,.17),(.25,.17,.17),(.15,.12,.135),(.12,.108,.125)],sol=(-.42,.55,.72),solr=.05,solc=(150,105,62),solE=tuple(M((5.0,3.7,2.5),(4.8,3.4,2.15))),halo=(.9,.45,.2),halok=.35,a0=40,a1=46.5,anE=tuple(np.array((.95,.93,.98))*an),anL=tuple(np.array((70,68,72))*float(ei(ABRE+3,ABRE+9,t))),corte=GAP,sols=.030)
from letra import linha
_I,_b=linha('Pioneira em Fox Eyes',500,190,.012); _I=np.pad(_I,40); TXT=(_I,89.,.47,-1.7)      # mascara, px/mm, posicao na largura e centro em x
_P=None
def pinca_():
    global _P
    if _P is None:
        P,r=_c.pontos(0.,0.,(0,-14),1.); q=P[_c.leq==JT]; m=q.mean(0); i=4; dr=un(m[i+1]-m[i-1]); _P=(Pinca(m[i],dr,(.62,.76,.20),beta=-34),q,r[_c.leq==JT],m[i])
    return _P
SAI=6
def pose(t):
    "rotacao e deslocamento da pinca em torno da ponta"
    p=pinca_()[0]; ch=1-float(ei(F0-9,TOQ-1,t)); sai=float(np.clip((t-TOQ-5)/18.,0,1))**2.2; cabo=p.cabo; v=cabo*(ch*17+sai*62)+np.array([.25,.5,.75])*(ch*7+sai*10); tr=.05*sin(t*.9)*(t<TOQ); R=giro((.2,.1,1),radians(-17*ch-10*sai))@giro(p.a,radians(9*ch)); return R,v+np.array([tr*.3,tr,0])
def quadro(t,W,H,S):
    ob=.25; t0,t1=t-ob,t+ob; t0=max(t0,CORTE-.29) if t>=CORTE else t0; t1=min(t1,CORTE-.31) if t<CORTE else t1; e0,e1=[(abertura(x),abertura(x),olhar(x)) for x in(t0,t1)]; c0,c1=cam(t0),cam(t1); cm=cam(t); em=(abertura(t),abertura(t),olhar(t)); PL=janelas(cm,em,W,H); esc=W/1080
    k=Olho(PL,nro=int(620*max(.55,esc)),nfi=int(1800*max(.55,esc)),cil=_c); k.pup=pupila(t); vb=lambda x:.010*np.sin(x*.21+_cj*9)+.005*np.sin(x*.37+np.arange(_c.n)*1.7)+.10*np.exp(-np.maximum(x-TOQ,0)/7.)*np.sin((x-TOQ)*1.15)*np.exp(-((_cj-_cj[JT])/.09)**2)*(x>TOQ)
    ex=[]; ma=[]; oc=None
    if t<TOQ+26:
        p,q,r,o=pinca_(); T0,T1=pose(t0),pose(t1); ab=float(np.interp(t,[TOQ,TOQ+5],[0,1.1])); g=[p.malhas(ab,T) for T in(T0,T1)]
        if t<TOQ: tf=lambda T:f32((q-o)@T[0].T+T[1]+o); ex=[(tf(T0),tf(T1),r,0)]
        ma=g; n=g[0][0].shape; tr=tri_grade(n[0]//4,n[1]//4,1); V=[x[::4][:n[0]//4,::4] for x in g[0]]; m=V[0].shape[0]*V[0].shape[1]; oc=(np.concatenate([v.reshape(-1,3) for v in V]),np.concatenate([tr,tr+m]))
    k.fios(e0,e1,cresce(t0),cresce(t1),vib=(vb(t0),vb(t1)),extra=ex,com=('cil','sob','pen') if t<CORTE-.3 else ('cil','baixo','sob','pen'))
    for p in PL: p.faz(e0[0],e1[0],e0[2],e1[2])
    L=luz(t); fc=(0,-1,26,.10); k.pinta(L,cm[0],e0,e1,foco=fc,spec=(.10,.10,.08,.16),extra=oc); k.glitter(L,cm[0],e0,e1,foco=fc)
    if t<CORTE-.3: k.adesivo(L,cm[0],e0,e1,foco=fc,txt=TXT,nv=230,nu=1500)
    if t>=CORTE-.3: k.molhado(L,cm[0],e0,e1,foco=fc)
    mg=[]
    for i in range(2 if ma else 0): A,B=ma[0][i],ma[1][i]; N=O.normais((A+B)*.5,1,1.); mg.append(dict(P0=A,P1=B,C=ouro((A+B)*.5,N,cm[0],k.Ep,(.75,.42,.24)),fecha=1))
    return k.quadro(W,H,S,c0,c1,L,fundo=ceu_fundo(L,W,H,cm)*.25,mais=mg)
if __name__=='__main__': roda([float(x) for x in eval(sys.argv[1])],*[int(x) for x in sys.argv[2:5]],sys.argv[5],quadro)
