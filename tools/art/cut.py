"""Cuts the things out of their white backgrounds."""
from place import IMAGES, ORIGINALS, REPO
import cv2,numpy as np
U=ORIGINALS
F=dict(waiter='waiter',clocks='clocks',lamp='lamp',plant='plant',cat='cat',gramophone='gramophone',machine='machine')
HOLES={'plant','clocks','lamp','gramophone','machine','waiter'}
def cut(name,f):
    im=cv2.imread(U+f+'.jpg').astype(np.float32); h,w=im.shape[:2]
    mn=im.min(2)
    bgc=(mn>238).astype(np.uint8)
    n,lab=cv2.connectedComponents(bgc,connectivity=4)
    bl=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.isin(lab,list(bl))
    if name in HOLES:
        n,lab,st,_=cv2.connectedComponentsWithStats((mn>(236 if name in ('plant','clocks') else 244)).astype(np.uint8),connectivity=4)
        for i in range(1,n):
            if st[i,4]>(700 if name=='waiter' else 150) and not bg[lab==i].any():
                ys,xs=np.where(lab==i); 
                if mn[lab==i].mean()>(245 if name in ('plant','clocks') else 250): bg|=lab==i
    bg=bg.astype(np.uint8)
    near=cv2.dilate(bg,np.ones((7,7),np.uint8))
    a=np.ones((h,w),np.float32); a[bg>0]=0
    band=(near>0)&(bg==0)
    a[band]=np.clip((255-mn[band])/90,0,1)
    a=np.maximum(a*1.0,0)
    al=a[...,None]; col=np.where(al>0.02,(im-255*(1-al))/np.maximum(al,.02),im); col=np.clip(col,0,255)
    out=np.dstack([col,a*255]).astype(np.uint8)
    ys,xs=np.where(a>.1); b=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
    print(name,b); out=out[b[1]:b[3],b[0]:b[2]]; cv2.imwrite(name+'.png',out); return out
s=[]
for k,f in F.items():
    o=cut(k,f); k2=400/max(o.shape[:2]); o=cv2.resize(o,None,fx=k2,fy=k2,interpolation=cv2.INTER_AREA); c=np.full((400,400,3),(40,60,30),np.float32); a=o[...,3:]/255.; c[:o.shape[0],:o.shape[1]]=o[...,:3]*a+c[:o.shape[0],:o.shape[1]]*(1-a); s.append(c)
cv2.imwrite('cuts.png',np.hstack(s))
