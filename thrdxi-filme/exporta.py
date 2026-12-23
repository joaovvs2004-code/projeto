"exporta.py proc n: acabamento dos quadros do processo proc de n, em PNG, na pasta q/. Pula os prontos e os que ainda nao foram renderizados."
import sys,os,cv2,numpy as np,time; cv2.setNumThreads(1); import monta as M
if __name__=='__main__':
    p,n=int(sys.argv[1]),int(sys.argv[2]); os.makedirs('q',exist_ok=True); t=time.time(); k=0
    for f in range(p,M.FIM,n):
        d=f'q/{f:04d}.png'; r=M.arq(f)
        if os.path.exists(d) or not os.path.exists(r): continue
        im=(M.quadro(f)[...,::-1]*255+.5).astype(np.uint8); cv2.imwrite(d+'.tmp.png',im,[cv2.IMWRITE_PNG_COMPRESSION,1]); os.replace(d+'.tmp.png',d); k+=1
    print(p,k,'quadros',round((time.time()-t)/max(k,1),2),'s cada')
