# campo de cabelo em macro: raizes sobre um domo, comprimento e inclinacao por mascara
from lib import *
import time
RD=4.2
def dome(x,y): return -(x*x+y*y)/(2*RD)
def raizes(n,wx,wy,seed=1):
    g=np.random.default_rng(seed); k=int(math.sqrt(n*wx/wy)); m=n//k
    X,Y=np.meshgrid((np.arange(k)+.5)/k*2-1,(np.arange(m)+.5)/m*2-1); X=X.ravel()*wx; Y=Y.ravel()*wy
    return X+g.uniform(-1,1,X.size)*wx/k*1.1, Y+g.uniform(-1,1,X.size)*wy/m*1.1
def ruido(x,y,f,seed=0):
    g=np.random.default_rng(seed); s=0
    for i in range(5):
        a=g.uniform(0,2*pi); p=g.uniform(0,2*pi); q=f*g.uniform(.6,1.5); s=s+np.sin((x*cos(a)+y*sin(a))*q+p)
    return s/5
def curvas(nome,P,R,m,cor=None):
    "P: (N,K,3) pontos; R: (N,K) raios"
    N,K,_=P.shape; hc=bpy.data.hair_curves.new(nome); hc.add_curves([K]*N); hc.materials.append(m)
    hc.position_data.foreach_set('vector',P.astype(np.float32).ravel())
    r=hc.attributes.new('radius','FLOAT','POINT'); r.data.foreach_set('value',R.astype(np.float32).ravel())
    if cor is not None:
        c=hc.attributes.new('cor','FLOAT_COLOR','POINT'); c.data.foreach_set('color',cor.astype(np.float32).ravel())
    o=bpy.data.objects.new(nome,hc); link(o); return o
def mexe(o,P,R=None):
    o.data.position_data.foreach_set('vector',P.astype(np.float32).ravel())
    if R is not None: o.data.attributes['radius'].data.foreach_set('value',R.astype(np.float32).ravel())
    o.data.update_tag()
def mat_cabelo(nome='cab',mel=1.0,red=.2,rough=.28,rad_r=.35,coat=.0,rand=.25):
    m=bpy.data.materials.new(nome); m.use_nodes=True; n=m.node_tree; n.nodes.clear()
    o=n.nodes.new('ShaderNodeOutputMaterial'); h=n.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization='MELANIN'
    h.inputs['Melanin'].default_value=mel; h.inputs['Melanin Redness'].default_value=red; h.inputs['Roughness'].default_value=rough; h.inputs['Radial Roughness'].default_value=rad_r
    h.inputs['Random Color'].default_value=rand; h.inputs['Random Roughness'].default_value=.2
    if 'Coat' in h.inputs: h.inputs['Coat'].default_value=coat
    n.links.new(h.outputs[0],o.inputs[0]); return m
