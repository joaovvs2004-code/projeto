import sys; from cyc import *; import cena2 as C2
fs=eval(sys.argv[1]); W,H,spp=[int(x) for x in sys.argv[2:5]]; out=os.path.abspath(sys.argv[5]); th=int(sys.argv[6]) if len(sys.argv)>6 else 0; os.makedirs(out,exist_ok=True); s=None
for f in fs:
    p=f'{out}/{f:04d}.exr'
    if os.path.exists(p): continue
    if s is None:
        s=inicia(W,H,spp,th); M=extra(); R=scissors(M,0); E=empty(); R.parent=E; H_=[c for c in R.children if c.type=='EMPTY']; cam=cam_nova(C2.LENS)
        for l in C2.luzes(f): luz_(*l)
        # cartoes: a lamina plana precisa de um gradiente claro para ler como aco
        cartao((-.2,-3.7,1.5),(0,-.3,0),2.8,1.0,(.88,.94,1),1.7); cartao((-.6,-3.6,2.2),(0,-.3,0),1.6,.25,(.95,.98,1),6); cartao((.2,-3.2,-2.0),(0,-.3,0),3.0,.30,(.10,.32,1),7); cartao((2.6,-2.4,.2),(.6,-.3,0),.3,2.4,(.75,.86,1),4); cartao((-2.8,-2.0,.6),(0,-.3,0),.35,2.6,(.20,.45,1),6)
        area((0,-1.6,2.2),(0,-.3,0),1.4,26,(.85,.92,1),.4); area((.5,-1.8,-2.0),(0,-.3,0),1.4,30,(.10,.30,1),.4)
    chaves(E,lambda t:C2.pose(t),f); chaves(cam,lambda t:olha(*C2.cam(t)),f); foco(cam,5.35,.014)
    for h,sg in zip(H_,(1,-1)): chaves(h,lambda t:Matrix.Rotation(-sg*rad(C2.abre(t)),4,'Z'),f)
    print('c',f,round(solta(p,f),1),flush=True)
