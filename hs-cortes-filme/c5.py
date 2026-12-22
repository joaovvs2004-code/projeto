import sys,math; from cyc import *; from chair import chair; import cena5 as C5
fs=eval(sys.argv[1]); W,H,spp=[int(x) for x in sys.argv[2:5]]; out=os.path.abspath(sys.argv[5]); th=int(sys.argv[6]) if len(sys.argv)>6 else 0; os.makedirs(out,exist_ok=True); s=None
FINAL=bool(int(os.environ.get('FINAL','0'))); NU,NV=107,157; D=dict(np.load('pano.npz')); assert D['V'].shape[1]==NU*NV
def capa_mat():
    m=mat('capa',(.006,.008,.013),0,.34,.25,Sheen_Weight=.5,Sheen_Roughness=.4); n=m.node_tree; N=n.nodes; L=n.links; uv=N.new('ShaderNodeUVMap'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs[0],sp.inputs[0])
    def op(k,a,b): o=N.new('ShaderNodeMath'); o.operation=k; [L.new(x,o.inputs[i]) if hasattr(x,'links') else setattr(o.inputs[i],'default_value',x) for i,x in enumerate((a,b)) if x is not None]; return o.outputs[0]
    f=op('FRACT',op('MULTIPLY',sp.outputs[0],27),None); r=op('LESS_THAN',op('ABSOLUTE',op('SUBTRACT',f,.5),None),.045)
    bu=op('GREATER_THAN',op('ABSOLUTE',op('SUBTRACT',sp.outputs[0],.5),None),.488); bv=op('GREATER_THAN',op('ABSOLUTE',op('SUBTRACT',sp.outputs[1],.5),None),.492); e=op('MAXIMUM',bu,bv)
    m1=N.new('ShaderNodeMix'); m1.data_type='RGBA'; L.new(r,m1.inputs[0]); m1.inputs[6].default_value=(.006,.008,.013,1); m1.inputs[7].default_value=(.42,.56,.90,1); m2=N.new('ShaderNodeMix'); m2.data_type='RGBA'; L.new(e,m2.inputs[0]); L.new(m1.outputs[2],m2.inputs[6]); m2.inputs[7].default_value=(.015,.10,.90,1); L.new(m2.outputs[2],N['Principled BSDF'].inputs['Base Color']); return m
def capa(f,m):
    a,b=C5.pano_x(f,D); F=[(j*NU+i,j*NU+i+1,(j+1)*NU+i+1,(j+1)*NU+i) for j in range(NV-1) for i in range(NU-1)]
    me=bpy.data.meshes.new('capa'); me.from_pydata(a.tolist(),[],F); me.materials.append(m); me.shade_smooth(); uv=me.uv_layers.new(name='UVMap'); li=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',li); U=np.stack([(li%NU)/(NU-1),(li//NU)/(NV-1)],1).astype(np.float32); uv.data.foreach_set('uv',U.ravel())
    o=bpy.data.objects.new('capa',me); link(o); o.shape_key_add(name='Basis'); k=o.shape_key_add(name='b'); k.data.foreach_set('co',b.astype(np.float32).ravel())
    for t,v in((f-.3,0.),(f+.3,1.)): k.value=v; k.keyframe_insert('value',frame=t)
    ss=o.modifiers.new('s','SUBSURF'); ss.levels=ss.render_levels=1; return o
def parede(t):
    "gradiente azul da pagina, so para reflexos e contraluz"
    m=bpy.data.materials.new('parede'); m.use_nodes=True; n=m.node_tree; N=n.nodes; N.clear(); L=n.links; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/2.6,1/2.6,1); L.new(tc.outputs['Object'],mp.inputs[0]); g=N.new('ShaderNodeTexGradient'); g.gradient_type='SPHERICAL'; L.new(mp.outputs[0],g.inputs[0]); r=N.new('ShaderNodeValToRGB'); L.new(g.outputs[1],r.inputs[0]); e=r.color_ramp.elements; e[0].position=0; e[0].color=(.0006,.0015,.006,1); e[1].position=1; e[1].color=(.16,.34,1.15,1)
    for p,c in((.28,(.0025,.012,.12,1)),(.56,(.006,.05,.55,1)),(.80,(.022,.14,1.0,1))): x=e.new(p); x.color=c
    em=N.new('ShaderNodeEmission'); em.name='E'; L.new(r.outputs[0],em.inputs[0]); o=N.new('ShaderNodeOutputMaterial'); L.new(em.outputs[0],o.inputs[0])
    w=mesh([(-6,-4,0),(6,-4,0),(6,5,0),(-6,5,0)],[(0,1,2,3)],m,False); w.location=(0,C5.YP,1.75); w.rotation_euler=(rad(90),0,0); w.visible_camera=False; return em
