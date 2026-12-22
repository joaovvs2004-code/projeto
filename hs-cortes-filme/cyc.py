"Cycles para o filme: camera e poses vindas das mesmas funcoes da cena, saida EXR linear com alfa."
from tools import *
import os,sys,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
bpy.context.preferences.edit.keyframe_new_interpolation_type='LINEAR'
def inicia(W,H,spp,th=0,obt=.30,mundo=(.010,.016,.034),lim=.03):
    s=reset(); bpy.context.preferences.edit.keyframe_new_interpolation_type='LINEAR'; s.world.node_tree.nodes['Background'].inputs[0].default_value=(*mundo,1); c=s.cycles; c.samples=spp; c.adaptive_threshold=lim; c.max_bounces=6; c.glossy_bounces=4; c.diffuse_bounces=2; c.transmission_bounces=6; c.sample_clamp_indirect=6; c.denoising_quality='FAST'; c.denoising_prefilter='FAST'
    s.render.resolution_x,s.render.resolution_y=W,H; s.render.resolution_percentage=100; s.render.use_motion_blur=True; s.render.motion_blur_shutter=2*obt; s.render.motion_blur_position='CENTER'
    i=s.render.image_settings; i.file_format='OPEN_EXR'; i.color_mode='RGBA'; i.color_depth='16'; i.exr_codec='ZIP'; s.render.use_overwrite=True
    if th: s.render.threads_mode='FIXED'; s.render.threads=th
    return s
def olha(eye,at,up=(0,0,1)):
    e,a,u=Vector(eye),Vector(at),Vector(up); f=(a-e).normalized(); r=f.cross(u).normalized(); v=r.cross(f); M=Matrix.Identity(4)
    for i in range(3): M[i][0],M[i][1],M[i][2],M[i][3]=r[i],v[i],-f[i],e[i]
    return M
def chaves(o,fn,f,obt=.30,n=1):
    "chaves de transformacao em volta do quadro f; fn(t)->Matrix 4x4"
    o.animation_data_clear(); o.rotation_mode='QUATERNION'; q0=None
    for d in np.linspace(-obt*1.02,obt*1.02,2*n+1):
        M=Matrix([list(map(float,l)) for l in np.array(fn(f+d))]); p,q,k=M.decompose()
        if q0 is not None and q0.dot(q)<0: q.negate()
        q0=q.copy(); o.location,o.rotation_quaternion,o.scale=p,q,k
        for a in('location','rotation_quaternion','scale'): o.keyframe_insert(a,frame=f+d)
def cam_nova(lens,obj=None):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.sensor_width=c.sensor_height=36; c.sensor_fit='VERTICAL'; c.clip_start=.01; o=bpy.data.objects.new('c',c); link(o); bpy.context.scene.camera=o; return o
def foco(o,d,raio): c=o.data; c.dof.use_dof=raio>0; c.dof.focus_distance=d; c.dof.aperture_fstop=c.lens*1e-3/(2*max(raio,1e-5)); c.dof.aperture_blades=0
def luz_(loc,at,size,power,color,sy=None): return area(loc,at,size,power,color,sy)
def so_reflexo(o): o.visible_camera=False; o.visible_diffuse=False; o.visible_shadow=False; return o
def emissor(nome,cor,forca): m=bpy.data.materials.new(nome); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); e=n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*cor,1); e.inputs[1].default_value=forca; o=n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(e.outputs[0],o.inputs[0]); return m
def cartao(loc,at,w,h,cor,forca):
    o=mesh([(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[(0,1,2,3)],emissor('k',cor,forca),False); o.matrix_world=olha(loc,at,(0,1,0) if abs((Vector(at)-Vector(loc)).normalized().z)>.95 else (0,0,1)); return so_reflexo(o)
def solta(path,f):
    s=bpy.context.scene; r=s.render; b=os.environ.get('BORDA')      # BORDA="(x0,x1,y0,y1)": renderiza so um recorte
    if b: r.use_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=eval(b)
    s.frame_set(int(f)); r.filepath=path; t=time.time(); bpy.ops.render.render(write_still=True); return time.time()-t
