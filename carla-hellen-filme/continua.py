"continua.py ini fim: monta em q/ os quadros que faltam, conforme o 3D fica pronto; varios podem rodar juntos (cada quadro e reservado por um arquivo)"
import sys,os,time,cv2,numpy as np; ini,fim=int(sys.argv[1]),int(sys.argv[2]); sys.argv=['x']; import monta as M
def pronto(t): f=t if t<126 or 162<=t<234 else t-36 if 270<=t<306 else None; return f is None or os.path.exists(f'pf/{f:06.1f}.exr')
while True:
    falta=[t for t in range(ini,fim) if not os.path.exists(f'q/{t:04d}.png')]
    if not falta: break
    feito=False
    for t in falta:
        if not pronto(t): continue
        try: os.close(os.open(f'q/.r{t:04d}',os.O_CREAT|os.O_EXCL))
        except FileExistsError: continue
        i=(M.quadro(t)[...,::-1]*255+.5).astype(np.uint8); cv2.imwrite(f'q/{t:04d}.tmp.png',i,[cv2.IMWRITE_PNG_COMPRESSION,1]); os.replace(f'q/{t:04d}.tmp.png',f'q/{t:04d}.png'); feito=True
    if not feito: time.sleep(3)
