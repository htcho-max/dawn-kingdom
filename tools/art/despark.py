# Remove the small Gemini sparkle left as an island in the bottom-right corner.
import sys, glob, numpy as np
from PIL import Image, ImageDraw
n = 0
for f in sorted(glob.glob(sys.argv[1] + '/**/*.webp', recursive=True)):
    im = Image.open(f).convert('RGBA'); W, H = im.size
    a = np.asarray(im.getchannel('A'))
    m = Image.fromarray(((a > 16) * 255).astype(np.uint8)).copy()
    seeds = [(W // 2, H - 2), (W // 2, H // 2), (W // 3, H - 2), (2 * W // 3, H - 2)]
    for s in seeds:
        if m.getpixel(s) == 255: ImageDraw.floodfill(m, s, 128)
    mm = np.asarray(m)
    x0, y0 = int(W * 0.85), int(H * 0.85)
    island = (mm[y0:, x0:] == 255)
    if island.any():
        al = a.copy(); al[y0:, x0:][island] = 0; im.putalpha(Image.fromarray(al)); im.save(f, quality=88, method=6); n += 1
print('cleaned', n)
