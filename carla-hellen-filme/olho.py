"Ponte Python para libolho.so"
import ctypes as C,numpy as np,os
from math import *
_f=C.c_float;_i=C.c_int;_p=C.c_void_p
_l=C.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'libolho.so'))
class Oc(C.Structure): _fields_=[('nf',_i),('K',_i),('F',_p),('R',_p),('nt',_i),('VT',_p),('T',_p)]
class Ceu(C.Structure): _fields_=[('up',_f*3),('e',_f*5),('c',_f*15),('sol',_f*3),('solr',_f),('solc',_f*3),('halo',_f*3),('halok',_f),('an',_f*3),('a0',_f),('a1',_f),('am',_f),('ac',_f*3),('corte0',_f),('corte1',_f)]
class Grade(C.Structure): _fields_=[('nv',_i),('nu',_i),('fecha',_i),('P0',_p),('P1',_p),('C',_p)]
class Malha(C.Structure): _fields_=[('nv',_i),('nt',_i),('P0',_p),('P1',_p),('C',_p),('T',_p)]
class Cena(C.Structure): _fields_=[('W',_i),('H',_i),('S',_i),('eye',_f*6),('tgt',_f*6),('up',_f*6),('F',_f*2),('foco',_f*2),('abert',_f*2),('ng',_i),('g',_p),('nm',_i),('m',_p),('nf',_i),('K',_i),('P0',_p),('P1',_p),('R',_p),('D',_p),('G',_p),('rim',_p),('cg',_f*6),('fundo',_p),('out',_p),('Z',_p),('s0',_i)]
f32=lambda x:np.ascontiguousarray(x,np.float32)
def ptr(x): return x.ctypes.data
def normais(P,fecha=0,sinal=1.): P=f32(P); N=np.empty_like(P); _l.normais(P.shape[0],P.shape[1],C.c_void_p(ptr(P)),C.c_void_p(ptr(N)),fecha,_f(sinal)); return N
class Ocl:
    "ocluders: fios (nf,K,3)+raio e triangulos"
    def __init__(s,F=None,R=None,V=None,T=None):
        s.F,s.R=(f32(F),f32(R)) if F is not None and len(F) else (np.zeros((0,2,3),np.float32),np.zeros((0,2),np.float32)); s.V,s.T=(f32(V),np.ascontiguousarray(T,np.int32)) if V is not None else (np.zeros((0,3),np.float32),np.zeros((0,3),np.int32)); s.c=Oc(len(s.F),s.F.shape[1],ptr(s.F),ptr(s.R),len(s.T),ptr(s.V),ptr(s.T))
def luz(L,oc,SM,cen,H,bias,P,N,eye,mat=None,volta=0.):
    P=f32(P).reshape(-1,3);N=f32(N).reshape(-1,3);L=f32(L);E=np.zeros_like(P);S=None if mat is None else np.zeros_like(P);m=None if mat is None else f32(mat); a=lambda x:C.c_void_p(ptr(x)) if x is not None else None; e=f32(eye);c=f32(cen)
    _l.luz(len(L),a(L),C.byref(oc.c),SM,a(c),_f(H),_f(bias),len(P),a(P),a(N),a(e),a(m),a(E),a(S),_f(volta)); return E if S is None else (E,S)
def luzfio(L,oc,SM,cen,H,bias,P,R,A,eye,spec=1.,beta=.14):
    P=f32(P);R=f32(R);A=f32(A);L=f32(L);D=np.zeros_like(P);G=np.zeros(P.shape[:2]+(4,),np.float32);a=lambda x:C.c_void_p(ptr(x));e=f32(eye);c=f32(cen)
    _l.luzfio(len(L),a(L),C.byref(oc.c),SM,a(c),_f(H),_f(bias),P.shape[0],P.shape[1],a(P),a(R),a(A),a(e),_f(spec),_f(beta),a(D),a(G)); return D,G
def difunde(P,E,sig,fecha=0,voltas=2): P=f32(P);E=np.array(E,np.float32,order='C').reshape(P.shape);s=f32(sig);_l.difunde(P.shape[0],P.shape[1],C.c_void_p(ptr(P)),C.c_void_p(ptr(E)),C.c_void_p(ptr(s)),fecha,voltas);return E
def ceu(q,D,parte=3): D=f32(D);O=np.empty_like(D);_l.ceu(C.byref(q),D.size//3,C.c_void_p(ptr(D)),C.c_void_p(ptr(O)),parte);return O
def reflexo(A,B,R,mt,P,Dr): A,B,R,P,Dr=[f32(x) for x in(A,B,R,P,Dr)];mt=np.ascontiguousarray(mt,np.uint8);O=np.zeros(P.size//3,np.uint8);v=lambda x:C.c_void_p(ptr(x));_l.reflexo(len(A),v(A),v(B),v(R),v(mt),P.size//3,v(P),v(Dr),v(O));return O
def render(W,H,S,c0,c1,grades,malhas=(),fios=None,cg=(0,)*6,fundo=None,s0=0):
    "camera: (olho,alvo,cima,F,foco,abertura). fios: P0,P1,R,D,G,rim"
    q=Cena();k=[];q.W,q.H,q.S=W,H,S;q.s0=s0
    for n,i in(('eye',0),('tgt',1),('up',2)): getattr(q,n)[:]=[*map(float,c0[i]),*map(float,c1[i])]
    for n,i in(('F',3),('foco',4),('abert',5)): getattr(q,n)[:]=[float(c0[i]),float(c1[i])]
    def a(x,t=np.float32): x=np.ascontiguousarray(x,t);k.append(x);return ptr(x)
    G=(Grade*max(1,len(grades)))(*[Grade(g['P0'].shape[0],g['P0'].shape[1],int(g.get('fecha',0)),a(g['P0']),a(g.get('P1',g['P0'])),a(g['C'])) for g in grades]);q.ng=len(grades);q.g=C.addressof(G)
    M=(Malha*max(1,len(malhas)))(*[Malha(len(m['P0']),len(m['T']),a(m['P0']),a(m.get('P1',m['P0'])),a(m['C']),a(m['T'],np.int32)) for m in malhas]);q.nm=len(malhas);q.m=C.addressof(M)
    if fios: q.nf,q.K=fios['P0'].shape[:2]; q.P0,q.P1,q.R,q.D,q.G,q.rim=[a(fios[n]) for n in('P0','P1','R','D','G','rim')]
    q.cg[:]=[float(x) for x in cg]; q.fundo=a(np.zeros((H,W,3),np.float32) if fundo is None else fundo); o=np.zeros((H,W,4),np.float32);Z=np.zeros((H,W),np.float32);q.out,q.Z=ptr(o),ptr(Z);_l.render(C.byref(q));return o,Z
def brilhos(o,Z,X,C_): X,C_=f32(X),f32(C_);v=lambda x:C.c_void_p(ptr(x));_l.brilhos(o.shape[1],o.shape[0],v(o),v(Z) if Z is not None else None,len(X),v(X),v(C_));return o
