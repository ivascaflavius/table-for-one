"""The two things in the café that no painting shows: the string of lights and
the checked tablecloth. Small pictures for the list of what stars bring.

    python3 tools/art/drawn.py
"""
import io
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

IMAGES = Path(__file__).parents[2] / 'images'
INK = '#2c1a0e'
# A hand that isn't quite steady, and colour that dried unevenly.
HAND = '''<filter id="hand" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="wash"><feTurbulence type="fractalNoise" baseFrequency=".022 .03" numOctaves="4" seed="9"/><feColorMatrix values="0 0 0 0 .25  0 0 0 0 .08  0 0 0 0 .03  1.5 0 0 0 -.56"/><feComposite in2="SourceGraphic" operator="in"/></filter>'''


def lights():
    """One sagging wire, with bulbs that hang straight down."""
    wire = lambda t: (12 + 276 * t, 22 + 4 * 62 * t * (1 - t))
    bulbs = ''
    for n, t in enumerate((.07, .285, .5, .715, .93)):
        x, y = wire(t)
        bulbs += f'''<g transform="translate({x:.1f} {y:.1f}) rotate({(-5, 3, -2, 4, 6)[n]})">
<path d="M0 0v8" stroke="{INK}" stroke-width="5"/>
<path d="M-9 25C-9 34-20 39-20 54a20 21 0 0 0 40 0C20 39 9 34 9 25z" fill="url(#glow)" stroke="{INK}" stroke-width="3.2" stroke-linejoin="round"/>
<path d="M-6 52q3-12 6 0t6 0" fill="none" stroke="#b25a12" stroke-width="2.4" stroke-linecap="round"/><path d="M-12 50q1-7 5-11" fill="none" stroke="#fffbe6" stroke-width="3.6" stroke-linecap="round"/>
<path d="M-10 7h20v19h-20z" fill="url(#brass)" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><path d="M-9 13l18 2M-9 19l18 2" stroke="{INK}" stroke-width="1.8"/></g>'''
    return 300, 165, f'''<defs><radialGradient id="glow" cy=".62" r=".62"><stop stop-color="#fff6c4"/><stop offset=".45" stop-color="#ffd76a"/><stop offset="1" stop-color="#e0912a"/></radialGradient>
<linearGradient id="brass"><stop stop-color="#8a5f22"/><stop offset=".4" stop-color="#e2b960"/><stop offset="1" stop-color="#6d4a14"/></linearGradient></defs>
<g filter="url(#hand)"><path d="M12 22Q150 146 288 22" fill="none" stroke="{INK}" stroke-width="5.5" stroke-linecap="round"/><circle cx="12" cy="21" r="6" fill="#b98a3c" stroke="{INK}" stroke-width="3"/><circle cx="288" cy="21" r="6" fill="#b98a3c" stroke="{INK}" stroke-width="3"/>{bulbs}</g>'''


def cloth():
    """A small round table under its cloth, which hangs in folds."""
    skirt = 'M22 62C20 96 12 128 8 158Q26 172 44 158Q62 178 84 166Q106 190 130 172Q154 190 176 166Q198 178 216 158Q234 172 252 158C248 128 240 96 238 62z'
    folds = ''.join(f'<path d="M{x} {y}Q{x + a} {y + 42} {x + 2 * a} {b}" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>' for x, y, a, b in ((50, 98, -2, 152), (88, 106, -1, 160), (130, 110, 0, 166), (172, 106, 1, 160), (210, 98, 2, 152)))
    shade = ''.join(f'<path d="M{x} 84q{a} 40 {2 * a} 92h{w}q{-a} -52 {-a} -92z" fill="#4a0f0a" opacity=".3"/>' for x, a, w in ((44, -3, 16), (84, -1, 16), (128, 0, 15), (170, 2, 15), (208, 4, 14)))
    checks = lambda id, more: f'<pattern id="{id}" width="36" height="36" patternUnits="userSpaceOnUse" {more}><rect width="36" height="36" fill="#f3e4c6"/><path d="M0 0h18v36h-18z" fill="#a8312a" opacity=".62"/><path d="M0 0h36v18h-36z" fill="#a8312a" opacity=".62"/></pattern>'
    return 260, 236, f'''<defs>{checks('top', 'patternTransform="translate(130 60) scale(1 .4) rotate(45)"')}<clipPath id="skirt"><path d="{skirt}"/></clipPath>{checks('side', 'patternTransform="translate(4 70)"')}</defs>
<g filter="url(#hand)"><path d="M122 160h16v44l34 18q4 8-6 8l-36-13-36 13q-10 0-6-8l34-18z" fill="#6d4524" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>
<path d="{skirt}" fill="url(#side)"/><g clip-path="url(#skirt)">{shade}</g><path d="{skirt}" fill="#000" filter="url(#wash)"/>{folds}<path d="{skirt}" fill="none" stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"/>
<ellipse cx="130" cy="60" rx="109" ry="46" fill="url(#top)"/><ellipse cx="130" cy="60" rx="109" ry="46" fill="#000" filter="url(#wash)" opacity=".5"/><ellipse cx="130" cy="60" rx="109" ry="46" fill="none" stroke="{INK}" stroke-width="3.4"/></g>'''


with sync_playwright() as p:
    page = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']).new_page(device_scale_factor=1)
    for name, draw in (('lights', lights), ('cloth', cloth)):
        w, h, body = draw()
        page.set_content(f'<body style="margin:0;background:none"><svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" style="display:block"><defs>{HAND}</defs>{body}</svg>')
        shot = page.locator('svg').screenshot(omit_background=True)
        picture = Image.open(io.BytesIO(shot)).convert('RGBA')
        picture.crop(picture.getbbox()).save(IMAGES / f'{name}.webp', quality=88, method=6)
