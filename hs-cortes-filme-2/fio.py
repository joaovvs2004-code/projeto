"Ponte Python para libfio.so. Luzes em watts, como no Blender (cor*P/pi)."
import ctypes as C, numpy as np, os
from math import *
_f=C.c_float; _i=C.c_int; _p=C.c_void_p
class Pr(C.Structure): _fields_=[('W',_i),('H',_i),('S',_i),('th',_i),('eye',_f*6),('tgt',_f*6),('up',_f*6),('lens',_f),('foco',_f),('abert',_f),
 ('N',_i),('K',_i),('P0',_p),('P1',_p),('R',_p),('C',_p),('rnd',_p),('cam',_p),('spec',_f),('beta',_f),('shift',_f),('tt',_f),('trt',_f),('dif',_f),('amb',_f*3),('cTT',_f*3),('cTRT',_f*3),
 ('NL',_i),('luz',_p),('base',_i),('RD',_f),('TW',_i),('TH',_i),('tex',_p),('tx0',_f),('tx1',_f),('ty0',_f),('ty1',_f),('ambB',_f*3),
 ('NV',_i),('NT',_i),('V0',_p),('V1',_p),('VN',_p),('VC',_p),('tri',_p),('mspec',_f),('mrough',_f),('OV',_i),('OT',_i),('O0',_p),('O1',_p),('otri',_p),
 ('SM',_i),('cen',_f*3),('raio',_f),('bias',_f),('fundo',_f*3),('envTop',_f*3),('envHor',_f*3),('out0',_p),('out1',_p),('UV',_p),('MT',_p),('MW',_i),('MH',_i),('cB',_f*3),('cTB',_f*3),('difB',_f),('ES',_p),('ambu',_f),('VA',_p),('VM',_p),('mdif',_f),('ambT',_f*3),('ambG',_f*3),('ohold',_i),('outH',_p),('teto',_f),('psm',_i)]
_l=C.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'libfio.so')); _l.renderiza.argtypes=[C.POINTER(Pr)]; _l.irradia.argtypes=[C.POINTER(Pr),_i,_p,_p,_p]
def nrm(v): v=np.asarray(v,float); return v/np.linalg.norm(v)
def luz(loc,at,size,power,cor,sy=None):
    d=nrm(np.subtract(at,loc)); up=(0,0,1) if abs(d[2])<.95 else (0,1,0); r=nrm(np.cross(d,up)); u=np.cross(r,d)
    return np.concatenate([loc,d,r*size/2,u*(sy or size)/2,np.array(cor)*power/pi]).astype(np.float32)
def _a(x,t): return None if x is None else np.ascontiguousarray(x,dtype=t)
def monta(W,H,S,cam0,cam1,lens,foco,abert,P0,P1,R,luzes,cor=None,rnd=None,cam=None,cab={},base=None,malha=None,ocl=None,SM=1536,cen=(0,0,0),raio=2.5,bias=.004,fundo=(0,0,0),env=((0,0,0),(0,0,0)),frente=False,th=4,letra=None,esp=None,teto=0.,psm=1):
    q=Pr(); k=[]; q.W,q.H,q.S,q.th=W,H,S,th; q.eye[:]=[*cam0[0],*cam1[0]]; q.tgt[:]=[*cam0[1],*cam1[1]]; u0=cam0[2] if len(cam0)>2 else (0,0,1); u1=cam1[2] if len(cam1)>2 else (0,0,1); q.up[:]=[*u0,*u1]; q.lens,q.foco,q.abert=lens,foco,abert
    def ptr(x,t):
        x=_a(x,t)
        if x is None: return None
        k.append(x); return x.ctypes.data
    if P0 is None: q.N,q.K=0,2
    else: q.N,q.K=P0.shape[0],P0.shape[1]; q.P0=ptr(P0,np.float32); q.P1=ptr(P1,np.float32); q.R=ptr(R,np.float32); q.C=ptr(cor,np.float32); q.rnd=ptr(rnd,np.float32); q.cam=ptr(cam,np.uint8)
    c=dict(spec=1.,beta=.10,shift=.05,tt=.15,trt=.6,dif=1.,amb=(.2,.2,.2),cTT=(.02,.02,.03),cTRT=(.05,.05,.06),ambu=1.); c.update(cab); q.ambu=c['ambu']
    q.spec,q.beta,q.shift,q.tt,q.trt,q.dif=[c[x] for x in('spec','beta','shift','tt','trt','dif')]; q.amb[:]=c['amb']; q.cTT[:]=c['cTT']; q.cTRT[:]=c['cTRT']
    L=np.stack(luzes); q.NL=len(L); q.luz=ptr(L,np.float32)
    if base: q.base=1; q.RD=base.get('RD',0); T=base['tex']; q.TH,q.TW=T.shape[:2]; q.tex=ptr(T,np.float32); q.tx0,q.tx1,q.ty0,q.ty1=base['ext']; q.ambB[:]=base.get('amb',(.1,.1,.1))
    if malha: q.NV,q.NT=len(malha['V0']),len(malha['tri']); q.V0=ptr(malha['V0'],np.float32); q.V1=ptr(malha.get('V1',malha['V0']),np.float32); q.VN=ptr(malha['N'],np.float32); q.VC=ptr(malha['C'],np.float32); q.tri=ptr(malha['tri'],np.int32); q.mspec=malha.get('spec',.03); q.mrough=malha.get('rough',.5); q.mdif=malha.get('dif',0.); q.VA=ptr(malha.get('ao'),np.float32); q.VM=ptr(malha.get('mat'),np.float32); q.ambT[:]=malha.get('ambT',(0,0,0)); q.ambG[:]=malha.get('ambG',(0,0,0))
    if ocl: q.OV,q.OT=len(ocl['V0']),len(ocl['tri']); q.O0=ptr(ocl['V0'],np.float32); q.O1=ptr(ocl.get('V1',ocl['V0']),np.float32); q.otri=ptr(ocl['tri'],np.int32); q.ohold=int(ocl.get('hold',0))
    q.ES=ptr(esp,np.float32); q.teto=teto; q.psm=psm
    if letra: q.UV=ptr(letra['uv'],np.float32); m=letra['mask']; q.MT=ptr(m,np.float32); q.MH,q.MW=m.shape; q.cB[:]=letra.get('cor',(.7,.74,.82)); q.cTB[:]=letra.get('trt',(.5,.55,.65)); q.difB=letra.get('dif',2.2)
    q.SM=SM; q.cen[:]=cen; q.raio=raio; q.bias=bias; q.fundo[:]=fundo; q.envTop[:]=env[0]; q.envHor[:]=env[1]; q._k=k; return q
def render(*a,**kw):
    q=monta(*a,**kw); o=np.zeros((q.H,q.W,4),np.float32); q.out0=o.ctypes.data; o1=None
    if kw.get('frente'): o1=np.zeros((q.H,q.W,4),np.float32); q.out1=o1.ctypes.data
    hd=None
    if q.ohold: hd=np.zeros((q.H,q.W),np.float32); q.outH=hd.ctypes.data
    _l.renderiza(C.byref(q)); return (o,hd) if q.ohold else (o,o1) if kw.get('frente') else o
def irradia(q,P,N):
    P=_a(P,np.float32); N=_a(N,np.float32); E=np.zeros_like(P); _l.irradia(C.byref(q),len(P),P.ctypes.data,N.ctypes.data,E.ctypes.data); return E
