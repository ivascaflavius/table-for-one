"""Wood, leather, felt, brass, silver, slate, paper and linen, all drawn by numbers."""
from place import IMAGES, ORIGINALS, REPO
import numpy as np,cv2
from scipy.ndimage import gaussian_filter as gf
def N(rng,h,w,sy,sx):
    n=gf(rng.normal(size=(h,w)),(sy,sx),mode='wrap');return (n-n.mean())/n.std()
def ramp(v,cols):
    v=np.clip(v,0,1)*(len(cols)-1);i=np.minimum(v.astype(int),len(cols)-2);f=(v-i)[...,None];c=np.array(cols,float);return c[i]*(1-f)+c[i+1]*f
def wood(seed,h,w,cols,rings=9,ink=.35,wash=.16):
    r=np.random.default_rng(seed);y,x=np.mgrid[0:h,0:w]
    warp=N(r,h,w,26,150)*.55+N(r,h,w,60,240)*.8
    ph=2*np.pi*(rings*y/h+warp*.75)
    v=.5+.17*np.sin(ph)+.08*np.sin(2*ph+1)+.10*N(r,h,w,1.1,46)+.05*N(r,h,w,.7,14)+wash*N(r,h,w,24,60)*.6
    c=ramp(v,cols)
    # ink lines, like the ones in the paintings
    l=np.abs(np.sin(ph/2+.4));t=np.clip((.055-l)/.055,0,1)*np.clip(.3+N(r,h,w,5,60)*.8,0,1)
    p=np.clip(N(r,h,w,.55,11)-2.3,0,1)
    return c*(1-(ink*t+.45*p)[...,None])
def save(n,c,q=78,size=None):
    c=np.clip(c,0,255).astype(np.uint8)[...,::-1]
    if size:c=cv2.resize(c,size,interpolation=cv2.INTER_AREA)
    cv2.imwrite(IMAGES+n+'.webp',c,[cv2.IMWRITE_WEBP_QUALITY,q])
WAL=[(58,33,18),(92,54,30),(122,75,43),(148,96,58)]
# table top: four planks, joints staggered
H,W=880,1100;out=np.zeros((H,W,3));ph=H//4;rng=np.random.default_rng(5)
for i in range(4):
    b=wood(20+i,ph,W,WAL,rings=3)*(.93+.05*((i*2)%3));y=np.arange(ph)
    edge=np.minimum(y,ph-1-y);sh=1-.75*np.exp(-edge/1.6)-.16*np.exp(-edge/7);b*=sh[:,None,None];b[2:4]*=1.25
    j=(240+i*430)%W;x=np.abs(((np.arange(W)-j+W/2)%W)-W/2);b*=(1-.7*np.exp(-x/1.5)-.1*np.exp(-x/8))[None,:,None]
    for dx in(-16,16):
        for yy in(30,ph-30): cv2.circle(b,((j+dx)%W,yy),4,(38,22,12),-1);cv2.circle(b,((j+dx)%W,yy),4,(24,13,6),1)
    out[i*ph:(i+1)*ph]=b
save('table',out,72)
save('mahogany',wood(41,360,720,[(66,26,13),(104,45,24),(138,66,36),(164,88,52)],rings=7),74)
save('oak',wood(52,360,720,[(150,100,54),(184,132,78),(208,160,102),(226,184,128)],rings=8,ink=.28),74)
save('walnut',wood(63,360,720,WAL,rings=7),74)
r=np.random.default_rng(7);h=w=320
# leather: cells
pts=r.random((2600,2))*h;P=np.concatenate([pts+[a*h,b*h] for a in(-1,0,1) for b in(-1,0,1)])
from scipy.spatial import cKDTree
yy,xx=np.mgrid[0:h,0:w];d,_=cKDTree(P).query(np.dstack([yy,xx]).reshape(-1,2),k=2);e=(d[:,1]-d[:,0]).reshape(h,w);v=np.clip(e/2.6,0,1)
hgt=gf(v,.8,mode='wrap');gx=np.roll(hgt,1,1)-np.roll(hgt,-1,1);gy=np.roll(hgt,1,0)-np.roll(hgt,-1,0)
L=(np.array([98,48,28])[None,None]*(.85+.15*hgt+(gx+gy)*-.26+.05*N(r,h,w,30,30))[...,None]);save('leather',L,70)
# felt: short fibres, grey for tinting
f=.5+.07*N(r,h,w,.7,.7)+.05*N(r,h,w,.6,3)+.05*N(r,h,w,3,.6)+.03*N(r,h,w,20,20);save('felt',np.dstack([f*70,f*142,f*112]),62)
f=.5+.04*N(r,h,w,.7,.7)+.045*N(r,h,w,22,30)+.02*N(r,h,w,3,40);save('slate',np.dstack([f*92,f*102,f*98]),62)
f=.97+.012*N(r,h,w,.8,.8)+.016*N(r,h,w,18,18);save('paper',np.dstack([f*250,f*240,f*217]),70)
f=.9+.05*N(r,h,w,.6,30)+.05*N(r,h,w,20,40);save('brass',np.dstack([f*214,f*170,f*90]),66)
f=.92+.04*N(r,h,w,.6,24)+.04*N(r,h,w,16,50);save('silver',np.dstack([f*205,f*208,f*206]),66)
for n in('oak','walnut','mahogany'):
    i=cv2.imread(IMAGES+f'{n}.webp');cv2.imwrite(IMAGES+f'{n}-down.webp',cv2.rotate(i,cv2.ROTATE_90_CLOCKWISE),[cv2.IMWRITE_WEBP_QUALITY,72])
# table linen for the silver tray: a woven damask
h=w=240;y,x=np.mgrid[0:h,0:w];t=2*np.pi
def flower(cx,cy):
    dx=(x-cx+w/2)%w-w/2;dy=(y-cy+h/2)%h-h/2;rr=np.hypot(dx,dy);an=np.arctan2(dy,dx);return (rr<34*(.62+.38*np.abs(np.cos(3*an))))&(rr>7)|((np.abs(rr-46)<2.2)&(np.cos(12*an)>-.3))
p=(flower(60,60)|flower(180,180)).astype(float);p=gf(p,.8,mode='wrap')
weave=.5+.5*np.sin(x*t/3)*np.sin(y*t/3);f=.80+.17*p+.09*weave+.04*N(r,h,w,.7,.7)
save('linen',np.dstack([f*132,f*38,f*46]),66)
