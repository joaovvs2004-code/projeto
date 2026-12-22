"exporta.py proc n [ini fim]: compoe os quadros do processo proc de n e grava PNG em q/. Pula prontos (apague o que mudar)."
import sys,os,cv2,numpy as np,time; cv2.setNumThreads(1); import monta as M
FIM=610
def quadro(f):
    if f<120: o=M.s1(f)
    elif f<208: o=M.s2(f)
    elif f<280: o=M.s3(f)
    elif f<360: o=M.s4(f)
    elif f<480: o=M.s5(f)
    else: o=M.s6(f)
    return M.acaba(o,f)
if __name__=='__main__':
    p,n=int(sys.argv[1]),int(sys.argv[2]); a,b=(int(sys.argv[3]),int(sys.argv[4])) if len(sys.argv)>4 else (0,FIM); os.makedirs('q',exist_ok=True); t=time.time(); k=0
    fs=list(range(a,b)); m=-(-len(fs)//n)
    for f in fs[p*m:(p+1)*m]:       # blocos seguidos, para o cache valer
        d=f'q/{f:04d}.png'
        if os.path.exists(d): continue
        im=(quadro(f)[...,::-1]*255+.5).astype(np.uint8); cv2.imwrite(d+'.tmp.png',im,[cv2.IMWRITE_PNG_COMPRESSION,1]); os.replace(d+'.tmp.png',d); k+=1
    print(p,k,'quadros',round((time.time()-t)/max(k,1),2),'s cada')
