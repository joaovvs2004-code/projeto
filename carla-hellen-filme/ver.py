import sys,glob,cv2,numpy as np,OpenEXR; from cena import tom
def le(p):
    with OpenEXR.File(p) as x: return np.nan_to_num(np.array(x.channels()['RGBA'].pixels,np.float32))
if __name__=='__main__':
    fs=sorted(glob.glob(sys.argv[1]+'/[0-9]*.exr')); h=int(sys.argv[3]); n=int(sys.argv[4]); ims=[]
    for f in fs: o=le(f); e=1.; b=sum(cv2.GaussianBlur(np.minimum(o[...,:3],30),(0,0),o.shape[1]*s) for s in(.006,.022,.07))/3; i=(tom(o[...,:3]*.93+b*.07,1.0)*255).astype(np.uint8)[...,::-1].copy(); i=cv2.resize(i,(int(i.shape[1]*h/i.shape[0]),h),interpolation=cv2.INTER_AREA); cv2.putText(i,f[-10:-4],(6,18),0,.5,(255,255,255),1); ims.append(i)
    while len(ims)%n: ims.append(np.zeros_like(ims[0]))
    cv2.imwrite(sys.argv[2],np.vstack([np.hstack(ims[i:i+n]) for i in range(0,len(ims),n)]))