for f in fs:
    p=f'{out}/{f:04d}.exr'
    if os.path.exists(p): continue
    if s is None:
        s=inicia(W,H,spp,th,mundo=(.002,.004,.010),lim=.04); s.cycles.max_bounces=5; s.cycles.adaptive_min_samples=int(os.environ.get('AMIN','0')); M=extra(); R=chair(M); cam=cam_nova(C5.LENS); cam.rotation_euler=(rad(90),0,0); PW=parede(0); CM=capa_mat(); cp=None
        ch=mat('piso',(.004,.005,.008),0,.20,0,bump=(260,.05,'noise')); piso=mesh([(-9,-7,0),(9,-7,0),(9,C5.YP,0),(-9,C5.YP,0)],[(0,1,2,3)],ch,False)
        t=(0,0,.75); RIM=[(area((-1.9,1.55,1.75),t,.7,1,(.05,.20,1),2.2),120,80),(area((1.95,1.45,1.35),t,.6,1,(.05,.20,1),2.0),130,80)]
        KEY=[(area((-2.1,-2.3,2.7),t,1.1,1,(.95,.97,1),1.5),3.4,74),(area((2.3,-1.9,1.3),t,.18,1,(.62,.79,1),2.2),3.4,40),(area((0,-.3,3.2),t,1.2,1,(.92,.96,1)),2.0,34),(area((.6,-3.2,.35),t,1.0,1,(.10,.28,1)),.5,16)]
        TI=[cartao((-1.5,-3.4,1.6),(0,0,.8),.22,2.8,(.9,.95,1),5),cartao((1.9,-2.8,1.2),(0,0,.8),.12,2.4,(.35,.6,1),8)]
    if (f>=480 or FINAL) and 'cad' not in bpy.data.collections:      # camera recuada enxerga mais piso: luz de estudio so na cadeira
        CO=bpy.data.collections.new('cad'); [CO.objects.link(o) for o in R.children_recursive if o.type!='EMPTY']
        for o in [l for l,_,_ in KEY+RIM]+TI: o.light_linking.receiver_collection=CO
    g=C5.acende(f); PW.inputs[1].default_value=1.55*g; u=float(C5.sm(362,388,f))
    for l,a,b in RIM: l.data.energy=(a*(.25+.75*u)) if f<C5.TROCA else b*g
    for l,a,b in KEY: l.data.energy=(a*(.2+.8*u)) if f<C5.TROCA else b*min(g,1.25)
    for o in TI: o.hide_render=f<C5.TROCA
    fc=600 if FINAL and f<480 else f
    if f>=460:      # 460-472: cadeira parada, so a luz corre (interpolado na montagem); 480-502: camera recua com a mesma luz. FINAL=1: 460-472 ja na camera final
        az=rad(-46+150*((459+(f-459)/11 if f>=480 else f)-460)/12); TI[0].matrix_world=olha((2.7*math.sin(az),-2.7*math.cos(az),1.55),(0,0,.95),(0,0,1))@Matrix.Diagonal((1.9,1,1,1))
        for x in TI[0].data.materials[0].node_tree.nodes:
            if x.type=='EMISSION': x.inputs[1].default_value=9.5
    if cp: d=cp.data; bpy.data.objects.remove(cp); bpy.data.meshes.remove(d); cp=None
    if f<408: cp=capa(f,CM)
    Di,z,h=C5.cam(fc); cam.data.shift_y=(h-960)/1920; chaves(cam,lambda t:Matrix.Translation((0,-C5.cam(t-f+fc if (t<C5.TROCA)==(f<C5.TROCA) else f)[0],C5.cam(fc)[1]))@Matrix.Rotation(rad(90),4,'X'),f); chaves(R,lambda t:Matrix.Rotation(C5.psi(t),4,'Z'),f,n=3); foco(cam,Di-.1,.010)
    print('c',f,round(solta(p,f),1),flush=True)
