"Exporta a maquina de corte (modelada no filme 1) como malha com normais, oclusao e brilho por vertice. Uso: python com bpy 5.3"
import sys,os; sys.path.insert(0,'../hs-cortes-filme'); os.chdir(os.path.dirname(os.path.abspath(__file__))); AQ=os.getcwd(); os.chdir('../hs-cortes-filme')
from tools import *
import bpy,numpy as np; from mathutils.bvhtree import BVHTree; from mathutils import Vector
M=extra(); R=clipper(M,cord=False); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); ob=[o for o in R.children_recursive if o.type in('MESH','FONT','CURVE')]
V=[];N=[];F=[];MT=[];CO=[];k=0; BR=dict(copper=(.10,.30),matte=(.045,.42),chrome=(.55,.16),blade=(.55,.14),enamel=(.10,.25),dark=(.03,.5))
for o in ob:
    e=o.evaluated_get(dg); m=e.to_mesh(); m.calc_loop_triangles(); 
    if not m.loop_triangles: continue
    W=np.array(o.matrix_world); nv=len(m.loops); vi=np.empty(nv,int); m.loops.foreach_get('vertex_index',vi); co=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',co); co=co.reshape(-1,3)[vi]; no=np.array([c.vector for c in m.corner_normals]); lt=np.empty(len(m.loop_triangles)*3,int); m.loop_triangles.foreach_get('loops',lt)
    co=co@W[:3,:3].T+W[:3,3]; no=no@np.linalg.inv(W[:3,:3]); no/=np.linalg.norm(no,axis=1,keepdims=True)+1e-12; ch=np.round(np.concatenate([co*4000,no*60],1)).astype(np.int64); _,i,j=np.unique(ch,axis=0,return_index=True,return_inverse=True); j=j.ravel(); nm=o.data.materials[0].name if o.data.materials else 'matte'; nm=nm.split('.')[0]
    cc=co-co.mean(0); no=no*(1 if (cc*no).sum(1).mean()>=0 else -1); V.append(co[i]);N.append(no[i]);F.append(j[lt].reshape(-1,3)+k); MT.append(np.tile(BR.get(nm,(.05,.4)),(len(i),1))); par=o.parent; mv=0
    while par: mv|=par.name.startswith('corta'); par=par.parent
    CO.append(np.full(len(i),mv)); k+=len(i); print(o.name,nm,len(i))
V,N,F,MT,CO=[np.concatenate(x) for x in(V,N,F,MT,CO)]; t=BVHTree.FromPolygons([Vector(v) for v in V],F.tolist()); g=np.random.default_rng(1); D=g.normal(size=(20,3)); D/=np.linalg.norm(D,axis=1,keepdims=True); ao=np.zeros(len(V))
for i in range(len(V)):
    n=N[i]; p=Vector(V[i]+n*.004); h=0
    for d in D: d=d+n*1.02; d/=np.linalg.norm(d); h+=t.ray_cast(p,Vector(d),.5)[0] is not None
    ao[i]=1-h/len(D)
print('maquina',len(V),len(F),V.min(0),V.max(0),'ao',ao.mean()); np.savez(AQ+'/maquina.npz',V=V.astype(np.float32),N=N.astype(np.float32),F=F.astype(np.int32),MT=MT.astype(np.float32),AO=np.clip(ao,.08,1).astype(np.float32),CO=CO)
