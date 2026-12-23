"Pinca dourada de volume: duas hastes que se fecham na ponta, curvadas; segura um leque pronto"
import numpy as np; from math import *; import olho as O; from forma import sm,mix,f32
def un(v): v=np.asarray(v,float); return v/np.linalg.norm(v)
class Pinca:
    def __init__(s,ponta,dirfio,vem,beta=56,comp=95,nv=300,nu=40):
        "ponta: onde aperta; dirfio: direcao do cilio ali; vem: de onde chega a ponta fina"
        c=un(dirfio); a=np.asarray(vem,float); a=un(a-c*(a@c)); b=np.cross(c,a); s.a,s.b,s.c=a,b,c; s.o=np.asarray(ponta,float); u=np.concatenate([np.linspace(0,16,170)[:-1],np.linspace(16,comp,nv-169)]); s.u=u; be=radians(beta)*sm(5.0,15.0,u); d=np.cos(be)[:,None]*a-np.sin(be)[:,None]*c; q=np.zeros((len(u),3)); q[1:]=np.cumsum((d[1:]+d[:-1])*.5*np.diff(u)[:,None],0); s.q=q; s.d=d; s.k=np.cross(b,d)      # k: largura
        s.lar=np.interp(u,[0,1,4,10,20,40,95],[.16,.24,.52,1.05,2.1,4.2,6.2]); s.esp=np.interp(u,[0,1,5,14,30,95],[.10,.13,.26,.46,.62,.80]); s.vao=np.interp(u,[0,2,8,20,45,95],[.03,.05,.55,2.3,5.4,8.0]); f=np.arange(nu)*2*pi/nu; e=lambda x:np.sign(x)*np.abs(x)**.62; s.cf,s.sf=e(np.cos(f)),e(np.sin(f)); s.cabo=un(d[-1])
    def malhas(s,abre=0.,T=None):
        "duas grades (hastes). T: (R 3x3, desloc) em torno da ponta"
        o=[]
        for sg in(1,-1):
            ab=s.vao/2+s.esp/2+abre*np.exp(-s.u/26.)*.5*(1+s.u*0); m=s.q+sg*ab[:,None]*s.b; P=m[:,None]+(s.k[:,None]*(s.cf[None]*s.lar[:,None]/1)[...,None]*.5+s.b[None,None]*(s.sf[None]*s.esp[:,None])[...,None]*.5)
            if T is not None: P=P@np.asarray(T[0]).T+np.asarray(T[1])
            o.append(f32(P+s.o))
        return o
def giro(eixo,ang): x,y,z=un(eixo); c,s=cos(ang),sin(ang); C=1-c; return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def caixa(d,ex,ey,larg,alt,mole): "janela de estudio na direcao ex x ey"; z=un(np.cross(ex,ey)); w=np.maximum(d@z,1e-3); x,y=(d@un(ex))/w,(d@un(ey))/w; return (d@z>0)*(1-sm(larg-mole,larg+mole,np.abs(x)))*(1-sm(alt-mole,alt+mole,np.abs(y)))
def ouro(P,N,eye,Ep,rosto,cor=(1.05,.66,.25),pol=1.,luzes=None):
    "cor do metal polido por reflexo de um estudio escuro com janelas de luz"
    v=P-f32(eye); v/=np.linalg.norm(v,axis=-1,keepdims=True); nv=-(v*N).sum(-1,keepdims=True); N=N*np.sign(nv+1e-6); nv=np.abs(nv); r=v+2*nv*N; e=np.zeros(P.shape,np.float32)+f32((.030,.022,.026)); up=r[...,1:2]
    e=e+f32((.20,.12,.10))*sm(-.6,.9,up)
    for ex,ey,l,a,m,c in(luzes or LUZES): e=e+caixa(r,ex,ey,l,a,m)[...,None]*f32(c)
    pe=sm(.12,-.45,r[...,2:3]); e=e*(1-pe)+f32(Ep)*f32(rosto)*.3183*1.5*pe; f0=f32(cor); fr=f0+(np.maximum(f0,1)-f0)*(1-nv)**5; return f32(e*fr*pol)
LUZES=[((1,0,0),(0,.55,-1),.42,.30,.10,(5.2,4.4,3.5)),((0,1,.15),(-1,0,.55),1.4,.16,.05,(3.4,2.2,1.3)),((1,0,.9),(0,1,0),.10,1.8,.04,(2.6,2.4,2.6)),((1,0,-.25),(0,1,.1),.30,.10,.05,(1.7,1.2,.9))]
