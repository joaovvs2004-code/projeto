"fila do render 3D final: fila.py i n -> trabalhador i de n; ordem progressiva, pula o que ja existe"
import sys; import plano1,plano2; from plano1 import roda
i,n=int(sys.argv[1]),int(sys.argv[2]); T=[(plano1,float(f)) for f in range(0,127)]+[(plano2,float(f)) for f in range(162,271)]; o=[]
for p in(8,4,2,1): o+=[t for t in T if t[1]%p==0 and t not in o]
for m,f in o[i::n]: roda([f],1080,1920,96,'pf',m.quadro)
