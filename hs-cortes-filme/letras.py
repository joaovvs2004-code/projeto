"Letras altas da Anybody condensada: pontos acima do meio sobem, a espessura do traco fica igual."
import unicodedata, numpy as np, cv2
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.pointPen import SegmentToPointPen
# faixas (altura de caixa) onde cada letra estica: so nos vazios, para barra nenhuma engrossar
_2=[(.20,.40,.5),(.60,.80,.5)]; _S=[(.20,.32,.5),(.68,.80,.5)]
ZN={'S':_S,'G':_S,'E':_2,'H':_2,'B':_2,'R':[(.02,.36,.6),(.62,.80,.4)],'N':[(0,1,1)],'I':[(0,1,1)],'Z':[(.2,.8,1)],'T':[(0,.78,1)],'A':[(0,.13,.17),(.36,1,.83)]}
def sobe(ch,y): return sum(k*np.clip((y-a)/(b-a),0,1) for a,b,k in ZN.get(unicodedata.normalize('NFD',ch)[0],[(.40,.60,1)]))
_c={}
def fonte(f):
    if f not in _c: t=TTFont(f); _c[f]=(t,t.getGlyphSet(),t.getBestCmap())
    return _c[f]
def contornos(txt,f='any_cond.ttf',estica=0.,track=0.,n=10):
    "lista de poligonos em unidades de altura de caixa = 1+estica; retorna (polys, largura, posicoes)"
    t,gs,cm=fonte(f); cap=t['OS/2'].sCapHeight or t['head'].unitsPerEm*.7; x=0; P=[]; pos=[]
    for ch in txt:
        g=cm[ord(ch)]; pen=DecomposingRecordingPen(gs); gs[g].draw(pen); cur=None; c=[]; ini=x; L=[]
        for op,a in pen.value:
            if op=='moveTo': c=[a[0]]
            elif op=='lineTo': c.append(a[0])
            elif op=='qCurveTo':
                pts=[c[-1],*a]
                if len(a)==2: q=[pts]
                else:
                    q=[]; p0=pts[0]; off=pts[1:-1]
                    for i in range(len(off)): e=pts[-1] if i==len(off)-1 else ((off[i][0]+off[i+1][0])/2,(off[i][1]+off[i+1][1])/2); q.append((p0,off[i],e)); p0=e
                for a0,a1,a2 in q: c+= [((1-s)**2*a0[0]+2*s*(1-s)*a1[0]+s*s*a2[0],(1-s)**2*a0[1]+2*s*(1-s)*a1[1]+s*s*a2[1]) for s in np.linspace(0,1,n+1)[1:]]
            elif op=='curveTo': p0=c[-1]; p1,p2,p3=a; c+=[tuple((1-s)**3*np.array(p0)+3*s*(1-s)**2*np.array(p1)+3*s*s*(1-s)*np.array(p2)+s**3*np.array(p3)) for s in np.linspace(0,1,n+1)[1:]]
            elif op in('closePath','endPath'):
                if len(c)>2: L.append(np.array(c,float))
                c=[]
        for q in L:
            q=q/cap; q[:,1]+=sobe(ch,q[:,1])*estica; q[:,0]+=x; P.append(q)
        x+=t['hmtx'][g][0]/cap+track; pos.append((ini,x-track))
    return P,x-track,pos
def mascara(txt,W,H,cx,cy,larg,alt=None,f='any_cond.ttf',estica=0.,track=.0,ss=4):
    "mascara float HxW; larg em px; alt forca altura"
    P,w,pos=contornos(txt,f,estica,track); mx=min(p[:,0].min() for p in P); Mx=max(p[:,0].max() for p in P); my=min(p[:,1].min() for p in P); My=max(p[:,1].max() for p in P)
    sx=larg/(Mx-mx); sy=(alt/(My-my)) if alt else sx; I=np.zeros((H*ss,W*ss),np.float32)      # regra nao zero: contornos sobrepostos (R, acentos) somam, nao furam
    for p in P: q=np.stack([(p[:,0]-(mx+Mx)/2)*sx+cx,cy-(p[:,1]-(my+My)/2)*sy],1); t_=np.zeros((H*ss,W*ss),np.uint8); cv2.fillPoly(t_,[np.round(q*ss*16).astype(np.int32)],255,cv2.LINE_AA,4); x_,y_=q[:,0],q[:,1]; I+=np.sign((x_*np.roll(y_,-1)-np.roll(x_,-1)*y_).sum())*(t_/255.).astype(np.float32)
    return cv2.resize(np.clip(np.abs(I),0,1),(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)
if __name__=='__main__':
    o=[mascara(t,540,960,270,480,w,estica=e,f=f,track=k) for t,w,e,f,k in(('HS',440,.9,'any_cond.ttf',.05),('CORTE',480,1.6,'any_cond.ttf',.03),('BARBA',480,1.6,'any_cond.ttf',.03),('HS',460,.0,'any_ext.ttf',0))]
    cv2.imwrite('letras.png',(np.concatenate(o,1)*255).astype(np.uint8))
