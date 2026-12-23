"Impressos das pecas: etiquetas das tarefas, o visto e o cartaz que o campo forma."
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import onda as O
LIMA=(215,255,60); PRETO=(11,12,5); CREME=(241,239,227)
F=lambda n,s:ImageFont.truetype(f'fontes/{n}.ttf',s)
def larg(d,t,f): b=d.textbbox((0,0),t,font=f); return b[2]-b[0],b
def etiquetas():
    w,h=880,1080
    for i,t in enumerate(O.ROT):
        im=Image.new('RGB',(w,h),CREME); d=ImageDraw.Draw(im); k=F('bg800',186); L,b=larg(d,t,k)
        if L>w-124: k=F('bg800',int(186*(w-124)/L)); L,b=larg(d,t,k)
        d.text((62-b[0],250),t,font=k,fill=PRETO,anchor='ls'); r=132; cx,cy=62+r,h-88-r; d.ellipse((cx-r,cy-r,cx+r,cy+r),outline=PRETO,width=26); im.save(f'art/frente{i+1}.png')
    im=Image.new('RGB',(w,h),LIMA); d=ImageDraw.Draw(im)      # verso: visto na faixa que sobra a mostra
    cx,cy,s=w/2,h-250,1.25; p=[(cx-150*s,cy+5*s),(cx-45*s,cy+110*s),(cx+160*s,cy-105*s)]; d.line(p,fill=PRETO,width=62,joint='curve')
    for q in p: d.ellipse((q[0]-31,q[1]-31,q[0]+31,q[1]+31),fill=PRETO)
    im.save('art/verso.png')
ES=21.6; X0=O.X[O.NC+1]-4; X1=O.XF+8; YB=57.
def LAY(T,d,ox,c,e,caret):
    T(66,470,'Use IA para','bg800',166); T(66,630,'trabalhar','bg800',166); T(58,892,'melhor.','is',310)
    b=F('bg800',400).getbbox('THRDXI'); s=400*862/(b[2]-b[0]); T(66-b[0]*s/400,1366,'THRDXI','bg800',s)      # para em x=928: a coluna de icones do Reels fica a direita
    T(70,1478,'@thrdxi','bg700',76)
    if caret: w=F('bg700',int(76*e)).getlength('@thrdxi')/e; d.rectangle((ox+(70+w+14)*e,c+1410*e,ox+(70+w+27)*e,c+1498*e),fill=PRETO)
def cartaz(caret=True):
    w,h=int(2*YB*ES),int((X1-X0)*ES); im=Image.new('RGB',(w,h),LIMA); d=ImageDraw.Draw(im)
    f=F('bg800',int(O.MX[2]*ES)); xa=O.X[O.NC+1]+O.FAN*O.PA      # campo do meio: A IA faz.
    for t,x in(('A IA',xa+O.MX[0]),('faz.',xa+O.MX[1])): L,b=larg(d,t,f); d.text((w/2-L/2-b[0],(x-X0)*ES),t,font=f,fill=PRETO,anchor='ls')
    c=(O.XC-88.9-X0)*ES; e=2.; ox=YB*ES-540*e; LAY(lambda x,y,t,fn,s:d.text((ox+x*e,c+y*e),t,font=F(fn,int(s*e)),fill=PRETO,anchor='ls'),d,ox,c,e,caret); return im
if __name__=='__main__':
    import os; os.makedirs('art',exist_ok=True); etiquetas(); a=cartaz(True); a.save('art/cartaz1.png'); cartaz(False).save('art/cartaz0.png'); print(a.size,'X0',X0,'X1',X1)
    p=Image.new('RGB',(1500,900),(40,40,40)); c=int((O.XC-88.9-X0)*ES); q=a.crop((int(YB*ES-1080),c,int(YB*ES+1080),c+3840)).resize((506,900)); p.paste(q,(0,0)); r=a.resize((int(a.size[0]*900/a.size[1]),900)); p.paste(r,(530,0))
    for i in range(8): p.paste(Image.open(f'art/frente{i+1}.png').resize((150,184)),(840+(i%4)*160,20+(i//4)*200))
    p.paste(Image.open('art/verso.png').resize((150,184)),(840,440)); p.save('v1.png')
