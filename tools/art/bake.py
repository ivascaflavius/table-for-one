"""Takes pictures of the pieces drawn in bake.html, the emblems in emblems.html and the icon."""
from place import IMAGES, ORIGINALS, REPO
from playwright.sync_api import sync_playwright
import cv2,os,subprocess
S=REPO
os.system(f'cp {S}/tools/art/bake.html {S}/bake.html')
srv=subprocess.Popen(['python3','-m','http.server','4173'],cwd=S,stdout=-3,stderr=-3)
import time;time.sleep(1)
D=S+'/images/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':1100,'height':1200},device_scale_factor=2);pg.on('pageerror',lambda e:print(e));pg.goto('http://127.0.0.1:4173/bake.html');pg.evaluate('window.ready');pg.wait_for_timeout(600)
    ids=pg.evaluate("[...document.querySelectorAll('#o svg')].map(e=>e.id)")
    for i in ids: pg.locator('#o > svg#'+i).screenshot(path='/tmp/p.png',omit_background=True);im=cv2.imread('/tmp/p.png',-1);cv2.imwrite('p_'+i+'.png',im);
    pg.evaluate("document.body.style.setProperty('background','#5b3a24','important')");pg.screenshot(path='bake.png');b.close()
import numpy as np
R=lambda i:cv2.imread('p_'+i+'.png',-1)
def w(n,l,q=84):
    im=np.hstack([R(i) for i in l]);cv2.imwrite(D+n+'.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q])
w('chalk',['chalk-x','chalk-o'],70);w('chalk-grid',['chalk-grid'],60);
back=R('card-back')[...,:3].astype(np.float32);T=back.shape[0];rng=np.random.default_rng(5);back=back[:, :T];yy,xx=np.mgrid[0:back.shape[0],0:back.shape[1]];edge=np.minimum(np.minimum(xx,back.shape[1]-1-xx),np.minimum(yy,back.shape[0]-1-yy))
blur=lambda s:(lambda n:(n-n.mean())/n.std())(cv2.GaussianBlur(rng.normal(size=back.shape[:2]).astype(np.float32),(0,0),s))
back*=np.array([.8,.93,.985]);back*=(1-np.exp(-edge/20)*(.2+.06*blur(12)))[...,None]
rub=np.clip((blur(2)+.7*blur(9)-1.75+1.5*np.exp(-edge/9))*.8,0,1)[...,None]*.5;back=back*(1-rub)+np.array([150,190,214])*rub
cv2.imwrite(D+'card-back.webp',np.clip(back,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])

# Ink outlines, in nine parts for border-image. The line runs 4 px from the edge and wanders a little.
INK = """<body style="margin:0;background:none"><svg width="0" height="0" style="position:absolute">
<filter id="hand" x="-5%%" y="-5%%" width="110%%" height="110%%"><feTurbulence type="fractalNoise" baseFrequency="%s" numOctaves="2" seed="%d" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="%.1f" result="d"/><feGaussianBlur in="d" stdDeviation=".22"/></filter></svg>
<svg id="x" width="%d" height="%d" style="display:block"><g filter="url(#hand)" fill="none">%s</g></svg>"""
def line(size, inset, wide, colour, round_): return f'<rect x="{inset}" y="{inset}" width="{size-2*inset}" height="{size-2*inset}" rx="{round_}" stroke="{colour}" stroke-width="{wide}"/>'
DARK = '#2c190c'
SHAPES = {
    'ink-card': (240, 3, line(240, 4, 3, DARK, 7) + line(240, 11, 1.2, '#6d4524', 4)),
    'ink-label': (200, 8, line(200, 4, 2.7, DARK, 8)),
    'ink-sign': (200, 5, line(200, 4, 3, DARK, 9) + line(200, 7, 2.6, '#d8b05a', 7) + line(200, 9.4, 1.3, DARK, 5)),
    'ink-ring': (56, 11, '<circle cx="28" cy="28" r="25" stroke="' + DARK + '" stroke-width="2.7"/>'),
}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':300,'height':300},device_scale_factor=6)
    for name,(size,seed,lines) in SHAPES.items():
        pg.set_content(INK%(*(('.012',seed,3.4) if name=='ink-card' else ('.007',seed,2.6)),size,size,lines));pg.locator('#x').screenshot(path='/tmp/p.png',omit_background=True);im=cv2.imread('/tmp/p.png',-1).astype(np.float32);al=im[...,3:]/255;im[...,:3]*=al;im=cv2.resize(im,(size*2,size*2),interpolation=cv2.INTER_AREA);im[...,:3]/=np.maximum(im[...,3:]/255,.004);cv2.imwrite(D+name+'.webp',np.clip(im,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
    b.close()
def even(im):
    """Every game's picture the same size to the eye, and in the middle of its square."""
    solid=im[...,3]>150;ys,xs=np.where(solid);cy,cx=(ys.min()+ys.max()+1)/2,(xs.min()+xs.max()+1)/2;h,w=np.ptp(ys)+1,np.ptp(xs)+1
    k=min(196/np.sqrt(h*w),224/max(h,w));f=im.astype(np.float32);f[...,:3]*=f[...,3:]/255
    f=cv2.warpAffine(f,np.float32([[k,0,120-cx*k],[0,k,118-cy*k]]),(240,240),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC);f[...,:3]/=np.maximum(f[...,3:]/255,.004);return np.clip(f,0,255).astype(np.uint8)
os.remove(S+'/bake.html');os.system(f'cp {S}/tools/art/emblems.html {S}/emb.html')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':560,'height':300},device_scale_factor=6);pg.goto('http://127.0.0.1:4173/emb.html');pg.wait_for_timeout(900)
    for i in ['pipes','spill','jigsaw','blocks','change','memory','noughts','four']:
        pg.locator('.e#'+i).screenshot(path='/tmp/p.png',omit_background=True);cv2.imwrite(D+'emblem-'+i+'.webp',even(cv2.imread('/tmp/p.png',-1)),[cv2.IMWRITE_WEBP_QUALITY,84])
    pg.evaluate("document.body.style.background='#e9dcc0'");pg.screenshot(path='emb.png');b.close()
os.remove(S+'/emb.html');srv.kill()

# The icon: his cup on green enamel. It fills the square, so any phone can cut it to its own shape.
page = '''<style>body{margin:0}#i{position:relative;width:512px;height:512px;background:radial-gradient(circle at 38%% 30%%,#4b9778,#1f5a45 55%%,#123a2c)}
#i:before{content:"";position:absolute;inset:34px;border-radius:50%%;background:radial-gradient(circle at 38%% 30%%,#fdf3da,#e6cf9f 70%%,#c9a865);border:14px solid #c79a4b;box-shadow:0 0 0 3px #5a3e10,inset 0 0 0 3px #5a3e10,inset 0 10px 26px rgb(70 35 5/.45),0 12px 24px rgb(0 0 0/.5)}
img{position:absolute;width:290px;left:112px;top:212px;filter:drop-shadow(0 12px 9px rgb(60 30 5/.5))}svg{position:absolute;left:0;top:0;fill:none;stroke:#7a5230;stroke-width:13;stroke-linecap:round;opacity:.75}</style>
<div id=i><svg width=512 height=512><path d="M205 205c-24-28 20-42 0-76M250 192c-26-32 24-50 0-90M295 205c-24-28 20-42 0-76"/></svg><img src="data:image/webp;base64,%s"></div>'''
import base64
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 512, 'height': 512})
    pg.set_content(page % base64.b64encode(open(D + 'cup.webp', 'rb').read()).decode())
    pg.wait_for_timeout(400)
    pg.screenshot(path='icon.png')
    b.close()
big = cv2.imread('icon.png')
for size in (180, 192, 512):
    cv2.imwrite(f'{REPO}/icons/icon-{size}.png', cv2.resize(big, (size, size), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 9])
