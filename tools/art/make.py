"""Makes everything in images/, and the icons. See place.py."""
import os
import subprocess
import sys

here = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv) != 2:
    sys.exit('Usage: python3 tools/art/make.py FOLDER')
for step in ['cut.py', 'cutouts.py', 'pieces.py', 'room.py', 'tex.py', 'surfaces.py', 'assets.py', 'things.py', 'bake.py']:
    print(step, flush=True)
    subprocess.run([sys.executable, os.path.join(here, step), os.path.abspath(sys.argv[1])], check=True)
