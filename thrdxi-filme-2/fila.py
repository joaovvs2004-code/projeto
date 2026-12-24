"fila do render: fila.py i n PASTA [largura amostras i0 i1] -> trabalhador i de n; do espacado para o fino, pula o que ja existe"
import sys,os,time; from filme import *
D=sys.argv[3]; v=[int(x) for x in sys.argv[4:]]; W,S,a,b=(v+[1080,6,0,N][len(v):]); os.makedirs(D,exist_ok=True); o=[]
for p in(16,8,4,2,1): o+=[t for t in range(a,b,p) if t not in o]
for t in o:
    q=f'{D}/{t:04d}.png'; r=f'{D}/.r{t:04d}'
    if os.path.exists(q): continue
    try: os.close(os.open(r,os.O_CREAT|os.O_EXCL))        # reserva: cada quadro e feito uma vez so
    except FileExistsError: continue
    t0=time.time(); y=quadro(t,W,W*16//9,S); k=f'{D}/{t:04d}.tmp.png'; cv2.imwrite(k,(np.clip(y,0,1)[...,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,1]); os.replace(k,q); print(t,'%.1f'%(time.time()-t0),flush=True)
