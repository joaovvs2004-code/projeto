"Curva de cor do filme THRDXI: neutra, segura o lima da marca e comprime so o brilho."
import os; os.environ.setdefault('OPENCV_IO_ENABLE_OPENEXR','1')
import numpy as np
def exr(p):
    import OpenEXR
    with OpenEXR.File(p) as f:
        c=f.channels(); c=c['RGBA'].pixels if 'RGBA' in c else (c['RGB'].pixels if 'RGB' in c else np.stack([c[k].pixels for k in 'RGB'],-1)); return np.nan_to_num(np.array(c,dtype=np.float32),posinf=50,neginf=0)
def tom(c,exp=1.):
    c=np.maximum(c*exp,0); m=c.max(-1,keepdims=True)+1e-6; j=.72; f=np.where(m<=j,m,j+(1-j)*(1-np.exp(-(m-j)/(1-j)*.92)))      # reta ate .72, ombro suave
    r=c/m; w=np.clip((m-1.)/6.,0,1)**.8*.85; o=(r+(1-r)*w)*f; o=np.clip(o,0,1); return np.where(o<=.0031308,o*12.92,1.055*o**(1/2.4)-.055)
