#!/usr/bin/env python3
"""Prepares jigsaw pictures: crops to 3:4, scales down, and writes WebP files
without any hidden data. Needs Pillow.

    python3 tools/prepare-pictures.py name=path/to/picture.jpg [name=...]

A plain white margin around a picture is cut off. Afterwards, add the name to
js/games/jigsaw/album.js and both text files.
"""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageOps

OUT = Path(__file__).resolve().parent.parent / 'pictures'
SIZE = (1200, 1600)
SMALL = (240, 320)


def without_margin(image):
    light = image.convert('L').point(lambda v: 0 if v > 236 else 255)
    box = light.getbbox()
    # Only a margin on every side counts: a bright sky isn't one.
    edges = [box[0], box[1], image.width - box[2], image.height - box[3]]
    if min(edges) < 20:
        return image
    inset = 6
    return image.crop((box[0] + inset, box[1] + inset, box[2] - inset, box[3] - inset))


for argument in sys.argv[1:]:
    name, path = argument.split('=', 1)
    source = without_margin(ImageOps.exif_transpose(Image.open(path)).convert('RGB'))
    for size, suffix, budget in ((SIZE, '', 300_000), (SMALL, '-small', 25_000)):
        picture = ImageOps.fit(source, size, Image.LANCZOS)
        for quality in range(84, 30, -4):
            target = OUT / f'{name}{suffix}.webp'
            picture.save(target, 'WEBP', quality=quality, method=6)
            if target.stat().st_size <= budget:
                break
    print(name, (OUT / f'{name}.webp').stat().st_size // 1024, 'KB, quality', quality)
