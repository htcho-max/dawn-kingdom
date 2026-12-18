# Chroma-key the #00FF00 backgrounds of the Nano Banana art, then crop and resize for the game.
import sys, os, glob, numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC = sys.argv[1]; OUT = sys.argv[2]

def key(path):
    im = Image.open(path).convert('RGB'); a = np.asarray(im).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    e = g - np.maximum(r, b)                      # how much greener than the rest
    H, W = e.shape
    # background = strongly green regions that contain pure chroma green somewhere
    # (border-connected or enclosed pockets), so green clothes inside a figure stay
    border = np.concatenate([e[0], e[-1], e[:, 0], e[:, -1]])
    ebg = float(np.median(border[border > 60])) if (border > 60).any() else 230.0
    full = max(60.0, ebg * 0.8)
    m = Image.fromarray(((e > 60) * 255).astype(np.uint8)).copy()
    ys, xs = np.nonzero(e[::6, ::6] > max(full, 150))
    for y, x in zip(ys * 6, xs * 6):
        if m.getpixel((int(x), int(y))) == 255: ImageDraw.floodfill(m, (int(x), int(y)), 128)
    bg = np.asarray(m) == 128
    # soft edge: grow the region one step into the anti-aliased rim
    ring = np.asarray(Image.fromarray(bg.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))) > 0
    soft = ring & (e > 20)
    alpha = np.ones_like(e)
    sel = bg | soft
    alpha[sel] = np.clip(1 - (e[sel] - 20) / (full - 20), 0, 1)
    alpha[bg & (e > full)] = 0
    # despill: pull leftover green out of the soft rim
    out = a.copy()
    cap = np.maximum(out[..., 0], out[..., 2])
    near = np.asarray(Image.fromarray(sel.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(7))) > 0
    out[..., 1] = np.where(near, np.minimum(out[..., 1], cap + 6), out[..., 1])
    rgba = np.dstack([out, alpha * 255]).astype(np.uint8)
    img = Image.fromarray(rgba, 'RGBA')
    # Gemini sparkle in the bottom-right corner: clear it when it sits on background
    # the sparkle can straddle the smaller box: prefer a box whose edge is fully clear, else the old 60% rule
    for f, need in ((0.93, 0.98), (0.90, 0.98), (0.87, 0.98), (0.93, 0.6)):
        bx0, by0 = int(W * f), int(H * f)
        box = alpha[by0:H, bx0:W]
        edge = np.concatenate([box[0], box[:, 0]])
        if (edge < 0.05).mean() > need:
            al = np.asarray(img.getchannel('A')).copy(); al[by0:H, bx0:W] = 0
            img.putalpha(Image.fromarray(al)); break
    return img

def fit(img, w, h):
    im = img.copy(); im.thumbnail((w, h), Image.LANCZOS); return im

