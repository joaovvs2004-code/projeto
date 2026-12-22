import sys; from cyc import *; import cena1 as C1
fs=eval(sys.argv[1]); W,H,spp=[int(x) for x in sys.argv[2:5]]; out=os.path.abspath(sys.argv[5]); th=int(sys.argv[6]) if len(sys.argv)>6 else 0; os.makedirs(out,exist_ok=True); atual=None
for f in fs:
    p=f'{out}/{f:04d}.exr'
    if os.path.exists(p): continue
    A=f<C1.COR
    if atual!=A:
        atual=A; s=inicia(W,H,spp,th); M=extra(); R=clipper(M,False); E=empty(); R.parent=E; cut=bpy.data.objects['corta'];
        if A:
            for o in bpy.data.objects:
                if o.type=='FONT': o.rotation_euler=(rad(-4),0,rad(180))
        cam=cam_nova(C1.LENS[0 if A else 1]); L=[luz_(*l) for l in C1.luzes(f,f)]
        chao=mat('chao',(.012,.088,.80),0,.45); pr=mat('preto',(.004,.005,.008),0,.35)
        if A:
            so_reflexo(mesh([(-.3,-.2,-.03),(.3,-.2,-.03),(.3,4,-.9),(-.3,4,-.9)],[(0,1,2,3)],emissor('faixa',(.012,.10,1),.55))); so_reflexo(mesh([(-3,-3,-.3),(3,-3,-.3),(3,-.2,.02),(-3,-.2,.02)],[(0,1,2,3)],pr))
            cartao((-1.7,.2,1.4),(0,-.1,.1),.30,1.8,(.88,.94,1),3.2); cartao((1.6,.1,.8),(0,-.1,.1),.14,1.6,(.35,.58,1),7); cartao((0,1.9,1.9),(0,0,.1),1.6,.30,(.80,.90,1),3.0); cartao((-.25,.55,2.1),(0,-.3,.0),1.1,.42,(.86,.93,1),2.6); cartao((0,2.4,.5),(0,0,.1),2.2,.5,(.05,.22,1),5)
        else:
            so_reflexo(mesh([(-4,-5,-.1),(4,-5,-.1),(4,5,-.1),(-4,5,-.1)],[(0,1,2,3)],emissor('faixa',(.012,.10,1),.35)))
            cartao((-3.4,.6,2.2),(0,0,.2),.35,6,(.85,.92,1),3.2); cartao((3.4,-.4,1.6),(0,0,.2),.25,6,(.3,.55,1),7); cartao((.2,4.2,2.4),(0,0,.2),4,.35,(.7,.84,1),2.5)
    if not A:
        for l,q in zip(L,C1.luzes(f,f)): l.location=q[0]; l.rotation_euler=(Vector(q[1])-Vector(q[0])).to_track_quat('-Z','Y').to_euler()
    chaves(E,lambda t:C1.pose(t,f),f); chaves(cam,lambda t:olha(*C1.cam(t,f)),f); foco(cam,*C1.optica(f,f)); chaves(cut,lambda t:Matrix.Translation((C1.corta(t),0,0)),f,n=2)
    print('c',f,round(solta(p,f),1),flush=True)
