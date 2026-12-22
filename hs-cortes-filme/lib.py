import bpy, math, numpy as np
from mathutils import Vector, Matrix, Euler
from math import pi, sin, cos, radians as rad
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles
    c.device='CPU'; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=8; c.transmission_bounces=8; c.glossy_bounces=5; c.diffuse_bounces=3; c.caustics_reflective=False; c.caustics_refractive=False
    s.render.film_transparent=True; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    s.render.use_persistent_data=True
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.018,.016,1)
    return s
def link(o,parent=None):
    bpy.context.collection.objects.link(o)
    if parent: o.parent=parent
    return o
def mat(name,color,metal=0,rough=.4,coat=0,bump=None,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*color,1); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.05
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    if bump:
        scale,stren,kind=bump
        tc=n.nodes.new('ShaderNodeTexCoord'); t=n.nodes.new('ShaderNodeTexVoronoi' if kind=='leather' else 'ShaderNodeTexNoise')
        t.inputs['Scale'].default_value=scale; n.links.new(tc.outputs['Object'],t.inputs['Vector'])
        bp=n.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=stren; bp.inputs['Distance'].default_value=.002
        n.links.new(t.outputs[0],bp.inputs['Height']); n.links.new(bp.outputs[0],b.inputs['Normal'])
        if kind=='leather':
            ns=n.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=9; n.links.new(tc.outputs['Object'],ns.inputs['Vector'])
            mr=n.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=rough-.1; mr.inputs['To Max'].default_value=rough+.14
            n.links.new(ns.outputs[0],mr.inputs[0]); n.links.new(mr.outputs[0],b.inputs['Roughness'])
    return m
def mesh(verts,faces,m,smooth=True,parent=None,name='m',loc=(0,0,0),rot=(0,0,0)):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts],[],faces); me.update()
    if smooth: me.shade_smooth()
    o=bpy.data.objects.new(name,me)
    if m: me.materials.append(m)
    o.location=loc; o.rotation_euler=rot
    return link(o,parent)
def bevel(o,r,seg=4,angle=35):
    b=o.modifiers.new('b','BEVEL'); b.width=r; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=rad(angle); b.harden_normals=False
    o.modifiers.new('wn','WEIGHTED_NORMAL').keep_sharp=True
    return o
def lathe(prof,m,seg=128,**k):
    v=[];f=[];n=len(prof)
    for i in range(seg):
        a=2*pi*i/seg
        v+=[(r*cos(a),r*sin(a),z) for r,z in prof]
    for i in range(seg):
        j=(i+1)%seg
        for q in range(n-1): f.append((i*n+q,j*n+q,j*n+q+1,i*n+q+1))
    o=mesh(v,f,m,**k); d=o.modifiers.new('w','WELD'); d.merge_threshold=1e-5
    o.data.set_sharp_from_angle(angle=rad(40)); return o
def rprof(pts,r=.006,seg=5):
    "arredonda os cantos de um perfil"
    out=[pts[0]]
    for a,b,c in zip(pts,pts[1:],pts[2:]):
        a,b,c=map(np.array,(a,b,c)); u=(a-b); w=(c-b); lu,lw=np.linalg.norm(u),np.linalg.norm(w)
        if lu<1e-9 or lw<1e-9: continue
        d=min(r,lu*.49,lw*.49); p=b+u/lu*d; q=b+w/lw*d
        for t in np.linspace(0,1,seg): out.append(tuple((1-t)**2*p+2*t*(1-t)*b+t*t*q))
    out.append(pts[-1]); return out
def tube(pts,r,m,cyclic=False,parent=None,smooth=True,radii=None,**k):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.resolution_u=16; c.use_fill_caps=True
    if smooth:
        s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
        for i,(p,b) in enumerate(zip(pts,s.bezier_points)):
            b.co=p; b.handle_left_type=b.handle_right_type='AUTO'
            if radii: b.radius=radii[i]
    else:
        s=c.splines.new('POLY'); s.points.add(len(pts)-1)
        for p,b in zip(pts,s.points): b.co=(*p,1)
    s.use_cyclic_u=cyclic; c.materials.append(m); o=bpy.data.objects.new('t',c)
    for a,v in k.items(): setattr(o,a,v)
    return link(o,parent)
def sphere(r,m,loc,parent=None,scale=(1,1,1)):
    prof=[(max(1e-6,r*sin(t)),-r*cos(t)) for t in np.linspace(0,pi,33)]
    o=lathe(prof,m,48,parent=parent,loc=loc); o.scale=scale; return o
def cyl(r,h,m,r2=None,b=.003,**k):
    r2=r if r2 is None else r2
    return lathe(rprof([(1e-6,-h/2),(r,-h/2),(r2,h/2),(1e-6,h/2)],b),m,**k)
