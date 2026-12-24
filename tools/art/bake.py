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
w('pipes',['pipe-4','pipe-5','pipe-3','pipe-7','pipe-15'],88);w('fittings',['boiler','dial','valve','valve-open','wheel'])
w('saucers',['cloche','cloche-marked','plate','spill']);w('coins',['coin-'+str(2**i) for i in range(13)]);w('discs',['disc-you','disc-him']);w('chalk',['chalk-x','chalk-o'],70);w('chalk-grid',['chalk-grid'],60);w('key',['key']);w('card-back',['card-back'],82)
os.remove(S+'/bake.html');os.system(f'cp {S}/tools/art/emblems.html {S}/emb.html')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':560,'height':300},device_scale_factor=2);pg.goto('http://127.0.0.1:4173/emb.html');pg.wait_for_timeout(900)
    for i in ['pipes','spill','jigsaw','blocks','change','memory','noughts','four']:
        pg.locator('.e#'+i).screenshot(path='/tmp/p.png',omit_background=True);cv2.imwrite(D+'emblem-'+i+'.webp',cv2.imread('/tmp/p.png',-1),[cv2.IMWRITE_WEBP_QUALITY,84])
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
