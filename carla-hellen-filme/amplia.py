"Amplia as fotos reais 3x com uma rede pequena (ESRGAN medium, licenca MIT) e mistura com Lanczos, para ganhar nitidez sem inventar cilio"
import json,sys,numpy as np,cv2,onnxruntime as ort; from onnx import helper as h,TensorProto as T,numpy_helper as nh
def modelo(p='sr/m/package/models/x3'):
    j=json.load(open(p+'/model.json')); raw=open(p+'/group1-shard1of1.bin','rb').read(); W={}; o=0
    for w in j['weightsManifest'][0]['weights']: n=int(np.prod(w['shape'])); W[w['name']]=np.frombuffer(raw,np.float32,n,o).reshape(w['shape']); o+=4*n
    assert o==len(raw); L=j['modelTopology']['model_config']['config']['layers']; N=[]; I=[]
    for l in L:
        c=l['config']; n=l['name']; e=[x[0] for x in l['inbound_nodes'][0]] if l['inbound_nodes'] else []; k=l['class_name']
        if k=='Conv2D': I+=[nh.from_array(W[n+'/kernel'].transpose(3,2,0,1).copy(),n+'_w'),nh.from_array(W[n+'/bias'].copy(),n+'_b')]; q=c['kernel_size'][0]//2; N.append(h.make_node('Conv',[e[0],n+'_w',n+'_b'],[n],pads=[q]*4))
        elif k=='Activation': N.append(h.make_node('Relu',e,[n]))
        elif k=='Concatenate': N.append(h.make_node('Concat',e,[n],axis=1))
        elif k=='Add': N.append(h.make_node('Sum',e,[n]))
        elif k=='UpSampling2D': I.append(nh.from_array(np.float32([1,1,*c['size']]),n+'_s')); N.append(h.make_node('Resize',[e[0],'',n+'_s'],[n],mode='nearest',coordinate_transformation_mode='asymmetric',nearest_mode='floor'))
    g=h.make_graph(N,'g',[h.make_tensor_value_info('LR',T.FLOAT,[1,3,None,None])],[h.make_tensor_value_info('SR',T.FLOAT,None)],I); m=h.make_model(g,opset_imports=[h.make_opsetid('',13)]); m.ir_version=8; s=ort.SessionOptions(); s.intra_op_num_threads=4; return ort.InferenceSession(m.SerializeToString(),s)
if __name__=='__main__':
    S=modelo()
    for n in sys.argv[1:]:
        a=cv2.imread(f'fotos/{n}.png').astype(np.float32)[...,::-1]/255; H,W=a.shape[:2]; o=np.zeros((H*3,W*3,3),np.float32); b=16; t=360
        for y in range(0,H,t):
            for x in range(0,W,t): y0,x0=max(y-b,0),max(x-b,0); y1,x1=min(y+t+b,H),min(x+t+b,W); r=S.run(None,{'LR':a[y0:y1,x0:x1].transpose(2,0,1)[None]})[0][0].transpose(1,2,0); q=r[(y-y0)*3:(min(y+t,H)-y0)*3,(x-x0)*3:(min(x+t,W)-x0)*3]; o[y*3:y*3+q.shape[0],x*3:x*3+q.shape[1]]=q
        l=cv2.resize(a,(W*3,H*3),interpolation=cv2.INTER_LANCZOS4); f=cv2.GaussianBlur(l,(0,0),12)-cv2.GaussianBlur(o,(0,0),12); m=np.clip(.68*(o+f)+.32*l,0,1); cv2.imwrite(f'fotos/{n}_3x.png',(m[...,::-1]*255+.5).astype(np.uint8)); cv2.imwrite(f'fotos/{n}_lz.png',(np.clip(l,0,1)[...,::-1]*255+.5).astype(np.uint8)); print(n,m.shape,flush=True)
