"""
Cut Kai out of the portrait's background once, so the corner
avatar bubble sits on our own background instead of a grey box.

rembg (MIT) with the BiRefNet portrait model (MIT), on CPU. Runs only when
reels/kai-cutout.png doesn't exist yet; the result is committed, so this runs once.

  python scripts/reels/cutout.py reels/cofounder-face.png reels/kai-cutout.png
"""
import sys

from PIL import Image
from rembg import new_session, remove

src, dst = sys.argv[1], sys.argv[2]
out = remove(Image.open(src).convert("RGB"), session=new_session("birefnet-portrait"), post_process_mask=True)
out.save(dst, optimize=True)
print(f"{dst}: {out.size[0]}x{out.size[1]} RGBA")
