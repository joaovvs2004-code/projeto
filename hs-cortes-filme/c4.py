import sys; from cyc import *; import cena4 as C4
fs=eval(sys.argv[1]); W,H,spp=[int(x) for x in sys.argv[2:5]]; out=os.path.abspath(sys.argv[5]); th=int(sys.argv[6]) if len(sys.argv)>6 else 0; os.makedirs(out,exist_ok=True); atual=None
FN=dict(pole=lambda M:pole(M,0),jar=jar,clipper=lambda M:clipper(M,False),comb=lambda M:comb(M),brush=brush,scissors=lambda M:scissors(M,11),razor=lambda M:razor(M,180))
for f in fs:
    p=f'{out}/{f:04d}.exr'
    if os.path.exists(p): continue
    n=C4.SEQ[C4.qual(f)]
    if n!=atual:
        atual=n; s=inicia(W,H,spp,th,lim=.035); s.cycles.film_transparent_glass=True; s.cycles.transmission_bounces=8; M=extra(); R=FN[n](M); B=empty(); R.parent=B; B.matrix_world=Matrix(C4.base(n).tolist()); E=empty(); B.parent=E; cam=cam_nova(C4.LENS); [luz_(*l) for l in C4.luzes(f)]
        if n=='razor': HA=[o for o in R.children if o.type=='EMPTY'][0]
        # estudio: grandes cartoes fixos; a peca gira e os reflexos correm por ela
        cartao((-1.6,2.2,4.2),(0,0,.4),2.2,.8,(.90,.95,1),2.2); cartao((1.5,-2.0,4.6),(0,0,.4),2.6,.45,(.20,.42,1),6); cartao((-3.2,-.4,2.0),(0,0,.4),.35,3.6,(.75,.87,1),6); cartao((3.1,.8,1.8),(0,0,.4),.30,3.6,(.12,.34,1),12);  cartao((0,3.4,1.2),(0,0,.4),3.4,.28,(.85,.93,1),5)
        for x,w,k,q in((-4.2,1.3,3.4,(.88,.94,1)),(-2.6,1.2,1.1,(.80,.90,1)),(-1.1,1.0,.32,(.6,.78,1)),(.5,1.2,.9,(.70,.84,1)),(1.9,.8,2.4,(.16,.40,1)),(3.4,1.2,1.6,(.80,.90,1))): cartao((x,.3,7.6),(0,0,.4),w,9,q,k)
        cartao((0,0,-2.6),(0,0,0),4.2,4.2,(.20,.42,1),1.1)      # contraluz: vidro e contornos
        if n=='clipper':
            for o in bpy.data.objects:
                if o.type=='FONT': o.rotation_euler.rotate_axis('Z',pi)
    chaves(E,lambda t:C4.pose(t,f),f,n=3); chaves(cam,lambda t:olha(*C4.cam(t)),f)
    if n=='razor': chaves(HA,lambda t:Matrix.Rotation(rad(C4.abre(t)),4,'Z'),f,n=2)
    print('c',f,n,round(solta(p,f),1),flush=True)
