"Cena 4 (280-359): DO / DEGRADE / AO / PEZINHO. Uma palavra por tempo, duas ferramentas por palavra; o eixo longo de cada uma continua o giro da anterior (match cut)."
from comum import *
F0,PASSO,FIM=280,10,360; SEQ=['pole','jar','clipper','comb','brush','scissors','razor','razor']; LENS=62.; DIST=6.35
def qual(t): return int(cl((t-F0)//PASSO,0,7))
def g(u,a=.80): return u+a*np.sin(2*np.pi*u)/(2*np.pi)       # rapido no corte, quase parado no meio
TETA0=90.
def teta(t):
    "angulo do eixo longo em graus (horario); 90 graus por ferramenta"
    x=(t-F0)/PASSO
    if x<6: k=np.floor(x); return TETA0-90*(k+g(x-k))
    return TETA0-90*6-float(145*eo((t-340)/7.5,2.2))
def abre(t): return 180-150*float(1-eo((t-340)/8,2.4))           # cabo da navalha
def ponta(t):
    "x da ponta da navalha ao riscar a linha de base, em unidades do quadro"
    return -1.02+2.75*float(eio((t-345.6)/10.6,1.7))
YB=-.0
def base(nome):
    "ferramenta -> eixo longo em +Y, frente em +Z, centro na origem, comprimento ~2.35"
    Zy=rot('x',-pi/2)          # Z -> Y, -Y -> Z
    return {'pole':TR((0,0,0),Zy,.60),'jar':TR((0,0,0),Zy,.96)@TR((0,0,-1.05)),'clipper':TR((0,0,0),None,1.22)@TR((0,-.03,0)),'comb':TR((0,0,0),rot('z',pi/2),1.32),'brush':TR((0,0,0),Zy,1.75)@TR((0,0,-.62)),'scissors':TR((0,0,0),None,1.10),'razor':TR((0,0,0),rot('z',pi/2),.86)}[nome]
GIRO={'pole':(-25,25),'jar':(-30,30),'clipper':(-46,30),'comb':(-38,34),'brush':(-20,20),'scissors':(-34,30),'razor':(-40,-8)}
def pose(t,f):
    i=qual(f); n=SEQ[i]; u=(t-(F0+PASSO*i))/PASSO; a=teta(t)*pi/180; g0,g1=GIRO[n]; fi=(g0+(g1-g0)*u)*pi/180; s=1+.10*float(mola(t-(F0+PASSO*i),.55,.34)); p=np.array([0,0,.55+.10*float(np.sin(np.pi*cl(u)))])
    if n=='razor':
        u=(t-340)/20; k=float(sm(341.5,347.5,t)); s=1+.10*float(mola(t-340,.55,.34)); fi=(180-34+41*float(sm(340,346,t))+11*float(sm(346,355,t)))*pi/180; M=rot('z',a)@rot('y',fi)@rot('x',-.16*(1-k)); tip=M@(base(n)@np.array([1.33,-.02,0,1]))[:3]*s; alvo=np.array([ponta(t),YB_mundo,.10]); p=p*(1-k)+(alvo-tip)*k; return TR(p,M,s)
    return TR(p,rot('z',a)@rot('x',-.20)@rot('y',fi),s)
def cam(t): return (.0,.0,DIST-.0),(0,0,0),(0,1,0)
VH=36/LENS*DIST          # altura do quadro no plano da parede (z=0)
def px(x,y): "mundo (z=0) -> pixel 1080x1920"; return 540+x/VH*1920,960-y/VH*1920
def mundo(X,Y): return (X-540)*VH/1920,(960-Y)*VH/1920
BASE_Y=1585; YB_mundo=mundo(0,BASE_Y)[1]
def luzes(t): return [((-2.3,2.2,3.6),(0,0,.3),1.5,150,(.94,.97,1),1.5),((2.8,-1.2,2.2),(0,0,.3),.6,95,(.16,.38,1),2.6),((-2.9,-1.6,1.3),(0,0,.3),.4,40,(.30,.55,1),2.4)]
