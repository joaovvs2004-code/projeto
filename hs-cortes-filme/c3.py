import sys; from cyc import *; import cena3 as C3
fs=eval(sys.argv[1]); W,H,spp=[int(x) for x in sys.argv[2:5]]; out=os.path.abspath(sys.argv[5]); th=int(sys.argv[6]) if len(sys.argv)>6 else 0; os.makedirs(out,exist_ok=True); s=None
for f in fs:
    p=f'{out}/{f:04d}.exr'
    if os.path.exists(p): continue
    if s is None:
        s=inicia(W,H,spp,th,.19); M=extra(); M['horn']=mat('horn',(.006,.008,.014),0,.13,1,IOR=1.75); R=razor(M,118); E=empty(); R.parent=E; cam=cam_nova(C3.LENS)
        # espuma e esmalte vistos no reflexo do aco
        so_reflexo(mesh([(-4,-5,-.05),(4,-5,-.05),(4,5,-.05),(-4,5,-.05)],[(0,1,2,3)],emissor('chao',(.35,.42,.75),.55)))
        # a lamina esta inclinada 24 graus: reflete o ceu a 48 graus, para cima e para baixo do quadro
        for sy in(1,-1):
            cartao((0,sy*4.2,4.0),(0,0,0),5.5,1.5,(.86,.92,1),1.15); cartao((-1.2,sy*3.3,4.6),(0,0,0),1.4,.5,(1,1,1),4.2); cartao((1.0,sy*3.9,4.2),(0,0,0),.12,1.7,(.9,.96,1),14); cartao((-.6,sy*4.6,3.3),(0,0,0),3.4,.10,(.55,.75,1),12); cartao((0,sy*5.0,2.6),(0,0,0),6,.7,(.10,.28,1),3.2)
        cartao((-3.2,0,2.4),(0,0,0),.5,5,(.9,.95,1),3); cartao((3.2,0,2.0),(0,0,0),.4,5,(.25,.5,1),5)
        L=[luz_(*l) for l in C3.luzes(f)]
    for l,q in zip(L,C3.luzes(f)): l.location=q[0]; l.rotation_euler=(Vector(q[1])-Vector(q[0])).to_track_quat('-Z','Y').to_euler()
    chaves(E,lambda t:C3.pose(t,f),f,.19,2); chaves(cam,lambda t:olha(*C3.cam(t)),f,.19); e,a,_=C3.cam(f); foco(cam,float(np.linalg.norm(np.subtract(e,a)))-.10,.016)
    print('c',f,round(solta(p,f),1),flush=True)
