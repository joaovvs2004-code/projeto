"Plano 1 (f0-162): amanhecer rasante entre os cilios, a camera sobe, o olho abre. Uso: plano1.py '<quadros>' L A S pasta"
import sys,time,os; from cena import *
def suave(t,*k):
    "chaves (quadro,valor) com curva monotona"
    from scipy.interpolate import PchipInterpolator
    x,y=zip(*k); y=np.array(y,float); return PchipInterpolator(x,y,axis=0)(np.clip(t,x[0],x[-1]))
ei=lambda a,b,t:(lambda u:u*u*u*(u*(u*6-15)+10))(np.clip((t-a)/(b-a),0,1))
AB,CLQ=88,126      # olho abre; clique da camera (corte para a foto real)
def abertura(t): return float(suave(t,(AB,0),(AB+3,.20),(AB+7,.62),(AB+11,.95),(AB+15,1.04),(AB+22,1.)))
def olhar(t): pt=suave(t,(0,-9),(AB,-25),(AB+5,-20),(AB+13,1.2),(AB+20,0)); return (0.,float(pt))
pupila=lambda t:float(suave(t,(AB,3.0),(AB+11,3.1),(AB+21,1.60),(AB+30,1.86),(CLQ+4,1.80)))
sol_el=lambda t:float(suave(t,(-2,-4.6),(8,-1.2),(20,5.5),(36,13.),(62,34),(AB+10,50),(170,54)))
def cam(t):
    k=lambda *q:suave(t,*q); eps=radians(float(k((-2,1.0),(20,2.2),(36,6.5),(50,26),(64,62),(76,82),(AB,89.),(100,90),(170,90)))); d=float(np.exp(k((-2,log(23.5)),(30,log(19.0)),(44,log(26)),(64,log(86)),(AB,log(160)),(98,log(164)),(108,log(138)),(118,log(96)),(CLQ,log(79.5)),(CLQ+4,log(76.3)))))
    g=k((-2,(-3.4,-3.4,18.6)),(34,(-.8,-3.6,18.2)),(60,(0,-1,12)),(AB,(0,1.6,7)),(104,(.2,1.7,7)),(CLQ,(1.85,3.02,8.6)),(CLQ+4,(1.88,3.06,8.6))); ro=radians(float(k((-2,0),(40,0),(76,14),(98,23),(CLQ,30),(CLQ+4,30.5)))); f=np.array([0,cos(eps),-sin(eps)]); u=np.array([0,sin(eps),cos(eps)]); r=np.array([1.,0,0]); up=u*cos(ro)+r*sin(ro); e=g-f*d; hf=float(k((-2,31.5),(40,30),(70,19),(AB,13.6),(170,13.4))); fo=float(k((-2,23.),(30,18.6),(44,25),(64,81),(AB,154.),(98,157.),(108,131.),(118,89.5),(CLQ,73.5),(CLQ+4,70.3))); return (e,g,up,1/tan(radians(hf)),fo,float(k((-2,.42),(40,.42),(64,1.9),(AB,2.9),(104,2.7),(CLQ,1.7))))
def luz(t):
    a=float(ei(30,AB+4,t)); el=radians(sol_el(t)); az=radians(mix(-6,-30,a)); so=(sin(az)*cos(el),cos(az)*cos(el),sin(el)); M=lambda x,y:tuple(np.array(x)*(1-a)+np.array(y)*a); an=float(ei(AB+7,AB+19,t)); g=float(ei(AB+7,AB+22,t)); am=float(suave(t,(-2,.72),(30,1.)))
    c0=[(.10,.04,.05),(1.7,.60,.19),(1.20,.34,.22),(.40,.145,.30),(.10,.07,.26)]; c1=[(.02,.012,.02),(.55,.22,.12),(.34,.16,.20),(.17,.115,.19),(.10,.09,.17)]
    return Luz([tuple(np.array(M(x,y))*am) for x,y in zip(c0,c1)],sol=so,solr=.055,solc=tuple(np.array((10.5,5.7,1.55))*(1-float(ei(46,52,t)))+np.array(M((260,150,62),(150,105,62)))*float(ei(46,52,t))),solE=tuple(np.array(M((8.5,4.3,1.6),(4.6,3.3,2.1)))),halo=M((3.2,1.25,.35),(1.0,.5,.22)),halok=.22+.13*a,a0=40,a1=46.5,anE=tuple(np.array((.95,.93,.98))*an),anL=(70,68,72),corte=(-180+194*g,180-62*g),sols=.045,frente=tuple(np.array((.55,.30,.27))*(1-a)))
def quadro(t,W,H,S):
    ob=.25; t0,t1=t-ob,t+ob; e0,e1=[(abertura(x),abertura(x),olhar(x)) for x in(t0,t1)]; c0,c1=cam(t0),cam(t1); cm=cam(t); em=(abertura(t),abertura(t),olhar(t)); P=janelas(cm,em,W,H); esc=W/1080
    near=sm(60,30,cm[4]); k=Olho(P,nro=int(560*max(.55,esc)),nfi=int(1600*max(.55,esc))); k.pup=pupila(t); vb=lambda x:.012*np.sin(x*.21+k.cil.c[::k.cil.m]*9)+.006*np.sin(x*.37+np.arange(k.cil.n)*1.7); k.fios(e0,e1,vib=(vb(t0),vb(t1)))
    for p in P: p.faz(e0[0],e1[0],e0[2],e1[2])
    L=luz(t); fc=(0,1,25+60*(1-float(ei(40,AB,t))),.10+.9*(1-float(ei(40,AB,t)))); ag=float(ei(44,70,t)); k.pinta(L,cm[0],e0,e1,foco=fc,spec=(.055+.055*ag,.06+.05*ag,.05+.03*ag,.16)); k.glitter(L,cm[0],e0,e1,foco=fc); ar=1-float(ei(44,72,t))
    if ar>0: k.glitter(L,cm[0],e0,e1,n=15000,raio=(.012,.045),area=(-20,20,-36,-2),tilt=.75,g=11,ganho=5.5*ar,areia=1.)
    if t>40: k.molhado(L,cm[0],e0,e1,foco=fc)
    fu=ceu_fundo(L,W,H,cm,nuvem=1.); return k.quadro(W,H,S,c0,c1,L,fundo=fu)
def roda(q,W,H,S,out,quadro=None):
    quadro=quadro or globals()['quadro']
    os.makedirs(out,exist_ok=True)
    for f in q:
        if os.path.exists(f'{out}/{f:06.1f}.exr'): continue
        t=time.time(); o,Z=quadro(f,W,H,S); Zc=np.clip(Z,0,1e4)[...,None]; o=np.concatenate([o[...,:3],Zc],-1); grava(f'{out}/tmp{os.getpid()}.exr',o); os.replace(f'{out}/tmp{os.getpid()}.exr',f'{out}/{f:06.1f}.exr'); print('q',f,round(time.time()-t,1),flush=True)
if __name__=='__main__': roda([float(x) for x in eval(sys.argv[1])],*[int(x) for x in sys.argv[2:5]],sys.argv[5])