os.makedirs(OUT, exist_ok=True)
report = []
for p in sorted(glob.glob(os.path.join(SRC, '*.png')) + glob.glob(os.path.join(SRC, '*.jp*g'))):
    name = os.path.splitext(os.path.basename(p))[0]
    img = key(p)
    bbox = img.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    if name.startswith('hero_'):
        d = os.path.join(OUT, 'heroes'); os.makedirs(d, exist_ok=True)
        fit(img, 384, 512).save(os.path.join(d, name[5:] + '.webp'), quality=88, method=6)
        W = img.width; sq = img.crop((0, 0, W, W))                 # head-and-shoulders square for buttons
        sq.resize((192, 192), Image.LANCZOS).save(os.path.join(d, name[5:] + '_icon.webp'), quality=88, method=6)
    elif name.startswith('map_') or name.startswith('unit_'):   # heroes / common units on the map: full figure facing lower right, magenta = team colour
        d = os.path.join(OUT, 'mapheroes' if name.startswith('map_') else 'units'); os.makedirs(d, exist_ok=True)
        c = img.crop(bbox); c = c.crop(c.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()); a = np.asarray(c).astype(np.float32)  # trim faint specks so the base sits on the footprint
        r, g, b_, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
        w = np.clip((np.minimum(r, b_) - g - 50) / 80, 0, 1) * (np.minimum(r, b_) > 90)
        v = np.clip(np.maximum(r, b_) * 1.1, 0, 255); out = a.copy()
        for k in range(3): out[..., k] = a[..., k] * (1 - w) + v * w
        H2 = 256; W2 = max(1, round(c.width * H2 / c.height))
        Image.fromarray(out.astype(np.uint8), 'RGBA').resize((W2, H2), Image.LANCZOS).save(os.path.join(d, name.split('_', 1)[1] + '.webp'), quality=88, method=6)
        m = np.zeros_like(a); m[..., :3] = 255; m[..., 3] = w * al
        Image.fromarray(m.astype(np.uint8), 'RGBA').resize((W2, H2), Image.LANCZOS).save(os.path.join(d, name.split('_', 1)[1] + '_m.webp'), quality=90, method=6)
    elif name.startswith('foe_'):                               # mission enemy leaders: portrait like the heroes
        d = os.path.join(OUT, 'foes'); os.makedirs(d, exist_ok=True)
        fit(img, 384, 512).save(os.path.join(d, name[4:] + '.webp'), quality=88, method=6)
    elif name.startswith('relic_'):                             # relics: object on a plinth, square 256 px
        d = os.path.join(OUT, 'relics'); os.makedirs(d, exist_ok=True)
        c = img.crop(bbox)
        if name != 'relic_seal':                                # golden glow keyed against green turns lime: pull it back to gold
            q = np.asarray(c).astype(np.float32); r_, g_ = q[..., 0], q[..., 1]
            lime = (g_ > r_) & (r_ > 90); q[..., 1] = np.where(lime, r_, g_); c = Image.fromarray(q.astype(np.uint8), 'RGBA')
        s = max(c.size); sqi = Image.new('RGBA', (s, s)); sqi.paste(c, ((s - c.width) // 2, s - c.height))
        sqi.resize((256, 256), Image.LANCZOS).save(os.path.join(d, name[6:] + '.webp'), quality=88, method=6)
    elif name.startswith('emblem_'):
        d = os.path.join(OUT, 'emblems'); os.makedirs(d, exist_ok=True)
        c = img.crop(bbox); s = max(c.size); sqi = Image.new('RGBA', (s, s)); sqi.paste(c, ((s - c.width) // 2, (s - c.height) // 2))
        sqi.resize((256, 256), Image.LANCZOS).save(os.path.join(d, name[7:] + '.webp'), quality=90, method=6)
    elif name.startswith('wonder_'):
        d = os.path.join(OUT, 'wonders'); os.makedirs(d, exist_ok=True)
        c = img.crop(bbox); fit(c, 384, 512).save(os.path.join(d, name[7:] + '.webp'), quality=88, method=6)
    elif name.startswith('icon_'):                              # unit icons for buttons: square, 128 px
        d = os.path.join(OUT, 'icons'); os.makedirs(d, exist_ok=True)
        c = img.crop(bbox); s = max(c.size); sqi = Image.new('RGBA', (s, s)); sqi.paste(c, ((s - c.width) // 2, (s - c.height) // 2))
        sqi.resize((128, 128), Image.LANCZOS).save(os.path.join(d, name[5:] + '.webp'), quality=88, method=6)
    elif name.startswith('bld_'):                               # civ buildings: base + team-colour mask
        d = os.path.join(OUT, 'blds'); os.makedirs(d, exist_ok=True)
        c = img.crop(bbox); c = c.crop(c.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()); a = np.asarray(c).astype(np.float32)  # trim faint specks so the base sits on the footprint
        r, g, b_, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
        w = np.clip((np.minimum(r, b_) - g - 50) / 80, 0, 1) * (np.minimum(r, b_) > 90)   # how magenta (team colour) a pixel is
        v = np.clip(np.maximum(r, b_) * 1.1, 0, 255)                                          # its shading
        out = a.copy()
        for k in range(3): out[..., k] = a[..., k] * (1 - w) + v * w
        base = Image.fromarray(out.astype(np.uint8), 'RGBA'); W2 = 512; H2 = round(c.height * W2 / c.width)
        base.resize((W2, H2), Image.LANCZOS).save(os.path.join(d, name[4:] + '.webp'), quality=86, method=6)
        m = np.zeros_like(a); m[..., :3] = 255; m[..., 3] = w * al
        Image.fromarray(m.astype(np.uint8), 'RGBA').resize((W2, H2), Image.LANCZOS).save(os.path.join(d, name[4:] + '_m.webp'), quality=90, method=6)
    report.append(f'{name} bbox={bbox}')
print('\n'.join(report))
