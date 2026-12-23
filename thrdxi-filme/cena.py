"cena.py '<quadros>' W H amostras pasta threads: renderiza o domino em Cycles (EXR linear)."
import sys,os,time
from cyc import *
import bmesh
from math import asin,atan2
Z=np.load('anim.npz'); A,CC,CAM,XCU,AC=Z['A'],Z['C'],Z['cam'],Z['xc'],Z['ac']; PX,PY,PE=Z['X'],Z['Y'],Z['PE']; W0,H0,D0=[float(v) for v in Z['dims']]; NC=8; OBT=.22; FIM=int(Z['FIM'])
fs=eval(sys.argv[1]); W,H,SPP=[int(x) for x in sys.argv[2:5]]; OUT=sys.argv[5]; TH=int(sys.argv[6]) if len(sys.argv)>6 else 0
lin3=lambda h:tuple(float(v) for v in np.where(np.array(h)/255.<=.04045,np.array(h)/255./12.92,((np.array(h)/255.+.055)/1.055)**2.4))
LIMA,CREME=lin3((215,255,60)),lin3((241,239,227))
s=inicia(W,H,SPP,TH,OBT,(.0045,.0045,.005),.02); c=s.cycles; c.max_bounces=4; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=0; c.sample_clamp_indirect=4; s.render.film_transparent=False; c.use_light_tree=False
if os.environ.get('B'): c.max_bounces,c.diffuse_bounces,c.glossy_bounces=eval(os.environ['B'])
if os.environ.get('SEMD'): c.use_denoising=False
# ---------- materiais ----------
def imagem(p,cor=True): i=bpy.data.images.load(os.path.abspath(p)); i.colorspace_settings.name='sRGB'; return i
corpo=mat('grafite',(.0105,.0105,.0115),rough=.34); creme=mat('creme',CREME,rough=.46)
def impresso(nome,img,rough=.44):
    m=mat(nome,(1,1,1),rough=rough); n=m.node_tree; t=n.nodes.new('ShaderNodeTexImage'); t.image=img; t.interpolation='Linear'; t.extension='EXTEND'; n.links.new(t.outputs[0],n.nodes['Principled BSDF'].inputs['Base Color']); return m,t
# o verso do campo so acende quando a peca deita: em pe ele fica grafite
cz=imagem(os.environ.get('CARTAZ','art/cartaz1.png')); poster,tx=impresso('cartaz',cz,.5); n=poster.node_tree; N_=n.nodes; L_=n.links
X0,X1,YB=float(PX[NC+1])-4,float(Z['XF'])+8,57.; SF=float(np.sin(np.median(A[-1,1])))
oi=N_.new('ShaderNodeObjectInfo'); tc=N_.new('ShaderNodeTexCoord'); s1=N_.new('ShaderNodeSeparateXYZ'); s2=N_.new('ShaderNodeSeparateXYZ'); L_.new(oi.outputs['Location'],s1.inputs[0]); L_.new(tc.outputs['Object'],s2.inputs[0])
def op(k,a,b,c_=None):
    q=N_.new('ShaderNodeMath'); q.operation=k
    for i,v in enumerate((a,b,c_)):
        if v is None: continue
        if isinstance(v,(int,float)): q.inputs[i].default_value=v
        else: L_.new(v,q.inputs[i])
    return q.outputs[0]
u=op('MULTIPLY_ADD',op('ADD',s1.outputs[1],s2.outputs[1]),1/(2*YB),.5); v=op('MULTIPLY_ADD',op('MULTIPLY_ADD',s2.outputs[2],SF,s1.outputs[0]),-1/(X1-X0),1+X0/(X1-X0)); cb=N_.new('ShaderNodeCombineXYZ'); L_.new(u,cb.inputs[0]); L_.new(v,cb.inputs[1]); L_.new(cb.outputs[0],tx.inputs[0])
gm=N_.new('ShaderNodeNewGeometry'); sn=N_.new('ShaderNodeSeparateXYZ'); L_.new(gm.outputs['Normal'],sn.inputs[0]); rg=N_.new('ShaderNodeMapRange'); rg.interpolation_type='SMOOTHSTEP'; rg.inputs['From Min'].default_value=.10; rg.inputs['From Max'].default_value=.55; L_.new(sn.outputs[2],rg.inputs[0])
mx=N_.new('ShaderNodeMix'); mx.data_type='RGBA'; L_.new(rg.outputs[0],mx.inputs[0]); mx.inputs[6].default_value=(.0105,.0105,.0115,1); L_.new(tx.outputs[0],mx.inputs[7]); L_.new(mx.outputs[2],N_['Principled BSDF'].inputs['Base Color']); N_['Principled BSDF'].inputs['Specular IOR Level'].default_value=.22
# ---------- peca ----------
def peca(nome,mats,bev=.075,seg=2):
    b=bmesh.new(); bmesh.ops.create_cube(b,size=1.)
    for q in b.verts: q.co=Vector(((q.co.x-.5)*D0,q.co.y*W0,(q.co.z+.5)*H0))
    bmesh.ops.bevel(b,geom=list(b.edges),offset=bev,segments=seg,profile=.5,affect='EDGES'); uv=b.loops.layers.uv.new('u'); b.normal_update()
    for f in b.faces:
        f.smooth=True; a=f.calc_area()
        if a>W0*H0*.5:
            f.smooth=False
            if f.normal.x<0: f.material_index=1
            else: f.material_index=2
            for l in f.loops: p=l.vert.co; l[uv].uv=(p.y/W0+.5,1-p.z/H0 if f.normal.x<0 else p.z/H0)
    me=bpy.data.meshes.new(nome); b.to_mesh(me); b.free()
    for m in mats: me.materials.append(m)
    return me