def rbox(size,r,m,seg=5,**k):
    x,y,z=[s/2 for s in size]
    v=[(a,b,c) for a in(-x,x) for b in(-y,y) for c in(-z,z)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    return bevel(mesh(v,f,m,**k),r,seg)
def shape(outline,h,m,b=.002,holes=(),res=1,**k):
    "contorno 2D (XY) com espessura em Z"
    c=bpy.data.curves.new('s','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=h/2-b; c.bevel_depth=b; c.bevel_resolution=3; c.offset=-b
    for pts in (outline,*holes):
        s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
        for p,q in zip(pts,s.points): q.co=(p[0],p[1],0,1)
    c.materials.append(m); o=bpy.data.objects.new('s',c); par=k.pop('parent',None)
    for a,v in k.items(): setattr(o,a,v)
    return link(o,par)
def smooth(pts,n=12,cyclic=True):
    "Catmull-Rom 2D/3D"
    P=np.array(pts,float); N=len(P); out=[]
    for i in range(N if cyclic else N-1):
        g=lambda j:P[j%N] if cyclic else P[min(max(j,0),N-1)]
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for t in np.linspace(0,1,n,endpoint=False): out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    if not cyclic: out.append(P[-1])
    return [tuple(p) for p in out]
def cushion(w,d,h,r,m,puff=.02,pat=None,n=90,**k):
    "almofada: caixa arredondada, estufada, com costura opcional pat(x,y)->altura no topo (Z)"
    a,b,c=w/2,d/2,h/2; key={};V=[];F=[]
    def vid(p):
        q=tuple(np.round(p,6))
        if q not in key: key[q]=len(V); V.append(p)
        return key[q]
    L=lambda s:np.linspace(-s,s,n+1); nz=max(8,int(n*h/w)); Z=np.linspace(-c,c,nz+1)
    def grid(A,B,fn):
        for i in range(len(A)-1):
            for j in range(len(B)-1): F.append(tuple(vid(fn(x,y)) for x,y in((A[i],B[j]),(A[i+1],B[j]),(A[i+1],B[j+1]),(A[i],B[j+1]))))
    X,Y=L(a),L(b)
    grid(X,Y,lambda x,y:(x,y,c)); grid(X[::-1],Y,lambda x,y:(x,y,-c))
    grid(X,Z,lambda x,z:(x,-b,z)); grid(X[::-1],Z,lambda x,z:(x,b,z)); grid(Y[::-1],Z,lambda y,z:(-a,y,z)); grid(Y,Z,lambda y,z:(a,y,z))
    P=np.array(V,float); lim=np.array([a-r,b-r,c-r]); I=np.clip(P,-lim,lim); D=P-I; ln=np.linalg.norm(D,axis=1,keepdims=True); D=D/np.maximum(ln,1e-9)
    Q=I+D*r; u,v=P[:,0]/a,P[:,1]/b; up=np.clip(D[:,2],0,1); env=(1-np.abs(u)**4)*(1-np.abs(v)**4)
    Q[:,2]+=puff*env*up
    side=np.clip(1-np.abs(D[:,2]),0,1); Q[:,0]+=D[:,0]*side*puff*.35; Q[:,1]+=D[:,1]*side*puff*.35
    if pat is not None: Q[:,2]+=pat(P[:,0],P[:,1])*up*np.clip(env*3,0,1)
    return mesh(Q,F,m,**k)
def empty(parent=None,loc=(0,0,0),rot=(0,0,0)):
    o=bpy.data.objects.new('e',None); o.location=loc; o.rotation_euler=rot; return link(o,parent)
def text(s,size,m,ext=.002,font='any.ttf',**k):
    c=bpy.data.curves.new('x','FONT'); c.body=s; c.size=size; c.extrude=ext; c.bevel_depth=ext*.4; c.align_x='CENTER'; c.align_y='CENTER'; c.font=bpy.data.fonts.load(font)
    c.materials.append(m); o=bpy.data.objects.new('x',c); par=k.pop('parent',None)
    for a,v in k.items(): setattr(o,a,v)
    return link(o,par)
def area(loc,at,size,power,color=(1,1,1),sy=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.color=color; l.size=size
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False
    return link(o)
def camera(loc,at,lens,res,shift=(0,0),dof=None):
    s=bpy.context.scene; c=bpy.data.cameras.new('c'); c.lens=lens; c.sensor_width=36; c.sensor_fit='VERTICAL'; c.sensor_height=36; c.shift_x,c.shift_y=shift
    if dof: c.dof.use_dof=True; c.dof.focus_distance=dof[0]; c.dof.aperture_fstop=dof[1]
    o=bpy.data.objects.new('c',c); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); link(o)
    s.camera=o; s.render.resolution_x,s.render.resolution_y=res; return o
def render(path,spp=64,scale=100):
    s=bpy.context.scene; s.cycles.samples=spp; s.render.resolution_percentage=int(scale); s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if s.render.film_transparent else 'RGB'
    s.render.filepath=path; bpy.ops.render.render(write_still=True)
AMB=(.035,.20,1); WARM=(.93,.96,1); COOL=(.7,.84,1)
def mats():
    return dict(
     chrome=mat('chrome',(.9,.9,.92),1,.07), steel=mat('steel',(.62,.63,.66),1,.24), black=mat('black',(.012,.012,.013),0,.32,.6),
     enamel=mat('enamel',(.72,.74,.76),0,.22,1), leather=mat('leather',(.016,.019,.030),0,.36,.22,bump=(170,.32,'leather')),
     pipe=mat('pipe',(.02,.05,.16),0,.4,.2), rubber=mat('rubber',(.02,.02,.02),0,.6), gold=mat('gold',(.95,.55,.2),1,.16),
     wood=mat('wood',(.09,.03,.012),0,.3,.8), dark=mat('dark',(.03,.028,.027),.9,.35))
