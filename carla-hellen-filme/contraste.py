"contraste (WCAG) de cada texto contra o fundo em volta das letras, nos quadros montados: pior palavra por quadro"
import sys,cv2,numpy as np,os; import letra as T,monta as M
def lum(i): c=i[...,::-1].astype(np.float32)/255; c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); return c@np.float32([.2126,.7152,.0722])
for t in eval(sys.argv[1]):
    p=f'{sys.argv[2]}/{t:04d}.png'
    if not os.path.exists(p): continue
    Y=lum(cv2.imread(p))
    for tx,pe,px,cx,ba,a,b,cor in M.TX:
        if not a+10<t<b-1: continue
        m=T.pisca(tx,pe,px,cx,ba,1.); d=cv2.dilate((m>.5).astype(np.uint8),np.ones((31,31)))>0; f=d&(cv2.dilate((m>.02).astype(np.uint8),np.ones((7,7)))==0); xs=np.where((m>.5).any(0))[0]; r=[]
        for x0 in range(xs[0],xs[-1]-60,60):
            j=np.zeros_like(d); j[:,x0:x0+120]=True; l,g=(m>.97)&j,f&j
            if l.sum()<200 or g.sum()<200: continue
            r.append((np.median(Y[l])+.05)/(np.percentile(Y[g],75)+.05))
        print(t,tx[:28].ljust(28),'pior trecho %.2f  mediana %.2f'%(min(r),np.median(r)))
