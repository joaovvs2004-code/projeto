"exporta.py proc n: compoe os quadros do processo proc de n e grava PNG em q/. Pula os prontos e os que ainda nao foram renderizados."
import sys,os,cv2,numpy as np,time; cv2.setNumThreads(1); import monta2 as M; from cena2 import F_P
FIM=480
if __name__=='__main__':
    p,n=int(sys.argv[1]),int(sys.argv[2]); os.makedirs('q',exist_ok=True); t=time.time(); k=0
    for f in range(p,FIM,n):
        d=f'q/{f:04d}.png'; r=min(f,F_P)
        if os.path.exists(d) or not os.path.exists(f'k/{r:06.1f}.exr'): continue
        im=(M.compoe(M.le('k',r),f)[...,::-1]*255+.5).astype(np.uint8); cv2.imwrite(d+'.tmp.png',im,[cv2.IMWRITE_PNG_COMPRESSION,1]); os.replace(d+'.tmp.png',d); k+=1
    print(p,k,'quadros',round((time.time()-t)/max(k,1),2),'s cada')