def obj(nome,me,loc): o=bpy.data.objects.new(nome,me); o.location=loc; link(o); return o
verso,_=impresso('verso',imagem('art/verso.png'))
CUR=mat('cursor',LIMA,rough=.42); CUR.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(*LIMA,1); cur=obj('cursor',peca('cursor',[CUR,CUR,CUR],.06),(0,0,0))
cards=[]
for i in range(NC): f_,_=impresso(f'frente{i+1}',imagem(f'art/frente{i+1}.png')); cards.append(obj(f't{i+1}',peca(f't{i+1}',[creme,verso,f_]),(float(PX[i+1]),0,0)))
frente=os.environ.get('CAMPO','grafite'); me=peca('campo',[corpo if frente=='grafite' else creme,poster,corpo if frente=='grafite' else creme]); campo=[obj(f'p{i}',me,(float(PX[r]),float(PY[m]),0)) for i,(r,m) in enumerate(PE)]
# ---------- letras ----------
fnt=bpy.data.fonts.load(os.path.abspath('fontes/bg800.ttf')); let=[]; tin=mat('letra',CREME,rough=.42)
for i,ch in enumerate('Você manda'):
    if ch==' ': let.append(None); continue
    t=bpy.data.curves.new(f'l{i}','FONT'); t.body=ch; t.font=fnt; t.size=5.95; t.extrude=1.05; t.bevel_depth=.035; t.bevel_resolution=1; t.resolution_u=10; o=obj(f'l{i}',t,(float(Z['XL'][i]),0,.035)); o.rotation_euler=(pi/2,0,0); t.materials.append(tin); let.append(o)
# ---------- chao ----------
ch=mat('chao',(.0065,.0065,.0072),rough=.30); n=ch.node_tree; tn=n.nodes.new('ShaderNodeTexNoise'); tn.inputs['Scale'].default_value=.55; tn.inputs['Detail'].default_value=5; tcx=n.nodes.new('ShaderNodeTexCoord'); n.links.new(tcx.outputs['Object'],tn.inputs['Vector']); mr=n.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.22; mr.inputs['To Max'].default_value=.38; n.links.new(tn.outputs[0],mr.inputs[0]); n.links.new(mr.outputs[0],n.nodes['Principled BSDF'].inputs['Roughness'])
piso=mesh([(-900,-900,0),(1400,-900,0),(1400,900,0),(-900,900,0)],[(0,1,2,3)],ch,False,name='chao')
# mundo: preto para a camera, um fio de luz para o resto
wn=s.world.node_tree; lp=wn.nodes.new('ShaderNodeLightPath'); mm=wn.nodes.new('ShaderNodeMath'); mm.operation='SUBTRACT'; mm.inputs[0].default_value=1; wn.links.new(lp.outputs['Is Camera Ray'],mm.inputs[1]); wn.links.new(mm.outputs[0],wn.nodes['Background'].inputs[1])
# ---------- animacao: curvas prontas por peca ----------
def curvas(o,path,idx,ts,vs):
    a=o.animation_data.action if o.animation_data and o.animation_data.action else None
    if a is None: o.animation_data_create(); a=bpy.data.actions.new(o.name); o.animation_data.action=a
    fc=a.fcurve_ensure_for_datablock(o,path,index=idx); k=fc.keyframe_points; k.add(len(ts)); k.foreach_set('co',np.stack([ts,vs],1).astype(np.float32).ravel()); k.foreach_set('interpolation',np.full(len(ts),1,np.int32)); fc.update()
