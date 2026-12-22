"Cena 5/6 (360-): cadeira coberta, capa arrancada sobre a lente, cadeira girando, letreiro na parede. Camera sempre nivelada (parede paralela ao quadro): desloca por shift."
from comum import *
LENS=50.; FPX=LENS/36*1920; YP=2.2; TROCA=397.5      # corte escondido atras da capa
def psi(t): return (26-746*(1-float(eo((t-393)/66,2.7))) if t>TROCA else 0)*pi/180
def cam(t):
    "distancia, altura, linha do horizonte em px (de 1920)"
    if t<TROCA: return 4.05-.42*float(sm(352,400,t)),1.0,835.
    if t<=479: return 5.0-.95*(1-float(eo((t-399)/34,3.2))),.95,1143.
    k=float(eo((t-479)/26,3.)); return 5.0+3.6*k,.95,1143.-105*k      # 480: o HS entra e a camera recua; a cadeira sobe e libera o pe do quadro
def acende(t): return 0. if t<398.6 else float(1+.55*np.exp(-(t-398.6)/4.5)*(1 if t<470 else 0))
def pano_x(f,d):
    "vertices no inicio e no fim da exposicao do quadro f"
    V=d['V']; k=int(f-360); a,b=V[min(k,len(V)-1)],V[min(k+1,len(V)-1)]; return a*.8+b*.2,a*.2+b*.8
def na_parede(X,Y,t): "pixel -> mundo na parede"; D,z,h=cam(t); e=(D+YP)/FPX; return (X-540)*e,z+(h-Y)*e
