"""Scales the cut-outs, and makes the waiter's portrait, the cup and the memory cards."""
from place import IMAGES, ORIGINALS, REPO
import cv2,numpy as np
D=IMAGES
def w(n,i,q=80):cv2.imwrite(D+n+'.webp',i,[cv2.IMWRITE_WEBP_QUALITY,q])
def fit(i,wd=None,ht=None):
    s=wd/i.shape[1] if wd else ht/i.shape[0]
    if i.shape[2]==4: # premultiplied, so edges stay clean
        f=i.astype(np.float32);a=f[...,3:]/255;f[...,:3]*=a;f=cv2.resize(f,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);a=f[...,3:]/255;f[...,:3]/=np.maximum(a,.004);return np.clip(f,0,255).astype(np.uint8)
    return cv2.resize(i,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
R=lambda n:cv2.imread(n+'.png',cv2.IMREAD_UNCHANGED)
w('cafe-day',fit(R('day'),wd=1800),74);w('cafe-evening',fit(R('evening'),wd=1800),76)
for n,kw in dict(lamp=dict(ht=640),cat=dict(wd=720),gramophone=dict(ht=560),machine=dict(ht=640),plant=dict(ht=420),clocks=dict(wd=820),waiter=dict(ht=760)).items(): w(n,fit(R(n),**kw),80)
W=R('waiter');k=2048/1932;ox,oy=383,203
b=W[0:int(870*k),int((585)*k)-ox:int((585+730)*k)-ox] if 0 else W[max(0,int(150*k)-oy):int(1050*k)-oy, int(600*k)-ox:int(1290*k)-ox]
w('waiter-face',fit(b,wd=360),84);cv2.imwrite('face.png',b)
# the cup from his tray
full=cv2.imread(ORIGINALS+'waiter.jpg');m=np.zeros(full.shape[:2],np.uint8)
P=lambda l:np.array([[int(x*k),int(y*k)] for x,y in l])
cv2.ellipse(m,(int(1351*k),int(1436*k)),(int(169*k),int(49*k)),0,0,360,255,-1)
cv2.ellipse(m,(int(1352*k),int(1284*k)),(int(119*k),int(38*k)),0,0,360,255,-1)
cv2.fillPoly(m,[P([(1233,1284),(1471,1284),(1466,1340),(1448,1400),(1405,1445),(1290,1445),(1258,1400),(1240,1340)])],255)
cv2.fillPoly(m,[P([(1462,1296),(1490,1284),(1518,1294),(1530,1320),(1524,1350),(1498,1378),(1440,1404),(1440,1384),(1478,1366),(1500,1340),(1504,1318),(1492,1308),(1466,1318)])],255)
m=cv2.GaussianBlur(m,(0,0),1.2);c=np.dstack([full,m]);ys,xs=np.where(m>8);c=c[ys.min():ys.max()+1,xs.min():xs.max()+1];cv2.imwrite('cup.png',c);w('cup',fit(c,wd=300),84)
# memory cards
T=240
def crop(n,cx,cy,s):
    f={'tram':'tram','harbour':'harbour','reef':'reef','clockmaker':'clockmaker','pastry':'pastry','library':'library'}[n]
    i=cv2.imread(ORIGINALS+f'{f}.jpg');q=i.shape[1]/1659;x,y,h=int(cx*q),int(cy*q),int(s*q/2);x=min(max(x,h),i.shape[1]-h);y=min(max(y,h),i.shape[0]-h);return cv2.resize(i[y-h:y+h,x-h:x+h],(T,T),interpolation=cv2.INTER_AREA)
paper=cv2.resize(cv2.imread(D+'paper.webp'),(T,T))
def obj(n,s=.84,im=None):
    o=R(n) if im is None else im;o=fit(o,**({'wd':int(T*s)} if o.shape[1]>o.shape[0] else {'ht':int(T*s)}));c=paper.astype(np.float32).copy();y=(T-o.shape[0])//2;x=(T-o.shape[1])//2;a=o[...,3:]/255.;c[y:y+o.shape[0],x:x+o.shape[1]]=o[...,:3]*a+c[y:y+o.shape[0],x:x+o.shape[1]]*(1-a);return c.astype(np.uint8)
C=R('clocks');q=2048/1932;cuckoo=C[0:int(1045*q)-565,int(268*q)-142:int(605*q)-142].copy();cuckoo[int(925*q)-565:, :int(375*q)-int(268*q),3]=0
n_,lb,st,_=cv2.connectedComponentsWithStats((cuckoo[...,3]>40).astype(np.uint8));big=1+st[1:,4].argmax();cuckoo[(cv2.dilate((lb==big).astype(np.uint8),np.ones((3,3)))==0),3]=0;ys,xs=np.where(cuckoo[...,3]>40);cuckoo=cuckoo[ys.min():ys.max()+1,xs.min():xs.max()+1]
cards=[obj('cat',.9),obj('lamp',.92),obj('plant',.9),obj('gramophone',.92),obj('machine',.92),obj('waiter',.95),obj('cup',.84),obj(0,.9,cuckoo),crop('tram',850,1500,700),crop('harbour',1180,1740,660),crop('reef',1215,1255,390),crop('reef',402,500,215),crop('clockmaker',1315,910,430),crop('pastry',1152,975,360),crop('library',1290,1375,600)]
sheet=np.vstack([np.hstack(cards[i:i+5]) for i in (0,5,10)]);w('cards',sheet,80);cv2.imwrite('cards.png',sheet)
