"""Clears the wall for the clocks, and turns the day into evening."""
from place import IMAGES, ORIGINALS, REPO
import cv2,numpy as np
im=cv2.imread(ORIGINALS+'cafe.jpg');H,W=im.shape[:2];k=W/2352
# take the framed picture off the left wall, where the clocks will hang
m=np.zeros((H,W),np.uint8);cv2.rectangle(m,(int(308*k),int(364*k)),(int(456*k),int(730*k)),255,-1)
sm=cv2.resize(im,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA);sp=cv2.inpaint(sm,cv2.resize(m,(sm.shape[1],sm.shape[0]),interpolation=cv2.INTER_NEAREST),6,cv2.INPAINT_TELEA)
big=cv2.resize(sp,(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)
# give the patch the paper's grain from a plain bit of wall
y0,x0=int(640*k),int(130*k);hh,ww=int(372*k),int(152*k)
src=im[int(200*k):int(200*k)+hh, int(640*k):int(640*k)+ww].astype(np.float32)
rng=np.random.default_rng(3);g=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),1.3);g=g/g.std()*3.2;g2=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),26);g2=g2/g2.std()*5
big=big+(g+g2)[...,None]
a=cv2.GaussianBlur(m,(0,0),5).astype(np.float32)[...,None]/255
day=np.clip(im*(1-a)+big*a,0,255).astype(np.uint8)
# glass
G=np.zeros((H,W),np.uint8);o=np.array([760,130])
arch=np.array([[126,187],[190,155],[254,130],[330,104],[395,90],[470,80],[533,77],[600,79],[671,87],[760,104],[841,127],[900,150],[980,187]])
for x1,x2 in ((126,254),(268,395),(408,533),(546,671),(721,841),(855,980)):
    p=[[x1,187]]+[[x,int(np.interp(x,arch[:,0],arch[:,1]))] for x in range(x1,x2+1,4)]+[[x2,187]]
    cv2.fillPoly(G,[np.array(p)+o],255); cv2.rectangle(G,tuple(o+[x1,200]),tuple(o+[x2,308]),255,-1)
for x1,x2 in ((126,254),(268,395),(408,533),(546,671)): cv2.rectangle(G,tuple(o+[x1,342]),tuple(o+[x2,844]),255,-1)
for y1,y2 in ((377,483),(494,603),(614,720),(731,840)):
    for x1,x2 in ((748,842),(857,949)): cv2.rectangle(G,tuple(o+[x1,y1]),tuple(o+[x2,y2]),255,-1)
def off(p): cv2.fillPoly(G,[np.array(p)+o],0)
off([[430,0],[443,0],[443,300],[430,300]]);off([[424,296],[450,296],[455,328],[490,366],[493,385],[380,385],[382,366],[416,328]])
cv2.rectangle(G,tuple(o+[90,582]),tuple(o+[710,602]),0,-1)
off([[100,600],[228,600],[214,650],[196,700],[168,745],[160,790],[172,870],[90,870]]);off([[576,600],[705,600],[705,870],[640,870],[646,790],[640,745],[612,690],[588,640]])
off([[150,790],[170,752],[215,742],[255,770],[290,755],[330,790],[318,850],[120,850]])
off([[196,850],[200,815],[225,803],[250,815],[262,850]]);off([[590,850],[600,815],[622,803],[640,820],[640,850]])
cv2.imwrite('glass.png',G)
cv2.imwrite('day.png',day)
# evening
f=day.astype(np.float32)/255;yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def glow(x,y,r,s,sy=1.): return s*np.exp(-(((xx-x*k)**2+((yy-y*k)/sy)**2)/(2*(r*k)**2)))
L=np.full((H,W),.30,np.float32)
for x,y,r,s in ((435,350,150,.75),(1128,485,170,.7),(1892,400,150,.7),(2142,270,170,.7),(277,390,120,.55),(549,490,95,.5),(2125,445,115,.55),(1130,1450,520,.42),(300,900,300,.22),(2050,880,300,.24)): L+=glow(x,y,r,s)
L=np.clip(L,0,1.12)[...,None]
warm=np.array([.62,.86,1.06],np.float32);cool=np.array([.95,.78,.72],np.float32)
t=np.clip((L-.3)/.6,0,1);inside=f*L*(warm*t+cool*(1-t))
lum=f.mean(2,keepdims=True);out=(f*.45+lum*.55)*np.array([.62,.36,.25],np.float32)*(.45+.6*np.clip(1-(yy[...,None]/H)*.5,0,1))
e2=glow(1123,570,60,.95)+glow(1123,560,150,.35)+glow(1110,790,150,.3,.6)
out=out+f*e2[...,None]*np.array([.38,.72,1.],np.float32)
# lit windows across the street
for x,y,w,h in ((145,216,44,78),(287,262,18,40),(488,462,10,20),(505,500,10,20),(560,395,12,28),(600,385,12,30),(605,462,12,30),(628,450,12,34),(655,470,14,40),(768,520,30,80),(900,515,38,70),(766,210,20,50),(140,490,60,85)):
    x1,y1=x+760,y+130;r=out[y1:y1+h,x1:x1+w];out[y1:y1+h,x1:x1+w]=np.maximum(r,f[y1:y1+h,x1:x1+w]*np.array([.42,.8,1.05],np.float32)*(.72))
g3=(cv2.GaussianBlur(G,(0,0),1).astype(np.float32)/255)[...,None]
e=inside*(1-g3)+out*g3
b=cv2.GaussianBlur(np.clip(e-.62,0,1),(0,0),22);e=np.clip(e+b*.7,0,1)
cv2.imwrite('evening.png',(e*255).astype(np.uint8))
cv2.imwrite('two.png',np.hstack([cv2.resize(day,(1200,800)),cv2.resize((e*255).astype(np.uint8),(1200,800)),cv2.cvtColor(cv2.resize(G,(1200,800)),cv2.COLOR_GRAY2BGR)]))
