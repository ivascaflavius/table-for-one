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
# memory cards: everything the same size to the eye, on old card
C=R('clocks');q=2048/1932;cuckoo=C[0:int(1045*q)-565,int(268*q)-142:int(605*q)-142].copy();cuckoo[int(925*q)-565:, :int(375*q)-int(268*q),3]=0
n_,lb,st,_=cv2.connectedComponentsWithStats((cuckoo[...,3]>40).astype(np.uint8));big=1+st[1:,4].argmax();cuckoo[(cv2.dilate((lb==big).astype(np.uint8),np.ones((3,3)))==0),3]=0;ys,xs=np.where(cuckoo[...,3]>40);cuckoo=cuckoo[ys.min():ys.max()+1,xs.min():xs.max()+1]
T=248
def noise(r,s):
    n=cv2.GaussianBlur(r.normal(size=(T,T)).astype(np.float32),(0,0),s);return (n-n.mean())/n.std()
Y,X=np.mgrid[0:T,0:T].astype(np.float32)
edge=np.minimum(np.minimum(X,T-1-X),np.minimum(Y,T-1-Y))
corner=np.sqrt(np.minimum(X,T-1-X)**2+np.minimum(Y,T-1-Y)**2)
paper=cv2.resize(cv2.imread(D+'paper.webp'),(T,T)).astype(np.float32);paper/=paper.mean((0,1))
def card(seed):
    r=np.random.default_rng(seed)
    c=paper*np.array([176,214,234],np.float32)*(1+.018*noise(r,1)[...,None]+.02*noise(r,14)[...,None])
    def stain(m,tone): # darkens towards a brown
        nonlocal c
        c*=1-np.clip(m,0,1)[...,None]*(1-np.array(tone,np.float32))
    stain(np.exp(-edge/17)*(.55+.16*noise(r,12)),[.52,.68,.82])
    stain(np.exp(-corner/34)*(.42+.14*noise(r,9)),[.5,.66,.8])
    for _ in range(2): # foxing: small rusty spots
        for _ in range(7):
            x,y=r.integers(8,T-8,2);s=r.uniform(.7,2);stain(np.exp(-((X-x)**2+(Y-y)**2)/(2*s*s))*.4,[.4,.6,.78])
    if seed%3==0: # the ring of a cup, mostly off the card
        x,y=r.choice([12,T-12]),r.choice([18,T-18]);d=np.hypot(X-x,Y-y);stain(np.exp(-((d-66)/2.2)**2)*(.3+.1*noise(r,10)),[.45,.63,.8])
    # worn corners, where the card has split and gone pale
    pale=np.clip(1-corner/(9+3*noise(r,4)),0,1)[...,None]*.6;c=c*(1-pale)+np.array([200,228,241],np.float32)*pale
    return c
def frame(c,seed): # a thin printed line, not quite even
    r=np.random.default_rng(seed+90);n=noise(r,16)*.7;m=np.clip(1.15-abs(edge-13+n),0,1)*(X>10)*(Y>10)*(.55+.12*noise(r,3))
    return c*(1-np.clip(m,0,1)[...,None])+np.array([38,62,98],np.float32)*np.clip(m,0,1)[...,None]
def put(c,o,reach):
    h_,w_=o.shape[:2];s=min(160/np.sqrt(h_*w_),reach/max(h_,w_));o=fit(o,wd=max(1,int(w_*s)));y=(T-o.shape[0])//2;x=(T-o.shape[1])//2
    a=o[...,3:].astype(np.float32)/255;under=c[y:y+o.shape[0],x:x+o.shape[1]]
    ink=o[...,:3].astype(np.float32)*np.array([.86,.95,.985],np.float32)*(.45+.55*under/np.array([176,214,234],np.float32)) # printed on it, so it has aged with it
    c[y:y+o.shape[0],x:x+o.shape[1]]=ink*a+under*(1-a);return c
def made(i,o): return np.clip(put(frame(card(i),i),o,206),0,255).astype(np.uint8)
cards=[made(i,cuckoo if n=='cuckoo' else R(n)) for i,n in enumerate(['cat','lamp','plant','gramophone','machine','waiter','cup','cuckoo','tram','boat','turtle','fish','lantern','cake','watch'])]
sheet=np.vstack([np.hstack(cards[i:i+5]) for i in (0,5,10)]);w('cards',sheet,82);cv2.imwrite('cards.png',sheet)