def gira(o,q):
    "q: quadros x 3"
    mv=np.where(np.abs(q[:,2]-q[:,0])>2e-5)[0]
    if len(mv)==0: o.rotation_euler=(0,float(q[-1,1]),0); return
    a,b=max(mv[0]-1,0),min(mv[-1]+1,len(q)-1); fr=np.arange(a,b+1); curvas(o,'rotation_euler',1,(fr[:,None]+np.array([-OBT,0,OBT])*1.02).ravel(),q[a:b+1].ravel())
t0=time.time(); lo,hi=min(fs)-1,max(fs)+2
for i,o in enumerate(campo):
    q=A[max(lo,0):hi+1,:,i] if hi<len(A) else A[max(lo,0):,:,i]; mv=np.abs(q[:,2]-q[:,0]).max()
    if mv<2e-5: o.rotation_euler=(0,float(q[len(q)//2,1]),0)
    else: gira(o,A[:,:,i])
for i,o in enumerate([cur]+cards): gira(o,CC[:,:,i])
fr=np.arange(len(XCU)); curvas(cur,'location',0,(fr[:,None]+np.array([-OBT,0,OBT])*1.02).ravel(),XCU.ravel()); print('curvas',round(time.time()-t0,1),flush=True)
# ---------- luz e camera ----------
key=area((0,0,50),(0,0,0),10,1,(1,.97,.92)); rim=area((0,0,50),(0,0,0),10,1,(.93,.97,1)); fil=area((0,0,50),(0,0,0),10,1,(1,1,1))
semchao=bpy.data.collections.new('semchao'); semchao.objects.link(piso); semchao.collection_objects[0].light_linking.link_state='EXCLUDE'
for l in(rim,key): l.light_linking.receiver_collection=semchao
cam=cam_nova(50); cam.data.clip_end=2000
def poe(o,al,az,el,R,tam,E,sy=1.):
    d=Vector((cos(el)*cos(az),cos(el)*sin(az),sin(el))); o.matrix_world=olha(Vector(al)+d*R,al); l=o.data; l.shape='RECTANGLE'; l.size=tam*R; l.size_y=tam*R*sy; l.energy=E*R*R*pi      # E = irradiancia no alvo
def prepara(f):
    k=min(f,FIM); e,al,up,le,di=CAM[k,1,:3],CAM[k,1,3:6],CAM[k,1,6:9],CAM[k,1,9],CAM[k,1,10]
    cam.animation_data_clear(); cam.rotation_mode='QUATERNION'; cam.data.lens=float(le); q0=None
    for j,d in enumerate((-OBT,0,OBT)):
        p,q,_=olha(CAM[k,j,:3],CAM[k,j,3:6],CAM[k,j,6:9]).decompose()
        if q0 is not None and q0.dot(q)<0: q.negate()
        q0=q.copy(); cam.location,cam.rotation_quaternion=p,q; cam.keyframe_insert('location',frame=f+d*1.02); cam.keyframe_insert('rotation_quaternion',frame=f+d*1.02)
    v=(e-al)/di; el=asin(max(-1,min(1,v[2]))); az=atan2(v[1],v[0]) if el<1.45 else 0.; fh=di*36/le; R=max(26.,1.25*fh); tp=max(0.,min(1.,(el-.55)/.8))
    ab0=max(0.,min(1.,(74-f)/30)); poe(key,al,az+rad(38-14*ab0),rad(46+14*tp-10*ab0),R,.75,2.5+.5*tp+1.6*ab0+1.3*max(0.,min(1.,(f-50)/20))*max(0.,min(1.,(156-f)/30))); poe(rim,al,az+rad(168),rad(34+16*tp),R*1.05,.85,3.6-1.4*tp,.6); poe(fil,al,az-rad(48),rad(30+25*tp),R*1.1,.9,.55+.5*tp)
    ab=.085*(1-max(0,min(1,(f-166)/60)))*max(0,min(1,(f-44)/24)); foco(cam,float(di)-1.6*max(0.,min(1.,(f-56)/20))*max(0.,min(1.,(166-f)/20)),ab)
    CUR.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=float(AC[k,1])*(1.15 if f<60 else 1.15*max(0,1-(f-60)/30)); CUR.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*[x*(.25+.75*float(AC[k,1])) for x in LIMA],1)
    for o,t in zip(let,Z['TL']):
        if o: o.hide_render=bool(f<t)
os.makedirs(OUT,exist_ok=True)
for f in fs:
    p=f'{OUT}/{f:04d}.exr'
    if os.path.exists(p) and not os.environ.get('DENOVO'): continue
    prepara(f); q=os.path.abspath(p[:-4]+f'.{os.getpid()}.exr'); t=solta(q,f); os.replace(q,p); print('q',f,round(t,1),flush=True)
