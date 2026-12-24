"""Where the artwork scripts read and write.

    python3 tools/art/make.py FOLDER

FOLDER holds the original AI pictures, which are too large for the repository:
cafe, waiter, clocks, lamp, plant, cat, gramophone, machine, hands, objects,
pipes, fittings, coins, tray, planks, table,
surfaces, frames, lights and cloth, all .jpg.
Needs Python with numpy, scipy, opencv-python and playwright, and Chrome.
"""
import os
import sys
import tempfile

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ORIGINALS = os.path.abspath(sys.argv[1]) + '/'
IMAGES = os.path.join(REPO, 'images') + '/'
WORK = os.path.join(tempfile.gettempdir(), 'table-for-one-art')
os.makedirs(WORK, exist_ok=True)
os.makedirs(IMAGES, exist_ok=True)
os.chdir(WORK)
