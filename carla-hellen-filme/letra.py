"Letreiros em Jost: mascara suave, espacamento e piscada (a mascara abre e fecha como palpebra)"
import os,numpy as np,cv2; from functools import lru_cache; from PIL import Image,ImageDraw,ImageFont
D=os.path.dirname(os.path.abspath(__file__))
@lru_cache(None)
def fonte(p,px): return ImageFont.truetype(f'{D}/fontes/jost-{p}.ttf',px,layout_engine=ImageFont.Layout.RAQM)
@lru_cache(None)
def linha(txt,peso,px,track=0.,ss=4):
    "mascara justa da linha; devolve (mascara h x w em px finais, altura da base dentro dela). px = tamanho da fonte"
    f=fonte(peso,int(round(px*ss))); pos=[f.getlength(txt[:i]) + i*track*px*ss for i in range(len(txt))]; w=int(pos[-1]+f.getlength(txt[-1])+px*ss*.6); h=int(px*ss*1.5); w+=(-w)%ss; h+=(-h)%ss; im=Image.new('L',(w,h),0); d=ImageDraw.Draw(im); b=int(px*ss*1.08)//ss*ss
    for c,x in zip(txt,pos): t=Image.new('L',(w,h),0); ImageDraw.Draw(t).text((x+px*ss*.2,b),c,font=f,fill=255,anchor='ls'); im=Image.fromarray(np.maximum(np.asarray(im),np.asarray(t)))
    a=np.asarray(im).astype(np.float32)/255; a=a.reshape(h//ss,ss,w//ss,ss).mean((1,3)); return a,b//ss
def tinta(txt,peso,px,track=0.): a,b=linha(txt,peso,px,track); c=np.where(a.max(0)>.02)[0]; return c[0],c[-1]+1
def palpebra(h,w,cx,cy,rx,ry,op,mole=1.6,sobe=.62):
    "mascara em amendoa: op 0 fechada, 1 aberta alem do texto"
    y,x=np.mgrid[0:h,0:w].astype(np.float32); u=np.clip(1-np.abs((x-cx)/rx)**2.2,0,1)**.75; a=cy-ry*(op*1.5)*u*2*sobe+ry*.35*(1-op); b=cy+ry*(op*1.5)*u*2*(1-sobe)+ry*.35*(1-op); return np.clip((y-a)/mole+.5,0,1)*np.clip((b-y)/mole+.5,0,1)*(u>0)
def pisca(txt,peso,px,cx,base,op,W=1080,H=1920,track=0.,dy=0.):
    "linha centrada no eixo cx (pela tinta), base em y, com abertura op. devolve mascara W x H"
    o=np.zeros((H,W),np.float32)
    if op<=0: return o
    a,b=linha(txt,peso,px,track); x0,x1=tinta(txt,peso,px,track); ox=int(round(cx-(x0+x1)/2)); oy=int(round(base-b+dy)); h,w=a.shape; m=a if op>=1 else a*palpebra(h,w,(x0+x1)/2,b-px*.34,(x1-x0)*.62+px*.5,px*.62,op); X0,X1,Y0,Y1=max(ox,0),min(ox+w,W),max(oy,0),min(oy+h,H); o[Y0:Y1,X0:X1]=m[Y0-oy:Y1-oy,X0-ox:X1-ox]; return o
