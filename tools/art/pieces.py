"""The playing pieces: pipes, fittings, coins, discs, covers, the jar, the key, the handle and the blocks."""
import base64
import cv2
import numpy as np
from page import clear, fitted, shaded, shrink, tinted
from place import IMAGES, ORIGINALS, REPO
from playwright.sync_api import sync_playwright


def save(name, im, quality=86):
    cv2.imwrite(f'{IMAGES}{name}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, quality])


def trimmed(sheet, x0, y0, x1, y1):
    one = sheet[y0:y1, x0:x1]
    ys, xs = np.where(one[..., 3] > 30)
    return one[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


# ---- pipes. Each fills a square whose edges its openings just reach.
pipes = clear(cv2.imread(ORIGINALS + 'pipes.jpg'))
def pipe(cx, left=0):
    one = pipes[726 - 233:726 + 233, cx - 223:cx + 223].copy()
    if left:
        one[:, :left] = 0
    return shrink(one, 200, 200)
straight, elbow, tee, cross, end = pipe(358), pipe(743, 100), pipe(1288), pipe(1832), pipe(2219, 110)
save('pipes', np.hstack([np.rot90(end, -1), np.rot90(straight), elbow, np.rot90(tee), cross]), 90)

fittings = clear(cv2.imread(ORIGINALS + 'fittings.jpg'))
def fitting(cx, wide):
    one = trimmed(fittings, cx - 235, 480, cx + 235, 970)
    if cx > 2200:  # the wheel's hub is a hole in the picture
        h, w = one.shape[:2]
        hub = np.zeros_like(one)
        cv2.circle(hub, (w // 2, h // 2), 60, (14, 30, 48, 255), -1, cv2.LINE_AA)
        a = one[..., 3:].astype(np.float32) / 255
        one = np.where(hub[..., 3:] > 0, np.dstack([one[..., :3] * a + hub[..., :3] * (1 - a), np.full((h, w), 255)]), one).astype(np.uint8)
    return shaded(fitted(one, 200, wide), 4, 3)
save('fittings', np.hstack([fitting(304, 184), fitting(796, 176), fitting(1288, 146), fitting(1780, 146), fitting(2272, 160)]), 88)

# ---- coins, with their value pressed into them
coins = clear(cv2.imread(ORIGINALS + 'coins.jpg'))
k = 2496 / 2352
blank = lambda col, row: trimmed(coins, *(int(v * k) for v in ((85, 640, 1198, 1753)[col], (190, 865)[row], (600, 1156, 1712, 2268)[col], (706, 1382)[row])))
copper, copper2, silver, silver2, gold, gold2 = blank(0, 0), blank(1, 0), blank(2, 0), blank(3, 0), blank(0, 1), blank(1, 1)
green, red = tinted(gold2, (22, 34, 8), (112, 184, 118)), tinted(gold2, (16, 6, 44), (84, 88, 218))
COINS = [(1, copper, 78), (2, copper, 86), (4, copper2, 92), (8, silver, 86), (16, silver, 90), (32, silver2, 94), (64, gold, 92), (128, gold, 95), (256, gold2, 97), (512, green, 98), (1024, red, 98), (2048, red, 98), (4096, red, 98)]
INK = {id(copper): ('#4a1f0c', '#ffd9bd'), id(copper2): ('#4a1f0c', '#ffd9bd'), id(silver): ('#2b2c2a', '#ffffff'), id(silver2): ('#2b2c2a', '#ffffff'), id(gold): ('#4d3208', '#fff0b8'), id(gold2): ('#4d3208', '#fff0b8'), id(green): ('#f6ffe9', '#0d2c1b'), id(red): ('#fff0d8', '#4a0a06')}
html = '<style>@font-face{font-family:Y;src:url(data:font/woff2;base64,%s)}body{margin:0;background:none;display:flex}div{position:relative;width:100px;height:100px;flex:none}img,svg{position:absolute;inset:0;width:100px;height:100px}</style>' % base64.b64encode(open(REPO + '/fonts/yeseva-latin.woff2', 'rb').read()).decode()
for value, face, wide in COINS:
    picture = base64.b64encode(cv2.imencode('.png', shaded(fitted(face, 200, int(wide * 1.94)), 4, 3))[1]).decode()
    dark, light = INK[id(face)]
    px = {1: 46, 2: 40, 3: 31, 4: 24}[len(str(value))] * wide / 96
    y = 50 + px * .36
    html += f'<div><img src="data:image/png;base64,{picture}"><svg viewBox="0 0 100 100" font-family="Y" font-size="{px}" text-anchor="middle"><text x="50.6" y="{y + 1.1}" fill="{light}" opacity=".8">{value}</text><text x="50" y="{y}" fill="{dark}">{value}</text></svg></div>'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1300, 'height': 100}, device_scale_factor=2)
    pg.set_content(html)
    pg.evaluate('document.fonts.load("20px Y")')
    pg.wait_for_timeout(500)
    pg.screenshot(path='coins.png', omit_background=True)
    b.close()
save('coins', cv2.imread('coins.png', cv2.IMREAD_UNCHANGED), 88)
save('discs', np.hstack([fitted(blank(2, 1), 200, 198), fitted(blank(3, 1), 200, 198)]), 88)

# ---- the tray
tray = clear(cv2.imread(ORIGINALS + 'tray.jpg'))
at = lambda x0, y0, x1, y1: trimmed(tray, *(int(v * k) for v in (x0, y0, x1, y1)))
cover = at(95, 225, 765, 685)
h, w = cover.shape[:2]
dome = np.zeros((h, w), np.float32)
cv2.ellipse(dome, (int(w * .497), int(h * .82)), (int(w * .385), int(h * .68)), 0, 180, 360, 1, -1)
cv2.rectangle(dome, (int(w * .4), 0), (int(w * .6), int(h * .3)), 1, -1)
cv2.ellipse(dome, (int(w * .497), int(h * .8)), (int(w * .385), int(h * .06)), 0, 0, 180, 1, -1)
marked = tinted(cover, (12, 4, 40), (92, 84, 226), cv2.GaussianBlur(dome, (0, 0), 1.5))
save('saucers', np.hstack([shaded(fitted(cover, 200, 192), 6, 5), shaded(fitted(marked, 200, 192), 6, 5), shaded(fitted(at(870, 150, 1482, 762), 200, 186), 5, 4), shaded(fitted(at(1580, 190, 2255, 770), 200, 196), 3, 3)]))

jar = at(220, 850, 632, 1430)
jar = shrink(jar, 200, round(200 * jar.shape[0] / jar.shape[1]))
f = jar.astype(np.float32)
grey = f[..., :3].min(2) / 255  # clear glass lets the table through where it's palest
glass = np.clip((grey - .45) / .5, 0, 1) * (np.arange(f.shape[0])[:, None] > f.shape[0] * .27)
f[..., 3] *= 1 - .62 * glass
save('jar', np.clip(f, 0, 255).astype(np.uint8))

key = at(825, 1010, 1525, 1285)
save('key', shrink(key, 440, round(440 * key.shape[0] / key.shape[1])), 88)
handle = at(1595, 1005, 2268, 1332)
save('handle', shrink(handle, 260, round(260 * handle.shape[0] / handle.shape[1])), 88)

# ---- blocks, two and three squares long: both ends of a plank, joined where the grain runs quietly
planks = clear(cv2.imread(ORIGINALS + 'planks.jpg'))
m = 2304 / 2212
rows = []
for top in (150, 624, 1098):
    plank = trimmed(planks, int(255 * m), int(top * m), int(1955 * m), int((top + 412) * m))
    h, w = plank.shape[:2]
    row = []
    for long_ in (2, 3):
        wide = h * long_
        lap = 110
        left, right = plank[:, :wide // 2 + lap // 2].astype(np.float32), plank[:, w - (wide - wide // 2) - lap // 2:].astype(np.float32)
        fade = np.linspace(0, 1, lap)[None, :, None]
        joined = np.hstack([left[:, :-lap], left[:, -lap:] * (1 - fade) + right[:, :lap] * fade, right[:, lap:]])
        row.append(shrink(joined.astype(np.uint8), 140 * long_, 140))
    rows.append(np.hstack(row))
blocks = np.vstack(rows)
save('blocks', blocks, 84)
# Upright ones are turned so that the thick edge is on the right, away from the light.
save('blocks-down', np.rot90(blocks), 84)
